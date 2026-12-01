// Quick looks at a cinematic (HyperFrames) video without a full render — used by the studio's
// Storyboard and "Test 1s" buttons.
//   node src/hf-quick.mjs videos/<slug> preview          → out/preview-<t>.png, one per scene (hyperframes snapshot)
//   node src/hf-quick.mjs videos/<slug> clip scene:N     → out/clip.mp4, 1.5 s of scene N with sound (draft range render)
//   node src/hf-quick.mjs videos/<slug> clip 12.4,1.5    → out/clip.mp4 for an explicit start,duration
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [, , dirArg, mode, spec] = process.argv;
const dir = path.resolve(dirArg || ''); const hf = path.join(dir, 'hf'); const out = path.join(dir, 'out');
if (!fs.existsSync(path.join(hf, 'index.html'))) { console.error('This cinematic video has not been designed yet — use "Design with Claude" first.'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const LAUNCHER = path.join(process.env.HOME || '', '.claude/skills/hyperframes/scripts/plugin-cli.mjs');
const [bin, pre] = fs.existsSync(LAUNCHER) ? [process.execPath, [LAUNCHER]] : ['npx', ['-y', 'hyperframes@latest']];
const env = { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };
const hfRun = (args, opts = {}) => execFileSync(bin, [...pre, ...args], { cwd: hf, env, maxBuffer: 64 << 20, ...opts }).toString();
const timingFile = path.join(hf, 'assets/timing.json');
const timing = fs.existsSync(timingFile) ? JSON.parse(fs.readFileSync(timingFile, 'utf8')) : null;
const total = timing?.total ?? parseFloat((fs.readFileSync(path.join(hf, 'index.html'), 'utf8').match(/data-composition-id="main"[^>]*data-duration="([\d.]+)"/) || [])[1] || '30');

if (mode === 'preview') {
  const times = timing
    ? timing.scenes.map((s) => +(s.start + Math.min(s.dur * 0.7, 3.5)).toFixed(2))
    : Array.from({ length: 6 }, (_, k) => +((total * (k + 0.5)) / 6).toFixed(2));
  const res = JSON.parse(hfRun(['snapshot', '--at', times.join(','), '--json'], { stdio: ['ignore', 'pipe', 'ignore'] }));
  for (const f of fs.readdirSync(out)) if (f.startsWith('preview-')) fs.rmSync(path.join(out, f));
  const frames = (res.frames || []).filter((f) => /frame-\d+-at-/.test(f.path)).slice(0, times.length);
  frames.forEach((f, k) => fs.copyFileSync(f.path, path.join(out, `preview-${times[k]}.png`)));
  console.log(`preview frames: ${times.slice(0, frames.length).join(', ')}`);
} else if (mode === 'clip') {
  let start = 0, dur = 1.5;
  if (/^scene:\d+$/.test(spec || '')) {
    const k = +spec.slice(6); const s = timing?.scenes?.[Math.min(k, (timing?.scenes?.length || 1) - 1)];
    start = s ? s.start + Math.min(0.4, s.dur / 4) : 0;
  } else if (spec) [start, dur] = spec.split(',').map(Number);
  start = Math.max(0, Math.min(start, total - 0.5)); const end = Math.min(total, start + dur);
  console.log(`rendering ${start.toFixed(2)}s → ${end.toFixed(2)}s (draft)…`);
  hfRun(['render', '--start', start.toFixed(2), '--end', end.toFixed(2), '--quality', 'draft', '-o', path.join(out, 'clip.mp4')], { stdio: ['ignore', 'pipe', 'pipe'] });
  console.log(`✅ clip ${path.join(out, 'clip.mp4')} (${start.toFixed(2)}s → ${end.toFixed(2)}s)`);
} else { console.error('mode must be preview or clip'); process.exit(1); }
process.exit(0);
