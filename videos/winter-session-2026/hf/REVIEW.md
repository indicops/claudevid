# REVIEW — संसद का शीतकालीन सत्र 2026 (cinematic)

Delivered via `node src/render.mjs videos/winter-session-2026` → `../out/final.mp4` (1080×1920, 30 fps, 50.3 s).

## Creative calls
- Narration and facts unchanged from script.json; voice is 49.5 s (over the 45 s target) — kept because the script is fixed.
  A 0.8 s silent tail holds the closing "कमेंट करें" bubble + @Indicopstube for ≥ 2 s.
- One medium: a winter gazette — night ground with frost for the hook and the close, cool paper in between, one amber focus.
- Every reveal lands on its spoken word: 7 slams on सात, 21→30 light on इक्कीस/तीस, 25–27 drop on क्रिसमस, the amber page on
  अनुपूरक, coins on अतिरिक्त, gavel strike on इसलिए, जल्द stamp on जारी, the 2026 sliver on छोटा, ?s rise on जवाब.
- Six transition kinds: frost-flake wipe (S1→S2), horizontal whip (S2→S3), match cut on the coins (S3→S4), blur swap (S4→S5),
  vertical whip (S5→S6), night flood (S6→S7).
- Past-session bars in S6 carry no numbers and are labelled "सांकेतिक" — the claim is the opposition's, attributed as "विपक्ष का दावा".
- No logos, emblems or people; the S1 building is a generic colonnade line drawing.

## Measured vs looked at
- `check --safe-zone reels` and `--safe-zone shorts`: ok, 0 errors. Remaining: `timeline_track_too_dense` on captions (one host, by design).
- Looked at: 14 QA beats, review beat sheet, 8 seam strips, phone sheet, a 1.0 s draft test render of 4.1–5.1 s (7 slam + cracks + shake +
  frost wipe start, 6 decoded frames), 5 re-shot frames after fixes.

## Fixed in review
- P0 t=21.5 s · S3→S4 · the gavel's strike block showed alone at the match cut → block hidden in CSS, draws in with the gavel at 22.6 s.
- P0 t=27.9 s · S4 · coins flowing out slid across "सत्र = मंज़ूरी" → label moved up to y 640, coins fade as they leave.
- P0 t=46.7 s · S7 · first night caption group was ink-on-night (1.15:1) → captions' dark range starts 45.5 s.
- P1 t=24 s · S4 · strike block merged with the gate's top bar → gavel + block raised 100 px, moved right.
- P1 t=20.6 s · S3 · dimmed amber page let ledger lines show through its text → page turns solid grey instead of fading.
- P1 t=13.9 s · S2 · "करीब 7 दिन काम" crossed the Shorts top edge on the punch-in → headers at y 326, punch origin 22 %.
- P1 t=19.1 s · S3 · "साल के बीच" held 0.67 s → prints on साल, leaves at 19.7 s (1.1 s).
- P1 lint · `gsap_repeated_fromto_without_baseline` on canvas proxies (fx, s1) → one proxy per tween + `immediateRender: false`.

## Weakest shot / next time
- S5 (the bill list) is the quietest: four grey rows and a stamp. With more time: rows that type in as real bill titles once the list is out.
- Sound was placed and checked by the tool, not listened to.
