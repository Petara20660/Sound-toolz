# Mix Tools — HTML edition

Two standalone, single-file web tools (no build step, no dependencies, no server).
Upload audio in the browser, everything is processed locally with the Web Audio API —
nothing is uploaded anywhere.

## Files

| File | Tool | What it does |
|---|---|---|
| `mixfixer.html` | **MixFixer** (diagnosis + auto-fix) | Analyzes a finished stereo mix and produces a plain-English report: spectral deviations vs. a genre reference curve (16 genres: Pop, Rock & Indie, Metal, EDM, Techno, Deep & Progressive House, Drum & Bass / Dubstep, Hip-Hop / Trap, R&B / Soul, Afrobeat, Latin / Reggaeton, Disco & Funk, Acoustic / Jazz, Country / Folk, Classical / Cinematic, Lo-fi / Chillhop), approximate integrated LUFS, peak, crest factor, short-term dynamics, stereo correlation over time (silence-aware windowed correlation chart with time axis, mono/phase zones, worst spot marked; silent sections are excluded so quiet fades/outros cannot trigger false phase alarms), plain-English stereo/phase findings and bass mono-compatibility. Findings are condensed for readability: band deviations merge into at most two cards (too hot / getting lost), cards are sorted by severity (problems first, confirmations last) and the too-hot / getting-lost band cards carry a one-click trim preset button that applies a sized correction to the A/B player's Bass or Treble trim (before fixing it is saved and applied with Apply Auto-Fix), and a Release target always adds exactly one target verdict card — e.g. Club confirms "carries good weight over a PA" at −8…−11 LUFS and warns when the master is quieter or hotter. **Apply Auto-Fix** renders a corrected version (2-pass corrective EQ built from the findings + loudness trim toward −14 LUFS with a soft limiter), A/B-able against the original in sync, with a before/after spectrum overlay and WAV export. High-frequency corrections are softened (presence ×0.85, air ×0.7) so the fix never reads as harsh, and you stay in control: and **Bass / Treble trim** sliders (±6 dB shelves) update the fixed version almost instantly (the full-strength corrective EQ is cached; trims re-render from the cache in one pass, and peak safety soft-limits only the peak samples so a boost keeps its emphasis instead of being scaled back down). The A/B panel's **Fix strength** slider (0–100%) scales the whole corrective chain at any time: the full-strength chain is rendered and cached once, any strength level is a per-sample blend between the original and the fix, and the loudness correction scales linearly with it — **0% plays exactly the untouched original, 100% lands on the −14 LUFS target**, and the reported LUFS below 100% is an estimate. All heavy DSP (full render, strength blends, trims, loudness measurement, spectrum refresh) is time-sliced into ~40 ms chunks, so the page, the sliders and playback stay responsive even on full-length tracks — the strength slider appears in the A/B panel after fixing. The A/B player shows a **waveform timeline**: the seek bar draws the song's waveform with a playhead, and you can click or drag anywhere in it to jump to that spot while the music keeps playing. A **Release target** selector (Any / Streaming / Club-DJ / Vinyl Safe) adds target-specific findings: streaming checks peak headroom for lossy encodes, club checks PA loudness (−8…−11 LUFS zone), vinyl safe checks sub energy below 40 Hz (rumble vs. cutting lathe), and bass-mono/crest wording adapts to the chosen target. |
| `genre-snapshot.html` | **Genre Snapshot** (A/B) | Renders the same mix through three instant mastering styles — **A Streaming Pop**, **B Club Loud**, **C Vinyl Safe** — and lets you A/B them while playing (position stays in sync when you switch). A **genre flavor** selector (16 genres, matching MixFixer's list) applies a per-genre EQ tilt to all three snapshots; changing it re-renders instantly. Each snapshot shows approximate LUFS and can be exported as WAV. |

## Embedding on your site

Both files are self-contained. Either upload them as-is and link/iframe them:

```html
<iframe src="/tools/mixfixer.html" style="width:100%;min-height:1100px;border:0" loading="lazy" title="MixFixer"></iframe>
<iframe src="/tools/genre-snapshot.html" style="width:100%;min-height:1000px;border:0" loading="lazy" title="Genre Snapshot"></iframe>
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
- Spectral reference comparison is heuristic — a guidance tool, not a mastering verdict.
- Long files (>5 min / >100 MB) may be slow on low-memory devices.
