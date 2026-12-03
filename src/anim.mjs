// Shared animation engine for all animated styles (comic, gold, brick, flat, pixel).
// One HTML page holds every panel; window.render(t) sets the state for time t; headless Chrome
// screenshots each frame and pipes it to ffmpeg. Styles live in src/styles/<name>.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';

export const W = 1080, H = 1920;
export const ANIM_STYLES = ['comic', 'gold', 'brick', 'flat', 'pixel', 'techui'];

// ---------- helpers shared by styles ----------
export const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fontFace = (family, file) =>
  `@font-face{font-family:${family};src:url(file://${path.resolve('node_modules/@fontsource', file)})}`;

export function icon(name, { cls = '', sw = 1, delay = 0 } = {}) {
  const f = path.resolve('node_modules/lucide-static/icons', `${name}.svg`);
  const src = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : fs.readFileSync(path.resolve('node_modules/lucide-static/icons/circle-help.svg'), 'utf8');
  const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<svg class="${cls}" data-delay="${delay}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

export function twemoji(e) {
  const cps = [...e].map((c) => c.codePointAt(0).toString(16));
  const dir = path.resolve('node_modules/@twemoji/svg');
  for (const list of [e.includes('‍') ? cps : cps.filter((c) => c !== 'fe0f'), cps.filter((c) => c !== 'fe0f'), cps]) {
    const f = path.join(dir, list.join('-') + '.svg');
    if (fs.existsSync(f)) return 'file://' + f;
  }
  return 'file://' + path.join(dir, '2753.svg'); // ❓ fallback
}

export function starburst(fill = '#fff200', stroke = '#000', n = 14) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n, r = i % 2 ? 34 + (i % 4 === 1 ? 4 : 0) : 50;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<svg viewBox="-4 -4 108 108"><polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
}

// Generic Parliament building (circular colonnade + tricolour). mode: 'ink' | 'line' | 'flat'
export function parliament(mode = 'ink', { color = '#000', cls = 'bgart', delay = 0 } = {}) {
  const line = mode === 'line';
  const s = line ? `stroke="${color}" stroke-width="2.6" fill="none"` : mode === 'flat' ? 'stroke="none"' : 'stroke="#000" stroke-width="6"';
  const f = (c) => (line ? '' : `fill="${c}"`);
  return `<svg class="${cls}" data-delay="${delay}" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax meet"><g ${s} stroke-linejoin="round">
  <line x1="500" y1="20" x2="500" y2="105" ${line ? '' : 'stroke="#000" stroke-width="6"'}/>
  <rect x="500" y="22" width="78" height="17" ${f('#FF9933')}/><rect x="500" y="39" width="78" height="17" ${f('#ffffff')}/><rect x="500" y="56" width="78" height="17" ${f('#138808')}/>
  <path d="M370 140 Q500 60 630 140 Z" ${f('#f6e7c8')}/><rect x="300" y="135" width="400" height="40" ${f('#efd9ae')}/>
  <rect x="70" y="170" width="860" height="28" ${f('#e9cf9c')}/><rect x="95" y="198" width="810" height="150" ${f('#f6e7c8')}/>
  ${Array.from({ length: 20 }, (_, i) => `<rect x="${108 + i * 40}" y="206" width="20" height="134" ${f(mode === 'flat' ? '#fffdf6' : '#fffaf0')}/>`).join('')}
  <rect x="50" y="348" width="900" height="30" ${f('#e9cf9c')}/><rect x="20" y="378" width="960" height="34" ${f('#d9bb84')}/>
  </g></svg>`;
}
export const svgDataUrl = (svg) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replace(/class="[^"]*"/, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="420" '));

// ---------- page + engine ----------
// How an uploaded image/video card is framed in each style: [border, radius, shadow]
const MEDIA_LOOK = {
  comic: ['8px solid #111', '6px', '12px 12px 0 #111'], gold: ['3px solid #d4af37', '6px', '0 0 0 10px rgba(212,175,55,.12)'],
  brick: ['12px solid #f2cd37', '6px', '0 10px 0 #b8941f'], flat: ['12px solid #fff', '32px', '0 24px 50px rgba(30,40,80,.22)'],
  pixel: ['8px solid #fff1e8', '0', '8px 8px 0 #000'], techui: ['2px solid rgba(255,138,61,.85)', '20px', '0 0 40px rgba(255,138,61,.35)'],
};

