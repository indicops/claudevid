# REVIEW — ओम बिरला: लोकसभा की कुर्सी (cinematic)

69.42 s, 1080×1920, 30 fps. Narration and facts are script.json verbatim (voice: hf-prep, ElevenLabs, 165 words).

## Creative calls
- Likeness: the script's `visual` lines ask for photos, footage and cut-outs of Om Birla. The channel rule (no likeness of real
  people) wins, so **the Speaker's chair** stands in for him, drawn in line, with his name set in type. There are no party
  colours or symbols; the "एक दल" wedge in S7 is a neutral grey.
- The map of Rajasthan became a pin-to-Parliament route, because a hand-drawn state outline would be inaccurate.
- One medium: an engraved civic chamber plan. Lok Sabha green ink on ivory, with gold for the one focus in each frame.
  Gold #A06A10 on paper measures 3.91:1; #E0B04A on the green ground measures 5.45:1.
- One device runs through the film: 543 seats in a horseshoe. S1 fills them as "पाँच सौ तैंतालीस" is spoken and turns them
  gold from the chair outward on "कुर्सी". S7 greys out one bloc on "एक दल", then turns the whole House gold on "पूरे सदन".
- Five kinds of transition, each with a cause: vertical whip (S1→S2), dive through the संसद building (S2→S3), colour flood
  to green for the vote and back (S3→S4), blur swap (S4→S5, and inside S6), horizontal whip (S5→S6), and an iris from the
  end of the 93% gauge (S6→S7).
- On-screen additions (all facts already in the script or its description): the names of the other two new laws
  (भारतीय नागरिक सुरक्षा संहिता, भारतीय साक्ष्य अधिनियम), and the old laws IPC · CrPC · Evidence Act.

## Measured vs looked at
- `check --safe-zone reels` and `--safe-zone shorts`: ok, 0 errors. The one remaining warning is `timeline_track_too_dense`
  on captions.html (42 groups in one captions host, by design).
- 1 s draft test of the hardest moment (41.4–42.4 s, the old law books tearing into 18 strips). It rendered in 6.2 s, and
  5 decoded frames looked clean.
- `snapshot --review`: 14 beat frames, 7 seams × 5 frames and the phone sheet, plus 13 QA beats from SPEC.md.
- Not checked: the sound was placed by timing, not listened to. There is no music bed (the music catalogue needs a HeyGen
  sign-in, which is not used here).

## Findings
- P0 t=7.6 s · S1 · "लोकसभा अध्यक्ष" touched the top of "ओम बिरला" → name moved to y 392 and the chamber settles lower
  (scale 0.74, y +92). Fixed and re-snapshotted.
- P0 (check) t=11.6 s · S2 · "राजस्थान" overlapped "कोटा" → labels re-spaced. Fixed.
- P0 (check) S5 · the headline was 916 px wide, past the right safe edge → 78 px. Fixed.
- P1 (check, Shorts) · headline glyph tops at y 283 → every headline moved to y ≥ 310, and the S3 headline cut to 80 px. Fixed.
- P1 S6 · the date and the "2" badge almost touched → chair and badge moved down 22–30 px. Fixed.
- P2 t=59–61.9 s · the last caption group ("ने तिरानवे प्रतिशत कामकाज किया।") wraps to two lines. It is readable and still
  sits clear of the gauge. Kept.
- P2 S5 · faint seams show between the old book's strips before the tear. Visible only at full size. Kept.
- P2 S7 end · gold seats plus the gold border on Subscribe makes two gold accents. Kept: the button text is green and the
  seats are the payoff.

## Weakest shot / next time
- S3's tally leaves the lower third of the green frame empty. Next time: a 543-seat bar under the score, showing 454 + 2 of 543.
