// Publish videos/<slug>/out/final.mp4 as an Instagram Reel (free Instagram Graph API).
// Instagram fetches the video from a PUBLIC URL, so we first copy it to your own web server
// (e.g. your existing EC2 box) with scp, then hand Instagram that URL.
// Usage: node src/upload-instagram.mjs videos/<slug> [--url https://already/public/file.mp4]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import 'dotenv/config';

const { IG_USER_ID, IG_ACCESS_TOKEN, PUBLIC_SCP_TARGET, PUBLIC_BASE_URL } = process.env;
const GRAPH = `https://${process.env.IG_GRAPH_HOST || 'graph.facebook.com'}/${process.env.IG_GRAPH_VERSION || 'v22.0'}`;
if (!IG_USER_ID || !IG_ACCESS_TOKEN) { console.error('Set IG_USER_ID and IG_ACCESS_TOKEN in .env (see README).'); process.exit(1); }

const dir = path.resolve(process.argv[2] || 'videos/sample');
const args = process.argv.slice(3);
const out = path.join(dir, 'out');
const meta = JSON.parse(fs.readFileSync(path.join(out, 'meta.json'), 'utf8'));

let videoUrl = args.includes('--url') ? args[args.indexOf('--url') + 1] : null;
if (!videoUrl) {
  if (!PUBLIC_SCP_TARGET || !PUBLIC_BASE_URL) { console.error('Set PUBLIC_SCP_TARGET + PUBLIC_BASE_URL in .env, or pass --url'); process.exit(1); }
  const name = `${path.basename(dir)}-${Date.now()}.mp4`;
  console.log(`Copying video to ${PUBLIC_SCP_TARGET}/${name} …`);
  execFileSync('scp', [path.join(out, 'final.mp4'), `${PUBLIC_SCP_TARGET.replace(/\/$/, '')}/${name}`], { stdio: 'inherit' });
  videoUrl = `${PUBLIC_BASE_URL.replace(/\/$/, '')}/${name}`;
}

async function api(method, p, params) {
  const url = new URL(GRAPH + p);
  Object.entries({ ...params, access_token: IG_ACCESS_TOKEN }).forEach(([k, v]) => url.searchParams.set(k, v));
  const r = await fetch(url, { method });
  const j = await r.json();
  if (j.error) throw new Error(`${j.error.message} (code ${j.error.code})`);
  return j;
}

const caption = [meta.title.replace(/#shorts/gi, '').trim(), '', meta.description, '', (meta.hashtags || []).filter((h) => !/shorts/i.test(h)).join(' ')].join('\n').slice(0, 2200);
console.log('Creating Reel container…');
const { id: container } = await api('POST', `/${IG_USER_ID}/media`, { media_type: 'REELS', video_url: videoUrl, caption, share_to_feed: 'true' });

for (let i = 0; i < 60; i++) {           // Instagram processes the video (usually < 1 min)
  const { status_code } = await api('GET', `/${container}`, { fields: 'status_code' });
  process.stdout.write(`\rprocessing: ${status_code}   `);
  if (status_code === 'FINISHED') break;
  if (status_code === 'ERROR') throw new Error('Instagram could not process the video (check that the URL is public and the file is H.264/AAC)');
  await new Promise((r) => setTimeout(r, 5000));
}
const { id } = await api('POST', `/${IG_USER_ID}/media_publish`, { creation_id: container });
const { permalink } = await api('GET', `/${id}`, { fields: 'permalink' });
console.log(`\n✅ ${permalink}`);
fs.writeFileSync(path.join(out, 'instagram.json'), JSON.stringify({ id, permalink, at: new Date() }, null, 2));
