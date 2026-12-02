// Upload videos/<slug>/out/final.mp4 to YouTube (free YouTube Data API v3).
// Usage: node src/upload-youtube.mjs videos/<slug> [--public] [--schedule 2026-12-01T18:30:00+05:30]
// First run opens a browser for Google sign-in; token is cached in .tokens/youtube.json.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { google } from 'googleapis';
import 'dotenv/config';

const dir = path.resolve(process.argv[2] || 'videos/sample');
const args = process.argv.slice(3);
const isPublic = args.includes('--public');
const scheduleAt = args.includes('--schedule') ? args[args.indexOf('--schedule') + 1] : null;
const out = path.join(dir, 'out');
const meta = JSON.parse(fs.readFileSync(path.join(out, 'meta.json'), 'utf8'));

const secretFile = process.env.YT_CLIENT_SECRET_FILE || 'client_secret.json';
if (!fs.existsSync(secretFile)) {
  console.error(`Missing ${secretFile}. See README → "Connect YouTube".`); process.exit(1);
}
const { installed, web } = JSON.parse(fs.readFileSync(secretFile, 'utf8'));
const cfg = installed || web;
const PORT = 53682, REDIRECT = `http://localhost:${PORT}`;
const auth = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, REDIRECT);
const tokenFile = '.tokens/youtube.json';

async function login() {
  if (fs.existsSync(tokenFile)) { auth.setCredentials(JSON.parse(fs.readFileSync(tokenFile, 'utf8'))); return; }
  const url = auth.generateAuthUrl({ access_type: 'offline', prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube', 'https://www.googleapis.com/auth/yt-analytics.readonly'] });
  const code = await new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const c = new URL(req.url, REDIRECT).searchParams.get('code');
      res.end('YouTube connected. You can close this tab.'); srv.close(); resolve(c);
    }).listen(PORT, () => { console.log('Opening browser for Google sign-in…'); execFile('open', [url]); });
  });
  const { tokens } = await auth.getToken(code);
  fs.mkdirSync('.tokens', { recursive: true }); fs.writeFileSync(tokenFile, JSON.stringify(tokens));
  auth.setCredentials(tokens);
}
auth.on('tokens', (t) => {
  const old = fs.existsSync(tokenFile) ? JSON.parse(fs.readFileSync(tokenFile, 'utf8')) : {};
  fs.mkdirSync('.tokens', { recursive: true }); fs.writeFileSync(tokenFile, JSON.stringify({ ...old, ...t }));
});

await login();
const yt = google.youtube({ version: 'v3', auth });
const description = [meta.description, '', (meta.hashtags || []).join(' ')].join('\n').trim();
const status = scheduleAt
  ? { privacyStatus: 'private', publishAt: new Date(scheduleAt).toISOString() }
  : { privacyStatus: isPublic ? 'public' : 'private' };

console.log(`Uploading "${meta.title}" as ${scheduleAt ? 'scheduled ' + scheduleAt : status.privacyStatus}…`);
const res = await yt.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: { title: meta.title.slice(0, 100), description: description.slice(0, 5000), tags: meta.tags, categoryId: '27', defaultLanguage: 'hi' },
    status: { ...status, selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
  },
  media: { body: fs.createReadStream(path.join(out, 'final.mp4')) },
});
const id = res.data.id;
console.log(`✅ https://youtu.be/${id}`);

const thumb = path.join(out, 'thumbnail.png');
if (fs.existsSync(thumb)) {
  try { await yt.thumbnails.set({ videoId: id, media: { body: fs.createReadStream(thumb) } }); console.log('thumbnail set'); }
  catch (e) { console.log('thumbnail skipped (channel must be phone-verified):', e.message); }
}
fs.writeFileSync(path.join(out, 'youtube.json'), JSON.stringify({ id, url: `https://youtu.be/${id}`, at: new Date() }, null, 2));

process.exit(0);
