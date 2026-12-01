# SPEC — नारी शक्ति वंदन अधिनियम (cinematic)

GOAL:    The viewer leaves knowing one idea: after 27 years, one-third of seats in the Lok Sabha and assemblies are reserved for women — and when it starts.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps, vertical (Shorts / Reels).
TIME:    66.633 s x 30 = 1999 frames. Narrated: Devi's voice is the clock (assets/voice.wav, word starts in assets/timing.json). No music source → no bed (said in delivery note).

LOOK (one medium: a risograph civic poster, printed plate by plate)
  paper:   #EFE8DA flat, fibre noise 3.5% (seeded SVG turbulence, static), no gradients, no vignette.
  ink A:   #1D2160 indigo — every word to read, every structural line (rules, seat outlines, the building).
  ink B:   #F2387C fluorescent pink — ONE focus per frame (the number, the lit seats, the stamp). Never on body text.
  overprint: where B sits over A, multiply → violet; the B plate sits 3 px off register (x +3, y -2) — always.
  halftone: shading and transitions are pink/indigo dots on a 34 px grid, never gradients.
  type:    display = Poppins 800 Devanagari (assets/fonts), 112–150 px, tracking -1%, line-height 1.12.
           numbers = League Gothic (bundled), 520–760 px for hero numbers (fill 60–90% of safe width).
           body/labels = Poppins 600 Devanagari 44–54 px. Captions 58 px, Poppins 700.
  depth:   none — flat print. Paper lift on transitions: 0 → 18 px offset shadow (ink A at 18%) only while moving.

SAFE:     every word inside x 120–888, y 288–1248 (Reels/Shorts UI). Captions' bottom edge at y ≤ 1240.
          Decoration (halftone, rules, building lines) may bleed to the edges.

OBJECTS
  bill:      a printed A4 sheet (ink A outline 6 px, 5 text lines as bars, a seal circle) 380 x 520 px.
  year rail: a vertical rule with ticks; 1996 and 2010 as League Gothic labels; a closed gate (two bars + lock) at the bottom = Lok Sabha.
  building:  the new Parliament as a triangle plan (equilateral, 640 px side) with an inner hexagon and three wings, drawn in ink A line.
  tallies:   two horizontal bars on the ink-A rule: 454 (fills 96% of 720 px), 2 (a 3 px sliver).
  seats:     a 10 x 10 grid of seat dots (28 px, gap 34 px); lit seats = ink B fill + 3 px misregistration.
  steps:     three stations on a rule: जनगणना → परिसीमन → लागू, then a 15-year bracket.
  stamp:     a rounded-rect rubber stamp in ink B, 6 px border, rotated -8°, with grain.

MOTION
  enter:   expo.out 0.55–0.8 s (print plates land long-tailed); stamp: back.out(1.6) scale 1.35 → 1 in 0.32 s.
  move:    power2.inOut 0.6–0.9 s (the bill travelling, the camera).
  exit:    power3.in 0.25–0.35 s (40–50% of entrances).
  plates:  ink A plate first, ink B plate 0.12 s later with the 3 px register slip settling from 14 px.
  words:   on-screen labels land on the word that names them (timing.json); titles land and hold dead still.
  stagger: seats 0.012 s each (center-out); list items 0.06 s.
  punch:   one punch-in per scene max (scale 1 → 1.06, power2.out 0.4 s) on the scene's key word.

SHOTS (abs seconds)
  S1 0.00–8.99   Hook. Frame 0: "27" (ink B, 720 px) over "साल का इंतज़ार" (ink A). At ऐतिहासिक 3.15: 27 punches in. At नारी 6.06 the title "नारी शक्ति वंदन अधिनियम" prints in two lines, 27 slides up and shrinks to a tag.  → halftone wipe (pink) at 8.99.
  S2 8.99–19.48  The bill on the year rail: rail draws; bill drops in; at छियानवे (+2.72) "1996" tick lights; bill travels to "2010" at दस (+5.36), "राज्यसभा ✓" prints; at लोकसभा (+8.05) the gate draws; at अटक (+9.16) the bill hits the gate, shakes 3 times, stamp "अटका" lands. → whip (vertical) at 19.48.
  S3 19.48–25.31 New Parliament: date "19.09.2023" prints at once (hook), triangle plan draws (1.2 s), bill enters through the gate wing at पेश (+3.26), label "पहला बिल" at पहला (+4.32). → colour flood (ground to indigo) at 25.31.
  S4 25.31–34.77 Tallies on indigo ground (inks swap: paper-coloured ink A, pink B). At चार (+1.38) 454 counts up while its bar fills; at दो (+3.53) "2" lands as a sliver. At राज्यसभा (+5.72) second row prints; at सर्वसम्मति (+6.93) stamp "सर्वसम्मति" lands. → colour flood back to paper at 34.77.
  S5 34.77–49.02 Seats: grid prints (indigo outlines) at +0.3; chamber labels list in as named (लोकसभा +0.35, राज्य विधानसभाएँ +1.54, दिल्ली +3.43); at एक तिहाई (+4.8) 33 seats light pink center-out and "33%" lands. At अनुसूचित (+8.65) a 3 x 3 sub-block outlines; at तिहाई (+11.7) 3 of its 9 light. → blur swap at 49.02.
  S6 49.02–58.71 Steps: rule draws; जनगणना at +1.1, परिसीमन at +2.66, लागू at +3.75 (stamp). At पंद्रह (+5.05) a bracket draws over 15 years with "15 साल"; at आगे (+7.58) the bracket's end extends with a dashed arrow. → iris from the लागू stamp at 58.71.
  S7 58.71–66.63 "106" (ink B, League Gothic 760 px) stamps at संशोधन? No — at +0.4 (hook of the scene), "वाँ संविधान संशोधन" prints at संविधान (+2.11). At ऐसी (+4.77) 106 lifts away; "@Indicopstube" + "सब्सक्राइब करें" hold ≥ 2 s to the end.

  CAPTIONS: one captions host, 3–4 word groups from timing.json, ink A (ink-on-paper) / paper (on indigo, S4), active word full ink, others 35% (grey → ink per word), bottom edge y 1240, 58 px, open 0.05 s before first word, hard kill at end.
  SOUND: voice at 1.0; whoosh (2 alternating takes) on the 3 moving cuts; a paper "thud" under each stamp (3); nothing else. Peaks one frame after the picture. No synthesised tones.

BANNED: dark/navy void with floating elements; glow, bloom, neon, particles; purple/blue gradients, glass cards;
        serif display + italic accents; monospace caps labels; pill chips; "01 / 02" numbering; corner brackets, HUD readouts;
        three cards in a row; everything centred AND fading in at once; titles drifting after landing; logo in a corner;
        emoji; our template looks (comic sunburst, techui glow).

QA: frames 0 (hook: 27 + line fully printed), 3.3 (punch), 7.6 (title), 12 (1996), 18.3 (stamp अटका), 21 (building drawing), 27.3 (454 counting),
    32.4 (सर्वसम्मति stamp), 40.0 (33 seats lit), 47 (SC/ST sub-block), 53 (लागू stamp), 56 (bracket), 60 (106), 65.5 (end hold) —
    each: text inside safe zone, one pink focus, captions readable and not overlapping the hero.
