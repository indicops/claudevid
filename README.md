# Video Studio: free, local Shorts/Reels generator

## Set up on a new computer (macOS)

1. Install the tools: Node 22+ (tested on 24), Google Chrome, ffmpeg, and optionally yt-dlp and the Claude Code CLI (for "Generate with AI" and AI overlay ideas).
   ```bash
   brew install node ffmpeg yt-dlp
   ```
2. Clone the repo and install packages:
   ```bash
   git clone https://github.com/indicops/claudevid.git video-studio && cd video-studio
   npm install && npm --prefix studio/web install
   ```
3. Secrets are **not** in git, so copy them over yourself:
   - `cp .env.example .env`, then fill in `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` (and the IG/Pexels keys if you use them).
   - YouTube: copy `client_secret.json` from the old Mac, or make a new Desktop OAuth client in the Google Cloud project. The first upload opens a browser to sign in, and the token is saved in `.tokens/`.
   - Claude CLI: run `claude` once and log in.
4. Not in git, so copy these from the old Mac if you need them: uploaded scene media in `videos/*/media/`, rendered outputs in `videos/*/out/`, and the TTS cache in `assets/tts-cache/` (it saves ElevenLabs credits on re-renders).
5. On a non-default Chrome location, set `CHROME_PATH` in `.env`.
6. Start the studio: `npm run studio`, then open http://localhost:8440.

## Studio app (recommended)

```bash
cd ~/dev/video-studio && npm run studio
```

Then open **http://localhost:8440**. It's bound to this Mac only.
- **Library**: every video with status (draft, rendered, needs re-render, on YouTube), search, and filters.
- **Create**: type a topic and Claude (via the `claude` CLI on your plan) writes a fact-checked script in any style. Or start blank.
- **Workspace**: scene list, scene editor (headline highlight, narration timing, characters/icons, callouts), 15-second storyboard, full render with live progress, in-browser player, download, YouTube upload.
- **Styles**: the six visual styles plus channel edit rules (captions, pacing, SFX, loudness).
- **Settings**: handle, series, default style/language, ElevenLabs voice picker with samples, YouTube status, and tool checks.

Renders run one at a time in a queue; uploads and AI scripts run alongside. `npm run studio:serve` skips the UI rebuild.


Claude writes the script → macOS voice (`say`) → headless Chrome slides → ffmpeg → `final.mp4` + `thumbnail.png`.
No paid services. Everything runs on this Mac.

## Make a video

In Claude Code, opened in this folder:

```
/make-video how the Indian budget is made, in Hindi
```

Or by hand: write `videos/<slug>/script.json` (copy `videos/sample/`) and run

```bash
node src/render.mjs videos/<slug>
```

Output: `videos/<slug>/out/final.mp4` (1080×1920, H.264), `thumbnail.png`, `meta.json`.

### Voice (always female)
Put your ElevenLabs key in `.env` (`cp .env.example .env`) → `ELEVENLABS_API_KEY=...`. It's then used automatically
with `eleven_multilingual_v2`; audio is cached in `assets/tts-cache/` so re-renders don't spend credits.
`node src/voices.mjs` lists the female voices on your account; set one as `ELEVENLABS_VOICE_ID` (default: Rachel).
No key → free macOS voice Lekha (female Hindi).

### Comic-book style
Add `"style": "comic"` to a script (example: `videos/nari-shakti-adhiniyam`). Animated panels, speech bubbles synced
to the voice, starburst sound-effects, big-number stat callouts, Parliament backdrop. Fonts: Baloo 2 + Bangers (open source).

### Make it better, still free
- **Better voice:** System Settings → Accessibility → Spoken Content → System voice → Manage Voices → download the *Enhanced/Premium* Hindi or Indian English voice, then set `"voice"` to its name (`say -v '?'` lists them).
- **Background music:** download tracks from the YouTube Studio Audio Library (free, monetization-safe) into `assets/music/`. A random one is mixed in quietly.
- **Real photo backgrounds:** get a free Pexels API key, put it in `.env`, and add `"bgQuery": "indian parliament"` to scenes.

## Connect YouTube (free)
1. https://console.cloud.google.com → New project → *APIs & Services* → enable **YouTube Data API v3**.
2. *OAuth consent screen* → External → add yourself as a **Test user**.
3. *Credentials* → Create **OAuth client ID** → type **Desktop app** → download JSON → save as `client_secret.json` in this folder.
4. `node src/upload-youtube.mjs videos/sample`. A browser opens once for sign-in, and the token is cached in `.tokens/`.

Notes: until Google audits the app, uploads from unverified API projects are locked to **private**. Publish them from YouTube Studio with one click. The free quota allows about 6 uploads per day. Custom thumbnails need a phone-verified channel.

## Connect Instagram (free)
1. Switch the Instagram account to **Professional (Creator or Business)** and link it to a **Facebook Page**.
2. https://developers.facebook.com → Create app (type *Business*) → add **Instagram Graph API**.
3. Graph API Explorer → select your app → permissions `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement` → generate a token → exchange it for a **long-lived token** (60 days).
4. Get your IG user id: `GET /me/accounts?fields=instagram_business_account`.
5. Fill `IG_USER_ID`, `IG_ACCESS_TOKEN` in `.env`. Instagram downloads the video from a public URL, so also set `PUBLIC_SCP_TARGET`/`PUBLIC_BASE_URL` to a folder on your EC2 web server.
6. `node src/upload-instagram.mjs videos/sample`

## Rules that keep the channel monetizable
- Turn on YouTube's "altered or synthetic content" disclosure where it applies (the uploader sets `containsSyntheticMedia`), and keep the AI line in descriptions.
- Don't mass-post near-identical videos. YouTube demonetizes "repetitious / mass-produced" channels. Review every video, vary the formats, and post 1–2 a day at most.
- No copyrighted music or clips, no fake quotes, and no realistic imitation of real people.
