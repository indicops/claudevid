// Pixel art: the page renders at 1/3 size and is upscaled with nearest-neighbour, so every
// element — text included — is genuinely pixelated. Sprites are emoji snapped to the PICO-8
// 16-colour palette. RPG dialog box with typewriter text, stepped animations, HP-style meters.
import { esc, fontFace, parliament, svgDataUrl } from '../anim.mjs';

const PAL = [['#29ADFF', '#1D9AE8'], ['#FF77A8', '#F0609A'], ['#00E436', '#00C92F'], ['#FFA300', '#F09400'], ['#83769C', '#73668C'], ['#FF004D', '#E00044']];
const PARL = svgDataUrl(parliament('ink'));

export default {
  scale: 1 / 3,
  cfg: { transition: 'wipe', transDur: 0.5, bubble: 'type', steps: 4, capBase: '', sfxRot: 0, sfxWob: 0, bob: 12 },
  fonts: fontFace('B2D', 'baloo-2/files/baloo-2-devanagari-800-normal.woff2') + fontFace('B2L', 'baloo-2/files/baloo-2-latin-800-normal.woff2') + fontFace('PS2P', 'press-start-2p/files/press-start-2p-latin-400-normal.woff2'),
  panelVars: (sc, i) => { const [a, b] = PAL[(sc.theme ?? i) % PAL.length]; return `--c1:${a};--c2:${b}`; },
  decor: (sc) => `<div class="sky scroll"></div><div class="clouds"></div><div class="ground"></div>${sc.bg === 'parliament'
    ? `<canvas class="mosaic bgart" data-src="img:${PARL}" data-cells="60" data-rows="25" data-cell="15" data-mode="pixel" data-pal="pico"></canvas>` : ''}`,
  chars: (sc) => (sc.characters || ['👩🏽']).map((c) =>
    `<canvas class="mosaic ch" data-src="emoji:${esc(c)}" data-cells="24" data-cell="12" data-mode="pixel" data-pal="pico"></canvas>`).join(''),
  sfx: (sc) => `<div class="qblock"><span>${esc(sc.sfx)}</span></div>`,
  chrome: (spec, scenes) => `<div class="stars"></div><div class="top"><div class="pbox">${esc(spec.series || 'संसद की कहानी')}</div><div class="hand">${esc(spec.handle || '')}</div></div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>`,
  css: `
  body{background:#1D2B53;font-family:B2L,B2D,monospace;color:#FFF1E8;-webkit-font-smoothing:none}
  .stars{position:absolute;inset:0;background-image:radial-gradient(#FFF1E8 3px,transparent 3.5px),radial-gradient(#C2C3C7 3px,transparent 3.5px);background-size:150px 170px,110px 130px;background-position:20px 30px,80px 90px}
  .top{position:absolute;top:54px;left:44px;right:44px;display:flex;justify-content:space-between;align-items:center}
  .pbox{font-family:B2L,B2D;font-size:46px;background:#FF004D;color:#FFF1E8;padding:12px 26px 2px;box-shadow:0 0 0 8px #000,12px 12px 0 8px #000}
  .hand{font-family:PS2P;font-size:30px;color:#FFEC27;background:#000;padding:12px 14px 8px}
  .panel{border:15px solid #000;box-shadow:0 0 0 9px #FFF1E8,0 0 0 18px #000}
  .sky{position:absolute;inset:-80px;background:repeating-linear-gradient(45deg,var(--c1) 0 40px,var(--c2) 40px 80px)}
  .clouds{position:absolute;left:0;right:0;top:330px;height:60px;background:
    linear-gradient(#FFF1E8,#FFF1E8) 80px 0/150px 30px no-repeat,linear-gradient(#FFF1E8,#FFF1E8) 50px 30px/210px 30px no-repeat,
    linear-gradient(#FFF1E8,#FFF1E8) 690px 0/120px 30px no-repeat,linear-gradient(#FFF1E8,#FFF1E8) 660px 30px/180px 30px no-repeat;opacity:.8}
  .ground{position:absolute;left:0;right:0;bottom:0;height:150px;background:
    linear-gradient(#00E436,#00E436) 0 0/100% 30px no-repeat,repeating-linear-gradient(90deg,#AB5236 0 60px,#7E2553 60px 66px) 0 30px/100% 120px no-repeat}
  .bgart{left:3%;width:94%;height:auto;bottom:150px;opacity:.6}
  .capbox{font-family:B2L,B2D;align-self:flex-start;background:#FFEC27;color:#000;font-size:58px;line-height:1.2;padding:22px 30px 8px;max-width:88%;
    box-shadow:0 0 0 9px #000,15px 15px 0 9px #000}
  .capbox b{color:#FF004D}
  .stat{margin-top:70px;text-align:center}
  .stat b{display:block;font-family:PS2P;font-size:120px;line-height:1.1;color:#FFEC27;text-shadow:12px 12px 0 #000}
  .stat span{display:inline-block;margin-top:20px;font-family:B2L,B2D;font-size:48px;background:#000;color:#FFF1E8;padding:12px 26px 2px}
  .meter{font-family:B2L,B2D}.meter span{font-size:46px;background:#000;padding:8px 20px 0}
  .meter .bar{height:66px;background:#000;border:9px solid #FFF1E8;box-shadow:0 0 0 9px #000;margin-top:24px}
  .meter .bar i{background:repeating-linear-gradient(90deg,#FF004D 0 36px,#7E2553 36px 42px)}
  .bubble{position:relative;width:96%;background:#1D2B53;padding:28px 34px 18px;margin-bottom:34px;
    box-shadow:0 0 0 9px #FFF1E8,0 0 0 18px #000,inset 0 0 0 6px #29ADFF}
  .bubble p{font-family:B2L,B2D;font-size:58px;line-height:1.3;color:#FFF1E8;min-height:150px}
  .chars{gap:30px;margin-bottom:96px}
  .sfx{right:40px;top:260px;width:300px;height:220px}
  .sfx.low{top:470px}
  .qblock{position:absolute;inset:0;background:#FFA300;display:grid;place-items:center;box-shadow:0 0 0 9px #000,15px 15px 0 9px #000,inset -12px -12px 0 #AB5236,inset 12px 12px 0 #FFEC27}
  .qblock span{font-family:B2L,B2D;font-size:56px;color:#000;text-align:center;line-height:1.1;padding-top:8px}
  .prog{position:absolute;bottom:60px;left:0;right:0;display:flex;justify-content:center;gap:18px}
  .prog i{width:42px;height:42px;background:#5F574F;box-shadow:0 0 0 6px #000}.prog i.on{background:#FF004D}
  .stat.long b{font-size:76px}
  .bubble{--hl:#FFEC27}`,
};
