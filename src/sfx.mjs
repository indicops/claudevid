// Sound effects synthesized locally with ffmpeg (no downloads, no licensing questions).
// whoosh = shaped pink-noise swell for transitions, hit = pitch-dropping sub boom for big numbers,
// pop = short bright blip for sound-effect bursts.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = path.resolve('assets/sfx');
const RECIPES = {
  whoosh: ['-f', 'lavfi', '-i', 'anoisesrc=d=0.7:c=pink:a=0.9:r=44100',
    '-af', 'highpass=f=250,lowpass=f=5000,bandpass=f=1400:width_type=o:w=2.2,volume=20,afade=t=in:d=0.42:curve=exp,afade=t=out:st=0.42:d=0.28,aecho=0.6:0.4:40:0.25'],
  hit: ['-f', 'lavfi', '-i', "aevalsrc='0.95*sin(2*PI*(45*t+(70/16)*(1-exp(-16*t))))*exp(-4.5*t)+0.35*(random(0)*2-1)*exp(-90*t)':d=0.9:s=44100",
    '-af', 'lowpass=f=900,volume=1.4'],
  pop: ['-f', 'lavfi', '-i', "aevalsrc='0.7*sin(2*PI*(520*t+(1100/38)*(1-exp(-38*t))))*exp(-16*t)':d=0.32:s=44100",
    '-af', 'highpass=f=200'],
};

export function sfxFile(name) {
  fs.mkdirSync(DIR, { recursive: true });
  const f = path.join(DIR, `${name}.wav`);
  if (!fs.existsSync(f)) {
    if (!RECIPES[name]) throw new Error(`unknown sfx ${name}`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...RECIPES[name], '-ac', '2', f]);
  }
  return f;
}

// Build SFX cue list from the timeline: whoosh on every panel change, hit when a stat/meter lands,
// pop when a sound-effect burst appears.
export function sfxCues(scenes, timeline, sheet) {
  const s = sheet.sfx || {};
  if (s.enabled === false) return [];
  const cues = [];
  timeline.forEach((tl, i) => {
    const sc = scenes[i];
    if (i > 0 && s.transition) cues.push({ name: s.transition, at: Math.max(0, tl.start - 0.12), vol: 0.8 });
    if ((sc.stat || sc.meter) && s.emphasis) cues.push({ name: s.emphasis, at: tl.start + 0.6, vol: 1 });
    if (sc.sfx && s.burst) cues.push({ name: s.burst, at: tl.start + 0.45, vol: 0.8 });
  });
  return cues;
}

// Mix cues over the narration track.
export function mixSfx(narration, cues, volume, out) {
  if (!cues.length) return narration;
  const inputs = ['-i', narration, ...cues.flatMap((c) => ['-i', sfxFile(c.name)])];
  const chains = cues.map((c, k) => { const ms = Math.round(c.at * 1000);
    return `[${k + 1}:a]adelay=${ms}|${ms},volume=${(volume * c.vol).toFixed(2)}[s${k}]`; });
  const filter = `${chains.join(';')};[0:a]${cues.map((_, k) => `[s${k}]`).join('')}amix=inputs=${cues.length + 1}:duration=first:normalize=0[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-map', '[a]', out]);
  return out;
}
