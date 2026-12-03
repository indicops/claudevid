// Per-scene media (uploaded image / video) and text overlays (written by hand or suggested by Claude),
// with a 9:16 stage you can drag the overlays around on.
import { useEffect, useRef, useState } from 'react';
import { Upload, X, Film, Image as ImageIcon, Type, Plus, Sparkles, Trash2, Copy, Loader2, LayoutTemplate, Maximize, FolderOpen } from 'lucide-react';
import { api, type Scene, type Overlay, type MediaFile } from '../api';
import { Badge, Toggle, cx, useToast } from './ui';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,.mov,.m4v';
const LOOKS: { id: Overlay['look']; name: string }[] = [
  { id: 'pill', name: 'Pill' }, { id: 'sticker', name: 'Sticker' }, { id: 'marker', name: 'Marker' }, { id: 'box', name: 'Box' }, { id: 'plain', name: 'Plain' }];
const ANIMS: { id: Overlay['anim']; name: string }[] = [
  { id: 'pop', name: 'Pop' }, { id: 'slide', name: 'Slide up' }, { id: 'fade', name: 'Fade' }, { id: 'type', name: 'Typewriter' }, { id: 'none', name: 'None' }];
const SWATCHES = ['#ffffff', '#111111', '#e63946', '#ffd60a', '#00b4d8', '#22c55e', '#7c3aed', '#f97316'];
const PRESETS: [string, number, number][] = [['↖', 25, 28], ['↑', 50, 28], ['↗', 75, 28], ['←', 25, 48], ['•', 50, 48], ['→', 75, 48], ['↙', 25, 66], ['↓', 50, 66], ['↘', 75, 66]];

let libCache: Record<string, MediaFile[]> = {};

