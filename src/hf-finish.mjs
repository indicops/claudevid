// Cinematic mode, last step: render the HyperFrames project and hand it to the normal pipeline
// (out/final.mp4 + thumbnail.png + meta.json), so the studio player and the YouTube/Instagram uploaders work.
// Usage: node src/hf-finish.mjs videos/<slug> [--quality draft|looks|delivery]
// The HyperFrames CLI is run from npm (pinned via HF_CLI_VERSION, default latest) inside videos/<slug>/hf.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import 'dotenv/config';
import { musicFor, renderMusic, duckFilter } from './music.mjs';

const dir = path.resolve(process.argv[2] || '');
const q = process.argv.includes('--quality') ? process.argv[process.argv.indexOf('--quality') + 1] : 'delivery';
const hf = path.join(dir, 'hf'); const out = path.join(dir, 'out');
if (!fs.existsSync(path.join(hf, 'index.html'))) { console.error('No HyperFrames project at videos/<slug>/hf — ask Claude to design it (make-cinematic skill).'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };
// Prefer the installed skill's launcher (pins a safe CLI release); fall back to npx.
const LAUNCHER = path.join(process.env.HOME || '', '.claude/skills/hyperframes/scripts/plugin-cli.mjs');
const useLauncher = fs.existsSync(LAUNCHER);
const cli = useLauncher ? [LAUNCHER] : ['-y', `hyperframes@${process.env.HF_CLI_VERSION || 'latest'}`];
const bin = useLauncher ? process.execPath : 'npx';
const raw = path.join(out, 'hf-render.mp4');

console.log('checking composition…');
try { execFileSync(bin, [...cli, 'check', '--json', '--safe-zone', 'reels'], { cwd: hf, env, stdio: ['ignore', 'pipe', 'pipe'] }); }
catch (e) { console.log('check reported issues (continuing):', (e.stdout || '').toString().slice(0, 400)); }
console.log(`rendering (${q})…`);
execFileSync(bin, [...cli, 'render', '--quality', q, '-o', raw], { cwd: hf, env, stdio: 'inherit' });

const final = path.join(out, 'final.mp4');
// Music bed (src/music.mjs), unless the HyperFrames project already carries its own music track or the script says no.
const html = fs.readFileSync(path.join(hf, 'index.html'), 'utf8');
const sheet = fs.existsSync('style_sheet.json') ? JSON.parse(fs.readFileSync('style_sheet.json', 'utf8')) : {};
const m = /<audio[^>]+id="[^"]*music/i.test(html) ? null : musicFor(spec, 'cinematic', sheet);
const rawDur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', raw]).toString());
if (m) {
  const bed = renderMusic({ ...m, seconds: rawDur, out: path.join(out, 'music.wav') });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-i', bed, '-filter_complex', `${duckFilter(sheet.music?.volume ?? 0.32)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final]);
  fs.rmSync(bed, { force: true }); console.log(`music: composed · ${m.world}`);
} else {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final]);
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', final, '-frames:v', '1', '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720', path.join(out, 'thumbnail.png')]);
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ title: spec.title, description: spec.description, tags: spec.tags || [], hashtags: spec.hashtags || [] }, null, 2));
fs.rmSync(raw, { force: true });
const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', final]).toString());
console.log(`\n✅ ${final}  (${d.toFixed(1)}s)`);
process.exit(0);
