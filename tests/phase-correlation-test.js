/* Numerical test: the MixFixer fix chain cannot introduce inter-channel phase
   errors (correlation problems) that the original mix doesn't have.

   Runs the REAL page code (makeBiquad, buildFixSteps, fixCurve, fft, hann)
   extracted from mixfixer.html, then verifies four properties:

   T1  Impulse response identity  - every corrective filter is created as an
       identical fl/fr pair, so both channels get a sample-exact same filter.
   T2  Cross-spectrum phase       - the inter-channel phase spectrum is exactly
       preserved through the whole fix chain (|H|^2 weighting is real and
       non-negative, so it can never rotate the L/R phase relation).
   T3  Mono-sum commutation       - filtering the mono sum equals the mono sum
       of the filtered channels, so any mono cancellation in the fixed version
       is exactly what the original would produce through the same EQ.
   T4  Strength curve             - 0% slider = untouched original, 100% = 55%
       fix, monotonically rising (the beta-tuned response curve).

   Usage:  node tests/phase-correlation-test.js [path-to-mixfixer.html]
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
for (const name of ["makeBiquad", "buildFixSteps", "fixCurve", "fft", "hann"])
  if (typeof G[name] !== "function") { console.error("FAIL: page function missing:", name); process.exit(1); }
const { makeBiquad, buildFixSteps, fixCurve, fft, hann } = G;

/* ================= test signal: mono bass + correlated mids + decorrelated highs ================= */
const SR = 48000, N = 65536;
function makeSignal(){
  const L = new Float64Array(N), R = new Float64Array(N);
  let seed = 987654321;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed / 0x7fffffff) * 2 - 1; };
  for (let i = 0; i < N; i++){
    const t = i / SR;
    const bass = 0.50 * Math.sin(2 * Math.PI * 60 * t);            // mono
    const mid  = 0.20 * Math.sin(2 * Math.PI * 1000 * t);          // correlated
    L[i] = bass + mid + 0.15 * Math.cos(2 * Math.PI * 8000 * t) + 0.01 * rnd();
    R[i] = bass + 0.8 * mid + 0.15 * Math.sin(2 * Math.PI * 8000 * t) + 0.01 * rnd();
  }
  return { L, R };
}

/* the fix chain, applied exactly like the page's runSteps(): identical
   makeBiquad pairs, one per step, both channels, sequential biquads */
function makeChain(steps, sr){
  const fl = [], fr = [];
  for (const s of steps){
    const kind = s[0] === "lshelf" ? "lowshelf" : s[0] === "hshelf" ? "highshelf" : s[0] === "highpass" ? "highpass" : "peaking";
    fl.push(makeBiquad(kind, s[1], s[2], s[3], sr));
    fr.push(makeBiquad(kind, s[1], s[2], s[3], sr));   // identical coefficients, fresh state
  }
  return { fl, fr };
}
function runChain(chain, x){
  const out = Float64Array.from(x);
  for (const f of chain)
    for (let i = 0; i < out.length; i++) out[i] = f.process(out[i]);
  return out;
}

/* real corrective steps for the Hip-Hop reference and a plausible deviation */
els.genre.value = "hiphop";
const SHAPE = [-1.5, -0.5, 0, 0.5, 1, 1.5, 2, 1, 0.5, -1];
const STEPS = buildFixSteps({ shape: SHAPE, lufs: -16 });

/* strength-blend the fix onto the original at 100% slider (= 55% fix),
   exactly like finishFast pass 1 */
const K = fixCurve(100);

let failures = 0;
function check(name, ok, detail){
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? "  [" + detail + "]" : ""));
  if (!ok) failures++;
}

/* ================= T1: impulse responses of the fl/fr pairs are identical ================= */
{
  const Imp = new Float64Array(1024); Imp[0] = 1;
  const ch = makeChain(STEPS, SR);
  const hL = runChain(ch.fl, Imp), hR = runChain(ch.fr, Imp);
  let maxDiff = 0;
  for (let i = 0; i < Imp.length; i++){
    const d = Math.abs(hL[i] - hR[i]); if (d > maxDiff) maxDiff = d;
  }
  check("T1 impulse identity: fl(n) === fr(n) for all n", maxDiff === 0,
        "max|hL-hR|=" + maxDiff.toExponential(2) + ", steps=" + STEPS.length);
}

