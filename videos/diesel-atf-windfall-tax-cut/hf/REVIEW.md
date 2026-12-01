# REVIEW — डीज़ल पर ₹6, ATF पर ₹5 टैक्स कम (cinematic)

Built from `script.json` unchanged (narration and facts as written). Voice: hf-prep (ElevenLabs), 59.9 s, 7 scenes, 161 words.

## Creative calls
- One storyline, no stops (user asked for end-to-end): hook number → "not at the pump" → it is an EXPORT tax → why (27 March 2026,
  West Asia crisis, barrier on the export road) → how the government earns (a slice of the exporters' profit per litre) →
  ₹8.5 → ₹11.5 → ₹14 and ₹14,000 per 1,000 litres → 1 December rates (₹8 / ₹7.5) and the fortnightly average → back to the pump.
- Medium: an export customs ledger in two inks — ruled paper #F2EDE2, petrol black-green ink #14302C, one diesel-orange focus per frame
  (#C2410C, 4.44:1 on paper; #F07A3A, 5.07:1 on the ink ground). The crisis scene is printed reversed (ink ground).
- Objects that explain: a fuel pump (opens and closes the film), a tanker with a customs tag, a boom barrier stopping drums
  of डीज़ल/ATF at the border, a profit bar whose slice drops off to "सरकार का हिस्सा", rate bars, a calendar page, 15 day cells under a
  jagged price line and its flat average. Price lines are marked "सांकेतिक" (illustrative: the script gives no price series).
- Old rates ₹14 → ₹8 (diesel) and ₹12.5 → ₹7.5 (ATF) come from the script's description block.
- Transitions, each with a cause: horizontal whip (S1→S2), colour flood to ink and back (S2→S3→S4), blur swap (S4→S5),
  vertical whip (S5→S6), iris from the "नई दर" tag onto the pump (S6→S7).

## Measured vs looked at
- Measured: `check --safe-zone reels` and `--safe-zone shorts`: ok, 0 errors (2 warnings kept, below). Contrast computed by hand (above).
- Looked at: 24 beat frames, the review sheet (14 frames), 7 seam strips, the phone sheet (360 px), a 1.0 s draft test render of the
  hardest moment (नहीं stamp → whip → tag drop, 5.8–6.8 s) decoded at 10 fps, a re-snapshot of every fix.
- Not checked: the sound was measured by placement only, not heard. No music bed — the HyperFrames music catalog needs a HeyGen sign-in,
  which is not allowed here; delivered with voice + 8 effect hits (thud ×4: नहीं, संकट, barrier, ₹14,000, असर नहीं; whoosh ×3: two whips, iris).

## Fixed in review
- P0 t=1.6s · S1 · "ATF ₹5" column rendered at the top-left corner over the frame edge (no positioning) → absolute at x 600, y 470.
- P0 t=52.3s · S6→S7 · iris did not clip: S7's pump drew over S6 with no paper (wrapper had no box) → iris wrapper is a full-frame layer.
- P0 t=26.2s · S4 · "महँगा ↑" turned into a dark block (background tween hit the label) → separate colour tweens for dot and label.
- P0 t=6.3s · S1→S2 · the tanker peeked in from the left during the whip → it starts at opacity 0.
- P1 t=7.6s · S2 · customs tag covered "बिक्री" → tag lands under the label; t=11.6s title touched the waves → ship and label up 40 px.
- P1 t=3.15s · S1 · ~0.2 s of empty paper between the hook and the pump → pump starts drawing under the hook's blur-out.
- P1 t=41.8s · S6 · whip landed on empty paper → calendar drops with the whip (0.12 s).
- P1 t=22.8s · S4 · "महँगा ↑" sat on the price line; t=26.2s profit label touched the axis → chart down 30 px, label under the line, bar group down 30 px.
- P1 t=36.6s · S5 · punch-in pushed the header past the top/left safe edge → punch only the ₹14 bar group.
- P2 t=44.4s · S6 · strike lines ran into the arrows → shortened to the old numbers.
- P2 t=16.6s · S3 · "निर्यात" past the Shorts right edge → right-aligned at x 880.

## Weakest shot / next time
- S5 opens on 1.2 s of label + baseline before the first bar (the voice says "पहले ये टैक्स" first); with more time, a ghost outline of
  the three bars would hold the space.
- S3→S4 flood back to paper leaves ~0.15 s of plain paper before the price label prints.

## Warnings kept on purpose
- `line_unread` on "= नई दर" (1.73 s): it is not the film's last line — the iris carries it into S7, whose sign-off holds 3.1 s.
- `timeline_track_too_dense` on captions: 42 groups in one host, as the captions guide asks.
