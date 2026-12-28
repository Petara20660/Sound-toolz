/* Numerical test: the MixFixer export package (encodeWav rewrite).

   Runs the REAL page code (encodeWav, truePeak, tpdf) extracted from
   mixfixer.html, then verifies seven properties:

   T1  True-peak accuracy     - a 997 Hz tone at -6.02 dBFS measures within
                                0.1 dB of its theoretical true peak.
   T2  Sample peak is a floor - the 4x estimate never falls below the sample
                                peak by more than 0.05 dB on any test signal.
   T3  -1 dBTP ceiling        - encoding a full-scale near-crest signal with
                                ceilingDb = -1 yields a file whose decoded
                                true peak is at or below -1 dBTP (within
                                dither tolerance), i.e. clearly clip-safe.
   T4  16-bit dither          - a constant input produces varying quantized
                                samples (TPDF dither is active) and every
                                sample stays inside int16 range.
   T5  24-bit round-trip      - correct WAV header (blockAlign 6, byteRate
                                sr*6, bitsPerSample 24) and a known value
                                survives quantization within 4 LSB.
   T6  Source not mutated     - encodeWav works on copies: the caller's
                                buffers (played by the live preview) are
                                bit-identical after an export with ceiling.
   T7  Level preserved        - a signal whose true peak is already below
                                the -1 dBTP ceiling exports at the SAME level
                                as the rendered fix (RMS within 0.05 dB,
                                24-bit): the download never adds or removes
                                gain, so it matches the on-page Fixed at
                                100% strength with Equal loudness OFF.

   Usage:  node tests/export-package-test.js [path-to-mixfixer.html]
   (default path: ../mixfixer.html relative to this file)                     */
"use strict";
const fs = require("fs");
const path = require("path");

const htmlPath = process.argv[2] || path.join(__dirname, "..", "mixfixer.html");
const html = fs.readFileSync(htmlPath, "utf8");
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.error("FAIL: no <script> block found in", htmlPath); process.exit(1); }

/* ---- harness: neutralize the DOM so the real page code evaluates in Node ---- */
let src = m[1]
  .replace('"use strict";', "")
  .replace(/^const /gm, "var ")
  .replace(/^let /gm, "var ");

const els = {};
function mkEl(id) {
  return {
    id, value: 0, textContent: "", innerHTML: "", hidden: false, disabled: false,
    style: {}, dataset: {}, width: 0, height: 0, files: [],
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    addEventListener(){}, removeEventListener(){},
    getContext(){ return new Proxy({}, { get: (t, k) => (k === "canvas" ? this : () => {}) }); },
    getBoundingClientRect(){ return { left: 0, top: 0, width: 100, height: 100 }; },
    click(){}, focus(){}, select(){}, appendChild(){}, querySelectorAll(){ return []; },
    setAttribute(){}, getAttribute(){ return null; }
  };
}
global.document = {
  getElementById: id => els[id] || (els[id] = mkEl(id)),
  querySelectorAll: () => [],
  addEventListener(){}, removeEventListener(){},
  createElement: () => mkEl(), body: mkEl("body"), documentElement: mkEl("html"),
  hidden: false
};
global.window = { addEventListener(){}, removeEventListener(){} };
try { global.navigator = { maxTouchPoints: 0, userAgent: "node" }; }
catch (e) { Object.defineProperty(global, "navigator", { value: { maxTouchPoints: 0, userAgent: "node" }, configurable: true }); }
global.localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
global.requestAnimationFrame = fn => setTimeout(fn, 16);
global.performance = global.performance || { now: () => Date.now() };

(0, eval)(src);

/* ---- pull the real functions out of the evaluated page scope ---- */
const G = global;
for (const name of ["encodeWav", "truePeak", "tpdf"])
  if (typeof G[name] !== "function") { console.error("FAIL: page function missing:", name); process.exit(1); }
const { encodeWav, truePeak, tpdf } = G;

const SR = 44100;
let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log("PASS  " + name + (detail ? "  (" + detail + ")" : "")); }
  else { failed++; console.log("FAIL  " + name + (detail ? "  (" + detail + ")" : "")); }
}
async function blobBytes(blob) { return Buffer.from(await blob.arrayBuffer()); }

