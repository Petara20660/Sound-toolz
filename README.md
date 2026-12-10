# Mix Tools — HTML edition

Three standalone, single-file web tools (no build step, no dependencies, no server)
plus a unified landing page (`index.html`, **MixMender**).
Upload audio in the browser, everything is processed locally with the Web Audio API —
nothing is uploaded anywhere.

## Files

| File | Tool | What it does |
|---|---|---|
| `index.html` | **MixMender** (landing page) | Unified landing page for the tool family in the shared color scheme: hero, three tool cards linking to the tools, how-it-works, demo video (media/mixfixer-demo.mp4), FAQ. Links are relative (`mixfixer.html` etc.), so the whole repo can be dropped onto any static host as-is. |
| `mixfixer.html` | **MixFixer** (diagnosis + auto-fix) | Analyzes a finished stereo mix and produces a plain-English report: spectral deviations vs. a genre reference curve (16 genres: Pop, Rock & Indie, Metal, EDM, Techno, Deep & Progressive House, Drum & Bass / Dubstep, Hip-Hop / Trap, R&B / Soul, Afrobeat, Latin / Reggaeton, Disco & Funk, Acoustic / Jazz, Country / Folk, Classical / Cinematic, Lo-fi / Chillhop), approximate integrated LUFS, peak, crest factor, short-term dynamics, stereo correlation over time (silence-aware windowed correlation chart with time axis, mono/phase zones, worst spot marked; silent sections are excluded so quiet fades/outros cannot trigger false phase alarms), plain-English stereo/phase findings and bass mono-compatibility. Findings are condensed for readability: band deviations merge into at most two cards (too hot / getting lost), cards are sorted by severity (problems first, confirmations last) and the too-hot / getting-lost band cards carry a one-click trim preset button that applies a sized correction to the A/B player's Bass or Treble trim (before fixing it is saved and applied with Apply Auto-Fix), and a Release target always adds exactly one target verdict card — e.g. Club confirms "carries good weight over a PA" at −8…−11 LUFS and warns when the master is quieter or hotter. **Apply Auto-Fix** renders a corrected version (2-pass corrective EQ built from the findings + loudness trim toward −14 LUFS with a soft limiter), A/B-able against the original in sync, with a before/after spectrum overlay and WAV export. Corrections are deliberately gentle (80% of each band's deviation, capped ±5 dB; presence ×0.8, air ×0.6) so the fix never reads as harsh, and you stay in control: and **Bass / Treble trim** sliders (±6 dB shelves) update the fixed version almost instantly (the full-strength corrective EQ is cached; trims re-render from the cache in one pass, and peak safety soft-limits only the peak samples so a boost keeps its emphasis instead of being scaled back down). The A/B panel's **Fix strength** slider (0–100%) scales the whole corrective chain at any time: the full-strength chain is rendered and cached once, any strength level is a per-sample blend between the original and the fix, and the loudness correction scales linearly with it — **0% plays exactly the untouched original, 100% lands on the −14 LUFS target**, and the reported LUFS below 100% is an estimate. All heavy DSP (full render, strength blends, trims, loudness measurement, spectrum refresh) is time-sliced into ~40 ms chunks, so the page, the sliders and playback stay responsive even on full-length tracks — the strength slider appears in the A/B panel after fixing. The A/B player shows a **waveform timeline**: the seek bar draws the song's waveform with a playhead, and you can click or drag anywhere in it to jump to that spot while the music keeps playing. A **Release target** selector (Any / Streaming / Club-DJ / Vinyl Safe) adds target-specific findings: streaming checks peak headroom for lossy encodes, club checks PA loudness (−8…−11 LUFS zone), vinyl safe checks sub energy below 40 Hz (rumble vs. cutting lathe), and bass-mono/crest wording adapts to the chosen target. **Vinyl Safe also changes the fix chain itself**: Apply Auto-Fix adds a 30 Hz highpass (12 dB/oct) and bass-mono below 150 Hz to the rendered fix, and switching the target re-renders it (Fix strength 0 % still plays the sample-exact original); Club leaves the bass untouched. For Club-DJ and Vinyl Safe targets the chart also draws a dashed **target curve** (a release-target tilt on top of the genre reference) with its own legend entry. An **Equal loudness** checkbox in the A/B panel compensates the loudness difference between Original and Fixed during monitoring (level gain only — it never changes the exported WAV). Every tool also has a **Try a demo track** button that synthesizes a short demo song locally in the browser (no download, no upload), and files can be **dropped anywhere in the window**, not only on the drop card. |
| `ref-match.html` | **Ref Match** (reference matching) | Drop in your mix **and 1–3 commercial reference tracks** (averaged into one reference model; removable chips, oldest shifts out past 3) — the tool measures the tonal difference between them (10-band spectral shapes + LUFS for both, silence-aware edge trimming, mean-normalized shapes so overall level is factored out) and reports it in plain English: overall band-RMS difference, the up-to-three largest band deviations (>2 dB) and a loudness-mismatch hint. **Build Match** renders a single-pass corrective EQ (per-band delta = reference − mix, scaled 80 %, capped ±6 dB, high frequencies softened like MixFixer: presence ×0.85, air/top-air ×0.7; band 0 → low shelf 45 Hz, band 9 → high shelf 11 kHz, else peaking Q=1.2) and plays it A/B against your mix with a waveform seek bar (A/B switching keeps the position; click or drag anywhere to jump while the music keeps playing, the drag commits on release). A **⇄ A/B** button (and the **space bar**) flips Original↔Matched in one hit, and each switch pulses a highlight on the chart over the frequency bands the switch actually changes (biggest corrective-EQ moves + trims, scaled by match strength). **Match strength** (0–100 %) is a per-sample blend — **0 % is the sample-exact untouched original**, 100 % the full match — plus Bass/Treble trims (±6 dB shelves) and an optional **Also match loudness** checkbox that applies the measured mix↔reference level difference (clamped −12…+6 dB, off by default so tonal matching stays transparent and the A/B level stays honest). Matched version exports as WAV. A **Try a demo pair** button synthesizes a demo mix + reference locally in the browser, and files can be **dropped anywhere in the window** (the first drop fills the empty mix slot, the next one the reference slot). An **→ Apply to MixFixer** button sends the biggest bass/treble differences as trim settings via `localStorage` — MixFixer pre-fills its Bass/Treble trims on next load in the same browser. | 
| `genre-snapshot.html` | **Genre Snapshot** (A/B) | Renders the same mix through three instant mastering styles — **A Streaming Pop**, **B Club Loud**, **C Vinyl Safe** — and lets you A/B them while playing (position stays in sync when you switch). A **genre flavor** selector (16 genres, matching MixFixer's list) applies a per-genre EQ tilt to all three snapshots; changing it re-renders instantly. Each snapshot card has its own **Strength** slider (0–100 %): the slider is a per-sample blend between the untouched original and the full-strength snapshot, so you can hear the same profile at two strengths without re-uploading or re-rendering — **0 % plays the sample-exact original**, the LUFS label updates as you drag, and downloads export the strength you hear. Each snapshot also shows approximate LUFS and can be exported as WAV. A **Try a demo track** button synthesizes a short demo song locally in the browser, and files can be **dropped anywhere in the window**. |

## Embedding on your site

Both files are self-contained. Either upload them as-is and link/iframe them:

```html
<iframe src="/tools/mixfixer.html" style="width:100%;min-height:1100px;border:0" loading="lazy" title="MixFixer"></iframe>
<iframe src="/tools/genre-snapshot.html" style="width:100%;min-height:1000px;border:0" loading="lazy" title="Genre Snapshot"></iframe>
<iframe src="/tools/ref-match.html" style="width:100%;min-height:1150px;border:0" loading="lazy" title="Ref Match"></iframe>
```

Works on any static host (GitHub Pages, Netlify, your own server).
The File API requires a user gesture/secure context: serve over **HTTPS** (or localhost).

## Tuning

- **Genre reference curves** live in `REFERENCE_CURVES` in `mixfixer.html` (octave-band dB, relative shape). Adjust the numbers to taste — the findings text thresholds are in `buildFindings`.
- **Mastering style chains** live in `PROFILES` in `genre-snapshot.html`. Each step is data (`["lshelf", 90, 0.707, 1.0]` = low shelf 90 Hz +1 dB), so new styles can be added without touching DSP code.

## Path to a desktop app / plugin

The DSP in both files is deliberately kept in one self-contained block at the top of
each script (`makeBiquad`, `compress`, `softClip`, `bassMono`, `measureLoudness`) with
processing chains expressed as data. The intended upgrade path:

1. **Quick app:** wrap the same HTML in Tauri or Electron → Windows/macOS app with file-open and export.
2. **Native plugin:** port the same biquad/compressor/limiter blocks to C++/JUCE 1:1 (the math is already in the cookbook form JUCE expects); the `PROFILES` / `REFERENCE_CURVES` data files carry over unchanged.

## Known limitations (MVP)

- LUFS and peak values are approximations, not certified metering.
- The limiter is a safety soft-clip, not true-peak limiting.
- Auto-Fix corrects the measured octave-band deviations conservatively (90 % of each deviation, capped at ±6 dB per band, boost capped at +6 dB) — it is a starting point, not a mastering engineer.
- Ref Match v1 is a single-pass tonal match (no iterative refinement) and matches tone only — it does not copy the reference's loudness, compression or width unless you tick 'Also match loudness' (level only). On very hot mixes the peak safety soft-limiter can slightly color the match.
- Spectral reference comparison is heuristic — a guidance tool, not a mastering verdict.
- Long files (>5 min / >100 MB) may be slow on low-memory devices.
