# REVIEW — नारी शक्ति वंदन अधिनियम (cinematic)

Delivered: `../out/final.mp4` — 1080×1920, 30 fps, 66.7 s, −14.3 LUFS integrated, −1.4 dBFS true peak. Rendered by HyperFrames 0.10.4 in 33 s.

## Creative calls
- Storyline reused from the comic version on purpose (same narration, cached voice) so the two can be compared shot for shot; the
  skill's "three storylines" step was skipped because the user asked for one video with no stops.
- One medium instead of a palette: a risograph civic poster — paper #EFE8DA with fibre grain, indigo ink for everything read,
  one pink accent per frame, the pink plate printed 3–6 px off register. No glow, gradients, pills, mono labels or emoji.
- Every reveal lands on the word that names it (timing.json word starts): years on छियानवे/दस, the gate on लोकसभा, the stamp on
  अटक/पहला/सर्वसम्मति/लागू, 33 seats on एक तिहाई, 15 on पंद्रह.
- Five transition kinds, each with a cause: halftone ink wipe (S1→S2), vertical whip (S2→S3), colour flood to indigo and back
  (S3→S4→S5), blur swap (S5→S6), iris from the लागू stamp (S6→S7).

## Measured vs looked at
- Measured: `check` (Reels + Shorts safe zones) ok — 0 errors, craft 0 findings over 534 samples, audio 0 findings;
  loudness/peak via ffmpeg ebur128; `hyperframes audio` places the steepest onset at 18.2 s (the अटका thud).
- Looked at: 15 beat frames, 9 seam strips, a 1.1 s test render of the halftone wipe, 12 decoded frames of the final file.
- Not checked: the sound was measured, not heard. No music bed — HyperFrames' music catalog needs a free HeyGen sign-in
  (`npx hyperframes auth login`); delivered with voice + 8 effect hits only.

## Fixed in review
- P0 t=35.1 s · S5 · 33% and the lit seats showed before "एक तिहाई" (later fromTo tweens rendered their from-state at build)
  → `immediateRender: false` on every repeat tween; lit-seat tween no longer sets scale.
- P0 t=7.8 s · S1 · "वंदन अधिनियम" wrapped and the rule cut through it → 104 px, nowrap, rule moved up.
- P1 t=18.4 s · S2 · अटका stamp covered "राज्यसभा ✓ पास" → stamp moved onto the bill.
- P1 t=25.3 s · S3→S4 · 0.3 s of empty paper before the flood → flood starts at 35% and lands in 0.22 s.
- P1 27 / 106 read indigo though pink is the focus → pink plate on top, indigo plate as the off-register edge.
- P2 contrast 2.95:1 → accent #E8306F (3.39:1 on paper).

## Weakest shot / next time
- S6 (49–58.7 s) is the quietest: three labels on a rail. With more time: a census sheet that turns into a constituency map
  before the लागू stamp.
- Kept on purpose: `outside_safe_zone` (top edge) on the 27 — League Gothic's line box is taller than its glyphs; the visible
  numeral sits below y 300. `timeline_track_too_dense` on captions (45 groups in one host, as the captions guide asks).
