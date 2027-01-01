# MixMender — full comment kit for launch week

How to use: these are skeletons, not scripts. Never paste one as-is — add a
personal sentence, use the commenter's name, adapt to their question. Facts in
brackets like [−1 dBTP] are verified product facts — keep them accurate, change
the wording around them.

---

## A. PRODUCT QUESTIONS

### A1 — "What does it actually do?"
> It measures your mix's energy across 10 frequency bands against a reference curve for the genre you pick, tells you the biggest deviations in plain English (e.g. "sub is +4.5 dB over the reference"), and renders a gentle corrective EQ + loudness trim toward −14 LUFS. You A/B the fixed version against your original in sync, fine-tune with trim sliders, and download a WAV when you're happy. The genre reference curves are heuristics and the UI says so — it's a sanity check, not magic.

### A2 — "Is my music uploaded anywhere?" / privacy concern
> No. MixMender is static files served by a CDN (Netlify). Analysis and rendering run entirely in your browser tab via the Web Audio API — I literally have no server that could receive audio. Don't trust me: open devtools → Network tab while using it, and you'll see nothing leaves. The whole tool is one HTML file, you can also download and run it offline from a file:// URL.

### A3 — "Does this replace mastering?" / "So this is auto-mastering?"
> No, and I never want it marketed that way. It's a pre-master: it gets demos, SoundCloud uploads and reference mixes into shape safely (−1 dBTP true-peak ceiling, TPDF-dithered export), but a commercial release should still get a real mastering pass by a human with real monitors in a real room.

### A4 — "What formats can I load / export?"
> Load: any stereo WAV or MP3 your browser can decode (that covers most things; the decode is done by the browser itself). Export: 16-bit (TPDF-dithered) or 24-bit PCM WAV at the source sample rate, with a −1 dBTP true-peak ceiling. No MP3 export — WAV keeps it lossless and every DAW/platform takes it.

### A5 — "Why is the fix so subtle at 100%?"
> On purpose. The correction applies 80% of each band's deviation, capped at ±5 dB, with presence/air bands scaled softer, and the overall strength is capped at 60% of the theoretical maximum. Beta testers consistently told me anything stronger read as harsh. 0% on the slider is the sample-exact untouched original — no hidden gain anywhere.

### A6 — "What is the correlation meter for?"
> Stereo width is the one fix control that quietly destroys mono compatibility — over-widened tracks turn to mud on club PAs, phone speakers and TikTok. The little gauge next to the width slider shows live correlation: green = mono-safe, amber = very wide, red = phase problems. While the fixed version plays, it meters a 2-second window that follows the playhead, like a DAW correlation meter.

### A7 — "What is 'Equal loudness'?"
> When you A/B, the quieter version usually sounds "worse" purely because of loudness bias. The checkbox applies a monitoring-only gain so Original and Fixed play at the same loudness — the amount shows as a +X.X dB tag next to it. It's monitoring only: the downloaded WAV never includes that boost. Uncheck it to hear the exact export level.

### A8 — "Can it fix my vocals / stem separation / de-noise?"
> Not yet — it works on finished stereo mixes (the bounce), which is where a corrective EQ has the most value anyway. Stems, de-noising and de-essing are a different (and much harder) problem; noted as future ideas.

### A9 — "Which genres are supported?"
> 16 reference curves: Pop, Rock & Indie, Metal, EDM, Techno, Deep & Progressive House, Drum & Bass / Dubstep, Hip-Hop / Trap, R&B / Soul, Afrobeat, Latin / Reggaeton, Disco & Funk, Acoustic / Jazz, Country / Folk, Classical / Cinematic, Lo-fi / Chillhop. Plus release-target presets (Any / Streaming / Club / Vinyl Safe) that change what gets checked.

### A10 — "Do I need an account? Is it really free?"
> No account, no email, no watermark, no limit. Free. (Eventually there'll be an optional paid desktop package with more advanced processing — but the browser tools stay free. That's the whole model: no subscriptions.)

---

## B. SKEPTICISM / CRITICISM (answer these calm and honest — this is where reputation is won)

### B1 — "This is snake oil / no automated tool can do this"
> Fair skepticism. That's why everything it does is transparent: it shows you the measured deviations (the chart), tells you exactly what it changed, and A/Bs in sync so you can judge with your own ears. It doesn't claim to master — it applies a conservative corrective EQ based on measured band energy vs a published-style reference curve, and 0% is literally your untouched file. If you disagree with its suggestion, you can dial it down or ignore it. Where it genuinely helps is the "my room monitors are lying to me" use case: a fresh, honest second opinion in 10 seconds.

### B2 — "The reference curves are made up"
> Correct, and the UI says so right on the page: they're heuristics built from published tonal-balance literature, not averages of chart hits. They're a starting point, not a target — the tool literally calls the reference "a heuristic tonal-balance target, not a mastering rule — trust your ears and monitors first." If you have better data for a genre, I'd genuinely love to talk.