// Scene media → what the page needs. Videos become a JPEG frame sequence (30 fps, cropped to fill) so every
// rendered frame shows exactly the right picture; images are used as they are.
function prepMedia(dir, scenes, timeline, tmp) {
  const root = path.resolve(dir, 'media');
  return scenes.map((sc, i) => {
    if (!sc.media?.src) return sc;
    const file = path.resolve(dir, sc.media.src);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { console.warn(`scene ${i + 1}: media ${sc.media.src} not found — skipped`); return sc; }
    const layout = sc.media.layout === 'full' ? 'full' : 'card';
    const M = { kind: sc.media.kind, layout, zoom: sc.media.kind === 'image' && sc.media.zoom !== false, url: 'file://' + file };
    if (sc.media.kind === 'video') {
      const out = path.join(tmp, 'media', `s${i}`); fs.mkdirSync(out, { recursive: true });
      const [w, h] = layout === 'full' ? [1000, 1590] : [1000, 1000];
      const dur = (timeline[i]?.dur || 5) + 1;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(+sc.media.start || 0), '-i', file, '-t', dur.toFixed(2), '-an',
        '-vf', `fps=30,scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`, '-q:v', '3', path.join(out, '%05d.jpg')]);
      M.frames = fs.readdirSync(out).filter((f) => f.endsWith('.jpg')).length;
      if (!M.frames) { console.warn(`scene ${i + 1}: could not read video ${sc.media.src} — skipped`); return sc; }
      M.prefix = 'file://' + out + '/'; M.url = M.prefix + '00001.jpg';
    }
    return { ...sc, _media: M };
  });
}

