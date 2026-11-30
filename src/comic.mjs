// Animated comic-book renderer: one HTML page with all panels, driven frame-by-frame by render(t),
// captured with headless Chrome and piped into ffmpeg. All free/local.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const W = 1080, H = 1920;
const PALETTES = [
  ['#ffcc00', '#ff9f1c'], ['#ff5d8f', '#ff8fab'], ['#3ec1ff', '#7bdcff'],
  ['#7ae582', '#b5f2a8'], ['#c77dff', '#e0aaff'], ['#ff6b35', '#ffa270'],
];
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const font = (f) => 'file://' + path.resolve('node_modules/@fontsource', f);

function starburst(n = 14, r1 = 50, r2 = 34) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n, r = i % 2 ? r2 + (i % 4 === 1 ? 4 : 0) : r1;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<svg viewBox="-4 -4 108 108"><polygon points="${pts.join(' ')}" fill="#fff200" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
}

const PARLIAMENT = `<svg class="bgart" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax meet">
  <g stroke="#000" stroke-width="6" stroke-linejoin="round">
  <line x1="500" y1="20" x2="500" y2="105"/>
  <rect x="500" y="22" width="78" height="17" fill="#FF9933"/><rect x="500" y="39" width="78" height="17" fill="#fff"/>
  <rect x="500" y="56" width="78" height="17" fill="#138808"/>
  <path d="M370 140 Q500 60 630 140 Z" fill="#f6e7c8"/><rect x="300" y="135" width="400" height="40" fill="#efd9ae"/>
  <rect x="70" y="170" width="860" height="28" fill="#e9cf9c"/>
  <rect x="95" y="198" width="810" height="150" fill="#f6e7c8"/>
  ${Array.from({ length: 20 }, (_, i) => `<rect x="${108 + i * 40}" y="206" width="20" height="134" fill="#fffaf0" stroke-width="4"/>`).join('')}
  <rect x="50" y="348" width="900" height="30" fill="#e9cf9c"/><rect x="20" y="378" width="960" height="34" fill="#d9bb84"/>
  </g></svg>`;

