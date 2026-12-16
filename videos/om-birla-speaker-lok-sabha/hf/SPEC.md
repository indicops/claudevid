# SPEC — ओम बिरला: लोकसभा की कुर्सी (cinematic)

GOAL:    The viewer leaves knowing one idea: the Speaker's chair belongs to the whole House — and what the House did under
         Om Birla (new building, 454:2, 222 bills / 97%, three new criminal laws, re-elected, 93%).
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps, vertical (Shorts / Reels).
TIME:    69.42 s x 30 = 2083 frames. Narrated: the voice is the clock (assets/voice.wav, word starts in assets/timing.json).
         Narration and facts are script.json verbatim. No music source → no bed (voice + effect hits only).

LIKENESS: the script's `visual` lines ask for photos/footage/cut-outs of Om Birla; the channel rule (no likeness of real
         people) wins. The person is represented by THE CHAIR — the Speaker's high-backed chair, drawn in line — and his
         name in type. No party colours or symbols anywhere; the "एक दल" wedge in S7 is neutral grey.

LOOK (one medium: an engraved civic chamber plan — Lok Sabha green ink on ivory, gold leaf for the one focus)
  paper:   #F2ECDF flat, fine fibre noise (seeded SVG turbulence, static, multiply 30%). No gradients, no vignette.
  ink:     #0E4536 Lok Sabha green — every word to read, every line, empty seats (as 3 px outlines at 35%).
  gold:    ONE focus per frame. On paper #A06A10 (3.91:1 measured); on green ground #E0B04A (5.45:1). Never body text.
  green ground (S3 tally only): ink becomes paper #F2ECDF, gold becomes #E0B04A. green/paper = 9.28:1.
  type:    display = Poppins 800 Devanagari (assets/fonts) 96–132 px, line-height 1.15.
           numbers = League Gothic (bundled) 300–560 px hero; dates 150–190 px.
           labels = Poppins 600 Devanagari 44–52 px. Captions 58 px Poppins 700 (hf-captions.mjs).
  line:    6 px green strokes, round caps; drawn on with stroke-dashoffset.
  depth:   flat. No shadows except the stamp's 0 → 0 settle.

SAFE:     every word inside x 120–888, y 288–1248 (text column = left 120, width 768, centre x 504).
          Scene content stays above y 1130 so captions (bottom edge 1240) never overlap it.
          Decoration (seat field, route line, flood) may bleed.

