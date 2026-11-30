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
   - `title` (≤ 90 chars, add `#shorts`), `thumbnailText` (≤ 6 words, may use `<b>…</b>` and `<br>`), `handle` (always "@restoringdharma2492"), `voice`, `rate`
   - `scenes`: 5–7 scenes. Each has `headline` (≤ 6 words, wrap the key word in `<b>`), `emoji` (one), `narration` (1–2 short spoken sentences)
   - Optional per scene: `bgQuery` (English stock-photo keywords; only used if `PEXELS_API_KEY` is set), `theme` (0–5)
   - `description` (2–3 lines, and always end with a line disclosing that AI tools were used), `tags`, `hashtags`
3. **Script rules**:
   - Scene 1 is a hook question or surprising fact, spoken in under 4 seconds. The last scene is a call to action.
   - Total narration ~110–150 words (≈ 40–55 s). Shorts must stay under 60 s.
   - Write numbers as words in Hindi narration (the TTS reads digits poorly). Use simple, spoken language.
   - Facts must be accurate. If unsure, verify with web search first or leave the claim out. Never imitate a real person's voice or make up quotes.
   - Hindi: `"voice": "Lekha"`. Indian English: `"Rishi"`, `"Aman"` or `"Tara"`.
4. **Render**: `node src/render.mjs videos/<slug>` (≈ 15 s).
5. **Check it**: grab frames with `ffmpeg -ss 3 -i videos/<slug>/out/final.mp4 -frames:v 1 /tmp/f.png`, look at them, and fix overflowing text (shorten the headline or caption) before showing the user.
6. **Don't upload automatically.** Tell the user the path and the upload commands; upload only when they say so:
   - `node src/upload-youtube.mjs videos/<slug>` (private) / `--public` / `--schedule <ISO time>`
   - `node src/upload-instagram.mjs videos/<slug>`

For a batch ("make 5 videos on Indian constitution facts"), do steps 1–5 for each, then give one summary list.
