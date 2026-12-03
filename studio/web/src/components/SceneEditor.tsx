import { useEffect, useMemo, useRef, useState } from 'react';
import { Bold, X, Plus, Search, Landmark, Gauge, Sparkle, Hash, Type, Mic, Image as ImageIcon } from 'lucide-react';
import { api, wordsOf, STYLE_INFO, type Scene } from '../api';
import { Toggle, cx, Badge } from './ui';
import { MediaSection, OverlaysSection } from './SceneMedia';

const THEMES = ['#f59e0b', '#ec4899', '#0ea5e9', '#22c55e', '#a855f7', '#f97316'];
const EMOJI_SUGGEST = ['👩🏽‍💼', '👨🏽‍💼', '🙋🏽‍♀️', '👩🏽‍⚖️', '👩🏽‍🏫', '👩🏽‍🎓', '🏛️', '🗳️', '📜', '⚖️', '💰', '📊', '⏳', '🗓️', '🤝🏽', '✍️', '📣', '🇮🇳'];

let ICONS: string[] | null = null;
function IconPicker({ onPick, onClose }: { onPick: (n: string) => void; onClose: () => void }) {
  const [all, setAll] = useState<string[]>(ICONS || []); const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!ICONS) api<string[]>('/api/icons').then((l) => { ICONS = l; setAll(l); }); }, []);
  useEffect(() => { const f = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onClose(); setTimeout(() => addEventListener('mousedown', f)); return () => removeEventListener('mousedown', f); }, []);
  const list = useMemo(() => (q ? all.filter((n) => n.includes(q.toLowerCase())) : ['landmark', 'scale', 'gavel', 'vote', 'users', 'user-round', 'clock', 'calendar', 'file-text', 'scroll', 'coins', 'indian-rupee', 'shield', 'star', 'message-circle-question', 'zap', 'crown', 'flag', 'book-open', 'megaphone', 'handshake', 'trophy', 'pencil', 'building-2']).slice(0, 60), [all, q]);
  return (
    <div ref={ref} className="card absolute left-0 top-full z-30 mt-2 w-[360px] p-3 shadow-xl">
      <div className="relative mb-2"><Search className="absolute left-2.5 top-2.5 size-4 text-slate-400" /><input autoFocus className="field pl-8" placeholder={`Search ${all.length || ''} icons…`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="scroll-thin grid max-h-64 grid-cols-6 gap-1 overflow-y-auto">
        {list.map((n) => (
          <button key={n} title={n} onClick={() => { onPick(n); onClose(); }} className="grid aspect-square place-items-center rounded-lg hover:bg-brand-50 dark:hover:bg-brand-500/15">
            <img src={`/icons/${n}.svg`} className="size-6 dark:invert" />
          </button>))}
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, hint, children }: any) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-start gap-2.5">
        <div className="rounded-md bg-slate-100 p-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon className="size-4" /></div>
        <div><h4 className="text-sm font-semibold">{title}</h4>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>
      </div>
      {children}
    </section>
  );
}

