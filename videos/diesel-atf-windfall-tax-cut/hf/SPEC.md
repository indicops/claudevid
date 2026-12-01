# SPEC — डीज़ल पर ₹6, ATF पर ₹5 टैक्स कम (cinematic)

GOAL:    The viewer leaves knowing one idea: the cut is to the windfall tax on diesel/ATF EXPORTS, so the pump price at home does not change.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps, vertical (Shorts / Reels).
TIME:    59.9 s x 30 = 1797 frames. Narrated: Devi's voice is the clock (assets/voice.wav, word starts in assets/timing.json).
         No music source (catalog needs a HeyGen sign-in, not allowed) → voice + effect hits only.

LOOK (one medium: an export customs ledger, printed in two inks on ruled paper)
  paper:   #F2EDE2 flat; ledger rules every 64 px in ink at 6%, a margin rule at x 96 in ink at 14% (decoration, bleeds);
           fibre noise ~3% (seeded SVG turbulence, static). No gradients, no vignette.
  ink:     #14302C petrol black-green — every word to read, every outline (pump, ship, barrier, bars).
  accent:  #C2410C diesel orange on paper (4.44:1), #F07A3A on the ink ground (5.07:1) — ONE focus per frame
           (the number, the stamp, the tag, the lit bar). Never on body text.
  ground swap: S3 (the crisis) is printed reversed: ink ground, paper type.
  type:    display = Poppins 800 Devanagari (assets/fonts) 88–120 px, line-height 1.15.
           numbers = League Gothic (bundled) 300–560 px for hero numbers; ₹ is set in Poppins 800 at ~45% (League Gothic has no ₹).
           labels = Poppins 600 44–56 px. Captions 58 px Poppins 700 (src/hf-captions.mjs).
  depth:   none — flat print. Stamps are rounded rects, 8 px accent border, rotated −7°, multiply.

SAFE:     every word inside x 120–888, y 288–1248. Captions' bottom edge y 1240 (≈ 1090–1240 band) → scene content stays y 300–1060.
          Giant numbers: top ≥ 395 px.

OBJECTS
  pump:     fuel dispenser in ink line (body 180 x 420, display window, hose + nozzle, base), 300 x 500 svg.
  ship:     tanker in solid ink (hull trapezoid, deck tanks, bridge with paper windows, funnel), wave line, 520 x 220 svg.
  tag:      customs tag in accent: "टैक्स" on a rounded rect with an eyelet circle.
  barrier:  boom barrier: ink post + 640 px arm with accent/paper stripes, pivots from up (−78°) to down.
  barrels:  two ink-outline drums labelled डीज़ल and ATF.
  bars:     three rate bars on one baseline (₹8.5 / ₹11.5 / ₹14, heights ∝ value, 14 = 480 px).
  calendar: a tear-off page, ink header band "दिसंबर", League Gothic "1".
  strip:    15 day cells (51 px pitch) under a jagged price line and its flat dashed average.

MOTION
  enter:   expo.out / power4.out 0.5–0.8 s for objects; text blur 6→0 px with opacity in 0.15 s, no translate.
  stamp:   back.out(1.6), scale 1.35 → 1 in 0.32 s, rotation −7° fixed.
  move:    power2.inOut 0.6–0.8 s (tag travelling, date shrinking to a tag).
  exit:    power3.in 0.25–0.3 s; blur-swap out 8 px in 0.18 s.
  words:   every label lands on the word that names it (timing.json); titles land and hold dead still.
  punch:   max one per scene (scale 1 → 1.06, power2.out 0.4 s) on the key number.