### B3 — "You can't do real EQ matching on a stereo bounce"
> Right, and that's why it doesn't claim to. Ref Match compares long-term band energy of two mixes and suggests gentle shelf/peak moves — it can't and doesn't undo arrangement or mixing decisions. It gets you in the ballpark of a reference's tonal balance, which is useful for the "why does my track sound different from the one I'm inspired by" question.

### B4 — "Why would I trust a browser tool over my DAW?"
> You shouldn't — use it *with* your DAW. The browser tool has one thing your room doesn't: it measures without bias. Your monitors, room and ears are tuned to your mixing habits; the tool gives a second, consistent opinion on tonal balance and loudness in seconds. Then you decide in your DAW.

### B5 — "The LUFS numbers don't match my meter"
> Possible — mine is an energy-domain approximation tuned to within a fraction of a dB of typical integrated readings, but implementations differ (K-weighting details, gating). If you post the track + both readings I'll look into the gap. For streaming decisions trust your mastering engineer / your DAW's meter over mine; the loudness trim direction and magnitude is what the tool is for.

### B6 — "My track sounds fine, the tool said it wasn't"
> Then trust your ears — seriously, that's the design intent. The findings are "measured deviation vs a generic reference", not "wrong". Half the value is the correlation meter and the release-target checks (sub energy for vinyl, headroom for streaming), which catch the failure modes that don't show up on your monitors.

### B7 — Hostile drive-by ("this is useless / op is a bot")
> Don't argue. One calm sentence max, or nothing:
> "Fair enough — it's free and runs locally, so it costs you nothing to try it on a track you trust. If it's not useful, no harm done."

### B8 — "Another AI mastering service" (LANDR / eMastered / BandLab comparison)
> It's the opposite of those in two ways: (1) nothing is uploaded — it runs in your browser, your unreleased music never leaves your machine; (2) it's not an "AI master for $X/month" — it's a transparent pre-master checker with the fix rendered locally, capped conservatively, and you A/B every change. No subscription, no watermark.

### B9 — "How is this different from iZotope Ozone / Neutron?"
> Ozone is a full mastering suite you install; this is a 10-second pre-flight check that needs no install, no license machine and no upload. It won't do multiband dynamics, imaging or limiting like Ozone — it diagnoses tonal balance + loudness against a genre reference, renders a gentle corrective EQ, and hands you a clip-safe WAV. Different job, different budget (free).

### B10 — "Why does it say my track has problems when a professional mastered it?"
> A mastered track can still sit a couple dB off a genre reference — that's taste, not error. The tool reports deviations, not mistakes. Try loading two professionally mastered tracks of the same genre and you'll see they don't sit identically on the curve either. Use it as a comparison point, not a verdict.

---

## C. TECHNICAL QUESTIONS

### C1 — "How does the analysis work?"
> Long-term band RMS across 10 bands (sub → air) vs the genre reference, plus integrated LUFS (K-weighted, gated approximation), crest factor, short-term dynamics, and windowed stereo correlation with silence handling so fades/outros don't trigger false phase alarms. The fix chain is a 2-pass corrective EQ rendered offline, cached, and blended per-sample by the strength slider.

### C2 — "How is it fast enough in a browser?"
> Two tricks. Offline rendering runs time-sliced in ~40 ms chunks yielded via MessageChannel (avoids the 4 ms setTimeout clamp), with a generation counter so a dropped file can't post stale results. Live parameter tweaks never re-render: the fix chain is mirrored as native Web Audio nodes, so slider moves only change AudioParams on the audio thread — sample-instant, zero jank. Scratch buffers are pooled because the naive version allocated ~120 MB per slider settle and mobile browsers died.

### C3 — "What about the true-peak measurement?"
> 4× polyphase oversampling with a Blackman-windowed sinc (33 taps/phase), and it only oversamples regions around samples above 80% of the sample peak — the worst case is a couple of seconds on a 4-minute track, typically milliseconds. The ceiling is applied as a whole-file gain trim (never a pumping limiter), then TPDF dither on 16-bit exports.

### C4 — "Which browsers work?"
> Desktop Chrome/Edge/Firefox are the tested paths; Safari works but is the most fragile with heavy offline rendering. Mobile browsers can analyze, but long tracks may struggle — desktop recommended. Bug reports with browser + OS are gold.

