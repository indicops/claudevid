---
name: clone-style
description: Measure a creator's editing style from 1–4 reference reel links and save it as a reusable style sheet (pacing, captions, SFX, look). Use when the user says "clone this style", "/clone-style <links>", or "make my videos look like <reel>".
---

# Clone a reference style

Goal: learn *how* a reel is edited (rhythm, captions, colour, type, SFX) — never reuse its footage, music, logos or creator branding.

1. **Download + measure** (name = short slug for the style):
   `python3 src/clone_style.py <name> <url1> [url2 …]`
   If Instagram refuses, retry with `YTDLP_COOKIES_BROWSER=chrome` (uses the user's own Chrome login — ask first).
   Re-measure without downloading again: `python3 src/clone_style.py <name>`.
   Output: `assets/reference/<name>/analysis.json` and `sheet-N.png` contact sheets (12 frames each).
2. **Look at every contact sheet** (Read the PNGs). Note: background, palette, title font feel, caption style
   (word-by-word? boxed? none?), layout pattern, transitions, on-screen chrome (progress bars, labels, timecodes).
3. **Write `style_sheets/<name>.json`** like `style_sheets/tech-explainer.json`:
   - `measured`: copy the summary numbers.
   - `look`: plain-English description from step 2.
   - `style`: the closest pack in `src/styles/` (comic, gold, brick, flat, pixel, techui). If none fits, create a new pack
     (copy the nearest one) that captures the *generic* aesthetic — no copied logos, names or watermarks.
   - `captions.maxWords`: ≈ 3 for beats < 2 s, 4 for 2–4 s, 5–6 for slower edits.
   - `pacing.punchZoom`: 1.06–1.08 for fast/hype edits, 1.03 for calm ones; `punchDur` 0.18–0.3.
   - `sfx.volume`: higher (0.6) if the reference is SFX-heavy, lower (0.3–0.4) if subtle.
   - `loudness`: keep −14 unless the reference is clearly different.
4. **Use it**: in a video's script.json add `"styleSheet": "style_sheets/<name>.json"` (its `style` becomes the default),
   or copy its values into the root `style_sheet.json` to make it the channel default — only if the user asks.
5. Preview with `PREVIEW=auto node src/render.mjs videos/<slug>` and show the user before a full render.
