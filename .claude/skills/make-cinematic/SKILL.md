---
name: make-cinematic
description: Make a flagship "cinematic" Short/Reel where Claude designs bespoke motion graphics with HyperFrames (HTML → MP4) instead of filling a template — while keeping the channel's script rules, Devi's ElevenLabs voice, word-synced captions and the YouTube/Instagram uploaders. Use when the user asks for a cinematic / high-quality / motion-design video, or "/make-cinematic <topic>".
---

# Cinematic video (HyperFrames)

Same prompt, better video: the difference is what you know before writing. Requires the HyperFrames skills
(`/hyperframes`, `/hyperframes-cli`, `/hyperframes-registry`, `/media-use`) — if they are missing, tell the user to
run `npx hyperframes skills update` in this folder themselves, and stop.

## 1. Script first (channel rules)
Write `videos/<slug>/script.json` exactly as the make-video skill says (story arc, verified facts, numbers as words,
female voice, AI disclosure in the description), with `"style": "cinematic"`. Scenes need `headline` + `narration`;
add `visual` (one sentence: what the shot shows and how it moves) instead of characters/icons.

## 2. Voice + timings
`node src/hf-prep.mjs videos/<slug>` → `hf/assets/voice.wav` (Devi, −14 LUFS) and `hf/assets/timing.json`
(scene start/dur, per-word start times, safe zone). Every visual beat and caption keys off these times.

## 3. Design the film with the /hyperframes skill
Project root is `videos/<slug>/hf` (`init` with `--skip-skills`; never install skills yourself). Read the skill's
`types/vertical.md`, `types/explainer.md`, `motion.md`, `captions.md`, and search the registry
(`/hyperframes-registry`, 450+ blocks/examples) before hand-writing any effect, transition, caption style or chart.
- 1080×1920, 30 fps, root `data-duration` = `timing.total`; `<audio id="voice" src="assets/voice.wav">` from 0.
- One sub-composition per scene, cut on the scene starts; a new visual beat every 2–4 s; punch-ins on emphasis.
- Word-by-word Hindi captions from `timing.json` words, inside the safe zone (288–1248 px down, 120–888 px across).
- Frame 0 is the hook and thumbnail: the first headline already on screen, never black.
- Devanagari text needs a font file in `assets/fonts/` + `@font-face` (copy
  `node_modules/@fontsource/poppins/files/poppins-devanagari-700-normal.woff2` and the latin file from the project root).
- Real things from their source; no logos/likeness of real people or parties. Neutral, factual tone.
- Telemetry stays off: run CLI commands with `HYPERFRAMES_NO_TELEMETRY=1`; don't send usage notes or feedback.

## 4. Test 1 second before rendering 40
Before any full render: `npx hyperframes check --json` (fix every error), then render or snapshot only the hardest
second (`snapshot --at <t>` / a short range) and look at it. Fix, re-test. Only then render.

## 5. Render into the normal pipeline
`node src/render.mjs videos/<slug>` (it calls `src/hf-finish.mjs`: check → render delivery → −14 LUFS →
`out/final.mp4`, `thumbnail.png`, `meta.json`). Look at decoded frames from the final. The studio's player and the
YouTube/Instagram uploaders then work as for any other video. Don't upload unless the user says so.
