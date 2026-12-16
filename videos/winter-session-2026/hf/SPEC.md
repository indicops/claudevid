# SPEC — संसद का शीतकालीन सत्र 2026 (cinematic)

GOAL:    The viewer leaves knowing one idea: the winter session runs 21–30 December but, with Christmas, only about
         seven sittings — and the main job is Parliament's approval of the supplementary demands for grants.
OUTPUT:  HyperFrames, 1080 x 1920, 30 fps, vertical (Shorts / Reels).
TIME:    50.3 s x 30 = 1509 frames (voice 49.497 s + 0.8 s silent hold so the closing bubble/handle stay ≥ 2 s). Narrated: Devi's voice is the clock (assets/voice.wav, word starts in assets/timing.json).
         Narration is 49.5 s (over the 45 s target) — kept unchanged on purpose: the script is fixed.

LOOK (one medium: a winter gazette — cold paper by day, frost at night)
  night:   #0E1E2C flat (S1 hook and S7 close only), frost crystals in ice #BFDCEF at 55%, cracks at 85%.
  paper:   #E9EEF0 cool paper, flat, no gradients, no vignette.
  ink:     #0F2A3F — every word to read, every structural line.
  accent:  ONE focus per frame. On paper #B45309 amber (4.3:1 on paper); on night #F0A04B gold.
  grey:    #A9B6BF for what is removed / not yet known (Christmas days, empty bill rows, past sessions).
  type:    display = Poppins 800 Devanagari (assets/fonts) 84–150 px, line-height 1.12.
           numbers = League Gothic (bundled), 620 px for the hook 7.
           labels = Poppins 600 38–48 px. Captions 58 px Poppins 700, bottom edge y 1240.
  depth:   none — flat print; stamps multiply over the page.

SAFE:     every word inside x 120–888, y 288–1248. Hero content stays above y 1060 (captions own 1090–1240).
          Decoration (frost, cracks, the dome lines, the flood) may bleed to the edges.

OBJECTS
  dome:     a generic circular colonnade (no real-building detail, no emblem), ice line art, 2 px.
  calendar: दिसंबर 2026, Monday-first, 1 Dec = Tuesday; 104 x 92 cells, 110 / 98 px pitch, grid top 500.
  ledger:   an open book (two 350 px pages) with ink text bars; the "अनुपूरक" page is solid amber.
  coins:    6 ellipses 220 x 56, pitch 30, centred x 540, base y 1040 — identical in S3 and S4 (match cut).
  gate:     5 ink bars in front of the coins + padlock; gavel on the right.
  scroll:   rod + unrolling sheet with 4 rows: number, grey placeholder bar, amber "?".
  bars:     4 grey bars (illustrative, labelled सांकेतिक, no numbers) + the 2026 amber bar that shrinks to a sliver.
  chamber:  3 concentric semicircle bench arcs (generic), question marks rise from them.

MOTION
  enter:   expo.out 0.5–0.8 s; stamps back.out(1.6) 1.35 → 1 in 0.32 s; the 7 slams power3.in 0.18 s then shakes.
  exit:    power3.in 0.25–0.3 s. Words land on the spoken word (timing.json). Titles hold dead still.
  punch:   one per scene max (scale 1 → 1.05, power2.out 0.4 s) on the key word.

SHOTS (abs seconds)
  S1 0.00–5.14   Night. Frame 0: "शीतकालीन सत्र 2026" + "सिर्फ़ 7 / बैठकें?" printed, dome lines, frost already at the edges and creeping.
                 At सिर्फ़ 3.79 headline leaves; at सात 4.06 the gold 7 slams, ice cracks radiate, frame shakes, "बैठकें" under it.
                 → frost wipe (paper-coloured flakes close in from the edges) at 5.14.
  S2 5.14–14.60  Calendar. Header "21 से / 30 / दिसंबर" word by word (5.57/6.24/6.63); 21→30 light amber in sequence.
                 At क्रिसमस 8.96 25–27 grey out and drop away, label "क्रिसमस की छुट्टियाँ". At कामकाज 10.72 the 7 boxes pulse.
                 At सात 12.77 header becomes "करीब 7 दिन" + punch. → horizontal whip at 14.6.
  S3 14.60–21.51 Ledger opens; "सबसे ज़रूरी:" at 15.32; amber page "अनुपूरक अनुदान माँगें" slides in at 16.57; year rail
                 अप्रैल→मार्च with the mid-year dot at बीच 19.06; coins stack at अतिरिक्त 19.85; "पैसा" + punch at 20.34. → match cut on coins.
  S4 21.51–30.45 Gate bars drop in front of the coins; "संसद की" / "मंज़ूरी ज़रूरी" (22.14); gavel raised at बिना 22.7; coins rattle
                 at खर्च नहीं 25.19; at इसलिए 26.96 gavel strikes, lock pops, bars lift, coins flow out; "सत्र = मंज़ूरी" at 27.69;
                 punch at अहम 29.04. → blur swap at 30.45.
  S5 30.45–37.08 Scroll unrolls, title "बिलों की सूची", 4 rows of grey bars + "?"; stamp "जल्द" at जारी 32.17; the ?s bounce at
                 सूची आते 33.5 and pulse at कौन 35.17; punch at कानून 35.59. → vertical whip at 37.08.
  S6 37.08–45.61 "विपक्ष का दावा" / "सबसे छोटा सत्र"; past-session bars grow; 2026 bar shrinks to a sliver at छोटा 38.47.
                 Bars leave 41.4; "प्रश्नकाल" 41.63, "शून्यकाल" 42.54, bench arcs draw; ?s rise at जवाब 43.91.
                 → night floods up from the bottom at 45.61.
  S7 45.61–49.50 Night. The seven boxes (21 22 23 24 28 29 30) pop on सात; "सात दिन / काफ़ी हैं?" (46.91); at कमेंट 47.99
                 the boxes fold into a comment bubble "कमेंट करें" with @Indicopstube below, held to the end.

  CAPTIONS: src/hf-captions.mjs, ink on paper, paper on night (0–5.14, 45.61–end), bottom edge 1240.
  SOUND: voice 1.0; whoosh on the frost wipe, the two whips and the night flood; thud under the 7 slam, the gavel and the जल्द stamp.
         No music track in the project → the delivery step adds the composed bed, ducked under the voice.

BANNED: glow, bloom, neon, particles; gradients, glass cards; pill chips; "01 / 02" numbering; HUD readouts;
        logos, emblems, party symbols or likeness of real people; everything centred AND fading at once; titles drifting after landing; emoji.

QA: frames 0 (hook), 4.3 (7 + cracks), 6.4 (21–30 lit), 9.8 (Christmas gone), 13.2 (करीब 7 दिन), 17.2 (amber page), 20.6 (coins + पैसा),
    24.0 (gate + gavel), 27.9 (gate open), 32.6 (जल्द), 38.9 (sliver), 44.3 (?s rising), 46.2 (boxes), 48.8 (bubble + handle) —
    each: text inside safe zone, one accent focus, captions readable and not overlapping the hero.
