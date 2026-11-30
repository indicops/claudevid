// Comic-book: sunburst panels, halftone dots, thick ink outlines, starburst SFX, speech bubbles.
import { esc, fontFace, starburst, parliament } from '../anim.mjs';

const PAL = [['#ffcc00', '#ff9f1c'], ['#ff5d8f', '#ff8fab'], ['#3ec1ff', '#7bdcff'], ['#7ae582', '#b5f2a8'], ['#c77dff', '#e0aaff'], ['#ff6b35', '#ffa270']];

export default {
  cfg: { transition: 'slide', bubble: 'pop', spin: 7, capBase: 'rotate(-2deg)' },
  fonts: fontFace('B2D', 'baloo-2/files/baloo-2-devanagari-800-normal.woff2') + fontFace('B2L', 'baloo-2/files/baloo-2-latin-800-normal.woff2') +
    fontFace('Bangers', 'bangers/files/bangers-latin-400-normal.woff2'),
  panelVars: (sc, i) => { const [a, b] = PAL[(sc.theme ?? i) % PAL.length]; return `--c1:${a};--c2:${b}`; },
  decor: (sc) => `<div class="burst spin"></div><div class="dots"></div>${sc.bg === 'parliament' ? parliament('ink') : ''}`,
  chars: (sc) => (sc.characters || [sc.emoji || '👩🏽']).map((c) => `<i class="ch">${esc(c)}</i>`).join(''),
  sfx: (sc) => `${starburst()}<span style="font-size:${sc.sfx.length > 7 ? 56 : 70}px">${esc(sc.sfx)}</span>`,
  chrome: (spec, scenes) => `<div class="top"><div class="series">${esc(spec.series || 'संसद की कहानी')}</div><div class="handle">${esc(spec.handle || '')}</div></div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>`,
  css: `
  body{background:#fdf3d7;font-family:B2L,B2D,"Kohinoor Devanagari",sans-serif;color:#111}
  body:before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.13) 28%,transparent 31%);background-size:16px 16px}
  .top{position:absolute;top:48px;left:44px;right:44px;height:96px;display:flex;align-items:center;justify-content:space-between}
  .series{background:#e63946;color:#fff;font-size:46px;padding:4px 30px 0;border:6px solid #000;box-shadow:8px 8px 0 #000;transform:rotate(-2deg)}
  .handle{font-size:38px;background:#fff;border:5px solid #000;padding:4px 20px 0;box-shadow:6px 6px 0 #000}
  .panel{border:11px solid #000;background:var(--c2);box-shadow:16px 16px 0 #000}
  .burst{position:absolute;left:50%;top:42%;width:3000px;height:3000px;margin:-1500px 0 0 -1500px;background:repeating-conic-gradient(var(--c1) 0deg 9deg,var(--c2) 9deg 18deg)}
  .dots{position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.16) 30%,transparent 33%);background-size:22px 22px;mix-blend-mode:multiply}
  .bgart{opacity:.95}
  .capbox{align-self:flex-start;max-width:80%;background:#fff36b;border:7px solid #000;box-shadow:10px 10px 0 #000;font-size:62px;line-height:1.12;padding:20px 30px 8px;transform-origin:0 0}
  .capbox b{color:#d62828}
  .stat{margin-top:70px;text-align:center;transform-origin:50% 60%}
  .stat b{display:block;font-family:Bangers,B2L;font-size:210px;line-height:.95;color:#fff;letter-spacing:6px;-webkit-text-stroke:12px #000;paint-order:stroke fill;text-shadow:14px 14px 0 #000}
  .stat span{display:inline-block;margin-top:14px;font-size:54px;background:#000;color:#fff;padding:8px 26px 0}
  .bubble{position:relative;max-width:92%;background:#fff;border:8px solid #000;border-radius:70px;padding:30px 44px 18px;box-shadow:10px 10px 0 rgba(0,0,0,.85);transform-origin:50% 120%;margin-bottom:46px}
  .bubble:after,.bubble:before{content:"";position:absolute;left:50%;border-style:solid}
  .bubble:before{bottom:-62px;margin-left:-6px;border-width:62px 0 0 52px;border-color:#000 transparent transparent}
  .bubble:after{bottom:-42px;margin-left:4px;border-width:44px 0 0 34px;border-color:#fff transparent transparent}
  .bubble p{font-size:64px;line-height:1.25;text-align:center}
  .chars i{font-style:normal;font-size:290px;line-height:1;display:block;filter:drop-shadow(6px 0 0 #000) drop-shadow(-6px 0 0 #000) drop-shadow(0 6px 0 #000) drop-shadow(0 -6px 0 #000) drop-shadow(14px 14px 0 rgba(0,0,0,.3))}
  .sfx{right:20px;top:200px;width:400px;height:400px;display:grid;place-items:center}
  .sfx.low{top:640px;width:340px;height:340px}
  .sfx svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(10px 10px 0 #000)}
  .sfx span{position:relative;max-width:280px;text-align:center;line-height:1.05;color:#e63946;-webkit-text-stroke:8px #000;paint-order:stroke fill}
  .meter span{font-size:48px;background:#000;color:#fff;padding:6px 20px 0}.meter .bar{border:8px solid #000;background:#fff}.meter .bar i{background:#e63946}
  .prog{position:absolute;bottom:62px;left:0;right:0;display:flex;justify-content:center;gap:14px}
  .prog i{width:64px;height:20px;border:5px solid #000;background:#fff}.prog i.on{background:#e63946}
  .stat.long b{font-size:160px}
  .bubble{--hl:#e63946}`,
};
