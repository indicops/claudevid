# SPEC — मैन यूनाइटेड vs कोवेंट्री (cinematic)

GOAL:    The viewer leaves knowing one idea: Coventry are back in the top flight after 25 years and play Manchester United at Old Trafford today — with a 3-3 semi-final still unsettled.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps, vertical (Shorts / Reels).
TIME:    52.608 s x 30 = 1578 frames. Narrated: Devi's voice is the clock (assets/voice.wav, word starts in assets/timing.json).
         Music bed is added downstream by src/hf-finish.mjs (ducked under the voice).

LOOK (one medium: a floodlit matchday poster — night pitch, chalk lines, two club inks)
  ground:  night pitch #0B1F17 with mown stripes (#0D2419, 120 px bands, static). S3 maroon #2A0D10. S4 programme paper #EFE8DA.
  chalk:   #F4F1E8 — every word to read on dark ground, every structural line (pitch lines, rules, board frame).
  red:     #E0383E (United) / #C8282E panel; on maroon #FF4A4F. Never on body text.
  sky:     #6CC3F0 (Coventry) on dark; #1F7FB8 on paper (3.6:1).
  gold:    #F2C14E — ONE hero number or word per frame (25, 20, 3 cups, 3-3, स्कोर).
  type:    display = Poppins 800 Devanagari 72–96 px, line-height 1.15; numbers = League Gothic 200–560 px;
           labels = Poppins 600 40–48 px; captions 58 px Poppins 700 (chalk on dark, ink #10241A on paper).
  light:   floodlight beams are flat translucent wedges (linear fade, no bloom), only in S1 and S7.

SAFE:     every word inside x 120–888, y 288–1248; captions' bottom edge y 1240, so scene content stays above y ≈ 1060.
          Stadium, pylons, beams and pitch stripes may bleed.

OBJECTS
  stadium:   silhouette stand (y 1040–1260) with tier lines, two floodlight pylons (x 70, 1010) with 3x4 lamp grids.
  panels:    red half (x 0–540) and sky half (x 540–1080), y 620–1040, a chalk "VS" disc at the seam.
  shelf:     20 trophy outlines in 2 rows of 10 (60 x 72 px), filled red one by one; 3 large gold European cups (180 x 230).
  timeline:  chalk-ink rule 1967 → 2001 (x 150–870) with a bracket "34 साल टॉप लीग में", ticks 1967 / 1987 / 2001.
  stairs:    4 league steps (180 px wide, 95 px rise) labelled चौथी / तीसरी / दूसरी / प्रीमियर लीग; a chalk ball marker; a meter bar.
  board:     a scoreboard (x 120–888, y 560–900, chalk frame) with two rolling digit cells (200 x 240) and team names.

MOTION
  enter:   expo.out 0.5–0.8 s; stamps back.out(1.6) scale 1.35 → 1 in 0.32 s; words blur 6 px → 0 in 0.13 s.
  move:    power2.inOut 0.6 s (marker, camera); exits power3.in 0.2–0.3 s.
  words:   every label lands on the word that names it (timing.json); titles land and hold dead still.
  punch:   max one punch-in per scene (scale 1 → 1.06, 0.4 s power2.out).

SHOTS (abs seconds)
  S1 0.00–5.74   Hook. Frame 0: gold "25" + "साल बाद वापसी!" over a dark stadium. कोवेंट्री (1.50) tag prints sky; प्रीमियर लीग (2.13)
                 appends; वापसी (2.86) sky light floods the stands + punch-in; मैन यूनाइटेड (4.26) red beam + "vs मैन यूनाइटेड". → horizontal whip.
  S2 5.74–11.77  Headline whips in. पाँच (6.09) date stamp "5 दिसंबर 2026"; ओल्ड ट्रैफर्ड (7.09) word turns gold; मैनचेस्टर (8.30)
                 red panel slides from left; सामना (9.53) sky panel slams from right, flash + VS; कोवेंट्री (9.91) its label. → red panel becomes the world.
  S3 11.77–20.58 Red ground darkens to maroon. Headline per word; का (13.40) 20 empty trophy outlines draw; कामयाब (14.03) subline + punch;
                 बीस (16.69) cups fill one by one, counter 0→20; खिताब (17.32) label; तीन (18.56) shelf swaps out, 3 gold cups rise; यूरोपियन (18.94) label.
                 → colour flood to paper.
  S4 20.58–27.95 Paper. Headline; चौंतीस (21.12) rule draws 1967→2001, bracket "34 साल"; उन्नीस सौ सत्तासी (22.92) 1987 tick + cup + "1987";
                 एफ़ए (24.29) "FA कप चैंपियन"; दो हज़ार एक (25.96) 2001 tick; बाहर (26.86) rule end snaps down, stamp "2001: बाहर". → flood to dark.
  S5 27.95–38.15 Stairs. सत्रह (28.53) "2017"; चौथी (29.60) marker drops from step 3 to step 4, meter 50→25; छब्बीस (32.79) year rolls to
                 "अप्रैल 2026"; मैनेजर (34.01) "मैनेजर: फ्रैंक लैम्पार्ड"; प्रीमियर (36.18) marker rockets to the top step, meter → 100%, punch. → iris from marker.
  S6 37.85–48.63 Iris opens from the top step. Headline; चौबीस (39.41) "FA कप सेमीफ़ाइनल · 2024"; सेमीफ़ाइनल (40.74) board rises;
                 तीन-शून्य (42.96) 3-0 rolls in; तीन-तीन (44.51) Coventry digit rolls 1, 2, 3 with thuds; पेनल्टी (46.33) penalty spot + "पेनल्टी: यूनाइटेड 4-2". → blur swap.
  S7 48.63–52.61 Same board, "? – ?" blinking on beats; red and sky beams cross; handle @Indicopstube from 50.1 (2.5 s hold);
                 कमेंट (51.20) "अपना स्कोर कमेंट करें".

  CAPTIONS: src/hf-captions.mjs, 3–4 word groups, chalk on dark, ink on paper (S4), bottom edge y 1240.
  SOUND: voice 1.0; whooshes on moving cuts and the marker rocket; thuds under stamps, the clash, digit rolls. No synthesised tones.

BANNED: club crests, kits, faces or likeness of real people; glow/bloom/particles; glass cards; pill chips; "01 / 02" numbering;
        HUD corner brackets; three cards in a row; everything fading in at once; titles drifting after landing; emoji.

QA: frames 0 (hook), 3.2 (sky flood), 4.6 (red beam), 6.4 (date stamp), 9.8 (clash), 13.8 (outlines), 17.4 (20 filled), 19.3 (3 cups),
    24.6 (1987), 27.2 (बाहर), 30.0 (drop), 34.4 (Lampard), 36.8 (top step), 43.2 (3-0), 45.1 (3-3), 46.8 (penalty), 51.8 (end).
