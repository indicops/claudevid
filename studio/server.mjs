// Video Studio — local web app server (http://localhost:8440).
// Serves the React UI (studio/web/dist) + a JSON API over the existing CLI pipeline:
// render.mjs (preview/render), upload-youtube.mjs, set-thumbnail.mjs, and `claude -p` for script writing.
// Security: binds to 127.0.0.1 only, rejects non-localhost Host headers (DNS rebinding) and
// cross-origin / header-less writes (CSRF). Secrets in .env never leave the server.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VIDEOS = path.join(ROOT, 'videos');
const DIST = path.join(ROOT, 'studio', 'web', 'dist');
const SETTINGS = path.join(ROOT, 'studio', 'settings.json');
const PORT = +(process.env.STUDIO_PORT || 8440);
const STYLES = ['comic', 'gold', 'brick', 'flat', 'pixel', 'techui', 'cinematic', 'slides'];
const SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// ---- security ----
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use((req, res, next) => {
  if (!LOCAL.test(req.headers.host || '')) return res.status(403).send('Forbidden host');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const o = req.headers.origin;
    if (o && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) return res.status(403).json({ error: 'Cross-origin request blocked' });
    if (req.headers['x-studio'] !== '1') return res.status(403).json({ error: 'Missing X-Studio header' });
  }
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});

// ---- helpers ----
const readJSON = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, j) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n'); };
const vdir = (slug) => { if (!SLUG.test(slug)) throw Object.assign(new Error('Invalid video id'), { status: 400 }); return path.join(VIDEOS, slug); };
const settings = () => ({ handle: '@Indicopstube', series: 'संसद की कहानी', defaultStyle: 'comic', language: 'Hindi', ...readJSON(SETTINGS, {}) });
const durCache = new Map();
function duration(f) {
  const st = fs.statSync(f); const k = f + st.mtimeMs;
  if (!durCache.has(k)) {
    try { durCache.set(k, parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString())); }
    catch { durCache.set(k, null); }
  }
  return durCache.get(k);
}
function previews(slug) {
  const out = path.join(vdir(slug), 'out');
  if (!fs.existsSync(out)) return [];
  return fs.readdirSync(out).filter((f) => /^preview-[\d.]+\.png$/.test(f))
    .map((f) => ({ t: parseFloat(f.slice(8, -4)), url: `/media/${slug}/out/${f}?v=${Math.round(fs.statSync(path.join(out, f)).mtimeMs)}` }))
    .sort((a, b) => a.t - b.t);
}
function summary(slug) {
  const d = vdir(slug); const spec = readJSON(path.join(d, 'script.json'), {});
  const final = path.join(d, 'out', 'final.mp4'); const thumb = path.join(d, 'out', 'thumbnail.png');
  const hasFinal = fs.existsSync(final); const yt = readJSON(path.join(d, 'out', 'youtube.json'));
  const scriptM = fs.existsSync(path.join(d, 'script.json')) ? fs.statSync(path.join(d, 'script.json')).mtimeMs : 0;
  const finalM = hasFinal ? fs.statSync(final).mtimeMs : 0;
  const words = (spec.scenes || []).reduce((s, x) => s + (x.narration || '').split(/\s+/).filter(Boolean).length, 0);
  return {
    slug, title: spec.title || slug, style: spec.style || 'slides', scenes: (spec.scenes || []).length, words,
    estSeconds: Math.round(words / 2.4 + (spec.scenes || []).length * 0.4),
    updatedAt: Math.max(scriptM, finalM), rendered: hasFinal, stale: hasFinal && scriptM > finalM + 1000,
    duration: hasFinal ? duration(final) : null,
    finalUrl: hasFinal ? `/media/${slug}/out/final.mp4?v=${Math.round(finalM)}` : null,
    thumbUrl: fs.existsSync(thumb) ? `/media/${slug}/out/thumbnail.png?v=${Math.round(fs.statSync(thumb).mtimeMs)}` : null,
    designed: (spec.style !== 'cinematic') || fs.existsSync(path.join(d, 'hf', 'index.html')),
    youtube: yt, instagram: readJSON(path.join(d, 'out', 'instagram.json')), running: [...jobs.values()].find((j) => j.slug === slug && (j.status === 'running' || j.status === 'queued'))?.id || null,
  };
}
const listSlugs = () => fs.readdirSync(VIDEOS).filter((s) => SLUG.test(s) && fs.existsSync(path.join(VIDEOS, s, 'script.json')));
const wrap = (fn) => (req, res) => Promise.resolve().then(() => fn(req, res)).catch((e) => res.status(e.status || 500).json({ error: e.message }));

