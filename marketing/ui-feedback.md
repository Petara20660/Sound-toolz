# Launch feedback log — UI & product improvement notes

Durable memory of real-user feedback from the launch threads. Each item is a
candidate for a future update; nothing here is a bug report against the current
build unless explicitly marked as one.

---

## 1. Equal loudness control is too hidden — make it more visible
- **Source:** r/SideProject launch thread, Dec 22 — the very first tester assumed
  the feature was missing entirely and suggested adding loudness matching.
- **Insight:** the feature exists (Equal loudness checkbox + amber "+X.X dB" tag)
  but users don't discover it before forming the opinion "there's no level matching".
- **Candidate fix (future update):**
  - Make the Equal loudness control more prominent in the A/B panel
    (e.g. visually grouped with the A/B buttons instead of trailing the row,
    or auto-highlight it the first time a user switches Original ↔ Fixed).
  - Consider ON-by-default, or a one-time tooltip: "Original and Fixed play at
    the same loudness — uncheck to hear the exact export level."
  - Wording: users say "loudness match", the UI says "Equal loudness" — align terms.
- **Status:** noted 2026-12-22, not scheduled.
