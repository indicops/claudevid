// Renders videos/<slug>/script.json -> videos/<slug>/out/final.mp4 (+ thumbnail.png)
// 100% free/local: macOS `say` for voice, headless Chrome for slides, ffmpeg for assembly.
// Usage: node src/render.mjs videos/<slug>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import 'dotenv/config';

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

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const ff = (args) => run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args]);
const duration = (f) => parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Split narration into on-screen caption chunks: break at sentence/clause marks,
// then split long clauses evenly so each chunk is <= ~7 words.
function chunks(text, max = 7) {
  const raw = text.trim().split(/(?<=[।?!.,])\s+/).filter(Boolean);
  const clauses = []; // merge tiny clauses (< 3 words) into the next one
  for (const c of raw) {
    const prev = clauses.at(-1);
    if (prev && prev.split(/\s+/).length < 3) clauses[clauses.length - 1] = prev + ' ' + c; else clauses.push(c);
  }
  return clauses.flatMap((c) => {
    const w = c.split(/\s+/); const parts = Math.ceil(w.length / max); const size = Math.ceil(w.length / parts);
    return Array.from({ length: parts }, (_, i) => w.slice(i * size, (i + 1) * size).join(' '));
  });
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
await page.setViewport({ width: W, height: H });
async function shot(html, file, w = W, h = H) {
  await page.setViewport({ width: w, height: h });
  const f = path.join(tmp, 'slide.html'); fs.writeFileSync(f, html);
  await page.goto('file://' + f, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
}

const voice = spec.voice || 'Lekha';
const rate = String(spec.rate || 180);
const segments = [];
const scenes = spec.scenes;

for (const [i, sc] of scenes.entries()) {
  const tag = String(i).padStart(2, '0');
  console.log(`scene ${i + 1}/${scenes.length}: ${sc.headline.replace(/<[^>]+>/g, '')}`);

  // 1. Voice-over (macOS built-in TTS, offline & free)
  const txt = path.join(tmp, `${tag}.txt`); fs.writeFileSync(txt, sc.narration);
  const aiff = path.join(tmp, `${tag}.aiff`), wav = path.join(tmp, `${tag}.wav`);
  run('say', ['-v', sc.voice || voice, '-r', rate, '-f', txt, '-o', aiff]);
  ff(['-i', aiff, '-af', 'apad=pad_dur=0.35', '-ar', '44100', '-ac', '2', wav]);
  const dur = duration(wav);

  // 2. Slides: one per caption chunk, timed by text length
  const bg = await pexels(sc.bgQuery, path.join(tmp, `${tag}-bg.jpg`));
  const caps = chunks(sc.narration);
  const totalChars = caps.reduce((s, c) => s + c.length, 0);
  const list = [];
  for (const [j, cap] of caps.entries()) {
    const png = path.join(tmp, `${tag}-${j}.png`);
    await shot(slideHtml({ theme: THEMES[(sc.theme ?? i) % THEMES.length], headline: sc.headline, emoji: sc.emoji,
      caption: cap, bg, handle: spec.handle, idx: i, total: scenes.length }), png);
    list.push(`file '${png}'`, `duration ${(dur * cap.length / totalChars).toFixed(3)}`);
  }
  list.push(list.at(-2)); // concat demuxer needs last file repeated
  const listFile = path.join(tmp, `${tag}.txt.list`); fs.writeFileSync(listFile, list.join('\n'));

  // 3. Scene clip: slow zoom + fades
  const seg = path.join(tmp, `${tag}.mp4`);
  ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-i', wav,
    '-vf', `fps=${FPS},scale=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0006,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},fade=t=in:d=0.25,fade=t=out:st=${(dur - 0.25).toFixed(2)}:d=0.25,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-t', dur.toFixed(3), seg]);
  segments.push(seg);
}

// Thumbnail (16:9 for YouTube, also usable as IG cover)
await shot(slideHtml({ theme: THEMES[0], headline: spec.thumbnailText || spec.title, emoji: scenes[0].emoji,
  caption: '', handle: '', idx: -1, total: 0 })
  .replace('font-size:300px;margin:auto 0', 'font-size:170px;margin:30px 0 0')
  .replace(/padding:180px 80px 220px/, 'padding:90px 60px;justify-content:center')
  .replace('font-size:88px', 'font-size:96px'),
  path.join(out, 'thumbnail.png'), 1280, 720);
await browser.close();

// 4. Join scenes, optionally mix background music (drop free tracks into assets/music/)
const joined = path.join(tmp, 'joined.mp4');
fs.writeFileSync(path.join(tmp, 'segments.list'), segments.map((s) => `file '${s}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'segments.list'), '-c', 'copy', joined]);

const final = path.join(out, 'final.mp4');
const musicDir = path.resolve('assets/music');
const tracks = fs.existsSync(musicDir) ? fs.readdirSync(musicDir).filter((f) => /\.(mp3|m4a|wav)$/i.test(f)) : [];
const track = spec.music ? path.resolve(spec.music) : tracks.length ? path.join(musicDir, tracks[Math.floor(Math.random() * tracks.length)]) : null;
if (track) {
  ff(['-i', joined, '-stream_loop', '-1', '-i', track, '-filter_complex',
    '[1:a]volume=0.10[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]',
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', final]);
} else {
  ff(['-i', joined, '-c', 'copy', '-movflags', '+faststart', final]);
}

// Metadata for uploaders
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({
  title: spec.title, description: spec.description, tags: spec.tags || [], hashtags: spec.hashtags || [],
}, null, 2));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n✅ ${final}  (${duration(final).toFixed(1)}s)${track ? '  music: ' + path.basename(track) : ''}`);