// ---- jobs ----
const jobs = new Map(); const listeners = new Map(); const heavyQueue = []; let heavyBusy = false;
function jobPublic(j) { const { proc, ...rest } = j; return { ...rest, log: j.log.slice(-200) }; }
function emit(j) { j.updatedAt = Date.now(); for (const fn of listeners.get(j.id) || []) fn(jobPublic(j)); for (const fn of listeners.get('*') || []) fn(jobPublic(j)); }
function createJob(kind, slug, label, runner, heavy = true) {
  const j = { id: crypto.randomUUID().slice(0, 8), kind, slug, label, status: 'queued', progress: 0, stage: 'Queued', log: [], result: null, error: null, createdAt: Date.now() };
  jobs.set(j.id, j); emit(j);
  const start = async () => {
    j.status = 'running'; j.stage = 'Starting'; j.startedAt = Date.now(); emit(j);
    try { j.result = await runner(j); j.status = 'done'; j.progress = 1; j.stage = 'Done'; }
    catch (e) { j.status = 'error'; j.error = e.message; j.stage = 'Failed'; }
    j.finishedAt = Date.now(); emit(j);
  };
  if (!heavy) start();
  else { heavyQueue.push(start); pump(); }
  // keep the last 50 jobs
  if (jobs.size > 50) for (const [id, x] of jobs) { if (x.status === 'done' || x.status === 'error') { jobs.delete(id); break; } }
  return j;
}
async function pump() {
  if (heavyBusy || !heavyQueue.length) return;
  heavyBusy = true; const next = heavyQueue.shift();
  try { await next(); } finally { heavyBusy = false; pump(); }
}
function runProc(j, cmd, args, env = {}, onLine = () => {}, { logRaw = true } = {}) {
  return new Promise((resolve, reject) => {
    const merged = { ...process.env, ...env }; for (const [k, v] of Object.entries(merged)) if (v === null) delete merged[k];
    const p = spawn(cmd, args, { cwd: ROOT, env: merged, stdio: ['ignore', 'pipe', 'pipe'] });
    j.proc = p; let buf = ''; let all = '';
    const feed = (d) => {
      buf += d.toString(); all += d.toString();
      const parts = buf.split(/[\r\n]/); buf = parts.pop();
      for (const line of parts.map((x) => x.trim()).filter(Boolean)) {
        if (logRaw && !/frames \d+\/\d+$/.test(line)) j.log.push(line);
        onLine(line); emit(j);
      }
    };
    p.stdout.on('data', feed); p.stderr.on('data', feed);
    p.on('close', (code) => { j.proc = null; if (buf.trim()) { j.log.push(buf.trim()); onLine(buf.trim()); }
      code === 0 ? resolve(all) : reject(Object.assign(new Error(j.log.slice(-3).join(' · ') || `${cmd} exited ${code}`), { output: all })); });
  });
}
function renderProgress(j) {
  return (line) => {
    let m;
    if ((m = line.match(/voice (\d+)\/(\d+)/))) { j.stage = `Voice-over ${m[1]}/${m[2]}`; j.progress = 0.15 * m[1] / m[2]; }
    else if ((m = line.match(/frames (\d+)\/(\d+)/))) { j.stage = `Animating frames ${m[1]}/${m[2]}`; j.progress = 0.15 + 0.8 * m[1] / m[2]; }
    else if ((m = line.match(/scene (\d+)\/(\d+)/))) { j.stage = `Slides ${m[1]}/${m[2]}`; j.progress = 0.15 + 0.8 * m[1] / m[2]; }
    else if (/sfx:/.test(line)) { j.stage = 'Mixing audio'; j.progress = Math.max(j.progress, 0.96); }
    else if (/preview frames/.test(line)) { j.stage = 'Storyboard ready'; }
  };
}