export default function SceneEditor({ slug, scene, index, style, onChange }: { slug: string; scene: Scene; index: number; style: string; onChange: (s: Scene) => void }) {
  const set = (patch: Partial<Scene>) => onChange({ ...scene, ...patch });
  const head = useRef<HTMLInputElement>(null);
  const [emoji, setEmoji] = useState(''); const [picker, setPicker] = useState(false);
  const words = wordsOf(scene.narration); const secs = words / 2.4;
  const visual = STYLE_INFO[style]?.visual || 'characters';
  const chars = scene.characters || (scene.emoji ? [scene.emoji] : []);

  function bold() {
    const el = head.current; if (!el) return;
    const [a, b] = [el.selectionStart ?? 0, el.selectionEnd ?? 0]; if (a === b) return;
    const v = scene.headline; set({ headline: v.slice(0, a) + '<b>' + v.slice(a, b) + '</b>' + v.slice(b) });
  }
  const digits = /[0-9]/.test(scene.narration);

  return (
    <div className="space-y-5">
      <Section icon={Type} title={`Scene ${index + 1} · Headline`} hint="Shown as the panel title. Select a word and press Highlight (⌘B) to colour it.">
        <div className="flex gap-2">
          <input ref={head} className="field font-medium" value={scene.headline} onChange={(e) => set({ headline: e.target.value })}
            onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'b') { e.preventDefault(); bold(); } }} />
          <button onClick={bold} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Bold className="size-4" />Highlight</button>
        </div>
        <p className="headline mt-3 rounded-lg bg-slate-50 px-3 py-2 text-lg dark:bg-slate-800/60" dangerouslySetInnerHTML={{ __html: scene.headline.replace(/<(?!\/?b>)[^>]+>/g, '') || '&nbsp;' }} />
      </Section>

      <Section icon={Mic} title="Narration" hint="What the voice says. 1–2 short sentences. Captions follow it word by word.">
        <textarea className="field min-h-[110px] text-[15px] leading-relaxed" value={scene.narration} onChange={(e) => set({ narration: e.target.value })} />
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Badge>{words} words</Badge><Badge tone={secs > 14 ? 'amber' : 'slate'}>≈ {secs.toFixed(1)}s</Badge>
          {digits && <Badge tone="amber">Tip: write numbers as words — the voice reads them better</Badge>}
        </div>
      </Section>

      <MediaSection slug={slug} scene={scene} set={set} supported={style !== 'slides'} />
      <OverlaysSection slug={slug} scene={scene} index={index} set={set} secs={secs} />

      {scene.media && <p className="-mt-2 px-1 text-xs text-slate-500">Characters / icons are hidden in scenes that show your own image or video.</p>}
      <Section icon={ImageIcon} title={visual === 'icons' ? 'Icons' : 'Characters'} hint={visual === 'icons' ? 'Line icons for this style (Lucide set). 1–2 per scene works best.' : 'Emoji become characters in this style. Women/neutral figures with 🏽 skin tone by default.'}>
        {visual === 'icons' ? (
          <div className="relative flex flex-wrap items-center gap-2">
            {(scene.icons || []).map((n, k) => (
              <span key={k} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2 pr-1 text-sm dark:border-slate-700 dark:bg-slate-800">
                <img src={`/icons/${n}.svg`} className="size-4 dark:invert" />{n}
                <button className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700" onClick={() => set({ icons: scene.icons!.filter((_, i) => i !== k) })}><X className="size-3.5" /></button>
              </span>))}
            <button onClick={() => setPicker(true)} className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-sm text-slate-600 hover:border-brand-500 hover:text-brand-600 dark:border-slate-600 dark:text-slate-300"><Plus className="size-3.5" />Add icon</button>
            {picker && <IconPicker onPick={(n) => set({ icons: [...(scene.icons || []), n].slice(0, 3) })} onClose={() => setPicker(false)} />}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {chars.map((c, k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2 pr-1 text-2xl dark:border-slate-700 dark:bg-slate-800">{c}
                  <button className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700" onClick={() => set({ characters: chars.filter((_, i) => i !== k), emoji: undefined })}><X className="size-3.5" /></button>
                </span>))}
              <input className="field !w-40" placeholder="Paste emoji + Enter" value={emoji} onChange={(e) => setEmoji(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && emoji.trim()) { set({ characters: [...chars, emoji.trim()].slice(0, 3), emoji: undefined }); setEmoji(''); } }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {EMOJI_SUGGEST.map((e) => <button key={e} disabled={chars.length >= 3} onClick={() => set({ characters: [...chars, e], emoji: undefined })} className="rounded-md p-1 text-xl hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800">{e}</button>)}
            </div>
          </>
        )}
      </Section>

      <Section icon={Sparkle} title="Callouts" hint="Optional moments that make a scene pop. Each one also triggers a sound effect.">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="label">Sound-effect word</label>
            <div className="relative"><input className="field" maxLength={14} placeholder="e.g. ऐतिहासिक!" value={scene.sfx || ''} onChange={(e) => set({ sfx: e.target.value || undefined })} />
              <span className="absolute right-3 top-2.5 text-[11px] text-slate-400">{(scene.sfx || '').length}/10</span></div>
          </div>
          <div>
            <label className="label">Colour theme</label>
            <div className="flex gap-2 pt-1">
              {THEMES.map((c, k) => <button key={k} onClick={() => set({ theme: k })} title={`Theme ${k}`} className={cx('size-8 rounded-full ring-offset-2 transition dark:ring-offset-slate-900', (scene.theme ?? index % 6) === k && 'ring-2 ring-brand-600')} style={{ background: c }} />)}
              <button onClick={() => set({ theme: undefined })} className="ml-1 text-xs text-slate-500 hover:underline">Auto</button>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-medium"><Hash className="size-4 text-slate-400" />Big number</span>
              <Toggle checked={!!scene.stat} onChange={(v) => set({ stat: v ? { big: '', label: '' } : undefined })} /></div>
            {scene.stat && <div className="mt-3 grid grid-cols-[110px_1fr] gap-2">
              <input className="field font-semibold" placeholder="33%" value={scene.stat.big} onChange={(e) => set({ stat: { ...scene.stat!, big: e.target.value } })} />
              <input className="field" placeholder="Label" value={scene.stat.label || ''} onChange={(e) => set({ stat: { ...scene.stat!, label: e.target.value } })} /></div>}
          </div>
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-medium"><Gauge className="size-4 text-slate-400" />Animated meter</span>
              <Toggle checked={!!scene.meter} onChange={(v) => set({ meter: v ? { label: '', from: 100, value: 50 } : undefined })} /></div>
            {scene.meter && <div className="mt-3 space-y-2">
              <input className="field" placeholder="Label" value={scene.meter.label} onChange={(e) => set({ meter: { ...scene.meter!, label: e.target.value } })} />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label>From %<input type="number" min={0} max={100} className="field mt-1" value={scene.meter.from ?? scene.meter.value} onChange={(e) => set({ meter: { ...scene.meter!, from: +e.target.value } })} /></label>
                <label>To %<input type="number" min={0} max={100} className="field mt-1" value={scene.meter.value} onChange={(e) => set({ meter: { ...scene.meter!, value: +e.target.value } })} /></label>
              </div></div>}
          </div>
          <div className="md:col-span-2 flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <span className="flex items-center gap-2 text-sm font-medium"><Landmark className="size-4 text-slate-400" />Parliament backdrop</span>
            <Toggle checked={scene.bg === 'parliament'} onChange={(v) => set({ bg: v ? 'parliament' : undefined })} />
          </div>
        </div>
      </Section>
    </div>
  );
}
