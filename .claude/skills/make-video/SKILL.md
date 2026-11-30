---
name: make-video
description: Write a script for a short vertical video (YouTube Shorts / Instagram Reels) on a given topic and render it to MP4 with the local free pipeline. Use when the user says "make a video about X", "/make-video X", or asks for a batch of shorts.
---

# Make a short video

You are the scriptwriter for this channel. Everything is local and free: you write the script,
`src/render.mjs` turns it into a video (macOS voice + Chrome slides + ffmpeg).

## Steps

1. **Pick the slug**: lowercase-hyphenated English, e.g. `how-bill-becomes-law`. Folder: `videos/<slug>/`.
2. **Write `videos/<slug>/script.json`**, copying the shape of `videos/sample/script.json`:
   - `title` (≤ 90 chars, add `#shorts`), `thumbnailText` (≤ 6 words, may use `<b>…</b>` and `<br>`), `handle` (always "@Indicopstube"), `voice`, `rate`
   - `scenes`: 5–7 scenes. Each has `headline` (≤ 6 words, wrap the key word in `<b>`), `emoji` (one), `narration` (1–2 short spoken sentences)
   - Optional per scene: `bgQuery` (English stock-photo keywords; only used if `PEXELS_API_KEY` is set), `theme` (0–5)
   - `description` (2–3 lines, and always end with a line disclosing that AI tools were used), `tags`, `hashtags`
3. **Script rules**:
   - Scene 1 is a hook question or surprising fact, spoken in under 4 seconds. The last scene is a call to action.
   - Total narration ~110–150 words (≈ 40–55 s). Keep it under ~65 s (Shorts allow up to 3 min, but shorter retains better).
   - Write numbers as words in Hindi narration (the TTS reads digits poorly). Use simple, spoken language.
   - Facts must be accurate. If unsure, verify with web search first or leave the claim out. Never imitate a real person's voice or make up quotes.
   - Voice is always FEMALE. With `ELEVENLABS_API_KEY` in `.env`, ElevenLabs is used automatically (voice from `ELEVENLABS_VOICE_ID`; `node src/voices.mjs` lists female voices). Without it, the free fallback is `"voice": "Lekha"` (female Hindi). Never pick a male voice unless the user asks.
4. **Style** — animated styles (engine `src/anim.mjs`, packs in `src/styles/`). Pick one the user asks for, or vary them across a batch:
   | style | look | example | characters field |
   |---|---|---|---|
   | `comic` | comic-book panels, starbursts, speech bubbles | `videos/nari-shakti-adhiniyam` | `characters`: emoji |
   | `gold` | midnight navy + gold line art that draws itself, serif, elegant fades | `videos/question-hour` | `icons`: Lucide names (`ls node_modules/lucide-static/icons`) |
   | `brick` | toy-brick mosaics on studded plates (never use the LEGO name/logo) | `videos/lok-sabha-vs-rajya-sabha` | `characters`: emoji |
   | `flat` | pastel flat-vector cards, Twemoji illustrations | `videos/money-bill` | `characters`: emoji |
   | `pixel` | true pixel art, RPG dialog with typewriter text, game framing | `videos/no-confidence-motion` | `characters`: emoji |
   | `techui` | dark dashboard: grid, warm glow, STEP pills, glowing icon tiles, live timecode | `style_sheets/tech-explainer.json` | `icons` (Lucide) or `characters` |
   Every scene: `headline`, `narration`, plus optional `sfx` (≤ 10 chars), `stat` `{ "big": "33%", "label": "…" }`,
   `meter` `{ "label": "…", "from": 100, "value": 40 }` (animated bar), `"bg": "parliament"`, `theme` (0–5).
   Characters: women/neutral figures with skin tone 🏽 by default, never real people.
   Make it a STORY, not a list: hook → background/history → turning point → numbers → what it means → what's next → CTA. Specific dates and vote counts beat generic statements.
   `"style": "slides"` is the older plain look.
   **Edit rules come from `style_sheet.json`** (channel default): word-pop captions synced to the voice (≤ 4 words on screen,
   spoken word highlighted), punch-in zoom on every caption change, synthesized SFX (whoosh on panel change, sub-hit when a
   stat/meter lands, pop on sfx bursts), −14 LUFS. A video can use another sheet: `"styleSheet": "style_sheets/<name>.json"`
   (made by the clone-style skill), or override single keys: `"styleSheet": { "sfx": { "volume": 0.3 } }`.
5. **Preview first**: `PREVIEW=auto node src/render.mjs videos/<slug>` writes one still per scene to `videos/<slug>/out/preview-*.png` in ~15 s. Look at them, fix overlaps/overflow, then do the full render: `node src/render.mjs videos/<slug>` (≈ 2 min).
6. **Check it**: grab frames with `ffmpeg -ss 3 -i videos/<slug>/out/final.mp4 -frames:v 1 /tmp/f.png`, look at them before showing the user. Delete `out/preview-*.png` afterwards.
7. **Don't upload automatically.** Tell the user the path and the upload commands; upload only when they say so:
   - `node src/upload-youtube.mjs videos/<slug>` (private) / `--public` / `--schedule <ISO time>`
   - `node src/upload-instagram.mjs videos/<slug>`

For a batch ("make 5 videos on Indian constitution facts"), do steps 1–6 for each, then give one summary list.