SHOTS (abs seconds)
  S1 0.00–6.30   Hook. Frame 0 fully printed: "डीज़ल पर" / ₹6 (accent, 520 px) / "टैक्स कम!". At ATF 1.15 the "ATF ₹5" column prints right.
                 At पर क्या 3.11 numbers blur out, the pump draws, its window reads "सस्ता?". At नहीं 5.31 stamp "नहीं" on the pump.
                 → horizontal whip left at 6.05–6.30.
  S2 6.30–12.28  Two lanes. Tag "टैक्स" lands centre (6.52). Lane 1 at देश 6.82: pump + "देश में बिक्री"; at नहीं 8.29 a strike line
                 crosses it. Lane 2 at निर्यात 8.83: tanker sails in, "निर्यात"; tag travels onto the ship (9.0). At विंडफ़ॉल 10.64 the
                 title "विंडफ़ॉल टैक्स" prints per word. → colour flood to ink at 12.28.
  S3 12.28–21.55 Reversed ground. "27" (accent, 400 px) + "मार्च 2026" print at once. At पश्चिम 14.66 "पश्चिम एशिया" prints; at संकट
                 15.34 stamp "संकट". At 16.4 blur-swap to the border: dashed line, "भारत" | "निर्यात →"; at लगाया 17.64 the barrier drops
                 (thud). Barrels डीज़ल 18.76 and ATF 19.49 roll right, stop at the barrier; "देश में ही" prints at देश 19.92.
                 → colour flood back to paper at 21.55.
  S4 21.55–30.92 Worked money: a rising price line draws ("दुनिया में डीज़ल का दाम", सांकेतिक), accent dot at महँगा 22.45.
                 At मुनाफ़ा 25.01 the profit bar "निर्यातक कंपनियों का मुनाफ़ा" fills. At निर्यात लीटर 27.31 "हर निर्यात लीटर पर" prints;
                 at हिस्सा 29.34 the bar's right slice splits down into the accent box "सरकार का हिस्सा". → blur swap at 30.92.
  S5 30.92–41.54 Rate bars (label "डीज़ल निर्यात टैक्स · प्रति लीटर"): ₹8.5 grows at साढ़े आठ 32.16, ₹11.5 at 33.29, "16 नवंबर" 34.83,
                 ₹14 (accent, punch-in) at चौदह 35.70. At यानी 36.77 blur swap → "1,000 लीटर" (हज़ार 37.47), "× ₹14" (सरकार 38.51),
                 "= ₹14,000" (accent, thud) at चौदह 39.51. → vertical whip up at 41.29–41.54.
  S6 41.54–52.46 Calendar "1 दिसंबर" at एक 41.99, "से नई दरें". Row डीज़ल: ₹14 struck → ₹8 (accent) at आठ 44.01. Row ATF: ₹12.5 struck →
                 ₹7.5 at साढ़े सात 45.67 (focus moves). At दरें 47.18 blur swap → "हर 15 दिन" + 15 day cells filling at पंद्रह 47.73;
                 jagged "अंतरराष्ट्रीय कीमतें" line at 48.61; flat dashed accent "औसत" at 50.14; tag "नई दर" drops at तय 50.69.
                 → iris from the tag at 52.16.
  S7 52.16–59.90 The pump returns (callback to S1). "घरेलू डीज़ल पर टैक्स" + "कोई बदलाव नहीं" at नहीं बदला 53.65. Stamp "असर नहीं" at असर
                 55.71 (thud). At ऐसी 56.44 the pump lifts away; "@Indicopstube" + "सब्सक्राइब करें" (accent underline) hold ≥ 3 s to the end.

  CAPTIONS: one captions host (hf-captions.mjs), 3–4 word groups, ink on paper; paper on the ink ground (S3, --dark 12.2-21.6),
            active word full ink, others 35%, bottom edge y 1240.
  SOUND: voice at 1.0; whoosh on the two whips and the iris; a paper thud under the four stamps/landings (नहीं, संकट, barrier, ₹14,000)
         and असर नहीं. Peaks one frame after the picture. No synthesised tones.

BANNED: dark void with floating elements; glow, bloom, neon, particles; gradients, glass cards; serif display + italic accents;
        monospace caps labels; pill chips; "01 / 02" numbering; corner brackets, HUD readouts; three cards in a row;
        everything centred AND fading in at once; titles drifting after landing; logo in a corner; emoji; oil-company or party logos;
        flags; real people.

QA: frames 0 (hook fully printed), 1.5 (ATF ₹5), 5.5 (नहीं stamp), 9.6 (tag on ship), 11.6 (title), 13 (27 मार्च), 15.6 (संकट),
    20.3 (barrels at barrier), 23 (price line), 30 (सरकार का हिस्सा), 36.2 (₹14 bar), 40 (₹14,000), 44.4 (₹8), 46.2 (₹7.5),
    51 (average + tag), 56 (असर नहीं), 59 (end hold) — each: text inside safe zone, one accent focus, captions readable, no overlap with hero.
