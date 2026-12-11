# CLAUDE.md — How to work on this project

Three standalone single-file web tools plus the MixMender landing page (index.html). No build step, no dependencies, no server.

## Files

| File | Purpose |
|---|---|
| `index.html` | **MixMender** landing page: hero, 3 tool cards (relative links), how-it-works steps, demo video (media/mixmender-demo.mp4, unified ~47 s 3-tool walkthrough), FAQ; same CSS variables as the tools; open-beta banner + `early-access` email signup (Netlify Forms) |
| `robots.txt` / `sitemap.xml` / `privacy.html` / `terms.html` | Static-host plumbing: robots + sitemap point at https://mixmender.com; privacy/terms are English legal templates styled like index.html with amber `[...]` placeholders (co-op name, business ID, email, date, payment provider) to fill in before publishing |
| `mixfixer.html` | Mix diagnosis: spectral analysis vs. genre reference, loudness/dynamics metrics (incl. `subDb` sub-<40 Hz share), windowed stereo-correlation chart (`drawCorrChart`), plain-English findings that adapt to the **Release target** select (`vtarget`: any / streaming / club / vinyl) |
| `genre-snapshot.html` | Renders a mix through 3 mastering styles (A/B/C) with synced A/B playback and WAV export; `useBuffer(buf)` shared by file load and the synthesized demo track; `renderAll(L,R,sr,onDone)` renders the 3 profiles one per macrotask (guarded by `renderSeq`, UI updates between profiles) and calls `onDone` when all buffers exist; per-card **Strength** sliders (0–100 %) blend the untouched original (`origL/origR`) with the full-strength `versions[p]` per sample into `rendered[p]` (`applyStrength`, `strSeq`-guarded, 140 ms debounce, 262144-sample chunks) written back into `buffers[p]`; 0 % = sample-exact original, 100 % reuses `versions[p]` directly; playback restarts on the blended buffer, export uses `rendered[active]` |
| `ref-match.html` | **Ref Match**: drop your mix + 1–3 reference tracks (`refs[]` averaged into one `refShape`/`refLufs` model via `rebuildRefModel`, `refGen`-guarded, removable chips via `removeRef`/`renderRefChips`) → measures the tonal difference (10-band shapes for both, LUFS, `loudGainDb` = clamp(refLufs − mixLufs, −12, +6)), plain-English findings, then **Build Match** renders a single-pass corrective EQ (per-band delta = ref − mix, ×0.8, capped ±6 dB, HF softened; `buildMatchSteps` → `renderMatch` per-step setTimeout chain, cached in matchL/matchR with originals in matchOrigL/matchOrigR) and A/B playback with waveform seek |
| `README.md` | Embedding instructions and roadmap |

## Internal structure of each HTML file (in order)

