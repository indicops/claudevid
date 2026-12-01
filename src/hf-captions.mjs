// Generate a HyperFrames captions composition from hf/assets/timing.json (written by hf-prep.mjs).
// Static HTML (one timed group per 3–4 words) so it stays editable in the HyperFrames app.
// Usage: node src/hf-captions.mjs videos/<slug> [--max 4] [--ink "#1D2160"] [--paper "#EFE8DA"]
//        [--dark "start-end,start-end"]   (time ranges where the ground is dark → captions switch to paper colour)
//        [--font PopD] [--size 58] [--bottom 1240]
import fs from 'node:fs';
import path from 'node:path';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const dir = path.resolve(process.argv[2] || '');
const hf = path.join(dir, 'hf');
const t = JSON.parse(fs.readFileSync(path.join(hf, 'assets/timing.json'), 'utf8'));
const MAX = +arg('--max', 4), INK = arg('--ink', '#1D2160'), PAPER = arg('--paper', '#EFE8DA');
const SIZE = +arg('--size', 58), BOTTOM = +arg('--bottom', 1240), FONT = arg('--font', 'PopD');
const dark = (arg('--dark', '') || '').split(',').filter(Boolean).map((r) => r.split('-').map(Number));
const isDark = (s) => dark.some(([a, b]) => s >= a && s < b);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// groups: break after punctuation or MAX words; never across a scene boundary; no 1-word orphans
const groups = [];
for (const sc of t.scenes) {
  const end = sc.start + sc.dur; let cur = [];
  const flush = () => { if (cur.length) groups.push({ words: cur, sceneEnd: end }); cur = []; };
  sc.words.forEach((w, k) => {
    cur.push({ ...w, end: k + 1 < sc.words.length ? sc.words[k + 1].start : end - 0.3 });
    if (cur.length >= MAX || /[।?!.,]$/.test(w.w)) flush();
  });
  flush();
  for (let k = groups.length - 1; k > 0; k--) {
    const g = groups[k], p = groups[k - 1];
    if (g.words.length === 1 && p.sceneEnd === g.sceneEnd && p.words.length <= MAX) { p.words.push(...g.words); groups.splice(k, 1); }
  }
}
const html = groups.map((g, i) => {
  const start = Math.max(0.1, g.words[0].start - 0.05);
  const stop = Math.min(g.sceneEnd - 0.02, g.words.at(-1).end + 0.15, groups[i + 1] ? groups[i + 1].words[0].start - 0.06 : 1e9);
  return { i, start: +start.toFixed(3), dur: +Math.max(0.3, stop - start).toFixed(3), dark: isDark(start), words: g.words };
});

const out = `<template>
  <style>
    @font-face { font-family: ${FONT}; src: url('assets/fonts/poppins-devanagari-700-normal.woff2'); unicode-range: U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF; }
    @font-face { font-family: ${FONT}; src: url('assets/fonts/poppins-latin-700-normal.woff2'); unicode-range: U+0000-00FF, U+2000-206F; }
    #root { position: absolute; inset: 0; }
    .cap { position: absolute; left: 120px; width: 768px; bottom: ${1920 - BOTTOM}px; text-align: center; }
    .cap .line { font-family: ${FONT}; font-weight: 700; font-size: ${SIZE}px; line-height: 1.28; color: ${INK}; }
    .cap.dark .line { color: ${PAPER}; }
    .cap .w { display: inline-block; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
${html.map((g) => `    <div id="cap-${g.i}" class="clip cap${g.dark ? ' dark' : ''}" data-start="${g.start}" data-duration="${g.dur}" data-track-index="0">
      <div class="line" id="cap-${g.i}-l">${g.words.map((w, k) => `<span class="w" id="cap-${g.i}-w${k}">${esc(w.w)}</span>`).join(' ')}</div>
    </div>`).join('\n')}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const G = ${JSON.stringify(html.map((g) => ({ i: g.i, s: g.start, d: g.dur, w: g.words.map((w) => +w.start.toFixed(3)) })))};
    for (const g of G) {
      tl.fromTo('#cap-' + g.i + '-l', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.13, ease: 'power4.out' }, g.s);
      g.w.forEach((ws, k) => tl.fromTo('#cap-' + g.i + '-w' + k, { opacity: 0.35 }, { opacity: 1, duration: 0.09, ease: 'power2.out' }, Math.max(g.s, ws)));
      tl.to('#cap-' + g.i + '-l', { opacity: 0, duration: 0.1, ease: 'power2.in' }, g.s + g.d - 0.1);
    }
    window.__timelines['captions'] = tl;
  </script>
</template>
`;
fs.mkdirSync(path.join(hf, 'compositions'), { recursive: true });
fs.writeFileSync(path.join(hf, 'compositions/captions.html'), out);
console.log(`✅ compositions/captions.html — ${html.length} caption groups over ${t.total}s`);
