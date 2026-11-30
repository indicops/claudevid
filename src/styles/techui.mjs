// Tech-UI / dashboard: near-black grid, warm glow behind titles, monospace step pills,
// icon tiles with thin coloured borders, live timecode + progress bar, checkmark badges.
// Generic dark-UI aesthetic (measured from a reference reel's pacing; no creator branding copied).
import { esc, fontFace, icon } from '../anim.mjs';

const ACC = ['#4fd1c5', '#ff8a4c', '#a78bfa', '#5eea8a', '#f6c453', '#60a5fa'];

export default {
  cfg: { transition: 'fade', transDur: 0.35, bubble: 'pop', soft: true, spin: 0, drawDur: 0.9, sfxRot: 0, sfxWob: 0, bob: 4 },
  fonts: fontFace('PopD', 'poppins/files/poppins-devanagari-700-normal.woff2') + fontFace('PopL', 'poppins/files/poppins-latin-700-normal.woff2') +
    fontFace('PopX', 'poppins/files/poppins-latin-800-normal.woff2') + fontFace('Mono', 'jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'),
  panelVars: (sc, i) => `--acc:${ACC[(sc.theme ?? i) % ACC.length]};--n:'STEP ${String(i + 1).padStart(2, '0')}'`,
  decor: () => `<div class="glow"></div>`,
  chars: (sc, i) => {
    const items = sc.icons ? sc.icons.map((n, k) => icon(n, { cls: 'draw', sw: 1.4, delay: 0.3 + k * 0.2 })) : (sc.characters || ['📌']).map((c) => `<em>${esc(c)}</em>`);
    return items.map((x, k) => `<div class="ch tile" style="--tc:${ACC[(i + k) % ACC.length]}">${x}</div>`).join('');
  },
  sfx: (sc) => `<div class="okpill">✓ ${esc(sc.sfx)}</div>`,
  chrome: (spec, scenes) => `<div class="grid"></div><div class="dust"></div>
    <div class="top"><span class="who">${esc(spec.handle || '')}</span><span class="tc">00:00.0</span></div>
    <div class="prog">${scenes.map(() => '<i></i>').join('')}</div>
    <div class="label">● ${esc(spec.series || 'संसद की कहानी')}</div>`,
  css: `
  body{background:#0b0b0e;font-family:PopL,PopD,sans-serif;color:#f2f2f2}
  .grid{position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px) 0 0/60px 60px,linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px) 0 0/60px 60px}
  .dust{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.35) 1.2px,transparent 2px);background-size:170px 190px;opacity:.5}
  .top{position:absolute;top:52px;left:60px;right:60px;display:flex;justify-content:space-between;font-family:Mono;font-size:30px;color:#cfcfd4}
  .who{color:#fff}
  .prog{position:absolute;top:104px;left:60px;right:60px;display:flex;gap:8px}
  .prog i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.12)}.prog i.on{background:#ff8a4c}
  .label{position:absolute;top:124px;left:60px;font-family:PopL,PopD;font-size:28px;color:#ff8a4c;letter-spacing:1px}
  .stage{top:190px;bottom:110px}
  .glow{position:absolute;left:50%;top:-120px;width:1100px;height:700px;margin-left:-550px;background:radial-gradient(ellipse at center,rgba(255,138,76,.32),rgba(255,138,76,.08) 45%,transparent 70%)}
  .col{padding-top:30px}
  .capbox{text-align:center;font-size:74px;line-height:1.18;max-width:96%;font-family:PopX,PopL,PopD}
  .capbox:before{content:var(--n);display:table;margin:0 auto 30px;font-family:Mono;font-size:28px;letter-spacing:2px;color:var(--acc);
    border:2px solid var(--acc);border-radius:999px;padding:10px 26px 8px;background:rgba(0,0,0,.4)}
  .capbox b{color:#ff8a4c}
  .stat{margin-top:56px;text-align:center}
  .stat b{display:block;font-family:Mono;font-size:200px;line-height:1;color:#fff;text-shadow:0 0 40px var(--acc)}
  .stat span{display:inline-block;margin-top:22px;font-size:44px;color:var(--acc);border:2px solid var(--acc);border-radius:16px;padding:10px 26px 6px;background:rgba(0,0,0,.45)}
  .meter span{font-family:Mono;font-size:34px;color:#cfcfd4}
  .meter .bar{height:30px;border-radius:15px;background:rgba(255,255,255,.1);overflow:hidden}.meter .bar i{background:linear-gradient(90deg,#5eea8a,#4fd1c5)}
  .bubble{position:relative;max-width:94%;background:#141418;border:2px solid rgba(255,138,76,.55);border-radius:26px;padding:30px 40px 20px;margin-bottom:40px;
    box-shadow:0 0 0 1px rgba(255,255,255,.04),0 30px 60px rgba(0,0,0,.5)}
  .bubble:before{content:"VOICE";position:absolute;top:-18px;left:30px;font-family:Mono;font-size:22px;letter-spacing:2px;color:#ff8a4c;background:#0b0b0e;padding:2px 12px}
  .bubble p{font-size:60px;line-height:1.35;text-align:center;font-family:PopL,PopD}
  .bubble{--hl:#ff8a4c}
  .chars{gap:34px;margin-bottom:40px}
  .tile{width:300px;height:300px;border-radius:40px;border:3px solid var(--tc);background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(0,0,0,.35));
    display:grid;place-items:center;box-shadow:0 0 50px color-mix(in srgb,var(--tc) 35%,transparent),inset 0 0 0 10px rgba(0,0,0,.25)}
  .tile svg{width:180px;height:180px;color:var(--tc)}
  .tile em{font-style:normal;font-size:180px;line-height:1}
  .sfx{right:60px;top:330px}
  .sfx.low{top:660px}
  .okpill{font-size:40px;color:#5eea8a;border:2px solid #5eea8a;border-radius:999px;padding:14px 30px 10px;background:rgba(94,234,138,.08);white-space:nowrap}
  .stat.long b{font-size:150px}`,
};