// ---- API: videos ----
app.get('/api/videos', wrap((req, res) => res.json(listSlugs().map(summary).sort((a, b) => b.updatedAt - a.updatedAt))));
app.get('/api/videos/:slug', wrap((req, res) => {
  const d = vdir(req.params.slug); const spec = readJSON(path.join(d, 'script.json'));
  if (!spec) return res.status(404).json({ error: 'Not found' });
  res.json({ ...summary(req.params.slug), script: spec, previews: previews(req.params.slug), meta: readJSON(path.join(d, 'out', 'meta.json')) });
}));
function validateScript(s) {
  if (!s || typeof s !== 'object') throw Object.assign(new Error('Script must be an object'), { status: 400 });
  if (!Array.isArray(s.scenes) || !s.scenes.length) throw Object.assign(new Error('Add at least one scene'), { status: 400 });
  s.scenes.forEach((sc, i) => { if (!sc.narration?.trim()) throw Object.assign(new Error(`Scene ${i + 1} has no narration`), { status: 400 });
    if (!sc.headline?.trim()) throw Object.assign(new Error(`Scene ${i + 1} has no headline`), { status: 400 }); });
  if (s.style && !STYLES.includes(s.style)) throw Object.assign(new Error('Unknown style'), { status: 400 });
  s.scenes.forEach(validateSceneExtras);
  if (s.musicWorld != null && !MUSIC_WORLDS.includes(s.musicWorld)) throw Object.assign(new Error('Unknown music world'), { status: 400 });
  if (s.music != null && typeof s.music !== 'boolean') throw Object.assign(new Error('music must be true/false (track paths are set by hand in script.json)'), { status: 400 });
  if (s.musicScore != null && (typeof s.musicScore !== 'string' || s.musicScore.length > 20000)) throw Object.assign(new Error('musicScore must be ABC text'), { status: 400 });
}
const MUSIC_WORLDS = ['funk', 'pulse', 'toybox', 'lofi', 'chip', 'techno', 'cinema'];
const bad = (m) => Object.assign(new Error(m), { status: 400 });
const LOOKS = ['pill', 'plain', 'marker', 'box', 'sticker'], ANIMS = ['pop', 'fade', 'slide', 'type', 'none'];
function validateSceneExtras(sc, i) {
  if (sc.media != null) {
    const m = sc.media;
    if (typeof m !== 'object' || !MEDIA_SRC.test(m.src || '')) throw bad(`Scene ${i + 1}: media must be a file uploaded to this video`);
    if (!['image', 'video'].includes(m.kind)) throw bad(`Scene ${i + 1}: media kind must be image or video`);
    if (m.layout != null && !['card', 'full'].includes(m.layout)) throw bad(`Scene ${i + 1}: media layout must be card or full`);
    if (m.start != null && !(m.start >= 0 && m.start < 36000)) throw bad(`Scene ${i + 1}: video start must be ≥ 0`);
  }
  if (sc.overlays != null) {
    if (!Array.isArray(sc.overlays) || sc.overlays.length > 8) throw bad(`Scene ${i + 1}: up to 8 text overlays`);
    sc.overlays.forEach((o, k) => {
      const where = `Scene ${i + 1}, text ${k + 1}`;
      if (typeof o?.text !== 'string' || !o.text.trim() || o.text.length > 160) throw bad(`${where}: text is empty or longer than 160 characters`);
      for (const key of ['x', 'y']) if (!(o[key] >= 0 && o[key] <= 100)) throw bad(`${where}: ${key} must be 0–100`);
      if (o.size != null && !(o.size >= 20 && o.size <= 220)) throw bad(`${where}: size must be 20–220`);
      if (o.look != null && !LOOKS.includes(o.look)) throw bad(`${where}: unknown look`);
      if (o.anim != null && !ANIMS.includes(o.anim)) throw bad(`${where}: unknown animation`);
      for (const key of ['color', 'bg']) if (o[key] != null && !/^#[0-9a-fA-F]{3,8}$/.test(o[key])) throw bad(`${where}: ${key} must be a hex colour`);
      for (const key of ['at', 'dur']) if (o[key] != null && !(o[key] >= 0 && o[key] <= 600)) throw bad(`${where}: ${key} must be seconds`);
    });
  }
}
app.put('/api/videos/:slug', wrap((req, res) => {
  const d = vdir(req.params.slug); if (!fs.existsSync(path.join(d, 'script.json'))) return res.status(404).json({ error: 'Not found' });
  validateScript(req.body); writeJSON(path.join(d, 'script.json'), req.body); res.json(summary(req.params.slug));
}));
const slugify = (t) => (t || 'video').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 50) || 'video';
function uniqueSlug(base) { let s = SLUG.test(base) ? base : 'video'; let k = 2; while (fs.existsSync(path.join(VIDEOS, s))) s = `${base}-${k++}`; return s; }
function blankScript(title, style) {
  const st = settings();
  return { style: style || st.defaultStyle, series: st.series, handle: st.handle, voice: 'Lekha', rate: 175,
    title: title || 'Untitled video', thumbnailText: title || 'Untitled',
    scenes: [{ headline: 'पहला <b>सीन</b>', narration: 'यहाँ अपना पहला वाक्य लिखें।', characters: ['👩🏽‍💼'], icons: ['landmark'] }],
    description: '\n\nयह वीडियो AI टूल्स (स्क्रिप्ट और आवाज़) की मदद से बनाया गया है।', tags: [], hashtags: ['#shorts'] };
}
app.post('/api/videos', wrap((req, res) => {
  const { title, slug, style } = req.body || {};
  const s = uniqueSlug(slug && SLUG.test(slug) ? slug : slugify(title));
  writeJSON(path.join(VIDEOS, s, 'script.json'), blankScript(title, style)); res.json(summary(s));
}));
app.post('/api/videos/:slug/duplicate', wrap((req, res) => {
  const d = vdir(req.params.slug); const spec = readJSON(path.join(d, 'script.json'));
  const s = uniqueSlug(`${req.params.slug}-copy`); writeJSON(path.join(VIDEOS, s, 'script.json'), { ...spec, title: `${spec.title} (copy)` }); res.json(summary(s));
}));
app.post('/api/videos/:slug/archive', wrap((req, res) => {
  const d = vdir(req.params.slug); const dest = path.join(VIDEOS, '_archive', `${req.params.slug}-${Date.now()}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.renameSync(d, dest); res.json({ ok: true, archivedTo: path.relative(ROOT, dest) });
}));

// ---- API: jobs ----
app.post('/api/videos/:slug/preview', wrap((req, res) => {
  const slug = req.params.slug; const d = vdir(slug);
  const j = createJob('preview', slug, 'Storyboard preview', async (j) => {
    for (const f of fs.existsSync(path.join(d, 'out')) ? fs.readdirSync(path.join(d, 'out')) : []) if (f.startsWith('preview-')) fs.rmSync(path.join(d, 'out', f));
    await runProc(j, process.execPath, ['src/render.mjs', `videos/${slug}`], { PREVIEW: 'auto' }, renderProgress(j));
    return { previews: previews(slug) };
  });
  res.json(jobPublic(j));
}));
app.post('/api/videos/:slug/clip', wrap((req, res) => {
  const slug = req.params.slug; const d = vdir(slug); const scene = Math.max(0, parseInt(req.body?.scene ?? 0, 10) || 0);
  const j = createJob('preview', slug, `1-second test · scene ${scene + 1}`, async (j) => {
    await runProc(j, process.execPath, ['src/render.mjs', `videos/${slug}`], { CLIP: `scene:${scene}` }, renderProgress(j));
    const f = path.join(d, 'out', 'clip.mp4');
    return { clipUrl: `/media/${slug}/out/clip.mp4?v=${Math.round(fs.statSync(f).mtimeMs)}`, scene };
  });
  res.json(jobPublic(j));
}));
app.post('/api/videos/:slug/render', wrap((req, res) => {
  const slug = req.params.slug; vdir(slug);
  const j = createJob('render', slug, 'Full render', async (j) => {
    await runProc(j, process.execPath, ['src/render.mjs', `videos/${slug}`], {}, renderProgress(j));
    return summary(slug);
  });
  res.json(jobPublic(j));
}));
app.post('/api/videos/:slug/upload', wrap((req, res) => {
  const slug = req.params.slug; const d = vdir(slug);
  if (!fs.existsSync(path.join(d, 'out', 'final.mp4'))) return res.status(400).json({ error: 'Render the video first' });
  const visibility = ['private', 'public'].includes(req.body?.visibility) ? req.body.visibility : 'private';
  const j = createJob('upload', slug, `YouTube upload (${visibility})`, async (j) => {
    j.stage = 'Uploading to YouTube';
    await runProc(j, process.execPath, ['src/upload-youtube.mjs', `videos/${slug}`, ...(visibility === 'public' ? ['--public'] : [])]);
    return readJSON(path.join(d, 'out', 'youtube.json'));
  }, false);
  res.json(jobPublic(j));
}));
app.post('/api/videos/:slug/instagram', wrap((req, res) => {
  const slug = req.params.slug; const d = vdir(slug);
  if (!fs.existsSync(path.join(d, 'out', 'final.mp4'))) return res.status(400).json({ error: 'Render the video first' });
  if (!envGet().IG_ACCESS_TOKEN) return res.status(400).json({ error: 'Instagram is not connected — see Settings → Instagram' });
  const j = createJob('upload', slug, 'Instagram Reel upload', async (j) => {
    j.stage = 'Uploading to Instagram';
    await runProc(j, process.execPath, ['src/upload-instagram.mjs', `videos/${slug}`], {}, (line) => {
      if (/^Uploading/.test(line)) j.stage = 'Sending video to Instagram';
      if (/^processing:/.test(line)) j.stage = `Instagram is processing (${line.split(': ')[1]})`;
    });
    return readJSON(path.join(d, 'out', 'instagram.json'));
  }, false);
  res.json(jobPublic(j));
}));
app.get('/api/instagram/status', wrap(async (req, res) => {
  if (!envGet().IG_ACCESS_TOKEN) return res.json({ connected: false, reason: 'No IG_ACCESS_TOKEN in .env' });
  const j = { log: [], proc: null };
  try { const out = await runProc(j, process.execPath, ['src/upload-instagram.mjs', '--check']); res.json({ connected: true, ...JSON.parse(out.trim().split('\n').pop()) }); }
  catch (e) { res.json({ connected: false, reason: (e.output || e.message).trim().split('\n').pop().slice(0, 300) }); }
}));
app.post('/api/jobs/:id/cancel', wrap((req, res) => {
  const j = jobs.get(req.params.id); if (!j) return res.status(404).json({ error: 'No such job' });
  if (j.proc) j.proc.kill('SIGTERM'); else if (j.status === 'queued') { j.status = 'error'; j.error = 'Cancelled'; j.stage = 'Cancelled'; emit(j); }
  res.json({ ok: true });
}));
app.get('/api/jobs', (req, res) => res.json([...jobs.values()].map(jobPublic).sort((a, b) => b.createdAt - a.createdAt)));
app.get('/api/jobs/:id', (req, res) => { const j = jobs.get(req.params.id); j ? res.json(jobPublic(j)) : res.status(404).json({ error: 'No such job' }); });
app.get('/api/events', (req, res) => { // Server-Sent Events: every job update
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' }); res.flushHeaders();
  const fn = (j) => res.write(`data: ${JSON.stringify(j)}\n\n`);
  const arr = listeners.get('*') || []; arr.push(fn); listeners.set('*', arr);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => { clearInterval(ping); listeners.set('*', (listeners.get('*') || []).filter((x) => x !== fn)); });
});

// ---- API: AI script generation via Claude Code CLI (uses the user's Claude plan, no API key) ----
// ---- API: per-video media library (images / videos placed in scenes) ----
const MEDIA_SRC = /^media\/[A-Za-z0-9][\w.-]{0,120}\.(jpe?g|png|webp|gif|mp4|mov|m4v|webm)$/;
const MEDIA_KIND = { jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', mp4: 'video', mov: 'video', m4v: 'video', webm: 'video' };
// Magic bytes, so a renamed file can't slip through as an image/video.
function sniff(buf) {
  const h = buf.subarray(0, 16), hex = h.toString('hex'), asc = h.toString('latin1');
  if (hex.startsWith('ffd8ff')) return 'jpg';
  if (hex.startsWith('89504e470d0a1a0a')) return 'png';
  if (asc.startsWith('GIF8')) return 'gif';
  if (asc.startsWith('RIFF') && asc.slice(8, 12) === 'WEBP') return 'webp';
  if (hex.startsWith('1a45dfa3')) return 'webm';
  if (asc.slice(4, 8) === 'ftyp') return /qt/.test(asc.slice(8, 12)) ? 'mov' : 'mp4';
  return null;
}
function mediaInfo(d, file) {
  const ext = file.split('.').pop().toLowerCase(), kind = MEDIA_KIND[ext], f = path.join(d, 'media', file);
  const info = { src: `media/${file}`, name: file, kind, size: fs.statSync(f).size, url: `/media/${path.basename(d)}/media/${encodeURIComponent(file)}` };
  if (kind === 'video') {
    try { info.duration = +(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString()).toFixed(2); } catch {}
    const poster = path.join(d, 'media', '.thumbs', file + '.jpg');
    if (!fs.existsSync(poster)) { fs.mkdirSync(path.dirname(poster), { recursive: true });
      try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.3', '-i', f, '-frames:v', '1', '-vf', 'scale=360:-2', poster]); } catch {} }
    if (fs.existsSync(poster)) info.poster = `/media/${path.basename(d)}/media/.thumbs/${encodeURIComponent(file)}.jpg`;
  }
  return info;
}
app.get('/api/videos/:slug/media', wrap((req, res) => {
  const d = vdir(req.params.slug), m = path.join(d, 'media');
  const files = fs.existsSync(m) ? fs.readdirSync(m).filter((f) => MEDIA_SRC.test('media/' + f)) : [];
  res.json(files.map((f) => mediaInfo(d, f)).sort((a, b) => a.name.localeCompare(b.name)));
}));
app.post('/api/videos/:slug/media', express.raw({ type: () => true, limit: '400mb' }), wrap((req, res) => {
  const d = vdir(req.params.slug); if (!fs.existsSync(path.join(d, 'script.json'))) return res.status(404).json({ error: 'Not found' });
  const buf = req.body; if (!Buffer.isBuffer(buf) || buf.length < 32) return res.status(400).json({ error: 'Empty file' });
  const real = sniff(buf); if (!real) return res.status(415).json({ error: 'Only JPG, PNG, WEBP, GIF, MP4, MOV and WEBM files can be added' });
  const raw = decodeURIComponent(String(req.headers['x-filename'] || 'upload')).split(/[\\/]/).pop();
  const base = raw.replace(/\.[^.]*$/, '').normalize('NFKD').replace(/[^\w-]+/g, '-').replace(/^[-_]+|-+$/g, '').slice(0, 60) || 'file';
  const ext = real === 'jpg' ? 'jpg' : real;
  fs.mkdirSync(path.join(d, 'media'), { recursive: true });
  let name = `${base}.${ext}`, k = 2; while (fs.existsSync(path.join(d, 'media', name))) name = `${base}-${k++}.${ext}`;
  fs.writeFileSync(path.join(d, 'media', name), buf);
  res.json(mediaInfo(d, name));
}));

// The Claude CLI may print diagnostic lines (e.g. "[claude-code:unrecognized_model] {...}") before its
// JSON envelope, so read the last line that parses as the envelope instead of the whole output.
function claudeEnvelope(raw) {
  const lines = String(raw || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('{')).reverse();
  for (const l of lines) { try { const r = JSON.parse(l); if (r && typeof r === 'object' && ('result' in r || r.type === 'result')) return r; } catch {} }
  return null;
}
// First complete JSON object/array in free text (string-aware brace matching), or throws.
function firstJSON(text, open = '{') {
  const close = open === '{' ? '}' : ']'; const t = String(text || '');
  for (let start = t.indexOf(open); start !== -1; start = t.indexOf(open, start + 1)) {
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < t.length; i++) {
      const c = t[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') { if (--depth === 0) { if (c !== close) break; try { return JSON.parse(t.slice(start, i + 1)); } catch { break; } } }
    }
  }
  throw new Error(`No ${open === '{' ? 'JSON object' : 'JSON array'} found`);
}

// ---- API: AI text overlays for one scene (Claude, no tools, ~10–30 s) ----
function askClaude(prompt, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env }; for (const k of Object.keys(env)) if (/^(CLAUDE|ANTHROPIC_)/.test(k)) delete env[k];
    const p = spawn('claude', ['-p', prompt, '--output-format', 'json', '--allowedTools', ''], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = ''; const timer = setTimeout(() => p.kill('SIGTERM'), timeoutMs);
    p.stdout.on('data', (x) => (out += x)); p.stderr.on('data', (x) => (err += x));
    p.on('close', (code) => { clearTimeout(timer);
      const r = claudeEnvelope(out);
      if (code !== 0 || !r || r.is_error) {
        const msg = (r?.result || err || out || '').slice(0, 300);
        return reject(new Error(/authenticat|oauth|log ?in/i.test(msg) ? 'The Claude command-line tool is signed out. Run `claude` in Terminal, type /login, then try again.' : msg || `claude exited ${code}`)); }
      resolve(String(r.result || '')); });
  });
}
app.post('/api/videos/:slug/overlays/suggest', wrap(async (req, res) => {
  const d = vdir(req.params.slug); const spec = readJSON(path.join(d, 'script.json')); if (!spec) return res.status(404).json({ error: 'Not found' });
  const i = +req.body?.index; const sc = spec.scenes?.[i]; if (!sc) return res.status(400).json({ error: 'No such scene' });
  const prompt = `You design on-screen text overlays for a vertical YouTube Short (1080x1920) on the channel ${spec.handle || ''}.\n` +
    `Video title: ${spec.title}\nScene ${i + 1} of ${spec.scenes.length}. Headline already on screen: ${sc.headline.replace(/<[^>]+>/g, '')}\n` +
    `Narration (spoken, with word-by-word captions near the bottom): ${sc.narration}\n` +
    (sc.media ? `The scene shows a ${sc.media.kind} the producer uploaded (${sc.media.layout === 'full' ? 'full background' : 'card in the middle'}).\n` : '') +
    (req.body?.notes ? `Producer's request: ${String(req.body.notes).slice(0, 300)}\n` : '') +
    `Suggest 3 different short overlays (max 5 words each, in the same language as the narration) that add punch without repeating the headline or captions: ` +
    `a key number/date/name, a label, a reaction or a "myth/fact" tag. Only state facts that appear in the narration or headline. ` +
    `Place them where they won't cover the headline (top ~15%) or captions (bottom ~25%): y between 25 and 70.\n` +
    `Reply with ONLY a JSON array, each item: {"text": string, "x": 0-100, "y": 25-70, "size": 48-110, "look": "pill"|"plain"|"marker"|"box"|"sticker", ` +
    `"color": "#rrggbb", "bg": "#rrggbb", "at": seconds after the scene starts (0-4, on the word it belongs to), "anim": "pop"|"fade"|"slide"|"type"}.`;
  const text = await askClaude(prompt);
  let list; try { list = firstJSON(text, '['); } catch { return res.status(502).json({ error: 'Claude did not return usable suggestions — try again' }); }
  const ok = list.slice(0, 4).map((o) => ({ text: String(o.text || '').slice(0, 160), x: Math.min(100, Math.max(0, +o.x || 50)), y: Math.min(100, Math.max(0, +o.y || 50)),
    size: Math.min(220, Math.max(20, +o.size || 72)), look: LOOKS.includes(o.look) ? o.look : 'pill', anim: ANIMS.includes(o.anim) ? o.anim : 'pop',
    color: /^#[0-9a-f]{3,8}$/i.test(o.color) ? o.color : '#ffffff', bg: /^#[0-9a-f]{3,8}$/i.test(o.bg) ? o.bg : '#e63946', at: Math.min(10, Math.max(0, +o.at || 0.3)) }))
    .filter((o) => o.text.trim());
  res.json(ok);
}));

// 12-second sample of a composed music world, cached (the Workspace "Background music" player).
app.get('/api/music-preview/:world.wav', wrap(async (req, res) => {
  const { WORLDS, renderMusic } = await import('../src/music.mjs');
  if (!WORLDS[req.params.world]) return res.status(404).end();
  const dir = path.join(ROOT, 'assets/music-previews'); fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${req.params.world}.wav`);
  if (!fs.existsSync(f)) renderMusic({ world: req.params.world, seconds: 12, out: f });
  res.type('audio/wav').sendFile(f);
}));

app.post('/api/generate', wrap((req, res) => {
  const { topic, style, scenes = 7, notes = '', language } = req.body || {};
  if (!topic?.trim()) return res.status(400).json({ error: 'Topic is required' });
  const st = settings(); const sty = STYLES.includes(style) ? style : st.defaultStyle;
  const skill = fs.readFileSync(path.join(ROOT, '.claude/skills/make-video/SKILL.md'), 'utf8');
  const example = fs.readFileSync(path.join(VIDEOS, sty === 'gold' ? 'question-hour' : sty === 'pixel' ? 'no-confidence-motion' : 'nari-shakti-adhiniyam', 'script.json'), 'utf8');
  const prompt = `You are the scriptwriter for the YouTube channel ${st.handle}. Follow these channel rules:\n\n${skill}\n\n` +
    `Here is an example script.json in the same format:\n${example}\n\n` +
    `Write a NEW script.json about: "${topic.trim()}".\nLanguage of narration and on-screen text: ${language || st.language}. ` +
    `Use "style": "${sty}", "series": "${st.series}", "handle": "${st.handle}", exactly ${Math.min(Math.max(+scenes || 7, 3), 10)} scenes. ` +
    (sty === 'cinematic' ? 'Give every scene a "visual": one sentence describing the shot (what is shown, what moves, what lands on which word); no emoji, characters or icons. ' : '') +
    (sty === 'cinematic' ? '' : sty === 'gold' || sty === 'techui' ? 'Give every scene an "icons" array of 1-2 Lucide icon names (e.g. landmark, scale, gavel, vote, users, clock, file-text, coins, shield, star). ' : 'Give every scene a "characters" array of 1-3 emoji. ') +
    (notes ? `Extra instructions from the producer: ${notes}\n` : '') +
    `Verify any facts you are not sure about with web search; leave out anything you cannot verify. ` +
    `Also include a top-level "slug": a short English kebab-case id for the folder (e.g. "anti-defection-law"). ` +
    `Respond with ONLY the JSON object — no markdown fences, no commentary.`;
  const j = createJob('generate', null, `AI script: ${topic.trim().slice(0, 60)}`, async (j) => {
    j.stage = 'Claude is writing the script';
    let out;
    try { // Strip variables inherited from a Claude desktop/agent session so the CLI uses the user's own login.
      const clean = Object.fromEntries(Object.keys(process.env).filter((k) => /^(CLAUDE|ANTHROPIC_)/.test(k)).map((k) => [k, null]));
      out = await runProc(j, 'claude', ['-p', prompt, '--output-format', 'json', '--allowedTools', 'WebSearch,WebFetch'], clean, () => {}); }
    catch (e) {
      const raw = e.output || ''; let msg = '';
      msg = claudeEnvelope(raw)?.result || '';
      if (/authenticat|oauth|log ?in|not logged/i.test(msg + raw))
        throw new Error('The Claude command-line tool is signed out. Open Terminal, run `claude`, type /login and sign in, then try again.');
      throw new Error(msg || e.message);
    }
    const env = claudeEnvelope(out); if (env?.is_error) throw new Error(env.result || 'Claude returned an error');
    let script; try { script = firstJSON(env ? String(env.result ?? '') : out, '{'); } catch { throw new Error('Claude did not return a usable script — try again'); }
    script.style = sty; script.handle = st.handle; script.series = script.series || st.series;
    validateScript(script);
    const wanted = SLUG.test(script.slug || '') ? script.slug : slugify(script.title?.replace(/#\w+/g, '') || topic);
    delete script.slug;
    const s2 = uniqueSlug(wanted && wanted !== 'video' ? wanted : `video-${Date.now().toString(36)}`);
    writeJSON(path.join(VIDEOS, s2, 'script.json'), script); j.slug = s2;
    return { slug: s2 };
  }, false);
  res.json(jobPublic(j));
}));

// ---- API: design a cinematic video with Claude (make-cinematic skill, HyperFrames) ----
app.post('/api/videos/:slug/design', wrap((req, res) => {
  const slug = req.params.slug; const d = vdir(slug); const spec = readJSON(path.join(d, 'script.json'));
  if (!spec) return res.status(404).json({ error: 'Not found' });
  if (spec.style !== 'cinematic') return res.status(400).json({ error: 'Only cinematic videos are designed this way' });
  const redo = !!req.body?.redo;
  const prompt = `Use the make-cinematic skill to ${redo && fs.existsSync(path.join(d, 'hf', 'index.html')) ? 'improve' : 'design'} the cinematic video in videos/${slug} ` +
    `(script: videos/${slug}/script.json — keep its narration and facts unchanged). Follow the skill end to end without stopping to ask: ` +
    `node src/hf-prep.mjs, init the HyperFrames project with --skip-skills, SPEC.md, one composition per scene, node src/hf-captions.mjs, ` +
    `check for reels and shorts (fix every error), a 1-second test render of the hardest moment, snapshot --review and REVIEW.md with every P0 fixed, ` +
    `then the delivery render with: node src/render.mjs videos/${slug}. ` +
    `Rules: HYPERFRAMES_NO_TELEMETRY=1 on every HyperFrames command, no usage notes or feedback, never install or update skills, ` +
    `If a scene has "media" (a file in videos/${slug}/media/) copy it into hf/assets and use it in that scene (muted video / image, per its layout), and render each "overlays" item as on-screen text at its x/y % position and time. ` +
    `no uploads, no HeyGen sign-in. ${req.body?.notes ? 'Producer notes: ' + String(req.body.notes).slice(0, 500) : ''} ` +
    `Finish with one line: DESIGNED <seconds> or FAILED <reason>.`;
  const tools = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'WebSearch', 'WebFetch',
    'Bash(node:*)', 'Bash(ffmpeg:*)', 'Bash(ffprobe:*)', 'Bash(ls:*)', 'Bash(cp:*)', 'Bash(mkdir:*)', 'Bash(python3:*)', 'Bash(cat:*)', 'Bash(rm:*)',
    'Bash(HYPERFRAMES_NO_TELEMETRY=1 node:*)'].join(',');
  const j = createJob('design', slug, `Design with Claude (cinematic)`, async (j) => {
    j.stage = 'Claude is reading the HyperFrames skills';
    const clean = Object.fromEntries(Object.keys(process.env).filter((k) => /^(CLAUDE|ANTHROPIC_)/.test(k)).map((k) => [k, null]));
    let result = '';
    await runProc(j, 'claude', ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--allowedTools', tools, '--permission-mode', 'acceptEdits'],
      { ...clean, HYPERFRAMES_NO_TELEMETRY: '1' }, (line) => {
        let ev; try { ev = JSON.parse(line); } catch { return; }
        if (ev.type === 'assistant') for (const c of ev.message?.content || []) {
          if (c.type === 'tool_use') {
            const what = c.name === 'Bash' ? (c.input?.command || '').replace(/\s+/g, ' ').slice(0, 90) : c.name === 'Skill' ? `skill ${c.input?.skill || ''}` : `${c.name} ${(c.input?.file_path || c.input?.pattern || '').toString().split('/').slice(-2).join('/')}`;
            j.stage = what; j.log.push('→ ' + what);
            if (/hf-prep/.test(what)) j.progress = 0.1; else if (/SPEC\.md/.test(what)) j.progress = 0.2;
            else if (/compositions\//.test(what)) j.progress = Math.max(j.progress, 0.35); else if (/ check/.test(what)) j.progress = Math.max(j.progress, 0.6);
            else if (/snapshot/.test(what)) j.progress = Math.max(j.progress, 0.75); else if (/render\.mjs/.test(what)) j.progress = Math.max(j.progress, 0.9);
          } else if (c.type === 'text' && c.text?.trim()) j.log.push(c.text.trim().slice(0, 400));
        }
        if (ev.type === 'result') { result = ev.result || ''; if (ev.is_error) j.log.push('error: ' + result.slice(0, 300)); }
      }, { logRaw: false });
    if (/authenticat|oauth|not logged/i.test(result)) throw new Error('The Claude command-line tool is signed out. In Terminal run `claude`, then /login.');
    if (!fs.existsSync(path.join(d, 'hf', 'index.html'))) throw new Error(result.match(/FAILED.*$/m)?.[0] || 'Claude finished without building the film — see the log');
    return { ...summary(slug), note: result.match(/(DESIGNED|FAILED).*$/m)?.[0] || '' };
  }, false);
  res.json(jobPublic(j));
}));

// ---- API: styles, settings, voices, system ----
app.get('/api/styles', (req, res) => {
  const sheets = fs.existsSync(path.join(ROOT, 'style_sheets')) ? fs.readdirSync(path.join(ROOT, 'style_sheets')).filter((f) => f.endsWith('.json')) : [];
  res.json({ styles: STYLES, sheets: sheets.map((f) => ({ file: `style_sheets/${f}`, ...readJSON(path.join(ROOT, 'style_sheets', f), {}) })),
    channelSheet: readJSON(path.join(ROOT, 'style_sheet.json'), {}) });
});
app.put('/api/stylesheet', wrap((req, res) => {
  const j = req.body; if (!j || typeof j !== 'object') return res.status(400).json({ error: 'Invalid sheet' });
  writeJSON(path.join(ROOT, 'style_sheet.json'), j); res.json({ ok: true });
}));
app.get('/api/icons', (req, res) => {
  const dir = path.join(ROOT, 'node_modules/lucide-static/icons');
  res.json(fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)));
});
app.get('/icons/:name.svg', (req, res) => {
  if (!/^[a-z0-9-]+$/.test(req.params.name)) return res.status(400).end();
  res.sendFile(path.join(ROOT, 'node_modules/lucide-static/icons', `${req.params.name}.svg`), (e) => e && res.status(404).end());
});
function envGet() { return Object.fromEntries((fs.existsSync(path.join(ROOT, '.env')) ? fs.readFileSync(path.join(ROOT, '.env'), 'utf8') : '').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])); }
function envSet(key, val) {
  const f = path.join(ROOT, '.env'); let s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  s = new RegExp(`^${key}=.*$`, 'm').test(s) ? s.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${val}`) : s + `\n${key}=${val}\n`;
  fs.writeFileSync(f, s, { mode: 0o600 });
}
app.get('/api/settings', (req, res) => {
  const env = envGet();
  res.json({ ...settings(), voiceProvider: env.ELEVENLABS_API_KEY ? 'elevenlabs' : 'macOS say (Lekha)', voiceId: env.ELEVENLABS_VOICE_ID || '',
    youtube: { clientConfigured: fs.existsSync(path.join(ROOT, 'client_secret.json')), loggedIn: fs.existsSync(path.join(ROOT, '.tokens/youtube.json')) } });
});
app.put('/api/settings', wrap((req, res) => {
  const { handle, series, defaultStyle, language, voiceId } = req.body || {};
  const cur = readJSON(SETTINGS, {});
  writeJSON(SETTINGS, { ...cur, ...(handle ? { handle } : {}), ...(series ? { series } : {}), ...(STYLES.includes(defaultStyle) ? { defaultStyle } : {}), ...(language ? { language } : {}) });
  if (voiceId !== undefined) { if (voiceId && !/^[A-Za-z0-9]{10,40}$/.test(voiceId)) return res.status(400).json({ error: 'Invalid voice id' }); envSet('ELEVENLABS_VOICE_ID', voiceId); }
  res.json({ ok: true });
}));
app.get('/api/voices', wrap(async (req, res) => {
  const key = envGet().ELEVENLABS_API_KEY; if (!key) return res.json([]);
  const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': key } });
  if (!r.ok) return res.status(502).json({ error: `ElevenLabs ${r.status}` });
  res.json((await r.json()).voices.map((v) => ({ id: v.voice_id, name: v.name, gender: v.labels?.gender || '', accent: v.labels?.accent || '', language: v.labels?.language || '', preview: v.preview_url })));
}));
app.get('/api/system', (req, res) => {
  const tool = (c, a = ['--version']) => { try { return execFileSync(c, a, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n')[0].slice(0, 60); } catch { return null; } };
  res.json({ node: process.version, ffmpeg: tool('ffmpeg', ['-version']), ytdlp: tool('yt-dlp'), claude: tool('claude'), chrome: fs.existsSync('/Applications/Google Chrome.app'), root: ROOT });
});

// ---- media + UI ----
app.use('/media', (req, res, next) => {
  const rel = decodeURIComponent(req.path).replace(/^\/+/, '');
  if (!/^[a-z0-9][a-z0-9-]*\/out\/[\w.-]+\.(mp4|png|jpg)$/.test(rel) && !/^[a-z0-9][a-z0-9-]*\/media\/(\.thumbs\/)?[A-Za-z0-9][\w.-]*\.(jpe?g|png|webp|gif|mp4|mov|m4v|webm)$/.test(rel)) return res.status(404).end();
  res.sendFile(path.join(VIDEOS, rel), { acceptRanges: true }, (e) => e && !res.headersSent && res.status(404).end());
});
app.use('/style-samples', express.static(path.join(ROOT, 'studio', 'style-samples')));
app.use(express.static(DIST, { index: 'index.html' }));
app.get(/^\/(?!api|media).*/, (req, res) => res.sendFile(path.join(DIST, 'index.html')));

app.listen(PORT, '127.0.0.1', () => console.log(`Video Studio running → http://localhost:${PORT}`));
