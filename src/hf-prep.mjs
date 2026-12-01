// Cinematic mode, step 1: turn script.json into what a HyperFrames composition needs.
//   videos/<slug>/hf/assets/voice.wav   — Devi's narration for all scenes, back to back (ElevenLabs, cached)
//   videos/<slug>/hf/assets/timing.json — scene starts/durations + per-word start times for captions
// Claude then designs videos/<slug>/hf/ (index.html + compositions/) with the /hyperframes skill,
// sized 1080×1920, with data-duration = timing.total, and `<audio id="voice" src="assets/voice.wav">`.
// Usage: node src/hf-prep.mjs videos/<slug>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import 'dotenv/config';
import { synth, provider } from './tts.mjs';

const dir = path.resolve(process.argv[2] || '');
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'script.json'), 'utf8'));
const hf = path.join(dir, 'hf'); const assets = path.join(hf, 'assets'); const tmp = path.join(dir, 'out', 'tmp-hf');
fs.mkdirSync(assets, { recursive: true }); fs.mkdirSync(tmp, { recursive: true });
const dur = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

console.log(`voice: ${provider(spec)}`);
const scenes = []; let clock = 0;
for (const [i, sc] of spec.scenes.entries()) {
  process.stdout.write(`\r  voice ${i + 1}/${spec.scenes.length}`);
  const v = await synth(sc.narration, spec, path.join(tmp, `${String(i).padStart(2, '0')}.wav`), 0.45);
  const words = [...sc.narration.matchAll(/\S+/g)].map((m) => ({ w: m[0], start: +(clock + v.times(m.index)).toFixed(3) }));
  scenes.push({ i, start: +clock.toFixed(3), dur: +v.dur.toFixed(3), headline: sc.headline, narration: sc.narration, words, wav: v.wav });
  clock += v.dur;
}
console.log('');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...scenes.flatMap((s) => ['-i', s.wav]), '-filter_complex',
  `${scenes.map((_, k) => `[${k}:a]`).join('')}concat=n=${scenes.length}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '[a]', '-ar', '48000', path.join(assets, 'voice.wav')]);
const timing = { total: +dur(path.join(assets, 'voice.wav')).toFixed(3), fps: 30, width: 1080, height: 1920,
  safeZone: { top: 288, bottom: 1248, left: 120, right: 888 }, handle: spec.handle, series: spec.series,
  scenes: scenes.map(({ wav, ...s }) => s) };
fs.writeFileSync(path.join(assets, 'timing.json'), JSON.stringify(timing, null, 2));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`✅ ${path.relative(process.cwd(), assets)}/voice.wav (${timing.total}s) + timing.json — ${scenes.length} scenes, ${scenes.reduce((a, s) => a + s.words.length, 0)} words`);
process.exit(0);