1. `<style>` — the entire look: colors as CSS variables in `:root` (`--bg`, `--accent`, `--warn`, `--bad`...), layout, components. **UI changes go here (and in the HTML body).**
2. HTML body — drop zone, controls, results containers.
3. `<script>` part 1 — **Portable DSP module** (`makeBiquad`, `fft`, `compress`, `softClip`, `bassMono`, `measureLoudness`). Do not restructure this when doing UI work; it is meant to port 1:1 to C++/JUCE later.
4. `<script>` part 2 — data + UI logic:
   - `mixfixer.html`: `analyze` is fully time-sliced (async `computeBandShape` + `measureLoudnessAsync` + `finishTail`), guarded by `analyzeGen` so a file dropped mid-analysis cannot post stale results; the bass-mono check accumulates sums in one sampled loop with no Float64Array allocations; `BANDS`, `REFERENCE_CURVES` (genre reference data), analysis pipeline, `buildFindings` (the plain-English report; band deviations merged into at most two cards, severity-sorted bad→warn→ok; reads the `vtarget` select and always adds exactly one target verdict card — streaming/club/vinyl confirm when a check passes, warn when it does not; the too-hot / getting-lost band cards carry preset trim buttons (sub/low-bass → bass shelf, highs/air → treble shelf, sized at 45% of the region's average deviation, clamped to 4.5 dB (bass) / 3.5 dB (treble), treble softened further (×0.8) via `trimAct` — one extreme band can no longer drive a shelf to a harsh tilt; a click sets the trim slider, applies it instantly when a fix exists, or prompts to Apply Auto-Fix first)), `drawChart` (draws a dashed amber `TILT` target curve for club/vinyl release targets and toggles `#legendTarget`), `drawCorrChart`, `vinylSteps()` (Vinyl Safe target bakes real processing into the fix: 2× highpass 30 Hz + a `bassmono` step — mid/side with the side signal highpassed below 150 Hz — applied as a third pass in `renderFixVersion`/`nextPass`, tracked by the `eqVinyl` flag; switching the target to/from vinyl re-renders the fix; `renderFix`/`runSteps` understand `highpass` and `bassmono` kinds); `buildFixSteps` (optional intensity arg; corrections = 80% of deviation capped ±5 dB, HF bands scaled softer — presence ×0.8, air/top-air ×0.6), `renderFixVersion` (renders the full-strength 2-pass chain ONCE, time-sliced via `chunkedRun` so no slice blocks the main thread more than ~40 ms, and caches it in eqL/eqR with the original channels in eqOrigL/eqOrigR; any Fix strength is a per-sample blend of the two in `finishFast` — itself fully chunked, so strength and trim sliders never re-render the EQ chain and never freeze the page; strength scales the loudness correction linearly (`g = intensity × eqGainFull`, cached at full render), so **0% = exactly the untouched original and 100% = the −14 LUFS target**, with no per-update loudness measurement (the fixstat LUFS below 100% is an energy-domain estimate; dead chains clear their busy flags via `kill` callbacks in `chunkedRun`/`measureLoudnessAsync`); updates are coalesced with `fastBusy`/`pendingFast`/`pumpFast`, and the strength slider exists only in the post-fix A/B panel; `finishFast` runs a **fused 3-pass pipeline** (pass 1 pointwise: blend + loudness gain + inline soft-limit, pass 2: both trims as one fused IIR pass with inline peak tracking, pass 3 only when peak > 0.98) so a strength/trim update is ~3 buffer passes instead of ~6, `chunkedRun` yields via `MessageChannel` (no setTimeout 4 ms clamp), the 0%-strength/no-trim case is a copy with no render, and the background spectrum refresh is debounced 600 ms and skipped while sliders are still moving), `buildWaveform` + `updateSeekUI` (A/B waveform timeline in the seek bar with pointer drag-seek that keeps playback running); `cmpGain` node + `updateCmpGain()` implement the **Equal loudness** A/B checkbox (monitoring-only level compensation, `clamp(lastMetrics.lufs − FIX.lufs, −24, +24)` dB); `synthDemo(ac, bassDb, airDb)` synthesizes the local demo track; window-level `dragover`/`drop` listeners load files dropped anywhere (skipped when the event was already handled by the drop card, `e.defaultPrevented`)
   - `genre-snapshot.html`: `PROFILES` (processing chains as data) + `GENRE_TILTS` (per-genre EQ tilts as data, prepended to every profile), render pipeline, player logic
   - `ref-match.html`: `analyzeAll` (`computeBandShape` on both tracks + both loudness passes via `measureLoudnessAsync`, all callbacks gen-guarded), `buildFindings` (band-RMS difference + top band deltas >2 dB + loudness hint), `buildMatchSteps` (band 0 → lshelf 45 Hz, band 9 → hshelf 11 kHz, else peaking Q 1.2; i≥8 ×0.7, i=7 ×0.85), `renderMatchVersion`/`finishFast` (same coalescing flags `fastBusy`/`pendingFast`/`pumpFast` and generation counter `renderGen` as mixfixer; **Match strength is a per-sample blend — 0% = sample-exact original, 100% = full match**; 'Also match loudness' checkbox applies the fixed `loudGainDb`; trims bass 100 Hz / treble 8 kHz shelves with soft-limit-only-peaks safety, identical to mixfixer; same fused `finishFast` pipeline and `MessageChannel`-yielding `chunkedRun` as mixfixer so match-strength/trim updates stay near-instant on long tracks; trim shelves are linear so trim-filtered sources are cached (`trimCache*` + `buildCacheAfter`, built in the background after the first render — after that strength-only updates with trims active are a single pointwise pass, ~200 ms vs ~1.1 s on a 4-min track), `drawChart` (solid green = mix, dashed = reference, yellow = matched); `useBuffer(buf, which, name)` shared by file load and the synthesized demo pair (`synthDemo`); window-level drag & drop routes to the empty slot (`mixBuf ? "ref" : "mix"`); `selectAB` fires `pulseHl()` (an `#abSwap` ⇄ button and a window `keydown` Space handler both toggle Original↔Matched via `selectAB(1-activeAB)`; `changedBands()` scores buildMatchSteps gains + trims scaled by intensity and `drawChart` pulses translucent amber columns over the top ≤3 bands for ~1.6 s; `MATCHED.shape` is stored by the background spectrum refresh); `showComparison(gen)` shows results + `#sendrow` once mix and ref model are ready; **→ Apply to MixFixer** (`sendTrims`) computes `dev = refShape − mixShape`, bass = mean(dev[0..2]), treble = mean(dev[7..9])×0.8 (each skipped if |mean| < 1.5 dB), clamped ±4.5/±3.5, rounded to 0.5 dB, stored in `localStorage["mixmender.trims"]`; mixfixer.html reads that key at script end, pre-fills `bassTrim`/`trebleTrim` + labels, removes the key, and tells the user to hit Apply Auto-Fix

## Rules

- **One change at a time.** Small, verifiable edits beat rewrites.
- **Never touch the DSP module when doing UI/styling changes.** Keep edits scoped to `<style>`, the HTML body, or the clearly-named data objects.
- **Data, not code:** new mastering styles = a new entry in `PROFILES`; genre curves = entries in `REFERENCE_CURVES`. Steps are data tuples, e.g. `["lshelf", 90, 0.707, 1.0]` = low shelf 90 Hz, Q 0.707, +1 dB. Available step kinds: `hp`, `lshelf`, `hshelf`, `peak`, `bassmono`, `comp`, `clip`, `gain` (mixfixer has its own smaller set).
- Keep the "audio never leaves your browser" promise: no network calls, no CDNs, no external fonts or analytics. Single file must stay self-contained.
- Do not add frameworks, bundlers, or TypeScript. Vanilla JS only, ES2019-compatible syntax.
- Keep UI text in English (product language).

## Verifying changes

Extract the JS and syntax-check (no browser needed):

```bash
python3 - <<'EOF'
import re
html = open("mixfixer.html").read()          # or genre-snapshot.html
open("/tmp/check.js","w").write("\n".join(re.findall(r"<script>(.*?)</script>", html, re.S)))
EOF
node --check /tmp/check.js && echo OK
```

Manual test: open the file directly in a browser (double-click, file:// works), drop any stereo WAV/MP3, and confirm: analysis completes, chart draws, findings appear (mixfixer) / three snapshots render and A/B switching keeps position (genre-snapshot).

## Known MVP limitations (do not "fix" silently)

- LUFS and peak are approximations, not certified metering.
- The limiter is a safety soft-clip, not true-peak limiting.
- Reference comparison is heuristic guidance, not a mastering verdict.
