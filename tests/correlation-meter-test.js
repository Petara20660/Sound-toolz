/* Numerical test: the live correlation meter next to the Width slider.

   Runs the REAL page code (correlation, corrZone, drawCorrMeter) extracted
   from mixfixer.html, then verifies:

   T1  Mono signal          - L === R gives r = +1 (perfect mono-safe).
   T2  Anti-phase signal    - R === -L gives r = -1 (total cancellation).
   T3  Decorrelated noise   - two independent noise channels give r ~ 0.
   T4  Known blend          - R = s + n with s and n independent, equal power,
                                gives the theoretical r = 0.5 within tolerance.
   T5  Silence              - all-zero input returns null (no signal), and the
                                meter drawing accepts null without throwing.
   T6  Stride invariance    - sampled stride 7 equals full-rate r on a
                                realistic band-limited signal (within 0.01).
   T7  Zone mapping         - corrZone matches the chart's zone semantics.
   T8  Drawing smoke test   - drawCorrMeter renders a value and null without
                                throwing against the stubbed canvas.

   Usage:  node tests/correlation-meter-test.js [path-to-mixfixer.html]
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
    style: {}, dataset: {}, width: 150, height: 26, files: [],
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    addEventListener(){}, removeEventListener(){},
    getContext(){ return new Proxy({}, { get: (t, k) => (k === "canvas" ? this : () => {}) }); },
    getBoundingClientRect(){ return { left: 0, top: 0, width: 150, height: 26 }; },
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
for (const name of ["correlation", "corrZone", "drawCorrMeter"])
  if (typeof G[name] !== "function") { console.error("FAIL: page function missing:", name); process.exit(1); }
const { correlation, corrZone, drawCorrMeter } = G;

let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log("PASS  " + name + (detail ? "  (" + detail + ")" : "")); }
  else { failed++; console.log("FAIL  " + name + (detail ? "  (" + detail + ")" : "")); }
}

/* deterministic LCG noise (same pattern as the phase test) */
function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff * 2 - 1; };
}

/* ================= T1/T2: perfect correlation extremes ==================== */
{
  const n = 16384, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = Math.sin(2 * Math.PI * 440 * i / 44100); R[i] = L[i]; }
  const rMono = correlation(L, R, 0, n, 1);
  check("T1 mono signal -> r = +1", Math.abs(rMono - 1) < 1e-9, "r=" + rMono.toFixed(6));
  for (let i = 0; i < n; i++) R[i] = -L[i];
  const rAnti = correlation(L, R, 0, n, 1);
  check("T2 anti-phase signal -> r = -1", Math.abs(rAnti + 1) < 1e-9, "r=" + rAnti.toFixed(6));
}

/* ================= T3: decorrelated noise channels ========================= */
{
  const n = 262144, L = new Float32Array(n), R = new Float32Array(n);
  const rl = makeRng(12345), rr = makeRng(98765);
  for (let i = 0; i < n; i++) { L[i] = rl(); R[i] = rr(); }
  const r = correlation(L, R, 0, n, 1);
  check("T3 independent noise -> |r| < 0.05", Math.abs(r) < 0.05, "r=" + r.toFixed(4));
}

/* ================= T4: known blend, theoretical r = 0.5 ==================== */
{
  const n = 262144, L = new Float32Array(n), R = new Float32Array(n);
  const rs = makeRng(4242), r1 = makeRng(1111), r2 = makeRng(2222);
  for (let i = 0; i < n; i++) { const s = rs(); L[i] = s + r1(); R[i] = s + r2(); }
  const r = correlation(L, R, 0, n, 1);
  check("T4 signal + independent noise of equal power -> r ~ 0.5",
        Math.abs(r - 0.5) < 0.03, "r=" + r.toFixed(4));
}

/* ================= T5: silence -> null, meter survives null ================ */
{
  const n = 1000, L = new Float32Array(n), R = new Float32Array(n);
  const r = correlation(L, R, 0, n, 1);
  let threw = false;
  try { drawCorrMeter(null); drawCorrMeter(0.5); drawCorrMeter(-0.7); } catch (e) { threw = true; }
  check("T5 silence -> null and meter draws null/values without throwing",
        r === null && !threw);
}

/* ================= T6: stride invariance on realistic audio ================ */
{
  const n = 44100, L = new Float32Array(n), R = new Float32Array(n);
  const rn = makeRng(777);
  for (let i = 0; i < n; i++) {
    const t = i / 44100;
    L[i] = 0.4 * Math.sin(2 * Math.PI * 997 * t) + 0.2 * Math.sin(2 * Math.PI * 3000 * t) + 0.02 * rn();
    R[i] = 0.4 * Math.sin(2 * Math.PI * 997 * t) + 0.2 * Math.sin(2 * Math.PI * 3050 * t) + 0.02 * rn();
  }
  const rFull = correlation(L, R, 0, n, 1);
  const rS7 = correlation(L, R, 0, n, 7);
  check("T6 stride 7 matches full-rate r within 0.01",
        Math.abs(rFull - rS7) < 0.01, "full=" + rFull.toFixed(4) + " stride=" + rS7.toFixed(4));
}

/* ================= T7: zone mapping ======================================== */
{
  const ok = corrZone(1) === "ok" && corrZone(0) === "ok" && corrZone(0.3) === "ok";
  const warn = corrZone(-0.1) === "warn" && corrZone(-0.3) === "warn";
  const bad = corrZone(-0.31) === "bad" && corrZone(-1) === "bad";
  const silent = corrZone(null) === null && corrZone(NaN) === null;
  check("T7 corrZone: >=0 ok, -0.3..0 warn, < -0.3 bad, null/NaN null",
        ok && warn && bad && silent);
}

/* ================= T8: window clamping (meter reads near file edges) ======= */
{
  const n = 2000, L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = Math.sin(i / 50); R[i] = L[i]; }
  const a = correlation(L, R, 0, 5000, 1);    // len beyond the array
  const b = correlation(L, R, n - 100, 5000, 1); // i0 near the end
  check("T8 out-of-range window clamps safely (no NaN/crash)",
        a !== null && b !== null && Math.abs(a - 1) < 1e-6 && Math.abs(b - 1) < 1e-6,
        "a=" + a + " b=" + b);
}

console.log("\n" + (failed === 0 ? "ALL CHECKS PASSED" : failed + " CHECK(S) FAILED") +
            "  (" + passed + " passed, " + failed + " failed)");
process.exit(failed === 0 ? 0 : 1);
