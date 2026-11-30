// Gold line art: midnight-navy background, fine gold line illustrations that draw themselves,
// serif Devanagari, ornamental frame, slow cross-fades. Icons: Lucide (ISC licence).
import { esc, fontFace, icon, parliament } from '../anim.mjs';

const GOLD = '#e2c275';
const corner = (r) => `<svg class="orn" style="transform:rotate(${r}deg)" viewBox="0 0 100 100" fill="none" stroke="${GOLD}" stroke-width="2">
  <path d="M6 94 V30 Q6 6 30 6 H94"/><path d="M18 94 V36 Q18 18 36 18 H94"/><circle cx="30" cy="30" r="6"/><path d="M6 60 Q30 60 30 36"/></svg>`;

export default {
  cfg: { transition: 'fade', transDur: 0.8, bubble: 'fade', soft: true, spin: 2, drawDur: 1.6, sfxRot: 0, sfxWob: 0, bob: 6 },
  fonts: fontFace('TiroD', 'tiro-devanagari-hindi/files/tiro-devanagari-hindi-devanagari-400-normal.woff2') +
    fontFace('TiroL', 'tiro-devanagari-hindi/files/tiro-devanagari-hindi-latin-400-normal.woff2') +
    fontFace('Corm', 'cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2'),
  panelVars: () => '',
  decor: (sc) => `<div class="rays spin"></div><div class="dust"></div>
    ${sc.bg === 'parliament' ? parliament('line', { color: GOLD, cls: 'bgart draw', delay: 0.1 }) : ''}`,
  chars: (sc) => (sc.icons || ['landmark']).map((n, k) => `<div class="ch">${icon(n, { cls: 'draw', sw: 0.6, delay: 0.3 + k * 0.25 })}</div>`).join(''),
  sfx: (sc) => `<div class="seal"><div class="ring spin"></div><span>${esc(sc.sfx)}</span></div>`,
  chrome: (spec, scenes) => `<div class="frame"></div><div class="frame2"></div>
    <div class="orns">${[0, 90, 180, 270].map(corner).join('')}</div>
    <div class="top"><i></i><span>${esc(spec.series || 'संसद की कहानी')}</span><i></i></div>
    <div class="handle">${esc(spec.handle || '')}</div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>`,
  css: `
  body{background:radial-gradient(ellipse at 50% 35%,#16264a 0%,#0a1224 55%,#050913 100%);font-family:TiroL,TiroD,serif;color:#f3e7c9}
  .frame{position:absolute;inset:22px;border:2px solid ${GOLD};opacity:.8}
  .frame2{position:absolute;inset:34px;border:1px solid ${GOLD};opacity:.45}
  .orns svg{position:absolute;width:120px;height:120px}
  .orns svg:nth-child(1){left:22px;top:22px}.orns svg:nth-child(2){right:22px;top:22px}.orns svg:nth-child(3){right:22px;bottom:22px}.orns svg:nth-child(4){left:22px;bottom:22px}
  .top{position:absolute;top:70px;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:26px;font-size:46px;color:${GOLD};letter-spacing:2px}
  .top i{width:150px;height:2px;background:linear-gradient(90deg,transparent,${GOLD})}.top i:last-child{transform:scaleX(-1)}
  .handle{position:absolute;bottom:100px;width:100%;text-align:center;font-size:36px;color:${GOLD};opacity:.85;letter-spacing:3px}
  .prog{position:absolute;bottom:62px;left:0;right:0;display:flex;justify-content:center;gap:24px}
  .prog i{width:16px;height:16px;border:2px solid ${GOLD};transform:rotate(45deg)}.prog i.on{background:${GOLD}}
  .stage{top:170px;bottom:170px}
  .rays{position:absolute;left:50%;top:40%;width:2600px;height:2600px;margin:-1300px 0 0 -1300px;
    background:repeating-conic-gradient(rgba(226,194,117,.16) 0deg .5deg,transparent .5deg 10deg);
    -webkit-mask-image:radial-gradient(circle,#000 0,#000 18%,transparent 42%)}
  .dust{position:absolute;inset:0;background-image:radial-gradient(rgba(226,194,117,.5) 1.5px,transparent 2.5px),radial-gradient(rgba(226,194,117,.3) 1px,transparent 2px);
    background-size:140px 160px,90px 110px;background-position:0 0,45px 60px;opacity:.6}
  .bgart{height:34%;opacity:.4;filter:drop-shadow(0 0 10px rgba(226,194,117,.35))}
  .capbox{text-align:center;font-size:76px;line-height:1.2;padding:20px 10px 0;max-width:94%;
    background:linear-gradient(180deg,#fff1c4,#d9b45e 55%,#f6e0a0);-webkit-background-clip:text;color:transparent}
  .capbox:after{content:"◆";display:block;margin:14px auto 0;width:440px;font-size:26px;line-height:1;-webkit-text-fill-color:${GOLD};
    background:linear-gradient(${GOLD},${GOLD}) left 50%/190px 2px no-repeat,linear-gradient(${GOLD},${GOLD}) right 50%/190px 2px no-repeat}
  .capbox b{font-weight:400}
  .stat{margin-top:60px;text-align:center}
  .stat b{display:block;font-family:Corm,TiroL;font-size:250px;line-height:.9;color:transparent;-webkit-text-stroke:3px ${GOLD};letter-spacing:4px;filter:drop-shadow(0 0 18px rgba(226,194,117,.45))}
  .stat span{display:inline-block;margin-top:18px;font-size:50px;color:${GOLD};border-top:1px solid ${GOLD};border-bottom:1px solid ${GOLD};padding:8px 34px 0}
  .bubble{position:relative;max-width:90%;border:2px solid ${GOLD};border-radius:30px;padding:30px 46px 16px;background:rgba(8,14,30,.72);margin-bottom:56px;
    box-shadow:0 0 0 8px rgba(8,14,30,.72),0 0 0 9px rgba(226,194,117,.35)}
  .bubble:after{content:"";position:absolute;left:50%;bottom:-19px;width:34px;height:34px;margin-left:-17px;background:#0a1122;border-right:2px solid ${GOLD};border-bottom:2px solid ${GOLD};transform:rotate(45deg)}
  .bubble p{font-size:60px;line-height:1.35;text-align:center;color:#f6ecd2}
  .chars{gap:40px}
  .ch svg{width:270px;height:270px;color:${GOLD};display:block;filter:drop-shadow(0 0 14px rgba(226,194,117,.55))}
  .sfx{right:40px;top:230px;width:300px;height:300px}
  .sfx.low{top:700px;right:30px;width:260px;height:260px}
  .seal{position:absolute;inset:0;border-radius:50%;border:2px solid ${GOLD};display:grid;place-items:center;background:radial-gradient(circle,rgba(226,194,117,.16),rgba(8,14,30,.85) 70%)}
  .seal .ring{position:absolute;inset:14px;border-radius:50%;border:2px dashed ${GOLD};opacity:.8}
  .seal span{font-size:50px;color:#ffe9a8;text-align:center;line-height:1.1;max-width:78%}
  .meter span{font-size:44px;color:${GOLD}}.meter .bar{border:2px solid ${GOLD};height:40px}.meter .bar i{background:linear-gradient(90deg,#b8913f,#f6e0a0)}
  .stat.long b{font-size:180px}
  .bubble{--hl:#ffe08a}`,
};
