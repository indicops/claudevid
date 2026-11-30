// Toy-brick style: studded baseplates, chunky bricks for every UI element, characters and
// Parliament rebuilt as brick mosaics (colours snapped to a brick palette). Generic — no brand marks.
import { esc, fontFace, parliament, svgDataUrl } from '../anim.mjs';

const PAL = [['#9fc3e9', '#5a93db', '#0a3463'], ['#f2cd37', '#d9b52a', '#958a73'], ['#fc97ac', '#e07a91', '#720e0f'],
  ['#bbe90b', '#97c20a', '#237841'], ['#e4cd9e', '#c9b07f', '#583927'], ['#fe8a18', '#df7410', '#82422a']];
const studs = (c) => `background:radial-gradient(circle at 50% 46%,rgba(255,255,255,.35) 0 10px,${c} 11px 15px,rgba(0,0,0,.25) 16px 17px,transparent 18px) 0 0/44px 44px,${c}`;
const PARL = svgDataUrl(parliament('ink'));

export default {
  cfg: { transition: 'drop', transDur: 0.75, bubble: 'pop', capBase: '', sfxRot: -6, sfxWob: 3, bob: 10 },
  fonts: fontFace('B2D', 'baloo-2/files/baloo-2-devanagari-800-normal.woff2') + fontFace('B2L', 'baloo-2/files/baloo-2-latin-800-normal.woff2') +
    fontFace('Bungee', 'bungee/files/bungee-latin-400-normal.woff2'),
  panelVars: (sc, i) => { const [a, b, c] = PAL[(sc.theme ?? i) % PAL.length]; return `--c1:${a};--c2:${b};--c3:${c}`; },
  decor: (sc) => `<div class="plate"></div>${sc.bg === 'parliament'
    ? `<canvas class="mosaic bgart" data-src="img:${PARL}" data-cells="50" data-rows="21" data-cell="20" data-mode="stud" data-pal="brick"></canvas>` : ''}`,
  chars: (sc) => (sc.characters || ['👩🏽']).map((c) =>
    `<canvas class="mosaic ch" data-src="emoji:${esc(c)}" data-cells="20" data-cell="14" data-mode="stud" data-pal="brick"></canvas>`).join(''),
  sfx: (sc) => `<div class="b2x4"><span style="font-size:${sc.sfx.length > 7 ? 54 : 66}px">${esc(sc.sfx)}</span></div>`,
  chrome: (spec, scenes) => `<div class="top"><div class="brk red">${esc(spec.series || 'संसद की कहानी')}</div><div class="brk wht">${esc(spec.handle || '')}</div></div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>`,
  css: `
  body{${studs('#4b9f4a')};font-family:B2L,B2D,sans-serif;color:#1b2a34}
  .brk,.capbox,.bubble,.b2x4,.stat span{position:relative;border-radius:10px;
    box-shadow:inset 0 -12px 0 rgba(0,0,0,.22),inset 0 7px 0 rgba(255,255,255,.35),inset -8px 0 0 rgba(0,0,0,.1),0 12px 0 rgba(0,0,0,.35)}
  .brk:before,.capbox:before,.bubble:before,.b2x4:before{content:"";position:absolute;left:16px;right:16px;top:-16px;height:18px;
    background:radial-gradient(ellipse 15px 9px at 50% 60%,var(--bc) 0 14px,transparent 15px) 0 0/50px 18px repeat-x;filter:brightness(1.12)}
  .top{position:absolute;top:56px;left:44px;right:44px;display:flex;justify-content:space-between;align-items:center}
  .brk{font-size:44px;padding:12px 30px 4px}
  .red{--bc:#c91a09;background:#c91a09;color:#fff}.wht{--bc:#f4f4f4;background:#f4f4f4}
  .panel{border-radius:18px;border:20px solid var(--c3);box-shadow:inset 0 0 0 4px rgba(255,255,255,.2),0 16px 0 rgba(0,0,0,.35)}
  .plate{position:absolute;inset:0;${studs('var(--c1)')}}
  .bgart{left:2%;width:96%;height:auto;bottom:6px;opacity:.55}
  .capbox{--bc:#f2cd37;background:#f2cd37;max-width:88%;font-size:60px;line-height:1.15;padding:26px 34px 12px;margin-top:14px}
  .capbox b{color:#c91a09}
  .stat{margin-top:56px;text-align:center}
  .stat b{display:block;font-family:Bungee,B2L;font-size:190px;line-height:1;color:#c91a09;
    text-shadow:2px 2px 0 #720e0f,4px 4px 0 #720e0f,6px 6px 0 #720e0f,8px 8px 0 #720e0f,10px 10px 0 #720e0f,12px 12px 0 #720e0f,16px 18px 0 rgba(0,0,0,.3)}
  .stat span{--bc:#f4f4f4;display:inline-block;margin-top:24px;font-size:50px;background:#f4f4f4;padding:12px 28px 4px}
  .bubble{--bc:#ffffff;background:#fff;max-width:92%;padding:30px 40px 16px;margin-bottom:40px;transform-origin:50% 120%}
  .bubble:after{content:"";position:absolute;left:50%;bottom:-34px;margin-left:-20px;width:40px;height:40px;background:#fff;border-radius:6px;box-shadow:inset 0 -8px 0 rgba(0,0,0,.18)}
  .bubble p{font-size:62px;line-height:1.25;text-align:center}
  .chars{gap:24px}
  .ch{filter:drop-shadow(0 14px 0 rgba(0,0,0,.3))}
  .sfx{right:24px;top:240px;width:380px;height:190px}
  .sfx.low{top:690px}
  .b2x4{--bc:#c91a09;background:#c91a09;position:absolute;inset:0;display:grid;place-items:center}
  .b2x4 span{color:#fff;text-shadow:4px 4px 0 #720e0f;text-align:center;line-height:1.05;padding-top:8px}
  .meter span{font-size:46px;color:#fff;text-shadow:3px 3px 0 #000}.meter .bar{background:#1b2a34;border-radius:10px;padding:8px}.meter .bar i{background:#c91a09;border-radius:6px}
  .prog{position:absolute;bottom:60px;left:0;right:0;display:flex;justify-content:center;gap:18px}
  .prog i{width:56px;height:34px;border-radius:6px;background:#f4f4f4;box-shadow:inset 0 -7px 0 rgba(0,0,0,.2)}.prog i.on{background:#f2cd37}
  .stat.long b{font-size:140px}
  .bubble{--hl:#c91a09}`,
};