function pageHtml(spec, scenes) {
  const panels = scenes.map((sc, i) => {
    const [c1, c2] = PALETTES[(sc.theme ?? i) % PALETTES.length];
    const stat = sc.stat ? `<div class="stat"><b>${esc(sc.stat.big)}</b>${sc.stat.label ? `<span>${esc(sc.stat.label)}</span>` : ''}</div>` : '';
    const sfx = sc.sfx ? `<div class="sfx${sc.stat ? ' low' : ''}">${starburst()}<span style="font-size:${sc.sfx.length > 7 ? 56 : 70}px">${esc(sc.sfx)}</span></div>` : '';
    const chars = (sc.characters || [sc.emoji || '👩🏽']).map((c) => `<i>${esc(c)}</i>`).join('');
    return `<section class="panel" id="p${i}" style="--c1:${c1};--c2:${c2}">
      <div class="burst"></div><div class="dots"></div>${sc.bg === 'parliament' ? PARLIAMENT : ''}
      <div class="col"><div class="capbox">${sc.headline}</div>${stat}<div class="spacer"></div>
      <div class="bubble"><p></p></div><div class="chars">${chars}</div></div>${sfx}</section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:B2D;src:url(${font('baloo-2/files/baloo-2-devanagari-800-normal.woff2')})}
  @font-face{font-family:B2L;src:url(${font('baloo-2/files/baloo-2-latin-800-normal.woff2')})}
  @font-face{font-family:Bangers;src:url(${font('bangers/files/bangers-latin-400-normal.woff2')})}
  *{margin:0;box-sizing:border-box}
  body{width:${W}px;height:${H}px;overflow:hidden;background:#fdf3d7;font-family:B2L,B2D,"Kohinoor Devanagari",sans-serif;color:#111;position:relative}
  body:before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.13) 28%,transparent 31%);background-size:16px 16px}
  .top{position:absolute;top:48px;left:44px;right:44px;height:96px;display:flex;align-items:center;justify-content:space-between}
  .series{background:#e63946;color:#fff;font-size:46px;padding:4px 30px 0;border:6px solid #000;box-shadow:8px 8px 0 #000;transform:rotate(-2deg)}
  .handle{font-size:38px;background:#fff;border:5px solid #000;padding:4px 20px 0;box-shadow:6px 6px 0 #000}
  .stage{position:absolute;left:40px;right:40px;top:180px;bottom:150px}
  .panel{position:absolute;inset:0;border:11px solid #000;background:var(--c2);overflow:hidden;box-shadow:16px 16px 0 #000;display:none}
  .burst{position:absolute;left:50%;top:42%;width:3000px;height:3000px;margin:-1500px 0 0 -1500px;
    background:repeating-conic-gradient(var(--c1) 0deg 9deg,var(--c2) 9deg 18deg)}
  .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.16) 30%,transparent 33%);background-size:22px 22px;mix-blend-mode:multiply}
  .bgart{position:absolute;left:-2%;width:104%;bottom:0;height:42%;opacity:.95}
  .col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:44px 40px 30px}
  .capbox{align-self:flex-start;max-width:80%;background:#fff36b;border:7px solid #000;box-shadow:10px 10px 0 #000;
    font-size:62px;line-height:1.12;padding:20px 30px 8px;transform-origin:0 0}
  .capbox b{color:#d62828}
  .stat{margin-top:70px;text-align:center;transform-origin:50% 60%}
  .stat b{display:block;font-family:Bangers,B2L;font-size:210px;line-height:.95;color:#fff;letter-spacing:6px;
    -webkit-text-stroke:12px #000;paint-order:stroke fill;text-shadow:14px 14px 0 #000}
  .stat span{display:inline-block;margin-top:14px;font-size:54px;background:#000;color:#fff;padding:8px 26px 0}
  .spacer{flex:1}
  .bubble{position:relative;max-width:92%;background:#fff;border:8px solid #000;border-radius:70px;padding:30px 44px 18px;
    box-shadow:10px 10px 0 rgba(0,0,0,.85);transform-origin:50% 120%;margin-bottom:46px}
  .bubble:after,.bubble:before{content:"";position:absolute;left:50%;border-style:solid}
  .bubble:before{bottom:-62px;margin-left:-6px;border-width:62px 0 0 52px;border-color:#000 transparent transparent}
  .bubble:after{bottom:-42px;margin-left:4px;border-width:44px 0 0 34px;border-color:#fff transparent transparent}
  .bubble p{font-size:64px;line-height:1.25;text-align:center}
  .chars{display:flex;gap:10px;justify-content:center;margin-bottom:10px}
  .chars i{font-style:normal;font-size:290px;line-height:1;display:block;
    filter:drop-shadow(6px 0 0 #000) drop-shadow(-6px 0 0 #000) drop-shadow(0 6px 0 #000) drop-shadow(0 -6px 0 #000) drop-shadow(14px 14px 0 rgba(0,0,0,.3))}
  .sfx{position:absolute;right:20px;top:200px;width:400px;height:400px;display:grid;place-items:center}
  .sfx.low{top:640px;width:340px;height:340px}
  .sfx svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(10px 10px 0 #000)}
  .sfx span{position:relative;font-size:70px;max-width:280px;text-align:center;line-height:1.05;color:#e63946;
    -webkit-text-stroke:8px #000;paint-order:stroke fill}
  .prog{position:absolute;bottom:62px;left:0;right:0;display:flex;justify-content:center;gap:14px}
  .prog i{width:64px;height:20px;border:5px solid #000;background:#fff}.prog i.on{background:#e63946}
  </style></head><body>
  <div class="top"><div class="series">${esc(spec.series || 'संसद की कहानी')}</div><div class="handle">${esc(spec.handle || '')}</div></div>
  <div class="stage">${panels}</div>
  <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>
  <script>
  const TL = __TL__;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const back = (x) => { if (x <= 0) return 0; const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const outC = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const P = [...document.querySelectorAll('.panel')].map((el) => ({ el,
    burst: el.querySelector('.burst'), cap: el.querySelector('.capbox'), stat: el.querySelector('.stat'),
    sfx: el.querySelector('.sfx'), bub: el.querySelector('.bubble'), txt: el.querySelector('.bubble p'),
    chars: [...el.querySelectorAll('.chars i')], last: -1 }));
  const dots = [...document.querySelectorAll('.prog i')];
  window.render = (t) => {
    let i = TL.length - 1; while (i > 0 && t < TL[i].start) i--;
    const s = TL[i], local = t - s.start, p = P[i];
    P.forEach((q, j) => { q.el.style.display = (j === i || (j === i - 1 && local < 0.5)) ? 'block' : 'none'; q.el.style.zIndex = j === i ? 2 : 1; });
    const e = outC(local / 0.5);
    p.el.style.transform = i === 0 ? 'none' : 'translateX(' + ((1 - e) * 115) + '%) rotate(' + ((1 - e) * 9) + 'deg)';
    if (i > 0) P[i - 1].el.style.transform = 'scale(' + (1 - 0.06 * e) + ') rotate(' + (-3 * e) + 'deg)';
    p.burst.style.transform = 'rotate(' + (local * 7) + 'deg)';
    const k1 = back(clamp((local - 0.2) / 0.4));
    p.cap.style.transform = 'rotate(-2deg) scale(' + k1 + ')';
    if (p.stat) p.stat.style.transform = 'scale(' + back(clamp((local - 0.6) / 0.45)) + ') rotate(' + (Math.sin(t * 2) * 2) + 'deg)';
    if (p.sfx) p.sfx.style.transform = 'scale(' + (back(clamp((local - 0.45) / 0.4)) * (1 + 0.04 * Math.sin(t * 9))) + ') rotate(' + (10 + Math.sin(t * 5) * 4) + 'deg)';
    p.chars.forEach((c, k) => {
      const a = back(clamp((local - 0.25 - 0.12 * k) / 0.45));
      c.style.transform = 'translateY(' + ((1 - Math.min(a, 1)) * 320 + Math.sin(t * 3.2 + k * 1.7) * 14) + 'px) rotate(' + (Math.sin(t * 2.4 + k) * 4) + 'deg)';
    });
    let c = -1; s.chunks.forEach((ch, k) => { if (t >= ch.start) c = k; });
    if (c !== p.last) { p.txt.textContent = c >= 0 ? s.chunks[c].text : ''; p.last = c; }
    p.bub.style.visibility = c >= 0 ? 'visible' : 'hidden';
    if (c >= 0) p.bub.style.transform = 'scale(' + (0.6 + 0.4 * back(clamp((t - s.chunks[c].start) / 0.25))) + ')';
    dots.forEach((d, j) => d.className = j <= i ? 'on' : '');
  };
  </script></body></html>`;
}

export async function renderComic({ browser, spec, scenes, timeline, total, fps = 30, outVideo, tmp }) {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H });
  const html = path.join(tmp, 'comic.html');
  fs.writeFileSync(html, pageHtml(spec, scenes).replace('__TL__', JSON.stringify(timeline)));
  await page.goto('file://' + html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(fps), outVideo], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.ceil(total * fps);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.render(t), f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 90, optimizeForSpeed: true });
    if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
    if (f % 150 === 0) process.stdout.write(`\r  comic frames ${f}/${frames}`);
  }
  ff.stdin.end();
  await once(ff, 'close');
  process.stdout.write(`\r  comic frames ${frames}/${frames}\n`);
  await page.close();
}
