// Set (or replace) the YouTube thumbnail of an already-uploaded video.
// Usage: node src/set-thumbnail.mjs videos/<slug> [path/to/image.png]
// Uses the video id saved in videos/<slug>/out/youtube.json and the cached login in .tokens/youtube.json.
import fs from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import 'dotenv/config';

const dir = path.resolve(process.argv[2] || '');
const out = path.join(dir, 'out');
const img = path.resolve(process.argv[3] || path.join(out, 'thumbnail.png'));
const { id } = JSON.parse(fs.readFileSync(path.join(out, 'youtube.json'), 'utf8'));
const { installed, web } = JSON.parse(fs.readFileSync(process.env.YT_CLIENT_SECRET_FILE || 'client_secret.json', 'utf8'));
const cfg = installed || web;
const tokenFile = '.tokens/youtube.json';
if (!fs.existsSync(tokenFile)) { console.error('Not logged in yet — run an upload first.'); process.exit(1); }
const auth = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, 'http://localhost:53682');
auth.setCredentials(JSON.parse(fs.readFileSync(tokenFile, 'utf8')));
auth.on('tokens', (t) => fs.writeFileSync(tokenFile, JSON.stringify({ ...JSON.parse(fs.readFileSync(tokenFile, 'utf8')), ...t })));

await google.youtube({ version: 'v3', auth }).thumbnails.set({ videoId: id, media: { body: fs.createReadStream(img) } });
console.log(`✅ thumbnail set on https://youtu.be/${id}`);

process.exit(0);
