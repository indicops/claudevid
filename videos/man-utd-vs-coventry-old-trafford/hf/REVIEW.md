# REVIEW — मैन यूनाइटेड vs कोवेंट्री (cinematic)

52.608 s, 1080×1920, 30 fps. Narration and facts are unchanged from script.json. The script has no media or overlays.

## Creative calls
- One medium: a floodlit matchday poster. The ground is a night pitch with mown stripes and the lines are chalk. United is red,
  Coventry is sky blue, and gold is kept for one hero number per frame. S3 uses a maroon ground for United's record and S4
  uses programme paper for Coventry's history. No crests, kits or faces.
- Each label lands on the word that names it (from timing.json word starts).
- Seven transition kinds, each with an on-screen cause:
  - horizontal whip (S1→S2)
  - the red half becomes the world (S2→S3)
  - colour flood to paper (S3→S4) and back to night (S4→S5)
  - iris from the ball on the top step (S5→S6)
  - blur swap on one stage, where the scoreboard carries over (S6→S7)
- The skill asks for under 45 s. The voice runs 52.6 s because the narration had to stay as written.

## Measured vs looked at
- Measured: `check` with `--safe-zone reels` and `--safe-zone shorts`. Both report 0 errors.
- Looked at:
  - a 1 s draft test render of the S2 clash, as decoded frames
  - the beat sheet and the seam strips for 5.74 s, 11.77 s and 37.85 s
  - targeted snapshots at 24.6, 26.3, 27.3, 45.2, 46.9 and 52.36 s
- Not checked: the sound was measured, not heard. The music bed is added downstream by hf-finish.

## Fixed in review
- P0 t=9.3 s · S2 · the clash flash showed its from-state (55% white wash) before the clash
  → `immediateRender: false` on the flash tween.
- P0 t=21–27 s · S4 · "1967" was clipped to "67" by the rule's draw mask, and "2001" was clipped to "20" when the end snapped down
  → both year labels moved out of the clipped bars. 2001 now sits above the rule and the red segment drops away from it.
- P1 Shorts top edge (~288 px): Poppins line boxes overhung it
  → every headline moved to y 312, and the punch-ins are anchored at y 312.
- P1 t=37.9 s · S5 · "100%" pushed past x 888 under the punch-in → the meter is narrower and the percentage ends at x 860.
- P1 S3 "इंग्लिश लीग खिताब" held under its read time → now lands with the counter on बीस (held 1.8 s).
- P1 S7 closing line held 1.37 s → the handle lands at 1.45 s and the ask at 1.6 s, so each holds at least 2.3 s.
- P1 S7 question-mark blink used repeated fromTo calls → replaced with one tween using repeat: 2.

## Weakest shot / next time
- S3 opens on a single word on a red-to-maroon ground for about 1.6 s before the cup outlines draw. With more time I would draw
  the cabinet from frame 0 of S3.
- Kept on purpose:
  - `container_overflow` on the punch-in cameras: decoration bleeds and the root clips it.
  - `timeline_track_too_dense` on captions: 34 groups in one host, as the captions guide asks.
  - `text_occluded` on S5's top label at 37.99 s: the S6 iris is covering it by design.