/* decode helper: returns { bits, L, R } as float arrays in [-1, 1) */
function decodeWav(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") throw new Error("not RIFF/WAVE");
  const bits = buf.readUInt16LE(34), ch = buf.readUInt16LE(22);
  if (ch !== 2) throw new Error("expected stereo");
  const bytesPer = bits / 8, n = buf.readUInt32LE(40) / (bytesPer * 2);
  const L = new Float64Array(n), R = new Float64Array(n);
  const full = (1 << (bits - 1)) - 1;
  let o = 44;
  const rd = () => {
    if (bits === 16) { const s = buf.readInt16LE(o); o += 2; return s; }
    const s = buf.readIntLE(o, 3); o += 3; return s;
  };
  for (let i = 0; i < n; i++) { L[i] = rd() / full; R[i] = rd() / full; }
  return { bits, n, L, R };
}

(async () => {

/* ================= T1: true-peak accuracy on a known tone ================= */
{
  const n = SR, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * 997 * i / SR);
  const tp = truePeak(x, x);
  const db = 20 * Math.log10(tp);
  check("T1 true-peak accuracy, 997 Hz @ -6.02 dBFS", Math.abs(db + 6.0206) < 0.1,
        "measured " + db.toFixed(3) + " dBFS");
}

/* ================= T2: sample peak is a floor (never under-reports) ======== */
{
  let worst = Infinity;
  const cases = [];
  for (const f of [0.3, 0.35, 0.4, 0.45]) for (const ph of [0.2, 0.9, 2.0]) cases.push([f, ph]);
  for (const [f, ph] of cases) {
    const n = 600, x = new Float32Array(n), y = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      x[i] = 0.9 * Math.sin(2 * Math.PI * f * i + ph);
      y[i] = 0.7 * Math.sin(2 * Math.PI * f * i * 1.7 + ph * 0.5);
    }
    let sp = 0;
    for (let i = 0; i < n; i++) { const a = Math.abs(x[i]), b = Math.abs(y[i]); if (a > sp) sp = a; if (b > sp) sp = b; }
    const tp = truePeak(x, y);
    worst = Math.min(worst, 20 * Math.log10(tp / sp));
  }
  check("T2 true peak >= sample peak - 0.05 dB over " + cases.length + " crest-miss cases",
        worst > -0.05, "worst " + worst.toFixed(3) + " dB vs sample peak");
}

/* ================= T3: -1 dBTP ceiling on a full-scale signal ============== */
{
  const n = SR / 2, L = new Float32Array(n), R = new Float32Array(n);
  // phase chosen so samples miss the crest of a 0.3*fs tone (real overshoot zone)
  for (let i = 0; i < n; i++) {
    L[i] = 0.999 * Math.sin(2 * Math.PI * 0.3 * i + 0.9);
    R[i] = 0.999 * Math.sin(2 * Math.PI * 0.3 * i * 1.31 + 1.7);
  }
  let sp = 0;
  for (let i = 0; i < n; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > sp) sp = a; if (b > sp) sp = b; }
  const blob = encodeWav(L, R, SR, 24, -1);
  const buf = await blobBytes(blob);
  const w = decodeWav(buf);
  const tp = truePeak(w.L, w.R);
  const tpDb = 20 * Math.log10(tp);
  const ceil = Math.pow(10, -1 / 20) * (1 + 8 / 8388607); // ceiling + dither tolerance
  check("T3 -1 dBTP ceiling applied at export", tp <= ceil && tpDb < -0.95 && tpDb > -1.35,
        "samplePeak " + (20 * Math.log10(sp)).toFixed(2) + " dBFS -> exported TP " + tpDb.toFixed(3) + " dBTP");
}

