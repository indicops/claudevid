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
   - `scenes`: 5–6 scenes. Each has `headline` (≤ 6 words, wrap the key word in `<b>`), `emoji` (one), `narration` (1–2 short spoken sentences)
   - Optional per scene: `bgQuery` (English stock-photo keywords; only used if `PEXELS_API_KEY` is set), `theme` (0–5)
   - `description` (2–3 lines, and always end with a line disclosing that AI tools were used), `tags`, `hashtags`
3. **Script rules**:
   - **Length: under 45 seconds.** Total narration 85–105 Hindi words (the channel's 37 s and 59 s Shorts beat every 60–69 s one).
     Cut background/history first; one idea per scene; no recap scene.
   - **Hook (scene 1) decides everything**, so it gets the most care:
     - ≤ 12 words, spoken in ≤ 3 s, and the headline on screen at frame 0 says the same thing.
     - Open on the viewer's stakes, a hard number, or a claim to bust — e.g. "क्या आपका नाम वोटर लिस्ट से कट सकता है?",
       "पैंसठ लाख नाम एक झटके में लिस्ट से बाहर।", "आधार से वोटर बनोगे? आधा सच।"
     - Never open with set-up or filler: no "आइए जानते हैं…", "संसद में एक ऐसा समय होता है…", "आज हम बात करेंगे…", "नमस्ते दोस्तों".
     - Scene 2 pays off the hook immediately (answer or first fact), so the promise is kept within ~6 s.
   - Last scene: one short line that loops or teases (a question back to the viewer, or "अगले वीडियो में…"), then the handle. ≤ 14 words.
   - Write numbers as words in Hindi narration (the TTS reads digits poorly). Use simple, spoken language.
   - Facts must be accurate. If unsure, verify with web search first or leave the claim out. Never imitate a real person's voice or make up quotes.
   - Voice: ElevenLabs is used automatically with the voice the user set in `ELEVENLABS_VOICE_ID` (`.env` / studio Settings) — don't override it per video unless asked. Without a key, the free fallback is `"voice": "Lekha"`.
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
   **Your own media + text overlays** (animated styles; cinematic uses them when designed): files live in `videos/<slug>/media/`
   (the studio uploads them there). Per scene: `"media": { "src": "media/clip.mp4", "kind": "video"|"image", "layout": "card"|"full",
   "start": 2.0 (video trim), "zoom": true (image Ken Burns) }` — videos play muted, loop if short, and replace the characters/icons.
   `"overlays": [{ "text": "वोटर लिस्ट <b>2026</b>", "x": 50, "y": 45 (% of the stage), "size": 72, "look": "pill"|"sticker"|"marker"|"box"|"plain",
   "color": "#fff", "bg": "#e63946", "at": 0.5 (s into the scene), "dur": 2 (optional), "anim": "pop"|"slide"|"fade"|"type"|"none" }]` —
   keep y between ~25 and ~70 so they clear the headline and captions; ≤ 5 words each.
   **Music** is automatic: each video gets a bed composed for its length by `src/music.mjs` (huashu-motion's ABC composer,
   MIT, rendered locally) and ducked under the voice. The style picks the world — comic→`funk`, gold→`pulse`, brick→`toybox`,
   flat→`lofi`, pixel→`chip`, techui→`techno`, cinematic→`cinema`. Override with `"musicWorld": "<world>"` when the topic's
   mood differs (a sombre topic in comic style → `cinema`), `"music": false` for none, or write a full custom score as
   `"musicScore": "<ABC>"` (L:1/8, voices `V:ID inst=<name> gain=0.3–0.8`, drums `inst=drums kit=pop|acoustic|808|lofi|chip|cinematic`;
   keep it melody-light — the narration is the melody). Test a world alone: `node src/music.mjs funk 20 /tmp/m.wav`.
5. **Preview first**: `PREVIEW=auto node src/render.mjs videos/<slug>` writes one still per scene to `videos/<slug>/out/preview-*.png` in ~15 s. Look at them, fix overlaps/overflow, then do the full render: `node src/render.mjs videos/<slug>` (≈ 2 min).
6. **Check it**: grab frames with `ffmpeg -ss 3 -i videos/<slug>/out/final.mp4 -frames:v 1 /tmp/f.png`, look at them before showing the user. Delete `out/preview-*.png` afterwards.
7. **Don't upload automatically.** Tell the user the path and the upload commands; upload only when they say so:
   - `node src/upload-youtube.mjs videos/<slug>` (private) / `--public` / `--schedule <ISO time>`
   - `node src/upload-instagram.mjs videos/<slug>`

For a batch ("make 5 videos on Indian constitution facts"), do steps 1–6 for each, then give one summary list.