function pageHtml(style, spec, scenes, timeline, sheet = {}) {
  const panels = scenes.map((sc, i) => {
    const stat = sc.stat ? `<div class="stat${String(sc.stat.big).length > 4 ? ' long' : ''}"><b>${esc(sc.stat.big)}</b>${sc.stat.label ? `<span>${esc(sc.stat.label)}</span>` : ''}</div>` : '';
    const meter = sc.meter ? `<div class="meter" data-from="${sc.meter.from ?? sc.meter.value}" data-to="${sc.meter.value}"><span>${esc(sc.meter.label)}</span><div class="bar"><i></i></div></div>` : '';
    const sfx = sc.sfx ? `<div class="sfx${sc.stat || sc.meter ? ' low' : ''}">${style.sfx(sc)}</div>` : '';
    const M = sc._media;   // resolved by renderAnimated: { kind, layout, url, frames, prefix }
    const mediaEl = M ? `<div class="media ${M.layout}" data-kind="${M.kind}" data-zoom="${M.zoom ? 1 : 0}"><img src="${M.url}"${M.frames ? ` data-prefix="${M.prefix}" data-frames="${M.frames}"` : ''}></div>` : '';
    const ovs = (sc.overlays || []).map((o) => `<div class="ovl ovl-${o.look || 'pill'}" data-at="${+o.at || 0}" data-dur="${o.dur ? +o.dur : ''}" data-anim="${o.anim || 'pop'}" ` +
      `style="left:${+o.x}%;top:${+o.y}%;font-size:${+o.size || 72}px;--oc:${o.color || '#ffffff'};--ob:${o.bg || '#e63946'}">` +
      `${esc(o.text).replace(/&lt;(\/?)b&gt;/g, '<$1b>').replace(/\n/g, '<br>')}</div>`).join('');
    return `<section class="panel${M ? ' has-media media-' + M.layout : ''}" id="p${i}" style="${style.panelVars(sc, i)}"><div class="cam">${style.decor(sc, i)}${M?.layout === 'full' ? mediaEl : ''}
      <div class="col"><div class="capbox">${sc.headline}</div>${stat}${meter}${M?.layout === 'card' ? mediaEl : '<div class="spacer"></div>'}
      <div class="bubble"><p></p></div><div class="chars">${M ? '' : style.chars(sc, i)}</div></div>${sfx}</div>${ovs}</section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${style.fonts}
  *{margin:0;box-sizing:border-box}
  html{zoom:${style.scale || 1}}
  body{width:${W}px;height:${H}px;overflow:hidden;position:relative}
  .stage{position:absolute;left:40px;right:40px;top:180px;bottom:150px}
  .panel{position:absolute;inset:0;overflow:hidden;display:none}
  .col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:44px 40px 30px;z-index:3}
  .spacer{flex:1}
  .chars{display:flex;gap:14px;justify-content:center;align-items:flex-end}
  .bgart{position:absolute;left:-2%;width:104%;bottom:0;height:42%;z-index:1}
  .sfx{position:absolute;z-index:4}
  .meter{margin-top:60px;width:86%}.meter .bar{height:60px;margin-top:12px}.meter .bar i{display:block;height:100%;width:0}
  canvas.mosaic{display:block}
  .cam{position:absolute;inset:0;transform-origin:50% 62%}
  .media{overflow:hidden;position:relative}
  .media img{width:100%;height:100%;object-fit:cover;display:block;transform-origin:50% 45%}
  .media.card{flex:1;min-height:0;width:100%;margin:30px 0 26px;border:var(--mb);border-radius:var(--mr);box-shadow:var(--ms)}
  .media.full{position:absolute;inset:0;z-index:2}
  .media.full::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.58) 0%,rgba(0,0,0,0) 28%,rgba(0,0,0,0) 52%,rgba(0,0,0,.62) 100%)}
  .ovl{position:absolute;z-index:6;transform:translate(-50%,-50%);font-weight:800;line-height:1.12;text-align:center;max-width:90%;width:max-content;color:var(--oc);visibility:hidden}
  .ovl b{color:var(--ob)}
  .ovl-pill{background:var(--ob);padding:.22em .62em .26em;border-radius:999px;box-shadow:0 .12em .4em rgba(0,0,0,.28)}
  .ovl-pill b,.ovl-sticker b,.ovl-marker b{color:var(--ob);background:var(--oc);padding:0 .14em;border-radius:.12em}
  .ovl-plain{text-shadow:0 .05em .3em rgba(0,0,0,.75),0 0 .06em rgba(0,0,0,.9)}
  .ovl-marker{padding:0 .2em;background:linear-gradient(transparent 52%,var(--ob) 52%,var(--ob) 92%,transparent 92%)}
  .ovl-box{padding:.2em .5em;border:.08em solid var(--ob);border-radius:.18em;background:rgba(0,0,0,.42)}
  .ovl-sticker{background:var(--ob);padding:.2em .55em;border:.06em solid #111;box-shadow:.1em .1em 0 #111;rotate:-4deg}
  .bubble .w{display:inline-block;transform-origin:50% 75%;padding:0 .14em}
  .bubble .w:not(.said){opacity:${sheet.captions?.dimUnspoken ?? 0.35}}
  .bubble .w.on{color:var(--hl,#e63946)}
  .panel{--mb:${MEDIA_LOOK[style.name]?.[0] || '6px solid rgba(0,0,0,.85)'};--mr:${MEDIA_LOOK[style.name]?.[1] || '22px'};--ms:${MEDIA_LOOK[style.name]?.[2] || '0 18px 40px rgba(0,0,0,.25)'}}
  ${style.css}
  </style></head><body>${style.chrome(spec, scenes)}
  <div class="stage">${panels}</div>
  <script>
  const TL = ${JSON.stringify(timeline)};
  const CFG = ${JSON.stringify({ ...style.cfg,
    words: sheet.captions?.mode === 'word-pop', hs: sheet.captions?.highlightScale ?? 1.08,
    punch: !!sheet.pacing?.punchIn, pz: sheet.pacing?.punchZoom ?? 1.05, pd: sheet.pacing?.punchDur ?? 0.22 })};
  const PALS = {
    pico: ['#000000','#1D2B53','#7E2553','#008751','#AB5236','#5F574F','#C2C3C7','#FFF1E8','#FF004D','#FFA300','#FFEC27','#00E436','#29ADFF','#83769C','#FF77A8','#FFCCAA'],
    brick: ['#f4f4f4','#a0a5a9','#6c6e68','#1b2a34','#c91a09','#720e0f','#fe8a18','#f2cd37','#e4cd9e','#958a73','#583927','#82422a','#bbe90b','#237841','#4b9f4a','#0a3463','#0055bf','#5a93db','#9fc3e9','#81007b','#fc97ac','#d09168','#aa7d55','#f6d7b3'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const near = (pal, r, g, b) => { let best = pal[0], bd = 1e9; for (const c of pal) { const d = (c[0]-r)**2*0.3 + (c[1]-g)**2*0.59 + (c[2]-b)**2*0.11; if (d < bd) { bd = d; best = c; } } return best; };
  async function mosaic(cv) {
    const n = +cv.dataset.cells, m = +(cv.dataset.rows || n), c = +cv.dataset.cell, mode = cv.dataset.mode, src = cv.dataset.src;
    const big = document.createElement('canvas'); big.width = n * 12; big.height = m * 12; const bx = big.getContext('2d');
    if (src.startsWith('emoji:')) {
      bx.font = (n * 12 * 0.86) + 'px "Apple Color Emoji"'; bx.textAlign = 'center'; bx.textBaseline = 'middle';
      bx.fillText(src.slice(6), big.width / 2, big.height / 2 + n * 0.7);
    } else { const img = new Image(); img.src = src.slice(4); await img.decode(); bx.drawImage(img, 0, 0, big.width, big.height); }
    const sm = document.createElement('canvas'); sm.width = n; sm.height = m; const sx = sm.getContext('2d');
    sx.imageSmoothingQuality = 'high'; sx.drawImage(big, 0, 0, n, m);
    const px = sx.getImageData(0, 0, n, m).data;
    cv.width = n * c; cv.height = m * c; const x = cv.getContext('2d');
    const pal = (PALS[cv.dataset.pal] || PALS.pico).map(hex);
    for (let yy = 0; yy < m; yy++) for (let xx = 0; xx < n; xx++) {
      const k = (yy * n + xx) * 4; if (px[k + 3] < 110) continue;
      const [r, g, b] = near(pal, px[k], px[k + 1], px[k + 2]);
      const X = xx * c, Y = yy * c;
      x.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; x.fillRect(X, Y, c, c);
      if (mode === 'stud') {
        x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X, Y + c - c * 0.12, c, c * 0.12); x.fillRect(X + c - c * 0.12, Y, c * 0.12, c);
        x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(X, Y, c, c * 0.08);
        x.beginPath(); x.arc(X + c / 2 + c * 0.05, Y + c / 2 + c * 0.07, c * 0.3, 0, 7); x.fillStyle = 'rgba(0,0,0,.3)'; x.fill();
        x.beginPath(); x.arc(X + c / 2, Y + c / 2, c * 0.3, 0, 7); x.fillStyle = 'rgb(' + Math.min(255, r + 28) + ',' + Math.min(255, g + 28) + ',' + Math.min(255, b + 28) + ')'; x.fill();
      }
    }
  }
  window.ready = Promise.all([...document.querySelectorAll('canvas.mosaic')].map(mosaic));
  const seg = new Intl.Segmenter('hi', { granularity: 'grapheme' });
  TL.forEach((s) => s.chunks.forEach((ch, k) => {
    ch.g = [...seg.segment(ch.text)].map((x) => x.segment);
    ch.end = k + 1 < s.chunks.length ? s.chunks[k + 1].start : s.start + s.dur;
  }));
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const back = (x) => { if (x <= 0) return 0; const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const outC = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const bounce = (x) => { x = clamp(x); const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x; if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + .75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + .9375; return n1 * (x -= 2.625 / d1) * x + .984375; };
  const step = (a) => CFG.steps ? Math.round(a * CFG.steps) / CFG.steps : a;
  const appear = (local, at, d) => step(CFG.soft ? outC((local - at) / d) : back(clamp((local - at) / d)));
  function fx(el, a, base) {
    if (CFG.soft) { el.style.opacity = Math.min(1, a); el.style.transform = (base || '') + ' translateY(' + (1 - Math.min(a, 1)) * 40 + 'px)'; }
    else { el.style.transform = (base || '') + ' scale(' + a + ')'; el.style.visibility = a > 0 ? 'visible' : 'hidden'; }
  }
  const P = [...document.querySelectorAll('.panel')].map((el) => {
    const draws = [...el.querySelectorAll('svg.draw')].map((s) => {
      const shapes = [...s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')];
      shapes.forEach((sh) => { sh.setAttribute('pathLength', '1'); sh.style.strokeDasharray = '1'; sh.style.strokeDashoffset = '1'; });
      return { d: +(s.dataset.delay || 0), shapes };
    });
    return { el, draws, spin: [...el.querySelectorAll('.spin')], drift: [...el.querySelectorAll('.drift')], scroll: [...el.querySelectorAll('.scroll')],
      cap: el.querySelector('.capbox'), stat: el.querySelector('.stat'), meter: el.querySelector('.meter'), sfx: el.querySelector('.sfx'),
      bub: el.querySelector('.bubble'), txt: el.querySelector('.bubble p'), chars: [...el.querySelectorAll('.ch')], last: '',
      cam: el.querySelector('.cam'), lastC: -2, spans: [],
      media: el.querySelector('.media img'), mzoom: el.querySelector('.media')?.dataset.zoom === '1',
      ovl: [...el.querySelectorAll('.ovl')].map((o) => ({ el: o, at: +o.dataset.at, dur: +o.dataset.dur || 0, anim: o.dataset.anim, html: o.innerHTML,
        g: [...seg.segment(o.textContent)].map((x) => x.segment) })) };
  });
  const capFont = getComputedStyle(document.querySelector('.capbox') || document.body).fontFamily;
  document.querySelectorAll('.ovl').forEach((o) => (o.style.fontFamily = capFont));
  const dots = [...document.querySelectorAll('.prog i')];
  const tc = document.querySelector('.tc');
  window.render = (t) => {
    let i = TL.length - 1; while (i > 0 && t < TL[i].start) i--;
    const s = TL[i], local = t - s.start, p = P[i];
    const inTrans = local < (CFG.transDur || 0.5);
    P.forEach((q, j) => { q.el.style.display = (j === i || (j === i - 1 && inTrans)) ? 'block' : 'none'; q.el.style.zIndex = j === i ? 2 : 1; });
    const e = outC(local / (CFG.transDur || 0.5));
    const el = p.el.style;
    if (i === 0) { el.transform = 'none'; el.opacity = 1; el.clipPath = 'none'; }
    else if (CFG.transition === 'slide') {
      el.transform = 'translateX(' + ((1 - e) * 115) + '%) rotate(' + ((1 - e) * 9) + 'deg)';
      P[i - 1].el.style.transform = 'scale(' + (1 - 0.06 * e) + ') rotate(' + (-3 * e) + 'deg)';
    } else if (CFG.transition === 'fade') { el.opacity = e; el.transform = 'scale(' + (1.04 - 0.04 * e) + ')'; }
    else if (CFG.transition === 'drop') { el.transform = 'translateY(' + (-(1 - bounce(local / (CFG.transDur || .7))) * 115) + '%)'; }
    else if (CFG.transition === 'up') {
      el.transform = 'translateY(' + ((1 - e) * 108) + '%)';
      P[i - 1].el.style.transform = 'scale(' + (1 - 0.07 * e) + ')'; P[i - 1].el.style.opacity = 1 - 0.6 * e;
    } else if (CFG.transition === 'wipe') { const w = Math.floor(clamp(local / (CFG.transDur || .5)) * 8) / 8; el.clipPath = w >= 1 ? 'none' : 'inset(0 ' + ((1 - w) * 100) + '% 0 0)'; }
    p.spin.forEach((x) => x.style.transform = 'rotate(' + (local * (CFG.spin || 7)) + 'deg)');
    p.drift.forEach((x, k) => x.style.transform = 'translate(' + Math.sin(t * .6 + k * 2) * 34 + 'px,' + Math.cos(t * .5 + k * 2) * 26 + 'px)');
    p.scroll.forEach((x) => { const v = step(local * 40 % 80 / 80) * 80; x.style.backgroundPosition = v + 'px ' + v + 'px'; });
    p.draws.forEach((g) => { const a = i === 0 ? 1 : outC((local - g.d) / (CFG.drawDur || 1.2)); // scene 1 icons fully drawn at frame 0 (hook)
      g.shapes.forEach((sh) => sh.style.strokeDashoffset = 1 - a); });
    // Frame 0 is the thumbnail + hook: the first scene's title/number are fully on screen from t=0.
    const L = i === 0 ? Math.max(local, 1.2) : local;
    fx(p.cap, appear(L, .2, .4), CFG.capBase);
    if (p.stat) fx(p.stat, appear(L, .6, .45), CFG.soft ? '' : 'rotate(' + Math.sin(t * 2) * 2 + 'deg)');
    if (p.meter) {
      fx(p.meter, appear(local, .5, .4));
      const a = outC((local - 1.0) / 1.2), from = +p.meter.dataset.from, to = +p.meter.dataset.to;
      p.meter.querySelector('i').style.width = step((from + (to - from) * a) / 100 * (CFG.steps ? 20 : 1)) / (CFG.steps ? 20 : 1) * 100 + '%';
    }
    if (p.sfx) fx(p.sfx, appear(L, .45, .4) * (CFG.soft ? 1 : 1 + .04 * Math.sin(t * 9)), 'rotate(' + ((CFG.sfxRot ?? 10) + Math.sin(t * 5) * (CFG.sfxWob ?? 4)) + 'deg)');
    p.chars.forEach((c, k) => {
      const a = appear(L, .25 + .12 * k, CFG.soft ? .8 : .45);
      let bob = Math.sin(t * 3.2 + k * 1.7) * (CFG.bob ?? 14); if (CFG.steps) bob = Math.round(bob / 7) * 7;
      if (CFG.soft) { c.style.opacity = Math.min(1, a); c.style.transform = 'translateY(' + ((1 - a) * 50 + bob) + 'px)'; }
      else c.style.transform = 'translateY(' + ((1 - Math.min(a, 1)) * 340 + bob) + 'px) rotate(' + (CFG.steps ? 0 : Math.sin(t * 2.4 + k) * 4) + 'deg)';
    });
    let c = -1; s.chunks.forEach((ch, k) => { if (t >= ch.start) c = k; });
    p.bub.style.visibility = c >= 0 ? 'visible' : 'hidden';
    if (CFG.punch) { // alternate punch-in / punch-out on every caption change ("cuts")
      const ch = s.chunks[Math.max(c, 0)], k = Math.max(c, 0);
      const from = k === 0 ? 1 : (k % 2 ? 1 : CFG.pz), to = k % 2 ? CFG.pz : 1;
      const z = c < 0 ? 1 : from + (to - from) * outC((t - ch.start) / CFG.pd);
      p.cam.style.transform = 'scale(' + z.toFixed(4) + ') translateX(' + ((z - 1) * (k % 4 === 1 ? -40 : 40)).toFixed(1) + 'px)';
    }
    if (c >= 0 && CFG.words && s.chunks[c].words) {
      const ch = s.chunks[c];
      if (c !== p.lastC) {
        p.txt.innerHTML = ''; p.spans = ch.words.map((w, k) => { const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w.w;
          p.txt.appendChild(sp); if (k < ch.words.length - 1) p.txt.appendChild(document.createTextNode(' ')); return sp; });
        p.lastC = c;
      }
      let cur = -1; ch.words.forEach((w, k) => { if (t >= w.start) cur = k; });
      p.spans.forEach((sp, k) => {
        sp.className = 'w' + (k <= cur ? ' said' : '') + (k === cur ? ' on' : '');
        const a = k === cur ? 1 - clamp((t - ch.words[k].start) / 0.3) : 0;
        sp.style.transform = k === cur ? 'scale(' + (1 + (CFG.hs - 1) * (0.55 + 0.45 * a)).toFixed(3) + ')' : 'none';
      });
      const a = (t - ch.start) / .25;
      if (CFG.bubble === 'fade') { p.bub.style.opacity = outC(a); p.bub.style.transform = 'translateY(' + (1 - outC(a)) * 24 + 'px)'; }
      else if (CFG.bubble !== 'type') p.bub.style.transform = 'scale(' + (0.8 + 0.2 * back(clamp(a))) + ')';
    } else if (c >= 0) {
      const ch = s.chunks[c];
      let text = ch.text;
      if (CFG.bubble === 'type') {
        const n = Math.ceil(ch.g.length * clamp((t - ch.start) / Math.max(.4, (ch.end - ch.start) * .55)));
        text = ch.g.slice(0, n).join('') + (n >= ch.g.length ? ((t * 2) % 1 < .5 ? ' ▼' : '') : '');
      }
      if (text !== p.last) { p.txt.textContent = text; p.last = text; }
      const a = (t - ch.start) / .25;
      if (CFG.bubble === 'pop') p.bub.style.transform = 'scale(' + (0.6 + 0.4 * back(clamp(a))) + ')';
      if (CFG.bubble === 'fade') { p.bub.style.opacity = outC(a); p.bub.style.transform = 'translateY(' + (1 - outC(a)) * 24 + 'px)'; }
    }
    let pending = null;
    [i, i - 1].forEach((k) => { const q = P[k]; if (!q || !q.media) return;   // the outgoing panel keeps playing during the transition
      const lk = t - TL[k].start, img = q.media;
      if (img.dataset.prefix) { const n = +img.dataset.frames, f = (Math.max(0, Math.floor(lk * 30)) % n) + 1;
        const src = img.dataset.prefix + String(f).padStart(5, '0') + '.jpg';
        if (img.getAttribute('src') !== src) { img.setAttribute('src', src); pending = (pending || Promise.resolve()).then(() => img.decode().catch(() => {})); } }
      else if (q.mzoom) img.style.transform = 'scale(' + (1 + 0.08 * clamp(lk / Math.max(1, TL[k].dur))).toFixed(4) + ')';
    });
    p.ovl.forEach((o) => {
      const lo = (i === 0 && o.at <= 0.25 ? Math.max(local, 1.2) : local) - o.at;   // frame-0 hook: scene 1's first text is already up
      const on = lo >= 0 && (!o.dur || lo < o.dur);
      o.el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      const a = clamp(lo / 0.35), base = 'translate(-50%,-50%) ';
      if (o.anim === 'pop') { o.el.style.transform = base + 'scale(' + (0.4 + 0.6 * back(a)) + ')'; o.el.style.opacity = Math.min(1, a * 3); }
      else if (o.anim === 'fade') { o.el.style.transform = base; o.el.style.opacity = outC(a); }
      else if (o.anim === 'slide') { o.el.style.transform = base + 'translateY(' + (1 - outC(a)) * 60 + 'px)'; o.el.style.opacity = outC(a); }
      else if (o.anim === 'type') { const n = Math.ceil(o.g.length * clamp(lo / Math.max(0.4, o.g.length * 0.05)));
        const txt = o.g.slice(0, n).join(''); if (o.el.textContent !== txt) o.el.textContent = txt; o.el.style.transform = base; }
      else { o.el.style.transform = base; o.el.style.opacity = 1; }
      if (o.anim !== 'type' && o.el.innerHTML !== o.html) o.el.innerHTML = o.html;
    });
    dots.forEach((d, j) => d.className = j <= i ? 'on' : '');
    if (tc) tc.textContent = String(Math.floor(t / 60)).padStart(2, '0') + ':' + (t % 60).toFixed(1).padStart(4, '0');
    return pending;
  };
  </script></body></html>`;
}

export async function renderAnimated({ browser, styleName, spec, scenes, timeline, total, fps = 30, outVideo, tmp, sheet = {}, dir = null }) {
  const style = { name: styleName, ...(await import(`./styles/${styleName}.mjs`)).default };
  if (dir) scenes = prepMedia(dir, scenes, timeline, tmp);
  const scale = style.scale || 1;
  const page = await browser.newPage();
  await page.setViewport({ width: Math.round(W * scale), height: Math.round(H * scale) });
  const html = path.join(tmp, 'anim.html');
  fs.writeFileSync(html, pageHtml(style, spec, scenes, timeline, sheet));
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto('file://' + html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.ready);

  if (process.env.PREVIEW) { // PREVIEW="1,8.5,20" → stills only, no video
    const times = process.env.PREVIEW === 'auto' ? timeline.map((x) => +(x.start + Math.min(x.dur * 0.7, 3.5)).toFixed(2)) : process.env.PREVIEW.split(',').map(Number);
    for (const t of times) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: path.join(path.dirname(outVideo), '..', `preview-${t}.png`) }); }
    console.log('preview frames:', times.join(', ')); await page.close(); return;
  }
  const vf = scale !== 1 ? ['-vf', `scale=${W}:${H}:flags=neighbor`] : [];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', scale !== 1 ? 'png' : 'mjpeg', '-framerate', String(fps), '-i', '-',
    ...vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(fps), outVideo], { stdio: ['pipe', 'inherit', 'inherit'] });
  // CLIP="start,dur" → render only that window (the "1-second test" before a full render)
  const [c0, cd] = (process.env.CLIP || '').split(',').map(Number);
  const f0 = process.env.CLIP ? Math.max(0, Math.floor(c0 * fps)) : 0;
  const frames = process.env.CLIP ? Math.max(1, Math.ceil(cd * fps)) : Math.ceil(total * fps);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.render(t), (f0 + f) / fps);
    // PNG for pixel art (no JPEG smearing before the nearest-neighbour upscale)
    const buf = scale !== 1 ? await page.screenshot({ type: 'png' }) : await page.screenshot({ type: 'jpeg', quality: 90, optimizeForSpeed: true });
    if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
    if (f % 150 === 0) process.stdout.write(`\r  ${styleName} frames ${f}/${frames}`);
  }
  ff.stdin.end();
  await once(ff, 'close');
  process.stdout.write(`\r  ${styleName} frames ${frames}/${frames}\n`);
  await page.close();
}
