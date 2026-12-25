# Mix Tools — HTML edition

Three standalone, single-file web tools (no build step, no dependencies, no server).
Upload audio in the browser, everything is processed locally with the Web Audio API —
nothing is uploaded anywhere.

## Files

| File | Tool | What it does |
|---|---|---|
| `mix-doctor.html` | **Mix Doctor** (diagnosis) | Analyzes a finished stereo mix and produces a plain-English report: spectral deviations vs. a genre reference curve (Pop / Rock / EDM / Hip-Hop / Acoustic), approximate integrated LUFS, peak, crest factor, short-term dynamics, stereo correlation and bass mono-compatibility. |
| `genre-snapshot.html` | **Genre Snapshot** (A/B) | Renders the same mix through three instant mastering styles — **A Streaming Pop**, **B Club Loud**, **C Vinyl Safe** — and lets you A/B them while playing (position stays in sync when you switch). Each snapshot shows approximate LUFS and can be exported as WAV. |
| `tiny-visualizer.html` | **tiny.visualizer** (generative 3D music video studio) | Audio-reactive 3D visuals rendered with Three.js + UnrealBloom: 8 seeded worlds (underwater biodomes, crystal cavern, deep space, space station, space city, quantum tunnel, desert city, cyberpunk city), `.mp3`/`.wav` drag-and-drop plus a built-in demo-synth, sub/bass/mid/treble analysis, keyword prompt styling, and WebM video export (16:9 / 9:16 / 1:1) via `MediaRecorder`. Three.js is bundled inline, so the file works fully offline — no CDN or network needed. The Cyberpunk City world uses nine real glTF models (embedded, meshopt-compressed; see `THIRD_PARTY_NOTICES.md` for sources and licenses), a beat-synced camera director with six shots (press **C** to cycle, **CAM: AUTO/FREE** button to toggle) and three districts — Neon Canyon, Night Market alley and Chronos Works — art-directed from owner-supplied concept art embedded as holograms and backdrop. |

## Embedding on your site

All three files are self-contained. Upload them as-is and link/iframe them:

```html
<iframe src="/tools/mix-doctor.html" style="width:100%;min-height:1100px;border:0" loading="lazy" title="Mix Doctor"></iframe>
<iframe src="/tools/genre-snapshot.html" style="width:100%;min-height:1000px;border:0" loading="lazy" title="Genre Snapshot"></iframe>
```

Works on any static host (GitHub Pages, Netlify, your own server).
The File API requires a user gesture/secure context: serve over **HTTPS** (or localhost).

## Tuning

- **Genre reference curves** live in `REFERENCE_CURVES` in `mix-doctor.html` (octave-band dB, relative shape). Adjust the numbers to taste — the findings text thresholds are in `buildFindings`.
- **Mastering style chains** live in `PROFILES` in `genre-snapshot.html`. Each step is data (`["lshelf", 90, 0.707, 1.0]` = low shelf 90 Hz +1 dB), so new styles can be added without touching DSP code.

## Path to a desktop app / plugin

The DSP in both files is deliberately kept in one self-contained block at the top of
each script (`makeBiquad`, `compress`, `softClip`, `bassMono`, `measureLoudness`) with
processing chains expressed as data. The intended upgrade path:

1. **Quick app:** wrap the same HTML in Tauri or Electron → Windows/macOS app with file-open and export.
2. **Native plugin:** port the same biquad/compressor/limiter blocks to C++/JUCE 1:1 (the math is already in the cookbook form JUCE expects); the `PROFILES` / `REFERENCE_CURVES` data files carry over unchanged.

## Known limitations (MVP)

- LUFS and peak values are approximations, not certified metering.
- The "limiter" is a safety soft-clip, not true-peak limiting.
- Spectral reference comparison is heuristic — a guidance tool, not a mastering verdict.
- Long files (>5 min / >100 MB) may be slow on low-memory devices.
