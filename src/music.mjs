// Background music, composed per video and rendered locally — no tracks to download, nothing to license.
// The score is ABC notation (text sheet music) performed by huashu-motion's composer (MIT, npm "huashu-motion").
// Each art style has its own "world" (tempo, key, band) so the channel doesn't sound the same every video.
// A script can override with "musicScore": "<ABC text>" (Claude can write one), "musicWorld": "<name>",
// or turn music off with "music": false.  Standalone: node src/music.mjs <world> <seconds> out.wav
import fs from 'node:fs';
import { renderComposed } from 'huashu-motion/cli/lib/composed.js';
import { toWav, loudness } from 'huashu-motion/cli/lib/sound.js';

// Each voice: a cycle of 1-bar patterns (L:1/8, 4/4 → 8 eighths per bar). `rhythm` voices (drums, bass) sit out
// the first bar (intro) and one "breath" bar about 60 % of the way in, so the bed has a shape instead of a loop.
// Beds are deliberately melody-light: the narration is the melody.
export const WORLDS = {
  // comic — funk: live kit, octave bass, clav off-beats, a brass stab ending each phrase (D: D Bm G A)
  funk: { q: 112, k: 'D', voices: [
    { v: 'KK inst=drums kit=acoustic gain=0.75', rhythm: 1, bars: ['C,,2 D,,2 z C,, D,,2'] },
    { v: 'HT inst=drums kit=acoustic gain=0.4', rhythm: 1, bars: ['^F,,^F,,^F,,^F,,^F,,^F,,^F,,^F,,'] },
    { v: 'BS inst=bass gain=0.8', rhythm: 1, bars: ['D,,2 z D,, F,,2 A,,2', 'B,,,2 z B,,, D,,2 F,,2', 'G,,,2 z G,,, B,,,2 D,,2', 'A,,,2 z A,,, C,,2 E,,2'] },
    { v: 'CL inst=clav gain=0.5', bars: ['z [DFA] z [DFA] z [DFA] z [DFA]', 'z [B,DF] z [B,DF] z [B,DF] z [B,DF]', 'z [B,DG] z [B,DG] z [B,DG] z [B,DG]', 'z [A,CE] z [A,CE] z [A,CE] z [A,CE]'] },
    { v: 'BR inst=brass gain=0.4', bars: ['z8', 'z8', 'z8', 'z4 [Ace]2 z2'] },
  ] },
  // gold — pulse minimalism: interlocking marimba, held strings, pizzicato, a far bell; no drums (B♭: B♭ Gm E♭ F)
  pulse: { q: 120, k: 'Bb', voices: [
    { v: 'MA inst=marimba gain=0.6', bars: ['B,DFD B,DFD', 'G,B,DB, G,B,DB,', 'E,G,B,G, E,G,B,G,', 'F,A,CA, F,A,CA,'] },
    { v: 'ST inst=strings gain=0.4', bars: ['[DF]8', '[DG]8', '[EG]8', '[CF]8'] },
    { v: 'PZ inst=pizz gain=0.6', rhythm: 1, bars: ['B,,2 B,,2 B,,2 B,,2', 'G,,2 G,,2 G,,2 G,,2', 'E,,2 E,,2 E,,2 E,,2', 'F,,2 F,,2 F,,2 F,,2'] },
    { v: 'BL inst=bell gain=0.22', bars: ['f4 z4', 'z8', 'g4 z4', 'z8'] },
  ] },
  // brick — toy-box pop: ukulele, glockenspiel, soft kit and shaker, round sine bass (G: G Em C D)
  toybox: { q: 118, k: 'G', voices: [
    { v: 'KK inst=drums kit=acoustic gain=0.55', rhythm: 1, bars: ['C,,2 z2 D,,2 z2'] },
    { v: 'SH inst=drums kit=acoustic gain=0.35', rhythm: 1, bars: ['z ^A z ^A z ^A z ^A'] },
    { v: 'UK inst=uke gain=0.55', bars: ['[GBd]2 [GBd]2 z [GBd] [GBd]2', '[EGB]2 [EGB]2 z [EGB] [EGB]2', '[EGc]2 [EGc]2 z [EGc] [EGc]2', '[DFA]2 [DFA]2 z [DFA] [DFA]2'] },
    { v: 'GL inst=glock gain=0.28', bars: ['d2 z2 B2 z2', 'B2 z2 G2 z2', 'c2 z2 e2 z2', 'd2 z2 A2 z2'] },
    { v: 'SB inst=sinebass gain=0.75', rhythm: 1, bars: ['G,,4 D,,4', 'E,,4 B,,,4', 'C,,4 G,,,4', 'D,,4 A,,,4'] },
  ] },
  // flat — warm lo-fi: kalimba, rhodes, lazy kit (C: C Am F G)
  lofi: { q: 100, k: 'C', voices: [
    { v: 'KK inst=drums kit=lofi gain=0.7', rhythm: 1, bars: ['C,,2 z2 D,,2 z C,,'] },
    { v: 'HT inst=drums kit=lofi gain=0.3', rhythm: 1, bars: ['^F,,2 ^F,,2 ^F,,2 ^F,,2'] },
    { v: 'KA inst=kalimba gain=0.45', bars: ['c2 e g e2 c2', 'A2 c e c2 A2', 'A2 c f c2 A2', 'B2 d g d2 B2'] },
    { v: 'RH inst=rhodes gain=0.4', bars: ['[EGc]8', '[EAc]8', '[FAc]8', '[DGB]8'] },
    { v: 'SB inst=sinebass gain=0.75', rhythm: 1, bars: ['C,4 z2 C,2', 'A,,4 z2 A,,2', 'F,,4 z2 F,,2', 'G,,4 z2 G,,2'] },
  ] },
  // pixel — chiptune: square-wave arpeggios, triangle bass, chip kit (Am: Am F C G)
  chip: { q: 140, k: 'Am', voices: [
    { v: 'KK inst=drums kit=chip gain=0.55', rhythm: 1, bars: ['C,,2 D,,2 C,,2 D,,2'] },
    { v: 'HT inst=drums kit=chip gain=0.25', rhythm: 1, bars: ['^F,,^F,,^F,,^F,,^F,,^F,,^F,,^F,,'] },
    { v: 'TR inst=tri gain=0.7', rhythm: 1, bars: ['A,,A,,A,A,, A,,A,,A,A,,', 'F,,F,,F,F,, F,,F,,F,F,,', 'C,C,CC, C,C,CC,', 'G,,G,,G,G,, G,,G,,G,G,,'] },
    { v: 'CH inst=chip gain=0.3', bars: ['A c e c A c e c', 'F A c A F A c A', 'G c e c G c e c', 'G B d B G B d B'] },
    { v: 'SQ inst=sqlead gain=0.2', bars: ['e4 d2 c2', 'c4 A4', 'e4 g2 e2', 'd6 z2'] },
  ] },
  // techui — minimal techno: four on the floor, off-beat hats, one-note bass, a held pad (Am: Am Am F G)
  techno: { q: 122, k: 'Am', voices: [
    { v: 'KK inst=drums kit=808 gain=0.8', rhythm: 1, bars: ['C,,2 C,,2 C,,2 C,,2'] },
    { v: 'HT inst=drums kit=808 gain=0.45', rhythm: 1, bars: ['z ^A,, z ^A,, z ^A,, z ^A,,'] },
    { v: 'CP inst=drums kit=808 gain=0.4', rhythm: 1, bars: ['z2 ^D,,2 z2 ^D,,2'] },
    { v: 'BS inst=synbass gain=0.65', rhythm: 1, bars: ['A,,/A,,/ z A,, z A,, z A,,/A,,/ z', 'A,,/A,,/ z A,, z A,, z A,,/A,,/ z', 'F,,/F,,/ z F,, z F,, z F,,/F,,/ z', 'G,,/G,,/ z G,, z G,, z G,,/G,,/ z'] },
    { v: 'PD inst=warmpad gain=0.32', bars: ['[Ace]8', '[Ace]8', '[FAc]8', '[GBd]8'] },
    { v: 'PL inst=synpluck gain=0.28', bars: ['z2 e z z2 c z', 'z2 e z z2 A z', 'z2 c z z2 A z', 'z2 d z z2 B z'] },
  ] },
  // cinematic — broken-chord piano over low strings, a timpani-like boom per bar (Dm: Dm B♭ F C)
  cinema: { q: 84, k: 'Dm', voices: [
    { v: 'PN inst=piano gain=0.5', bars: ['D,A,DF A,DFA', 'B,,F,B,D F,B,DF', 'F,CFA CFAc', 'C,G,CE G,CEG'] },
    { v: 'ST inst=strings gain=0.38', bars: ['[FA]8', '[FB]8', '[Ac]8', '[EG]8'] },
    { v: 'LS inst=lowstr gain=0.5', rhythm: 1, bars: ['D,,8', 'B,,,8', 'F,,8', 'C,,8'] },
    { v: 'TK inst=drums kit=cinematic gain=0.45', rhythm: 1, bars: ['C,,4 z4'] },
  ] },
};
export const STYLE_WORLD = { comic: 'funk', gold: 'pulse', brick: 'toybox', flat: 'lofi', pixel: 'chip', techui: 'techno', cinematic: 'cinema', slides: 'lofi' };