function upload(slug: string, file: File, onProgress: (p: number) => void): Promise<MediaFile> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api/videos/${slug}/media`);
    x.setRequestHeader('X-Studio', '1'); x.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    x.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { let r: any = null; try { r = JSON.parse(x.responseText); } catch {}
      x.status < 300 && r ? resolve(r) : reject(new Error(r?.error || `Upload failed (${x.status})`)); };
    x.onerror = () => reject(new Error('Upload failed — is the studio running?'));
    x.send(file);
  });
}

function Section({ icon: Icon, title, hint, right, children }: any) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-start gap-2.5">
        <div className="rounded-md bg-slate-100 p-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon className="size-4" /></div>
        <div className="flex-1"><h4 className="text-sm font-semibold">{title}</h4>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>{right}
      </div>
      {children}
    </section>
  );
}

const mediaUrl = (slug: string, src: string) => `/media/${slug}/${src.split('/').map(encodeURIComponent).join('/')}`;

export function MediaSection({ slug, scene, set, supported }: { slug: string; scene: Scene; set: (p: Partial<Scene>) => void; supported: boolean }) {
  const toast = useToast(); const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<number | null>(null); const [drag, setDrag] = useState(false);
  const [lib, setLib] = useState<MediaFile[]>(libCache[slug] || []); const [showLib, setShowLib] = useState(false);
  const m = scene.media;
  const refresh = () => api<MediaFile[]>(`/api/videos/${slug}/media`).then((l) => { libCache[slug] = l; setLib(l); });
  useEffect(() => { refresh(); }, [slug]);

  async function take(file?: File | null) {
    if (!file) return;
    if (file.size > 400 * 1024 * 1024) return toast({ tone: 'error', title: 'That file is over 400 MB' });
    setBusy(0);
    try { const f = await upload(slug, file, setBusy); set({ media: { src: f.src, kind: f.kind, layout: m?.layout || 'card' } }); refresh(); toast({ tone: 'success', title: `Added ${f.name}` }); }
    catch (e: any) { toast({ tone: 'error', title: 'Upload failed', text: e.message }); } finally { setBusy(null); }
  }
  const info = lib.find((f) => f.src === m?.src);

  return (
    <Section icon={Film} title="Image or video" hint="Your own photo, screenshot or clip, shown in this scene. Videos play muted and loop if shorter than the scene."
      right={m && <button onClick={() => set({ media: undefined })} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800" title="Remove from scene"><X className="size-4" /></button>}>
      {!supported && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">The Simple slides style doesn't show media — pick an animated style. Cinematic videos use it when you click Design / Redesign with Claude.</p>}
      {!m ? (
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files?.[0]); }}
          className={cx('grid place-items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition', drag ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-300 dark:border-slate-700')}>
          {busy !== null ? (
            <div className="w-full max-w-xs"><Loader2 className="mx-auto mb-2 size-6 animate-spin text-brand-600" /><p className="text-sm">Uploading… {Math.round(busy * 100)}%</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full bg-brand-600 transition-all" style={{ width: `${busy * 100}%` }} /></div></div>
          ) : (<>
            <Upload className="mb-2 size-6 text-slate-400" />
            <p className="text-sm font-medium">Drop an image or video here</p>
            <p className="mb-3 text-xs text-slate-500">JPG, PNG, WEBP, GIF, MP4, MOV, WEBM · up to 400 MB</p>
            <div className="flex gap-2">
              <button onClick={() => input.current?.click()} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Choose file</button>
              {lib.length > 0 && <button onClick={() => setShowLib(!showLib)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><FolderOpen className="size-4" />This video's files ({lib.length})</button>}
            </div></>)}
          <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      ) : (
        <div className="@container"><div className="grid gap-4 @lg:grid-cols-[180px_1fr]">
          <div className="mx-auto w-full max-w-[200px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
            {m.kind === 'video'
              ? <video src={mediaUrl(slug, m.src)} poster={info?.poster} muted loop playsInline controls className="aspect-[9/16] w-full object-cover" />
              : <img src={mediaUrl(slug, m.src)} className="aspect-[9/16] w-full object-cover" />}
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge>{m.kind === 'video' ? <Film className="mr-1 inline size-3" /> : <ImageIcon className="mr-1 inline size-3" />}{m.src.replace('media/', '')}</Badge>
              {info?.duration && <Badge>{info.duration.toFixed(1)}s</Badge>}
              {info && <Badge>{(info.size / 1048576).toFixed(1)} MB</Badge>}
            </div>
            <div><label className="label">Layout</label>
              <div className="grid grid-cols-2 gap-2">
                {([['card', 'Card in the scene', LayoutTemplate, 'Framed in the style, between the headline and the captions'], ['full', 'Full background', Maximize, 'Fills the panel; text sits on a dark fade']] as const).map(([id, name, Icon, d]) => (
                  <button key={id} onClick={() => set({ media: { ...m, layout: id } })} className={cx('rounded-lg border p-2.5 text-left', (m.layout || 'card') === id ? 'border-brand-600 ring-4 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
                    <span className="flex items-center gap-1.5 text-sm font-medium"><Icon className="size-4" />{name}</span><span className="mt-0.5 block text-[11px] text-slate-500">{d}</span></button>))}
              </div></div>
            {m.kind === 'video' ? (
              <div className="max-w-[220px]"><label className="label">Start the clip at (seconds)</label>
                <input type="number" min={0} step={0.1} max={info?.duration} className="field" value={m.start ?? 0} onChange={(e) => set({ media: { ...m, start: Math.max(0, +e.target.value || 0) } })} /></div>
            ) : <Toggle checked={m.zoom !== false} onChange={(v) => set({ media: { ...m, zoom: v } })} label="Slow zoom (Ken Burns)" />}
            <div className="flex gap-2">
              <button onClick={() => input.current?.click()} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Replace…</button>
              {lib.length > 1 && <button onClick={() => setShowLib(!showLib)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><FolderOpen className="size-4" />Pick another</button>}
            </div>
            <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </div></div>
      )}
      {showLib && (
        <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {lib.map((f) => (
            <button key={f.src} title={f.name} onClick={() => { set({ media: { src: f.src, kind: f.kind, layout: m?.layout || 'card' } }); setShowLib(false); }}
              className={cx('relative overflow-hidden rounded-lg border', f.src === m?.src ? 'border-brand-600 ring-2 ring-brand-500/30' : 'border-slate-200 dark:border-slate-700')}>
              <img src={f.kind === 'video' ? f.poster : f.url} className="aspect-[9/16] w-full bg-slate-100 object-cover dark:bg-slate-800" />
              {f.kind === 'video' && <Film className="absolute right-1 top-1 size-4 rounded bg-black/60 p-0.5 text-white" />}
            </button>))}
        </div>)}
    </Section>
  );
}

// ---- overlays ----
function Stage({ slug, scene, sel, setSel, move }: { slug: string; scene: Scene; sel: number; setSel: (k: number) => void; move: (k: number, x: number, y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null); const dragging = useRef<number | null>(null);
  const m = scene.media;
  const onMove = (e: React.PointerEvent) => {
    if (dragging.current === null || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    move(dragging.current, Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))), Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100))));
  };
  const scale = 200 / 1000;   // stage is ~1000 px wide in the render; this box is 200 px
  return (
    <div ref={ref} onPointerMove={onMove} onPointerUp={() => (dragging.current = null)} onPointerLeave={() => (dragging.current = null)}
      className="relative aspect-[1000/1590] w-[200px] shrink-0 self-start touch-none select-none overflow-hidden rounded-xl bg-gradient-to-b from-slate-700 to-slate-900 text-white">
      {m && (m.kind === 'video' ? <video src={mediaUrl(slug, m.src)} muted className={cx('absolute object-cover', m.layout === 'full' ? 'inset-0 size-full' : 'inset-x-[4%] top-[14%] h-[52%] w-[92%] rounded-md')} />
        : <img src={mediaUrl(slug, m.src)} className={cx('absolute object-cover', m.layout === 'full' ? 'inset-0 size-full' : 'inset-x-[4%] top-[14%] h-[52%] w-[92%] rounded-md')} />)}
      <div className="absolute inset-x-0 top-0 h-[14%] border-b border-dashed border-white/30 bg-white/5 px-2 pt-2 text-center text-[9px] leading-tight text-white/60" dangerouslySetInnerHTML={{ __html: scene.headline.replace(/<(?!\/?b>)[^>]+>/g, '') }} />
      <div className="absolute inset-x-0 bottom-0 grid h-[22%] place-items-center border-t border-dashed border-white/30 bg-white/5 text-[9px] text-white/50">captions</div>
      {(scene.overlays || []).map((o, k) => (
        <div key={k} onPointerDown={(e) => { e.preventDefault(); setSel(k); dragging.current = k; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          className={cx('absolute max-w-[90%] cursor-move whitespace-pre-wrap text-center font-extrabold leading-tight', k === sel && 'outline outline-2 outline-offset-2 outline-brand-400')}
          style={{ left: `${o.x}%`, top: `${o.y}%`, transform: `translate(-50%,-50%)${o.look === 'sticker' ? ' rotate(-4deg)' : ''}`, fontSize: (o.size || 72) * scale,
            color: o.color || '#fff', padding: o.look === 'plain' || o.look === 'marker' ? 0 : '0.2em 0.5em',
            background: o.look === 'pill' || o.look === 'sticker' ? o.bg : o.look === 'box' ? 'rgba(0,0,0,.42)' : o.look === 'marker' ? `linear-gradient(transparent 52%, ${o.bg} 52%, ${o.bg} 92%, transparent 92%)` : 'none',
            borderRadius: o.look === 'pill' ? 999 : 3, border: o.look === 'box' ? `2px solid ${o.bg}` : undefined, textShadow: o.look === 'plain' ? '0 1px 4px rgba(0,0,0,.8)' : undefined }}
          dangerouslySetInnerHTML={{ __html: o.text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!)).replace(/&lt;(\/?)b&gt;/g, '<$1b>').replace(/\n/g, '<br>') }} />))}
    </div>
  );
}

export function OverlaysSection({ slug, scene, index, set, secs }: { slug: string; scene: Scene; index: number; set: (p: Partial<Scene>) => void; secs: number }) {
  const toast = useToast(); const list = scene.overlays || [];
  const [sel, setSel] = useState(0); const [ai, setAi] = useState<Overlay[] | null>(null); const [asking, setAsking] = useState(false); const [notes, setNotes] = useState('');
  const put = (k: number, patch: Partial<Overlay>) => set({ overlays: list.map((o, i) => (i === k ? { ...o, ...patch } : o)) });
  const add = (o?: Partial<Overlay>) => { if (list.length >= 8) return toast({ tone: 'error', title: 'Up to 8 texts per scene' });
    set({ overlays: [...list, { text: 'नया टेक्स्ट', x: 50, y: 45, size: 72, look: 'pill', color: '#ffffff', bg: '#e63946', at: 0.5, anim: 'pop', ...o }] }); setSel(list.length); };
  async function suggest() {
    setAsking(true); setAi(null);
    try { setAi(await api<Overlay[]>(`/api/videos/${slug}/overlays/suggest`, { method: 'POST', body: { index, notes } })); }
    catch (e: any) { toast({ tone: 'error', title: 'AI suggestions failed', text: e.message }); } finally { setAsking(false); }
  }
  const o = list[sel];

  return (
    <Section icon={Type} title="Text overlays" hint="Extra on-screen text: a number, a label, a 'myth / fact' tag. Drag it on the preview to place it."
      right={<div className="flex gap-2">
        <button onClick={suggest} disabled={asking} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-sm font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-60 dark:border-violet-500/40 dark:bg-violet-500/10 dark:text-violet-300">
          {asking ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}{asking ? 'Claude is thinking…' : 'Suggest with AI'}</button>
        <button onClick={() => add()} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Plus className="size-4" />Add text</button></div>}>
      <input className="field mb-4 text-sm" placeholder="Optional note for the AI, e.g. “add the date 27 May as a stamp”" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {ai && (
        <div className="mb-4 rounded-xl border border-violet-200 bg-violet-50/60 p-3 dark:border-violet-500/30 dark:bg-violet-500/5">
          <p className="mb-2 text-xs font-medium text-violet-700 dark:text-violet-300">Claude suggests — click to add (you can edit after):</p>
          <div className="flex flex-wrap gap-2">
            {ai.map((s, k) => <button key={k} onClick={() => { add(s); setAi(ai.filter((_, i) => i !== k)); }} className="rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-sm hover:border-violet-500 dark:border-violet-500/40 dark:bg-slate-900">
              <Plus className="mr-1 inline size-3.5" />{s.text.replace(/<\/?b>/g, '')}<span className="ml-2 text-[11px] text-slate-400">{s.look} · {s.at}s</span></button>)}
            <button onClick={() => setAi(null)} className="text-xs text-slate-500 hover:underline">Dismiss</button>
          </div></div>)}
      {!list.length ? <p className="text-sm text-slate-500">No extra text in this scene yet.</p> : (
        <div className="@container"><div className="flex flex-col gap-5 @2xl:flex-row">
          <Stage slug={slug} scene={scene} sel={sel} setSel={setSel} move={(k, x, y) => put(k, { x, y })} />
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {list.map((x, k) => <button key={k} onClick={() => setSel(k)} className={cx('max-w-[160px] truncate rounded-md border px-2 py-1 text-xs', k === sel ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700')}>{k + 1}. {x.text.replace(/<\/?b>/g, '') || '…'}</button>)}
            </div>
            {o && (<>
              <div><label className="label">Text</label>
                <textarea className="field min-h-[64px] text-[15px]" maxLength={160} value={o.text} onChange={(e) => put(sel, { text: e.target.value })} />
                <p className="mt-1 text-[11px] text-slate-500">Wrap a word in &lt;b&gt;…&lt;/b&gt; to highlight it. Enter for a new line.</p></div>
              <div className="grid gap-4 @md:grid-cols-2">
                <div><label className="label">Look</label>
                  <div className="flex flex-wrap gap-1.5">{LOOKS.map((l) => <button key={l.id} onClick={() => put(sel, { look: l.id })} className={cx('rounded-md border px-2.5 py-1 text-xs', (o.look || 'pill') === l.id ? 'border-brand-600 bg-brand-50 font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700')}>{l.name}</button>)}</div></div>
                <div><label className="label">Position</label>
                  <div className="grid w-max grid-cols-3 gap-1">{PRESETS.map(([g, x, y]) => <button key={g} onClick={() => put(sel, { x, y })} className={cx('size-7 rounded border text-xs', o.x === x && o.y === y ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-200 dark:border-slate-700')}>{g}</button>)}</div></div>
                <div><label className="label">Text colour</label><div className="flex flex-wrap items-center gap-1.5">
                  {SWATCHES.map((c) => <button key={c} onClick={() => put(sel, { color: c })} className={cx('size-6 rounded-full border border-slate-300', o.color === c && 'ring-2 ring-brand-600 ring-offset-1')} style={{ background: c }} />)}
                  <input type="color" value={o.color || '#ffffff'} onChange={(e) => put(sel, { color: e.target.value })} className="size-7 cursor-pointer rounded border-0 bg-transparent" /></div></div>
                <div><label className="label">Background / highlight</label><div className="flex flex-wrap items-center gap-1.5">
                  {SWATCHES.map((c) => <button key={c} onClick={() => put(sel, { bg: c })} className={cx('size-6 rounded-full border border-slate-300', o.bg === c && 'ring-2 ring-brand-600 ring-offset-1')} style={{ background: c }} />)}
                  <input type="color" value={o.bg || '#e63946'} onChange={(e) => put(sel, { bg: e.target.value })} className="size-7 cursor-pointer rounded border-0 bg-transparent" /></div></div>
              </div>
              <div className="grid grid-cols-2 gap-3 @xl:grid-cols-4">
                <div><label className="label">Size</label><input type="range" min={32} max={160} value={o.size || 72} onChange={(e) => put(sel, { size: +e.target.value })} className="w-full accent-brand-600" /></div>
                <div><label className="label">Appears at (s)</label><input type="number" min={0} max={Math.max(1, Math.ceil(secs))} step={0.1} className="field" value={o.at ?? 0} onChange={(e) => put(sel, { at: Math.max(0, +e.target.value || 0) })} /></div>
                <div><label className="label">Stays for (s)</label><input type="number" min={0} step={0.1} className="field" placeholder="to end" value={o.dur ?? ''} onChange={(e) => put(sel, { dur: e.target.value === '' ? undefined : Math.max(0.2, +e.target.value) })} /></div>
                <div><label className="label">Animation</label><select className="field" value={o.anim || 'pop'} onChange={(e) => put(sel, { anim: e.target.value as Overlay['anim'] })}>{ANIMS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => add({ ...o, y: Math.min(90, o.y + 10) })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><Copy className="size-3.5" />Duplicate</button>
                <button onClick={() => { set({ overlays: list.filter((_, i) => i !== sel).length ? list.filter((_, i) => i !== sel) : undefined }); setSel(Math.max(0, sel - 1)); }} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"><Trash2 className="size-3.5" />Delete</button>
              </div>
            </>)}
          </div>
        </div></div>)}
    </Section>
  );
}