### C5 — "Does it work offline?"
> Yes — download the site ZIP from GitHub and open the HTML files directly (file:// works, no build step, no server needed). That's a nice side effect of being one self-contained HTML file per tool.

### C6 — "Is it open source? Can I see the code?"
> The code is public on GitHub (link in the footer) — view-source is the honest privacy policy. It's not looking for contributors right now, but bug reports and reference-curve data are very welcome.

### C7 — "Will you add X feature?"
> Current roadmap shape: free browser tools keep the export-package basics; a desktop package later gets the heavier DSP (resonance tamer, 31-band internal curve, side/correlation repair, glue comp, look-ahead limiting, 96 kHz export). Free stays free, one-time purchases, never subscriptions. Feature requests in this thread go straight into my notes.

### C8 — "Sample rates / mono files?"
> It runs at the source sample rate and exports at the same rate; mono files are handled (correlation is trivially +1, the meter just shows you that). If something weird happens with an odd sample rate, tell me — those paths get the least real-world testing.

---

## D. BUSINESS / MAKER QUESTIONS

### D1 — "Who are you / why did you build this?"
> I'm a producer who kept sending half-finished mixes to friends for a "does this sound OK" sanity check, and got tired of web tools that either upload your unreleased music or want a subscription. So I built the checker I wanted: local, honest, free.

### D2 — "What's the business model / how is it free?"
> The browser tools are free and stay free. Later there'll be an optional paid desktop package for the heavier DSP — one-time purchase, no subscriptions ever. The free tools double as proof that the engine is legit.

### D3 — "Where's the catch? What data do you collect?"
> No catch: no signup, no analytics on audio usage (there's nothing to analyze — audio never leaves your machine), no cookies beyond what the static host requires. The privacy policy is short because the data collection is short.

### D4 — "Can I use the exported WAV commercially?"
> Yes — it's your mix, processed locally. No license, no watermark, no attribution needed.

---

## E. BUG REPORTS & HELP REQUESTS

### E1 — Generic bug report
> Thanks for the report! Which browser + OS, and roughly how long is the track? If you can open devtools (F12) → Console and paste any red error text here, that usually pins it down immediately.

### E2 — "The page froze during analysis"
> That shouldn't happen — the heavy DSP is time-sliced to keep the UI alive. Longest tracks + the oldest browser you can find is exactly the corner I haven't tested. Browser, OS, and track length would help a lot; if the console shows anything red, paste it.

### E3 — "The download button did nothing"
> Usually a browser blocking automatic downloads (Safari is aggressive about this). Check the download icon in your address bar / allow downloads for the site, and try again — the button shows a spinner while the file is prepared.

### E4 — "My file won't load / decodes wrong"
> What format and where is it from (DAW bounce, phone recording, streaming rip)? The browser's decoder handles WAV/MP3 natively; some exotic FLAC/AIFF builds fall through. If you can share the file format details (not the track itself!), I'll add support.

---

## F. POSITIVE COMMENTS (don't ignore these — one warm sentence each)

### F1 — "This is great / awesome tool"
> Thanks — really glad it's useful! If you hit anything weird on a real track, that feedback is worth more than any feature request.

### F2 — "Bookmarked / will use this"
> Appreciate it. If a track of yours ends up sounding better because of it, I'd love to hear the before/after story sometime.

### F3 — Someone shares a success story
> That's exactly the use case it was built for — thanks for reporting back, this genuinely makes my day.

---

## G. MODERATOR / RULES SITUATIONS

### G1 — Mod asks about self-promotion
> Understood — I read the sidebar before posting and tried to frame this as a project for feedback rather than an ad. The tool is free with no account and runs entirely client-side; I'm not selling anything in this thread. Happy to edit the post, move it to the weekly thread, or answer questions without links if you prefer.

### G2 — Post removed, asked to resubmit differently
> My mistake — I'll rework it to fit the rules. For clarity: it's free, no signup, and I'm the developer looking for feedback rather than customers.

### G3 — Someone accuses you of astroturfing (e.g. multiple posts)
> Yep, that's me posting in different communities this week — each post is adapted to that sub and I'm answering every comment. Happy to keep it to one community if this one prefers.

---

## H. SHOW HN SPECIFICS

### H1 — "Why a single HTML file? Use a framework/build step"
> Deliberate constraint, not an accident: one file per tool means no server, no supply chain, trivial offline use, and view-source as the privacy policy. The state of the art I care about is audio DSP, not the frontend stack — Web Audio nodes, MessageChannel time-slicing and pooled scratch buffers do the heavy lifting, and they're all vanilla APIs.

### H2 — "Server-side would be more powerful"
> It would, and the paid desktop package exists precisely for the DSP that doesn't fit a tab. But client-side was a hard requirement: people drop unreleased music, and "your audio never leaves your machine" is a feature you can verify with the Network tab, not a promise you have to take on faith.

### H3 — "How do you test audio DSP without a browser?"
> The tests extract the <script> from the HTML, eval it in Node with DOM stubs, and assert on the real page functions — 24 regression checks per push covering phase safety, correlation extremes, true-peak accuracy, dither activity and export level preservation. Run `node tests/…` in the repo; no browser needed.

### H4 — "LUFS implementation details?"
> It's a gated K-weighted integrated measurement approximated in the energy domain, time-sliced like the rest of the DSP, and used for the loudness trim (direction + magnitude). It matches typical reference meters within a fraction of a dB on the material I've tested, but I'm the first to say: for release paperwork, trust a certified meter.

---

## I. WHEN NOT TO REPLY

- Pure trolling with no question: skip it. One calm answer max (see B7), never two.
- "Just use [mega DAW plugin]": one short B4-style answer, then leave it.
- Threads that turn into arguments between other users: stay out.
- Any question about pricing/availability of the paid package: "not announced yet, the browser tools are the focus" — nothing more. No dates, no prices.
