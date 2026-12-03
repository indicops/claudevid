// Renders videos/<slug>/script.json -> videos/<slug>/out/final.mp4 (+ thumbnail.png, meta.json)
// Voice: ElevenLabs female voice (if ELEVENLABS_API_KEY is set) else free macOS `say` (Lekha, female).
// Styles: "slides" (default) or "comic" (animated comic-book panels).
// Usage: node src/render.mjs videos/<slug>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import 'dotenv/config';
import { synth, provider } from './tts.mjs';
import { renderAnimated, ANIM_STYLES } from './anim.mjs';
import { sfxCues, mixSfx } from './sfx.mjs';
import { musicFor, renderMusic, duckFilter } from './music.mjs';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1080, H = 1920, FPS = 30;
const THEMES = [
  ['#0f2027', '#2c5364', '#ffd166'], ['#1a0b2e', '#6a1b9a', '#00e5ff'],
  ['#1f1c2c', '#928dab', '#ffcf40'], ['#0b3d2e', '#14866d', '#fff275'],
  ['#3a0d0d', '#b23a48', '#ffe066'], ['#141e30', '#243b55', '#7cf7c3'],
];

const dir = path.resolve(process.argv[2] || 'videos/sample');
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const out = path.join(dir, 'out'); const tmp = path.join(out, 'tmp');
fs.mkdirSync(tmp, { recursive: true });

// Channel style sheet (style_sheet.json) + optional per-video override "styleSheet": {..} or "path.json"
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] || {}, v) : v; return o; };
const SHEET = merge(fs.existsSync('style_sheet.json') ? JSON.parse(fs.readFileSync('style_sheet.json', 'utf8')) : {},
  typeof spec.styleSheet === 'string' ? JSON.parse(fs.readFileSync(path.resolve(spec.styleSheet), 'utf8')) : spec.styleSheet);
const LUFS = SHEET.loudness ?? -14;

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const ff = (args) => run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args]);
const duration = (f) => parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Split narration into caption chunks: break at sentence/clause marks, merge tiny clauses,
// split long ones evenly (<= max words). Returns [{ text, offset }] with char offsets into `text`.
function chunks(text, max = 7) {
  const raw = text.trim().split(/(?<=[।?!.,])\s+/).filter(Boolean);
  const clauses = [];
  for (const c of raw) {
    const prev = clauses.at(-1);
    if (prev && prev.split(/\s+/).length < 3) clauses[clauses.length - 1] = prev + ' ' + c; else clauses.push(c);
  }
  const parts = clauses.flatMap((c) => {
    const w = c.split(/\s+/); const n = Math.ceil(w.length / max); const size = Math.ceil(w.length / n);
    return Array.from({ length: n }, (_, i) => w.slice(i * size, (i + 1) * size).join(' '));
  });
  let cursor = 0;
  return parts.map((p) => { const off = Math.max(0, text.indexOf(p.split(' ')[0], cursor)); cursor = off + 1; return { text: p, offset: off }; });
}

// Short word-synced caption chunks: break after punctuation or every `max` words; no 1-word orphans.
function wordChunks(text, max = 4) {
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ w: m[0], offset: m.index }));
  const out = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.length >= max || /[।?!.,]$/.test(w.w)) { out.push(cur); cur = []; } }
  if (cur.length) out.push(cur);
  for (let k = out.length - 1; k > 0; k--) if (out[k].length === 1 && out[k - 1].length <= max) { out[k - 1].push(...out[k]); out.splice(k, 1); }
  return out.map((ws) => ({ text: ws.map((x) => x.w).join(' '), offset: ws[0].offset, words: ws }));
}

