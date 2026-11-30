// Publish videos/<slug>/out/final.mp4 as an Instagram Reel.
// Default: "Instagram API with Instagram Login" (graph.instagram.com) — needs only an Instagram
// Professional account + a token from your Meta app; no Facebook Page, no public file hosting
// (the video is sent directly with Meta's resumable upload).
//
// Usage: node src/upload-instagram.mjs videos/<slug> [--check] [--url https://public/file.mp4]
//   --check   only verify the token and print the connected account
// .env: IG_ACCESS_TOKEN (required), IG_USER_ID (optional, auto-detected),
//       IG_GRAPH_HOST (default graph.instagram.com; graph.facebook.com for Facebook-Login tokens), IG_GRAPH_VERSION
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

const TOKEN = process.env.IG_ACCESS_TOKEN;
const HOST = process.env.IG_GRAPH_HOST || 'graph.instagram.com';
const VER = process.env.IG_GRAPH_VERSION || 'v24.0';
const GRAPH = `https://${HOST}/${VER}`;
if (!TOKEN) { console.error('Set IG_ACCESS_TOKEN in .env (see README → Connect Instagram).'); process.exit(1); }

async function api(method, p, params = {}) {
  const url = new URL(GRAPH + p);
  Object.entries({ ...params, access_token: TOKEN }).forEach(([k, v]) => url.searchParams.set(k, v));
  const r = await fetch(url, { method });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`${j.error?.message || r.statusText}${j.error?.code ? ` (code ${j.error.code})` : ''}`);
  return j;
}

async function account() {
  if (HOST.includes('instagram')) {
    const me = await api('GET', '/me', { fields: 'user_id,username,account_type,media_count' });
    return { id: process.env.IG_USER_ID || me.user_id || me.id, username: me.username, type: me.account_type, media: me.media_count };
  }
  const id = process.env.IG_USER_ID;
  if (!id) throw new Error('With graph.facebook.com tokens, set IG_USER_ID in .env');
  const me = await api('GET', `/${id}`, { fields: 'username,media_count' });
  return { id, username: me.username, media: me.media_count };
}

const args = process.argv.slice(2);
const acct = await account();
if (args.includes('--check')) {
  console.log(JSON.stringify({ ok: true, ...acct, host: HOST }));
  process.exit(0);
}

const dir = path.resolve(args.find((a) => !a.startsWith('--')) || 'videos/sample');
const out = path.join(dir, 'out');
const file = path.join(out, 'final.mp4');
const meta = JSON.parse(fs.readFileSync(path.join(out, 'meta.json'), 'utf8'));
const publicUrl = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;

const caption = [meta.title.replace(/#shorts/gi, '').trim(), '', meta.description, '',
  (meta.hashtags || []).filter((h) => !/shorts/i.test(h)).join(' ')].join('\n').slice(0, 2200);
console.log(`Account: @${acct.username}`);

let container;
if (publicUrl) {
  ({ id: container } = await api('POST', `/${acct.id}/media`, { media_type: 'REELS', video_url: publicUrl, caption, share_to_feed: 'true' }));
} else {
  // Resumable upload: create container, then send the bytes straight to Meta.
  const c = await api('POST', `/${acct.id}/media`, { media_type: 'REELS', upload_type: 'resumable', caption, share_to_feed: 'true' });
  container = c.id;
  const size = fs.statSync(file).size;
  console.log(`Uploading ${(size / 1e6).toFixed(1)} MB…`);
  const r = await fetch(c.uri || `https://rupload.facebook.com/ig-api-upload/${VER}/${container}`, {
    method: 'POST', headers: { Authorization: `OAuth ${TOKEN}`, offset: '0', file_size: String(size) }, body: fs.readFileSync(file),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false || j.error) throw new Error(`Video upload failed: ${j.error?.message || j.debug_info?.message || r.statusText}`);
}

for (let i = 0; i < 90; i++) { // Instagram transcodes the Reel (usually < 1 min)
  const { status_code, status } = await api('GET', `/${container}`, { fields: 'status_code,status' });
  console.log(`processing: ${status_code}`);
  if (status_code === 'FINISHED') break;
  if (status_code === 'ERROR' || status_code === 'EXPIRED') throw new Error(`Instagram could not process the video: ${status || status_code}`);
  if (i === 89) throw new Error('Timed out waiting for Instagram to process the video');
  await new Promise((r) => setTimeout(r, 5000));
}
const { id } = await api('POST', `/${acct.id}/media_publish`, { creation_id: container });
const { permalink } = await api('GET', `/${id}`, { fields: 'permalink' });
console.log(`✅ ${permalink}`);
fs.writeFileSync(path.join(out, 'instagram.json'), JSON.stringify({ id, permalink, username: acct.username, at: new Date() }, null, 2));
process.exit(0);