// World + length → ABC text long enough to cover `seconds`.
export function buildScore(name, seconds) {
  const w = WORLDS[name]; if (!w) throw new Error(`unknown music world "${name}" (${Object.keys(WORLDS).join(', ')})`);
  const bars = Math.ceil(seconds / (8 * 30 / w.q)) + 1;   // 4/4 bar = 4 quarter notes = 240/q seconds
  const breath = Math.max(3, Math.round(bars * 0.6));
  const lines = [`X:1`, `T:${name}`, `M:4/4`, `L:1/8`, `Q:1/4=${w.q}`, `K:${w.k}`];
  for (const voice of w.voices) {
    const seq = Array.from({ length: bars }, (_, b) => (voice.rhythm && (b === 0 || b === breath) ? 'z8' : voice.bars[b % voice.bars.length]));
    lines.push(`V:${voice.v}`, seq.join(' | ') + ' |]');
  }
  return lines.join('\n');
}

// Render a score to a stereo 48 kHz WAV at −18 LUFS, with a 1.2 s fade at `seconds`.
export function renderMusic({ world, score, seconds, out }) {
  const text = score || buildScore(world, seconds);
  const dur = seconds + 0.5;
  const { music: { L, R }, report } = renderComposed(text, { duration: dur, seed: 7 });
  if (report.warnings?.length) console.warn('music score warnings:', report.warnings.join('; '));
  const n = L.length; let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  // every world lands at the same loudness (−18 LUFS), so the mix volume means the same thing for each; peak ≤ −1 dBFS
  const lufs = loudness(L, R); const target = Math.pow(10, (-18 - (Number.isFinite(lufs) ? lufs : -18)) / 20);
  const fadeFrom = Math.round((seconds - 1.2) * 48000), fadeTo = Math.round(seconds * 48000), g0 = Math.min(target, 0.89 / peak);
  for (let i = 0; i < n; i++) {
    const f = i < fadeFrom ? 1 : i >= fadeTo ? 0 : 1 - (i - fadeFrom) / (fadeTo - fadeFrom);
    L[i] *= g0 * f; R[i] *= g0 * f;
  }
  fs.writeFileSync(out, toWav({ n, L, R }));
  return out;
}

// Which bed a video gets: spec.musicScore (custom ABC) > spec.musicWorld > style sheet music.world > the style's world.
export function musicFor(spec, style, sheet = {}) {
  if (spec.music === false || sheet.music?.enabled === false) return null;
  if (spec.musicScore) return { score: spec.musicScore, world: 'custom' };
  return { world: spec.musicWorld || sheet.music?.world || STYLE_WORLD[style] || 'lofi' };
}

// Voice + bed: the bed ducks under the narration (sidechain), then the whole mix is loudness-normalised by the caller.
export function duckFilter(volume = 0.32) {
  return `[0:a]asplit=2[v][sc];[1:a]aresample=44100,volume=${volume}[m0];[m0][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[m];[v][m]amix=inputs=2:duration=first:normalize=0`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , world = 'lofi', secs = '20', out = 'music-test.wav'] = process.argv;
  const t = Date.now(); renderMusic({ world, seconds: +secs, out });
  console.log(`${out}  ${world}  ${secs}s  (${((Date.now() - t) / 1000).toFixed(1)}s to render)`);
}
