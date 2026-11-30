// Flat vector: pastel cards, floating geometric blobs, no outlines, clean Poppins type,
// Twemoji flat illustrations (CC-BY 4.0 — credit added to the video description).
import { esc, fontFace, twemoji, parliament } from '../anim.mjs';

const PAL = [['#ffd6a5', '#ffadad', '#fdffb6', '#ff8c42'], ['#caffbf', '#9bf6ff', '#fdffb6', '#2a9d8f'], ['#a0c4ff', '#bdb2ff', '#ffc6ff', '#4361ee'],
  ['#ffc6ff', '#ffadad', '#bdb2ff', '#d62f8a'], ['#fdffb6', '#caffbf', '#ffd6a5', '#e76f51'], ['#9bf6ff', '#a0c4ff', '#caffbf', '#0077b6']];

export default {
  credit: 'Illustrations: Twemoji (CC-BY 4.0, twemoji.twitter.com).',
  cfg: { transition: 'up', transDur: 0.55, bubble: 'pop', capBase: '', sfxRot: 8, sfxWob: 3, bob: 12 },
  fonts: fontFace('PopD', 'poppins/files/poppins-devanagari-700-normal.woff2') + fontFace('PopL', 'poppins/files/poppins-latin-700-normal.woff2') +
    fontFace('PopX', 'poppins/files/poppins-latin-800-normal.woff2'),
  panelVars: (sc, i) => { const [a, b, c, d] = PAL[(sc.theme ?? i) % PAL.length]; return `--c1:${a};--c2:${b};--c3:${c};--acc:${d}`; },
  decor: (sc) => `<div class="blob b1 drift"></div><div class="blob b2 drift"></div><div class="blob b3 drift"></div><div class="ring drift"></div>
    ${sc.bg === 'parliament' ? parliament('flat') : ''}`,
  chars: (sc) => (sc.characters || ['👩🏽']).map((c) => `<img class="ch" src="${twemoji(c)}">`).join(''),
  sfx: (sc) => `<div class="badge"><span style="font-size:${sc.sfx.length > 7 ? 46 : 56}px">${esc(sc.sfx)}</span></div>`,
  chrome: (spec, scenes) => `<div class="top"><div class="pill">${esc(spec.series || 'संसद की कहानी')}</div><div class="handle">${esc(spec.handle || '')}</div></div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>`,
  css: `
  body{background:#f6f1e7;font-family:PopL,PopD,sans-serif;color:#1f2a44}
  .top{position:absolute;top:60px;left:50px;right:50px;display:flex;justify-content:space-between;align-items:center}
  .pill{background:#1f2a44;color:#fff;font-size:42px;padding:14px 36px 8px;border-radius:999px}
  .handle{font-size:38px;color:#1f2a44;opacity:.75}
  .panel{border-radius:60px;background:var(--c1);box-shadow:0 30px 70px rgba(31,42,68,.16)}
  .blob{position:absolute;border-radius:50%}
  .b1{width:620px;height:620px;background:var(--c2);right:-220px;top:-160px}
  .b2{width:420px;height:420px;background:var(--c3);left:-160px;top:620px}
  .b3{width:180px;height:180px;background:var(--acc);opacity:.22;right:120px;top:880px}
  .ring{position:absolute;width:260px;height:260px;border-radius:50%;border:26px solid rgba(255,255,255,.55);left:60px;top:300px}
  .bgart{opacity:1;height:36%}
  .capbox{align-self:flex-start;background:#1f2a44;color:#fff;border-radius:30px;font-size:60px;line-height:1.25;padding:26px 36px 16px;max-width:90%}
  .capbox b{color:var(--c3);filter:brightness(1.05)}
  .stat{margin-top:70px;text-align:center}
  .stat b{display:block;font-family:PopX,PopL;font-size:200px;line-height:1;color:#1f2a44;letter-spacing:-4px}
  .stat span{display:inline-block;margin-top:20px;font-size:48px;background:var(--acc);color:#fff;border-radius:20px;padding:12px 30px 6px}
  .bubble{position:relative;max-width:92%;background:#fff;border-radius:44px;padding:32px 44px 22px;box-shadow:0 20px 50px rgba(31,42,68,.14);margin-bottom:50px;transform-origin:50% 120%}
  .bubble:after{content:"";position:absolute;left:50%;bottom:-34px;margin-left:-26px;border-style:solid;border-width:36px 26px 0;border-color:#fff transparent transparent}
  .bubble p{font-size:58px;line-height:1.35;text-align:center}
  .chars{gap:30px}
  .ch{width:250px;height:250px;filter:drop-shadow(0 22px 18px rgba(31,42,68,.18))}
  .sfx{right:40px;top:250px;width:290px;height:290px}
  .sfx.low{top:700px;width:250px;height:250px}
  .badge{position:absolute;inset:0;border-radius:50%;background:#ff6b6b;display:grid;place-items:center;box-shadow:0 20px 40px rgba(255,107,107,.4)}
  .badge span{color:#fff;text-align:center;line-height:1.1;max-width:80%}
  .meter span{font-size:44px}.meter .bar{background:#fff;border-radius:30px;overflow:hidden}.meter .bar i{background:var(--acc)}
  .prog{position:absolute;bottom:64px;left:0;right:0;display:flex;justify-content:center;gap:14px}
  .prog i{width:46px;height:14px;border-radius:7px;background:#d8d0c2}.prog i.on{background:#1f2a44;width:70px}
  .stat.long b{font-size:150px}
  .bubble{--hl:var(--acc)}`,
};