OBJECTS
  chamber: the Lok Sabha horseshoe as 543 seat dots (r 7 px) on 9 concentric arcs (radius 150–470 px, 200° sweep,
           opening upward toward the chair), centre (504, 700). Seats fill gold centre-out. Built once by script into an SVG.
  chair:   the Speaker's chair in line: tall arched back 150 x 220 px, a plain circle medallion (no emblem), seat and arms.
  route:   a pin (कोटा) bottom-left → a dotted curve → a small domed building (संसद) top-right.
  building: the new Parliament as a triangle plan (side 560 px) with inner hexagon, drawn in line.
  bill:    an A4 sheet 200 x 270 px, five text bars, gold seal.
  tally:   454 vs 2 as two bars on a rule (454 fills 96% of 720 px, 2 is a 3 px sliver).
  gauge:   a 768 x 56 px track, gold fill to 97% / 93%, number above.
  books:   lying-flat volumes 620 x 100 px; old = sepia (#B9A57E fill, broken edges); new = green with gold title.
  stamp:   rounded-rect gold border 8 px, rotated -6°, Poppins 800.

MOTION
  enter:   expo.out 0.55–0.8 s; type lands blur 8 → 0 in 0.15–0.2 s (no slide); stamps back.out(1.6) scale 1.35 → 1 in 0.3 s.
  move:    power2.inOut 0.6–0.9 s (camera on the chamber, the route).
  exit:    power3.in 0.25–0.35 s.
  words:   every label lands on the word that names it (timing.json); titles hold dead still once landed.
  stagger: seats 0.0018 s each centre-out (543 seats in ~1 s); list items 0.06 s; date digits 0.07 s.
  punch:   one punch-in per scene max (scale 1 → 1.06, power2.out 0.4 s).
  repeat tweens: every later fromTo on an element has immediateRender:false; hidden start states live in CSS.

SHOTS (scene-local seconds, from timing.json)
  S1 0.00–8.11  Hook. Frame 0: headline "सदन की आवाज़" (आवाज़ gold), "543" League Gothic 360 px, "सांसद" label, chamber
                seats as outlines. 0.0–1.1 seats fill green as "पाँच सौ तैंतालीस" is spoken. At कुर्सी 3.87: 543 blurs out,
                the chair draws at the chamber's centre, seats turn gold centre-out (all seats "with" the chair).
                At लोकसभा 5.36 "लोकसभा अध्यक्ष" prints; at ओम 6.79 "ओम बिरला" per letter (punch-in). → whip up at 8.11.
  S2 8.11–16.23 Route. Enters blurred from below. "राजस्थान" label 0.0, कोटा pin drops 0.82, the dotted route draws to
                संसद (1.38–2.6). At उन्नीस 3.19 the date 19.06.2019 prints digit by digit to 4.47. At पहली 4.99 stamp
                "पहली बार"; at लोकसभा 5.68 "लोकसभा अध्यक्ष चुने गए". → zoom through the संसद dome at 16.23.
  S3 16.23–28.33 New building. Lands slightly large and settles. Triangle plan draws 0.2–1.6; "नया संसद भवन" at नया 1.96.
                At पहला 4.30 the bill slides into the plan, "पहला बिल" label; at नारी 5.45 "नारी शक्ति वंदन अधिनियम".
                At 7.55 the ground floods to green (0.4 s), the building lifts away; at चार 7.95 454 counts up while its bar
                fills; at दो 10.16 "2" slams as a sliver (thud). → colour flood back to paper at 28.33.
  S4 28.33–38.07 Productivity. "17वीं लोकसभा" at सत्रहवीं 0.0. At दो 1.50 222 counts up, lands बाईस 2.07, "बिल पास" 2.66.
                At कामकाज 3.62 the gauge fills to 97%, number lands on सत्तानवे 4.78. At पिछली 6.36 "पिछली 5 लोकसभाओं में";
                at सबसे 7.87 stamp "सबसे ज़्यादा" (thud). → blur swap at 38.07.
  S5 38.07–46.28 Laws. At अंग्रेज़ों 1.09 three old volumes (IPC · CrPC · Evidence Act) stack in sepia; at जगह 3.48 they
                break into torn strips and blow off left. At भारतीय 4.20 "भारतीय न्याय संहिता" lands as a green volume with gold
                title; at तीन 5.94 two more land under it (भारतीय नागरिक सुरक्षा संहिता, भारतीय साक्ष्य अधिनियम); "3 नए क़ानून"
                at नए 6.29. → whip left at 46.28.
  S6 46.28–61.96 Second term. Date 26.06.2024 prints 0.0–1.6; at दोबारा 2.82 the chair returns with a gold "2" badge,
                "दोबारा अध्यक्ष". At बलराम 5.46 blur swap to two name plates: "बलराम जाखड़" then, at दूसरे 8.10, "ओम बिरला"
                with stamp "दूसरे" (thud). At दो 9.66 blur swap to "बजट सत्र 2026"; gauge fills, 93% lands on तिरानवे 13.00.
                → iris from the gauge end onto S7 at 61.56–61.96.
  S7 61.96–69.42 Whole House. Chamber with chair; at एक दल 1.23 a neutral grey wedge of seats lights, then at नहीं 1.82 it
                fades; at पूरे 2.08 every seat turns gold centre-out, "पूरे सदन की कुर्सी". At लोकतंत्र 3.60 the chamber rises and
                shrinks; at सब्सक्राइब 5.70 "सब्सक्राइब करें" + "@Indicopstube" (from 4.45) hold to the end (≥ 2 s).

  CAPTIONS: hf-captions.mjs, 3–4 word groups, green ink, paper colour on the green ground (S3 23.75–28.33), bottom 1240.
  SOUND: voice 1.0; whoosh on the 4 moving cuts (S1→S2 whip, S2→S3 dive, S5→S6 whip, S6→S7 iris); paper thud under 4 stamps/slams
         (पहली बार, 2, सबसे ज़्यादा, दूसरे). Peaks a frame after the picture. No synthesised tones.

BANNED: photos/cut-outs of a real person, party colours or symbols, the national emblem; dark void with floating elements;
        glow, bloom, neon, particles; gradients, glass cards; pill chips; "01/02" numbering; HUD brackets; three cards in
        a row; everything centred and fading in at once; titles drifting after landing; emoji; logo in a corner.

QA frames (abs s): 0 (hook), 4.5 (chair + gold seats), 7.6 (name), 12.0 (route), 13.4 (date + stamp), 18.5 (building),
        22.0 (bill + title), 26.6 (454 : 2), 30.6 (222), 33.4 (97%), 36.9 (stamp), 41.0 (old books), 45.0 (new books),
        48.5 (26.06.2024), 50.0 (chair 2), 54.6 (names), 59.5 (93%), 61.8 (iris), 64.5 (whole house), 69.2 (end hold).