async function pexels(query, file) {
  if (!process.env.PEXELS_API_KEY || !query) return null;
  if (fs.existsSync(file)) return file;
  try {
    const r = await fetch(`https://api.pexels.com/v1/search?per_page=1&orientation=portrait&query=${encodeURIComponent(query)}`,
      { headers: { Authorization: process.env.PEXELS_API_KEY } });
    const url = (await r.json()).photos?.[0]?.src?.large2x;
    if (!url) return null;
    fs.writeFileSync(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
    return file;
  } catch { return null; }
}

function slideHtml({ theme, headline, emoji, caption, bg, handle, idx, total }) {
  const [a, b, accent] = theme;
  const bgCss = bg ? `url('file://${bg}') center/cover` : `linear-gradient(160deg, ${a}, ${b})`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;box-sizing:border-box} body{width:${W}px;height:${H}px;overflow:hidden;
  font-family:"Kohinoor Devanagari","ITF Devanagari",-apple-system,"Helvetica Neue",sans-serif;color:#fff;background:${bgCss}}
  .shade{position:absolute;inset:0;background:${bg ? 'linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,.25) 40%,rgba(0,0,0,.75))' : 'radial-gradient(circle at 70% 20%,rgba(255,255,255,.12),transparent 55%)'}}
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:180px 80px 220px}
  .bar{display:flex;gap:10px;margin-bottom:60px}.bar i{width:70px;height:10px;border-radius:5px;background:rgba(255,255,255,.25)}
  .bar i.on{background:${accent}}
  h1{font-size:88px;line-height:1.15;font-weight:800;text-align:center;text-shadow:0 6px 30px rgba(0,0,0,.5)}
  h1 b{color:${accent}}
  .emoji{font-size:300px;margin:auto 0;filter:drop-shadow(0 20px 40px rgba(0,0,0,.4))}
  .cap{font-size:66px;line-height:1.3;font-weight:700;text-align:center;background:rgba(0,0,0,.55);
  border-left:12px solid ${accent};padding:36px 44px;border-radius:24px;max-width:100%}
  .handle{position:absolute;bottom:90px;width:100%;text-align:center;font-size:40px;opacity:.75;letter-spacing:2px}
  </style></head><body><div class="shade"></div><div class="wrap">
  <div class="bar">${Array.from({ length: total }, (_, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
  <h1>${headline}</h1><div class="emoji">${esc(emoji || '')}</div>
  ${caption ? `<div class="cap">${esc(caption)}</div>` : ''}</div>
  <div class="handle">${esc(handle || '')}</div></body></html>`;
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
async function shot(html, file, w = W, h = H) {
  await page.setViewport({ width: w, height: h });
  const f = path.join(tmp, 'slide.html'); fs.writeFileSync(f, html);
  await page.goto('file://' + f, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
}

const scenes = spec.scenes;
const style = spec.style || SHEET.style || 'slides';
if (style === 'cinematic') { // bespoke HyperFrames composition designed by Claude (make-cinematic skill)
  const { spawnSync } = await import('node:child_process');
  if (!fs.existsSync(path.join(dir, 'hf', 'index.html'))) { console.error('This cinematic video has not been designed yet — use "Design with Claude" in the studio (or ask Claude to run the make-cinematic skill).'); process.exit(1); }
  const args = process.env.PREVIEW ? [path.resolve('src/hf-quick.mjs'), dir, 'preview']
    : process.env.CLIP ? [path.resolve('src/hf-quick.mjs'), dir, 'clip', process.env.CLIP]
    : [path.resolve('src/hf-finish.mjs'), dir];
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
if (process.env.CLIP && !ANIM_STYLES.includes(style)) { console.error('1-second test needs an animated style (slides render fully in ~15 s).'); process.exit(1); }
console.log(`voice: ${provider(spec)}   style: ${style}`);

// 1. Voice-over for every scene (+ caption timings)
const voiced = [];
let clock = 0;
for (const [i, sc] of scenes.entries()) {
  const tag = String(i).padStart(2, '0');
  process.stdout.write(`\r  voice ${i + 1}/${scenes.length}`);
  const v = await synth(sc.narration, { ...spec, ...(sc.voiceOverride || {}) }, path.join(tmp, `${tag}.wav`));
  const wordMode = ANIM_STYLES.includes(spec.style) && SHEET.captions?.mode === 'word-pop';
  const caps = wordMode
    ? wordChunks(sc.narration, SHEET.captions.maxWords || 4).map((c) => ({ text: c.text, at: v.times(c.offset), words: c.words.map((x) => ({ w: x.w, at: v.times(x.offset) })) }))
    : chunks(sc.narration).map((c) => ({ text: c.text, at: v.times(c.offset) }));
  caps[0].at = 0;
  voiced.push({ ...v, caps, start: clock, tag });
  clock += v.dur;
}
console.log('');

const joined = path.join(tmp, 'joined.mp4');
let credit = '';
if (ANIM_STYLES.includes(style)) {
  // 2a. One continuous animated video for all panels + concatenated narration
  credit = (await import(`./styles/${style}.mjs`)).default.credit || '';
  const timeline = voiced.map((v) => ({ start: v.start, dur: v.dur, chunks: v.caps.map((c) => ({ text: c.text, start: v.start + c.at,
    words: c.words?.map((x) => ({ w: x.w, start: v.start + x.at })) })) }));
  if (/^scene:\d+$/.test(process.env.CLIP || '')) { // "scene:N" → the 1.5 s after the scene's panel lands
    const k = Math.min(timeline.length - 1, Math.max(0, +process.env.CLIP.slice(6)));
    process.env.CLIP = `${(timeline[k].start + Math.min(0.4, timeline[k].dur / 4)).toFixed(2)},1.5`;
  }
  const vid = path.join(tmp, 'anim.mp4');
  await renderAnimated({ browser, styleName: style, spec, scenes, timeline, total: clock, fps: FPS, outVideo: vid, tmp, sheet: SHEET, dir });
  if (process.env.PREVIEW) { await browser.close(); process.exit(0); }
  const audio = path.join(tmp, 'audio.wav');
  ff([...voiced.flatMap((v) => ['-i', v.wav]), '-filter_complex', `${voiced.map((_, i) => `[${i}:a]`).join('')}concat=n=${voiced.length}:v=0:a=1[a]`, '-map', '[a]', audio]);
  const cues = sfxCues(scenes, timeline, SHEET);
  const mixed = mixSfx(audio, cues, SHEET.sfx?.volume ?? 0.5, path.join(tmp, 'audio-sfx.wav'));
  if (cues.length) console.log(`  sfx: ${cues.length} cues`);
  if (process.env.CLIP) { // 1-second test: mux the matching slice of audio and stop
    const [c0, cd] = process.env.CLIP.split(',').map(Number);
    const clip = path.join(out, 'clip.mp4');
    ff(['-i', vid, '-ss', String(c0), '-t', String(cd), '-i', mixed, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', clip]);
    await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`✅ clip ${clip} (${c0}s → ${c0 + cd}s)`); process.exit(0);
  }
  ff(['-i', vid, '-i', mixed, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', joined]);
} else {
  // 2b. Slides: one still per caption chunk, slow zoom per scene
  const segments = [];
  for (const [i, sc] of scenes.entries()) {
    const v = voiced[i];
    console.log(`scene ${i + 1}/${scenes.length}: ${sc.headline.replace(/<[^>]+>/g, '')}`);
    const bg = await pexels(sc.bgQuery, path.join(tmp, `${v.tag}-bg.jpg`));
    const list = [];
    for (const [j, cap] of v.caps.entries()) {
      const png = path.join(tmp, `${v.tag}-${j}.png`);
      await shot(slideHtml({ theme: THEMES[(sc.theme ?? i) % THEMES.length], headline: sc.headline, emoji: sc.emoji,
        caption: cap.text, bg, handle: spec.handle, idx: i, total: scenes.length }), png);
      const end = j + 1 < v.caps.length ? v.caps[j + 1].at : v.dur;
      list.push(`file '${png}'`, `duration ${Math.max(0.2, end - cap.at).toFixed(3)}`);
    }
    list.push(list.at(-2));
    const listFile = path.join(tmp, `${v.tag}.list`); fs.writeFileSync(listFile, list.join('\n'));
    const seg = path.join(tmp, `${v.tag}.mp4`);
    ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-i', v.wav,
      '-vf', `fps=${FPS},scale=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0006,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},fade=t=in:d=0.25,fade=t=out:st=${(v.dur - 0.25).toFixed(2)}:d=0.25,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-t', v.dur.toFixed(3), seg]);
    segments.push(seg);
  }
  fs.writeFileSync(path.join(tmp, 'segments.list'), segments.map((s) => `file '${s}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'segments.list'), '-c', 'copy', joined]);
}

// 3. Thumbnail (16:9 for YouTube, also usable as IG cover)
await shot(slideHtml({ theme: THEMES[0], headline: spec.thumbnailText || spec.title, emoji: scenes[0].emoji || scenes[0].characters?.[0] || '🏛️',
  caption: '', handle: '', idx: -1, total: 0 })
  .replace('font-size:300px;margin:auto 0', 'font-size:170px;margin:30px 0 0')
  .replace(/padding:180px 80px 220px/, 'padding:90px 60px;justify-content:center')
  .replace('font-size:88px', 'font-size:96px'),
  path.join(out, 'thumbnail.png'), 1280, 720);
await browser.close();

// 4. Background music: a track dropped in assets/music/ (or spec.music = path), else a bed composed for this video
//    (src/music.mjs — per-style world, rendered locally). The bed ducks under the narration.
const final = path.join(out, 'final.mp4');
const musicDir = path.resolve('assets/music');
const tracks = fs.existsSync(musicDir) ? fs.readdirSync(musicDir).filter((f) => /\.(mp3|m4a|wav)$/i.test(f)) : [];
let track = typeof spec.music === 'string' ? path.resolve(spec.music) : tracks.length && spec.music !== false ? path.join(musicDir, tracks[Math.floor(Math.random() * tracks.length)]) : null;
let musicLabel = track ? path.basename(track) : '';
if (!track) {
  const m = musicFor(spec, style, SHEET);
  if (m) { track = renderMusic({ ...m, seconds: duration(joined), out: path.join(tmp, 'music.wav') }); musicLabel = `composed · ${m.world}`; }
}
if (track) {
  ff(['-i', joined, '-stream_loop', '-1', '-i', track, '-filter_complex',
    `${duckFilter(SHEET.music?.volume ?? 0.32)},loudnorm=I=${LUFS}:TP=-1.5:LRA=11[a]`,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', final]);
} else {
  ff(['-i', joined, '-c:v', 'copy', '-af', `loudnorm=I=${LUFS}:TP=-1.5:LRA=11`, '-ar', '44100', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', final]);
}

fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({
  title: spec.title, description: [spec.description, credit].filter(Boolean).join('\n'), tags: spec.tags || [], hashtags: spec.hashtags || [],
}, null, 2));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n✅ ${final}  (${duration(final).toFixed(1)}s)${musicLabel ? '  music: ' + musicLabel : ''}`);

process.exit(0); // don’t let lingering keep-alive sockets hold the process open