/* ================= T2: cross-spectrum phase is preserved through the fix ================= */
/* complex cross-spectrum: FFT both channels (page's own fft), accumulate A * conj(B) */
function crossSpectrum(A, B){
  const seg = 4096, hop = 2048, w = hann(seg);
  const Sre = new Float64Array(seg), Sim = new Float64Array(seg);
  const reA = new Float64Array(seg), imA = new Float64Array(seg);
  const reB = new Float64Array(seg), imB = new Float64Array(seg);
  for (let s0 = 0; s0 + seg <= A.length; s0 += hop){
    for (let i = 0; i < seg; i++){ reA[i] = A[s0+i]*w[i]; imA[i] = 0; reB[i] = B[s0+i]*w[i]; imB[i] = 0; }
    fft(reA, imA); fft(reB, imB);
    for (let i = 0; i < seg; i++){
      Sre[i] += reA[i]*reB[i] + imA[i]*imB[i];   // A * conj(B), real part
      Sim[i] += imA[i]*reB[i] - reA[i]*imB[i];   // A * conj(B), imag part
    }
  }
  return { Sre, Sim, seg };
}
{
  const { L, R } = makeSignal();
  const ch = makeChain(STEPS, SR);
  const fixL = runChain(ch.fl, L), fixR = runChain(ch.fr, R);
  const outL = new Float64Array(N), outR = new Float64Array(N);
  for (let i = 0; i < N; i++){
    outL[i] = (1 - K) * L[i] + K * fixL[i];
    outR[i] = (1 - K) * R[i] + K * fixR[i];
  }
  const so = crossSpectrum(L, R), sf = crossSpectrum(outL, outR);
  // chain transfer function from its impulse response (page's own fft)
  const Imp = new Float64Array(4096); Imp[0] = 1;
  const h = runChain(ch.fl, Imp);
  const hre = Float64Array.from(h), him = new Float64Array(4096);
  fft(hre, him);
  let maxEo = 0;
  for (let i = 1; i < so.seg/2; i++) maxEo = Math.max(maxEo, Math.hypot(so.Sre[i], so.Sim[i]));
  let maxPhaseDiff = 0, worstBin = -1, checked = 0;
  for (let i = 1; i < so.seg/2; i++){
    const eo = Math.hypot(so.Sre[i], so.Sim[i]);
    const ef = Math.hypot(sf.Sre[i], sf.Sim[i]);
    if (eo < maxEo * 1e-3 || ef < 1e-6) continue;   // only bins with meaningful correlated energy
    checked++;
    const po = Math.atan2(so.Sim[i], so.Sre[i]), pf = Math.atan2(sf.Sim[i], sf.Sre[i]);
    let dp = Math.abs(po - pf); if (dp > Math.PI) dp = 2*Math.PI - dp;
    if (dp > maxPhaseDiff){ maxPhaseDiff = dp; worstBin = i; }
  }
  check("T2 cross-spectrum phase preserved (" + checked + " bins with energy)", maxPhaseDiff < 1e-4,
        "max dphase=" + maxPhaseDiff.toExponential(2) + " rad @bin " + worstBin);
  // broadband correlation numbers (informational)
  const pearson = (a, b) => {
    let sa=0,sb=0,saa=0,sbb=0,sab=0;
    for (let i=0;i<a.length;i++){ sa+=a[i]; sb+=b[i]; saa+=a[i]*a[i]; sbb+=b[i]*b[i]; sab+=a[i]*b[i]; }
    const n=a.length, cov=sab/n-(sa/n)*(sb/n), va=saa/n-(sa/n)*(sa/n), vb=sbb/n-(sb/n)*(sb/n);
    return cov/Math.sqrt(va*vb);
  };
  console.log("      info: broadband correlation original=" + pearson(L,R).toFixed(4)
            + " fixed=" + pearson(outL,outR).toFixed(4)
            + "  (may shift slightly with EQ energy rebalancing; per-frequency phase is what matters)");
}

/* ================= T3: mono-sum commutation ================= */
{
  const { L, R } = makeSignal();
  const ch = makeChain(STEPS, SR);
  const fixL = runChain(ch.fl, L), fixR = runChain(ch.fr, R);
  const outL = new Float64Array(N), outR = new Float64Array(N);
  for (let i = 0; i < N; i++){
    outL[i] = (1 - K) * L[i] + K * fixL[i];
    outR[i] = (1 - K) * R[i] + K * fixR[i];
  }
  // filter the mono sum through a FRESH copy of the same chain (the biquads
  // above already carry filter state from processing L/R) - identical coefficients
  const chMono = makeChain(STEPS, SR);
  const mono = new Float64Array(N);
  for (let i = 0; i < N; i++) mono[i] = (L[i] + R[i]) / 2;
  const monoFixed = runChain(chMono.fl, mono);
  for (let i = 0; i < N; i++) mono[i] = (1 - K) * mono[i] + K * monoFixed[i];
  let maxDiff = 0;
  for (let i = 0; i < N; i++){
    const d = Math.abs((outL[i] + outR[i]) / 2 - mono[i]);
    if (d > maxDiff) maxDiff = d;
  }
  check("T3 mono commutation: fix(L+R) === fix(L)+fix(R)", maxDiff < 1e-8,
        "max diff=" + maxDiff.toExponential(2));
}

/* ================= T4: strength curve ================= */
{
  const c0 = fixCurve(0), c100 = fixCurve(100);
  let mono = true, prev = -1;
  for (let s = 0; s <= 100; s += 5){
    const v = fixCurve(s);
    if (v < prev - 1e-12) mono = false;
    prev = v;
  }
  check("T4 fixCurve: 0% = original", c0 === 0, "fixCurve(0)=" + c0);
  check("T4 fixCurve: 100% = 55% fix", Math.abs(c100 - 0.55) < 1e-12, "fixCurve(100)=" + c100);
  check("T4 fixCurve: monotonic rising", mono, "");
}

console.log(failures === 0 ? "\nALL CHECKS PASSED" : "\n" + failures + " CHECK(S) FAILED");
process.exit(failures === 0 ? 0 : 1);