/* ================= T4: 16-bit TPDF dither is active ======================== */
{
  const n = 4000, L = new Float32Array(n).fill(0.123), R = new Float32Array(n).fill(-0.456);
  const buf = await blobBytes(encodeWav(L, R, SR, 16, -1));
  const w = decodeWav(buf);
  const distinctL = new Set(), distinctR = new Set();
  let inRange = true;
  for (let i = 0; i < w.n; i++) {
    distinctL.add(w.L[i]); distinctR.add(w.R[i]);
    if (w.L[i] > 32767 / 32767 || w.L[i] < -1) inRange = false;
  }
  check("T4 16-bit TPDF dither (constant input -> varied codes, in range)",
        distinctL.size >= 3 && distinctR.size >= 3 && inRange,
        "distinct codes L/R: " + distinctL.size + "/" + distinctR.size);
}

/* ================= T5: 24-bit header + round-trip ========================== */
{
  const n = 1000, L = new Float32Array(n).fill(0.25), R = new Float32Array(n).fill(-0.25);
  const buf = await blobBytes(encodeWav(L, R, SR, 24, -1));
  const bits = buf.readUInt16LE(34), blockAlign = buf.readUInt16LE(32),
        byteRate = buf.readUInt32LE(28), dataLen = buf.readUInt32LE(40);
  const w = decodeWav(buf);
  const lsb = 1 / 8388607;
  let maxErr = 0;
  for (let i = 0; i < w.n; i++) {
    maxErr = Math.max(maxErr, Math.abs(w.L[i] - 0.25), Math.abs(w.R[i] + 0.25));
  }
  check("T5 24-bit header (bits/blockAlign/byteRate/dataLen)",
        bits === 24 && blockAlign === 6 && byteRate === SR * 6 && dataLen === n * 6,
        "bits=" + bits + " blockAlign=" + blockAlign + " byteRate=" + byteRate + " dataLen=" + dataLen);
  check("T5 24-bit round-trip within 4 LSB", maxErr <= 4 * lsb,
        "maxErr " + (maxErr / lsb).toFixed(2) + " LSB");
}

/* ================= T6: caller's buffers are never mutated ================== */
{
  const n = 5000, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = 0.98 * Math.sin(2 * Math.PI * 0.3 * i + 0.9); R[i] = -0.98 * Math.sin(2 * Math.PI * 0.31 * i); }
  const beforeL = Float32Array.from(L), beforeR = Float32Array.from(R);
  await blobBytes(encodeWav(L, R, SR, 16, -1));
  let same = true;
  for (let i = 0; i < n; i++) if (L[i] !== beforeL[i] || R[i] !== beforeR[i]) { same = false; break; }
  check("T6 encodeWav does not mutate source buffers (playback/preview intact)", same);
}

/* ================= T7: download level == rendered fix level ================= */
{
  // true peak comfortably below the -1 dBTP ceiling -> encodeWav must apply
  // NO gain trim: the exported file plays at exactly the rendered fix level.
  const n = 48000, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = 0.5 * Math.sin(2 * Math.PI * 997 / SR * i) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 0.7 * i / SR));
    R[i] = 0.5 * Math.sin(2 * Math.PI * 1323 / SR * i + 1.1);
  }
  const rms = a => Math.sqrt(a.reduce((t, x) => t + x * x, 0) / a.length);
  const rmsIn = 10 * Math.log10((rms(L) * rms(L) + rms(R) * rms(R)) / 2);
  const w = decodeWav(await blobBytes(encodeWav(L, R, SR, 24, -1)));
  const rmsOut = 10 * Math.log10((rms(w.L) * rms(w.L) + rms(w.R) * rms(w.R)) / 2);
  check("T7 download preserves the fix level when TP is below the ceiling (RMS within 0.05 dB)",
        Math.abs(rmsOut - rmsIn) <= 0.05,
        "in " + rmsIn.toFixed(3) + " dBFS vs out " + rmsOut.toFixed(3) + " dBFS (24-bit, no dither)");
}

console.log("\n" + (failed === 0 ? "ALL CHECKS PASSED" : failed + " CHECK(S) FAILED") +
            "  (" + passed + " passed, " + failed + " failed)");
process.exit(failed === 0 ? 0 : 1);

})().catch(e => { console.error("FAIL: exception:", e); process.exit(1); });
