import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera as Instagram, TestTube2, Wand2, ArrowLeft, Save, Eye, Clapperboard, CirclePlay as Youtube, Copy, Archive, Plus, ChevronUp, ChevronDown, Trash2, CopyPlus, Loader2, Film, LayoutPanelTop, FileJson, FileText, Download, ExternalLink, AlertTriangle, MoreHorizontal, Ban } from 'lucide-react';
import { api, strip, wordsOf, fmtDur, STYLE_INFO, MUSIC_WORLDS, type VideoDetail, type Script, type Scene } from '../api';
import { Badge, Button, Empty, Modal, Progress, Tabs, cx, useToast } from '../components/ui';
import SceneEditor from '../components/SceneEditor';
import { StatusBadge } from './Library';
import { useJobs } from '../jobs';
import { go } from '../App';

function DetailsForm({ s, set, sheets }: { s: Script; set: (p: Partial<Script>) => void; sheets: any[] }) {
  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        <h4 className="text-sm font-semibold">Look &amp; feel</h4>
        <div>
          <label className="label">Style</label>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {Object.entries(STYLE_INFO).map(([k, st]) => (
              <button key={k} onClick={() => set({ style: k })} className={cx('overflow-hidden rounded-lg border text-left transition', (s.style || 'slides') === k ? 'border-brand-600 ring-4 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
                <img src={`/style-samples/${k}.png`} className="aspect-[4/3] w-full bg-slate-100 object-cover object-top dark:bg-slate-800" onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
                <div className="px-2.5 py-2"><p className="text-xs font-semibold">{st.name}</p><p className="line-clamp-1 text-[11px] text-slate-500">{st.best}</p></div>
              </button>))}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Edit rules (style sheet)</label>
            <select className="field" value={typeof s.styleSheet === 'string' ? s.styleSheet : ''} onChange={(e) => set({ styleSheet: e.target.value || undefined })}>
              <option value="">Channel default (style_sheet.json)</option>
              {sheets.map((x) => <option key={x.file} value={x.file}>{x.name || x.file}</option>)}
            </select></div>
          <div><label className="label">Series label</label><input className="field" value={s.series || ''} onChange={(e) => set({ series: e.target.value })} /></div>
        </div>
        <div><label className="label">Background music</label>
          <div className="flex flex-wrap items-center gap-2">
            <select className="field min-w-[12rem] flex-1" value={s.music === false ? 'off' : s.musicScore ? 'custom' : s.musicWorld || 'auto'}
              onChange={(e) => { const v = e.target.value; set(v === 'off' ? { music: false, musicWorld: undefined } : v === 'auto' ? { music: undefined, musicWorld: undefined } : v === 'custom' ? {} : { music: undefined, musicWorld: v }); }}>
              <option value="auto">Auto — matches the style ({MUSIC_WORLDS[Object.keys(MUSIC_WORLDS).find((k) => MUSIC_WORLDS[k].style === (s.style || 'flat')) || 'lofi']?.name || 'Lo-fi'})</option>
              {Object.entries(MUSIC_WORLDS).map(([k, w]) => <option key={k} value={k}>{w.name} — {w.feel}</option>)}
              {s.musicScore && <option value="custom">Custom score (written by Claude)</option>}
              <option value="off">No music</option>
            </select>
            {s.music !== false && !s.musicScore && <audio controls preload="none" className="h-9 w-full sm:w-56" key={s.musicWorld || s.style || 'auto'}
              src={`/api/music-preview/${s.musicWorld || Object.keys(MUSIC_WORLDS).find((k) => MUSIC_WORLDS[k].style === (s.style || 'flat')) || 'lofi'}.wav`} />}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Composed for each video on this Mac (free, no licences) and turned down automatically while the voice speaks.</p></div>
      </section>
      <section className="card space-y-4 p-5">
        <h4 className="text-sm font-semibold">Publishing</h4>
        <div><label className="label">YouTube title <span className={cx('float-right normal-case', (s.title || '').length > 100 && 'text-red-500')}>{(s.title || '').length}/100</span></label>
          <input className="field" value={s.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <div><label className="label">Thumbnail text</label><input className="field" value={s.thumbnailText || ''} onChange={(e) => set({ thumbnailText: e.target.value })} placeholder="Use <b>…</b> to highlight, <br> for a new line" /></div>
        <div><label className="label">Description</label><textarea className="field min-h-[140px] text-sm" value={s.description || ''} onChange={(e) => set({ description: e.target.value })} />
          {!/AI/.test(s.description || '') && <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600"><AlertTriangle className="size-3.5" />Keep a line disclosing AI tools were used — YouTube requires it for synthetic voices.</p>}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label">Tags (comma separated)</label><input className="field" value={(s.tags || []).join(', ')} onChange={(e) => set({ tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></div>
          <div><label className="label">Hashtags</label><input className="field" value={(s.hashtags || []).join(' ')} onChange={(e) => set({ hashtags: e.target.value.split(/\s+/).filter(Boolean) })} /></div>
        </div>
      </section>
    </div>
  );
}

function JsonEditor({ s, onApply }: { s: Script; onApply: (x: Script) => void }) {
  const [text, setText] = useState(() => JSON.stringify(s, null, 2)); const [err, setErr] = useState('');
  useEffect(() => setText(JSON.stringify(s, null, 2)), [s]);
  return (
    <div className="card p-4">
      <p className="mb-2 text-xs text-slate-500">Advanced: edit the raw script.json. Changes apply to the editor when valid.</p>
      <textarea spellCheck={false} className="field min-h-[520px] font-mono text-xs leading-relaxed" value={text} onChange={(e) => { setText(e.target.value); try { onApply(JSON.parse(e.target.value)); setErr(''); } catch (x: any) { setErr(x.message); } }} />
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
    </div>
  );
}

export default function Workspace({ slug }: { slug: string }) {
  const [v, setV] = useState<VideoDetail | null>(null); const [notFound, setNotFound] = useState(false);
  const [s, setS] = useState<Script | null>(null); const [dirty, setDirty] = useState(false);
  const [sel, setSel] = useState(0); const [tab, setTab] = useState('scene'); const [right, setRight] = useState('storyboard');
  const [saving, setSaving] = useState(false); const [sheets, setSheets] = useState<any[]>([]);
  const [menu, setMenu] = useState(false); const [clip, setClip] = useState<{ url: string; scene: number } | null>(null); const [uploadOpen, setUploadOpen] = useState(false); const [archiveOpen, setArchiveOpen] = useState(false);
  const toast = useToast(); const { forSlug, onDone } = useJobs();
  const job = forSlug(slug);
  const loaded = useRef(false);

  const load = useCallback(async (keepEdits = false) => {
    try {
      const d = await api<VideoDetail>(`/api/videos/${slug}`); setV(d);
      if (!keepEdits || !loaded.current) { setS(d.script); setDirty(false); loaded.current = true; }
    } catch { setNotFound(true); }
  }, [slug]);
  useEffect(() => { loaded.current = false; load(); api('/api/styles').then((x) => setSheets(x.sheets)); }, [slug]);
  useEffect(() => onDone((j) => { if (j.slug === slug) { load(true); if (j.kind === 'render' && j.status === 'done') setRight('final'); if (j.kind === 'preview' && j.status === 'done') { if (j.result?.clipUrl) { setClip({ url: j.result.clipUrl, scene: j.result.scene }); setRight('test'); } else setRight('storyboard'); } } }), [slug]);

  const update = (p: Partial<Script>) => { setS((x) => ({ ...x!, ...p })); setDirty(true); };
  const updateScene = (i: number, sc: Scene) => { setS((x) => ({ ...x!, scenes: x!.scenes.map((o, k) => (k === i ? sc : o)) })); setDirty(true); };

  async function save(silent = false) {
    if (!s) return false; setSaving(true);
    try { await api(`/api/videos/${slug}`, { method: 'PUT', body: s }); setDirty(false); if (!silent) toast({ tone: 'success', title: 'Saved' }); await load(true); return true; }
    catch (e: any) { toast({ tone: 'error', title: 'Could not save', text: e.message }); return false; } finally { setSaving(false); }
  }
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); } }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [dirty]);

  async function run(kind: 'preview' | 'render') {
    if (dirty && !(await save(true))) return;
    try { await api(`/api/videos/${slug}/${kind}`, { method: 'POST' }); toast({ tone: 'info', title: kind === 'preview' ? 'Building storyboard…' : 'Render queued', text: kind === 'render' ? 'About 2 minutes. You can keep editing.' : '~15 seconds' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Could not start', text: e.message }); }
  }
  async function testClip(scene: number) {
    if (dirty && !(await save(true))) return;
    try { await api(`/api/videos/${slug}/clip`, { method: 'POST', body: { scene } }); toast({ tone: 'info', title: `Testing 1 second of scene ${scene + 1}…`, text: 'Real motion + audio, ~5 seconds' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Could not start test', text: e.message }); }
  }
  async function upload(visibility: string) {
    setUploadOpen(false);
    try { await api(`/api/videos/${slug}/upload`, { method: 'POST', body: { visibility } }); toast({ tone: 'info', title: 'Uploading to YouTube…' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Upload failed', text: e.message }); }
  }
  async function uploadIg() {
    setUploadOpen(false);
    try { await api(`/api/videos/${slug}/instagram`, { method: 'POST' }); toast({ tone: 'info', title: 'Posting Reel to Instagram…', text: 'It publishes publicly as soon as Instagram finishes processing.' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Instagram upload failed', text: e.message }); }
  }
  async function design(redo = false) {
    setMenu(false);
    if (dirty && !(await save(true))) return;
    try { await api(`/api/videos/${slug}/design`, { method: 'POST', body: { redo } }); toast({ tone: 'info', title: 'Claude is designing the film…', text: 'Usually 10–20 minutes. Follow it in Activity; you can keep working.' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Could not start design', text: e.message }); }
  }
  async function duplicate() { setMenu(false); const d = await api(`/api/videos/${slug}/duplicate`, { method: 'POST' }); go(`/v/${d.slug}`); }
  async function archive() { await api(`/api/videos/${slug}/archive`, { method: 'POST' }); toast({ tone: 'success', title: 'Moved to archive', text: 'videos/_archive — nothing was deleted' }); go('/'); }

  const scenes = s?.scenes || [];
  const totals = useMemo(() => { const w = scenes.reduce((a, x) => a + wordsOf(x.narration), 0); return { w, secs: Math.round(w / 2.4 + scenes.length * 0.4) }; }, [s]);
  function moveScene(i: number, d: number) { const j = i + d; if (j < 0 || j >= scenes.length) return; const a = [...scenes]; [a[i], a[j]] = [a[j], a[i]]; update({ scenes: a }); setSel(j); }
  function addScene(after: number) { const a = [...scenes]; a.splice(after + 1, 0, { headline: 'नया <b>सीन</b>', narration: '', characters: ['👩🏽‍💼'], icons: ['landmark'] }); update({ scenes: a }); setSel(after + 1); }
  function dupScene(i: number) { const a = [...scenes]; a.splice(i + 1, 0, JSON.parse(JSON.stringify(a[i]))); update({ scenes: a }); setSel(i + 1); }
  function delScene(i: number) { if (scenes.length <= 1) return; update({ scenes: scenes.filter((_, k) => k !== i) }); setSel(Math.max(0, i - 1)); }

  if (notFound) return <div className="p-10"><Empty icon={Film} title="Video not found" action={<Button onClick={() => go('/')}>Back to library</Button>} /></div>;
  if (!v || !s) return <div className="flex h-full items-center justify-center"><Loader2 className="size-6 animate-spin text-slate-400" /></div>;
  const previewsStale = v.previews.length > 0 && dirty;
  const needsDesign = !v.designed;
  const isCinematic = (s.style || '') === 'cinematic';

  return (
    <div className="flex h-full flex-col">
      {/* toolbar */}
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
        <button onClick={() => go('/')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowLeft className="size-4" /></button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><h1 className="truncate text-base font-semibold">{s.title.replace(/#\w+/g, '').trim() || slug}</h1>{dirty && <Badge tone="amber">Unsaved</Badge>}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500"><StatusBadge v={v} /><span>{STYLE_INFO[s.style || 'slides']?.name}</span><span>·</span><span>{scenes.length} scenes · {totals.w} words · ~{totals.secs}s</span>
            {totals.secs > 70 && <Badge tone="amber">Long for a Short</Badge>}</div>
        </div>
        <Button icon={Save} loading={saving} onClick={() => save()} disabled={!dirty}><span className="hidden xl:inline">Save</span> <span className="kbd ml-1 hidden xl:inline">⌘S</span></Button>
        <Button icon={Eye} onClick={() => run('preview')} disabled={!!job || needsDesign} title={needsDesign ? 'Design the film first' : ''}><span className="hidden lg:inline">Storyboard</span></Button>
        <Button icon={Clapperboard} variant="primary" onClick={() => run('render')} disabled={!!job || needsDesign} title={needsDesign ? 'Design the film first' : ''}>{v.rendered ? 'Re-render' : 'Render'}</Button>
        <Button icon={Youtube} onClick={() => setUploadOpen(true)} disabled={!v.rendered || !!job || v.stale}><span className="hidden lg:inline">Publish</span></Button>
        <div className="relative">
          <Button variant="ghost" icon={MoreHorizontal} onClick={() => setMenu(!menu)} />
          {menu && <div className="card absolute right-0 top-full z-30 mt-1 w-48 p-1 shadow-xl" onMouseLeave={() => setMenu(false)}>
            <button onClick={duplicate} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><Copy className="size-4" />Duplicate</button>
            {isCinematic && !needsDesign && <button onClick={() => design(true)} disabled={!!job} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"><Wand2 className="size-4" />Redesign with Claude</button>}
            <button onClick={() => { setMenu(false); setArchiveOpen(true); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"><Archive className="size-4" />Archive…</button>
          </div>}
        </div>
      </header>
      {needsDesign && !job && (
        <div className="flex items-center gap-4 border-b border-sky-200 bg-sky-50 px-5 py-3 text-sm dark:border-sky-500/20 dark:bg-sky-500/10">
          <Wand2 className="size-5 shrink-0 text-sky-600" />
          <div className="min-w-0 flex-1"><p className="font-medium text-sky-900 dark:text-sky-100">This cinematic film hasn't been designed yet.</p>
            <p className="text-xs text-sky-800/80 dark:text-sky-200/70">Claude designs a one-off HyperFrames film for this script (look, motion, word-synced captions, sound), checks and reviews it, then renders. Usually 10–20 minutes, on your Claude plan.</p></div>
          <Button variant="primary" icon={Wand2} onClick={() => design(false)}>Design with Claude</Button>
        </div>
      )}
      {job && (
        <div className="flex items-center gap-4 border-b border-brand-100 bg-brand-50 px-5 py-2.5 text-sm dark:border-brand-500/20 dark:bg-brand-500/10">
          <Loader2 className="size-4 animate-spin text-brand-600" />
          <span className="font-medium text-brand-700 dark:text-brand-100">{job.label}</span><span className="text-slate-600 dark:text-slate-300">{job.status === 'queued' ? 'Waiting for another render to finish…' : job.stage}</span>
          <Progress value={job.progress} indeterminate={job.kind === 'upload' || (job.kind === 'render' && isCinematic)} className="max-w-sm flex-1" />
          <span className="tabular-nums text-xs text-slate-500">{Math.round(job.progress * 100)}%</span>
          <button onClick={() => api(`/api/jobs/${job.id}/cancel`, { method: 'POST' })} className="ml-auto inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Ban className="size-3" />Cancel</button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {/* scenes */}
        <aside className="flex w-56 shrink-0 flex-col border-r xl:w-72 border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Scenes</p>
            <Button size="sm" icon={Plus} variant="ghost" onClick={() => addScene(scenes.length - 1)}>Add</Button></div>
          <div className="scroll-thin flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
            {scenes.map((sc, i) => { const w = wordsOf(sc.narration); const pv = v.previews[i]; return (
              <div key={i} onClick={() => { setSel(i); setTab('scene'); }} className={cx('group cursor-pointer rounded-lg border p-2.5 transition', sel === i && tab === 'scene' ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/15 dark:bg-brand-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700')}>
                <div className="flex gap-2.5">
                  <div className="relative h-16 w-9 shrink-0 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                    {pv ? <img src={pv.url} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs font-semibold text-slate-400">{i + 1}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium"><span className="mr-1 text-slate-400">{i + 1}.</span>{strip(sc.headline) || 'Untitled'}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">{sc.narration || <span className="text-red-500">No narration</span>}</p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">{w}w · {(w / 2.4).toFixed(0)}s{sc.stat && ' · #'}{sc.sfx && ' · ✦'}{sc.meter && ' · ▮'}</div>
                  </div>
                </div>
                <div className="mt-2 hidden items-center justify-end gap-0.5 group-hover:flex">
                  {[[TestTube2, () => (needsDesign ? toast({ tone: 'info', title: 'Design the film first', text: 'Use Design with Claude above.' }) : testClip(i)), 'Test 1 second of this scene'], [ChevronUp, () => moveScene(i, -1), 'Move up'], [ChevronDown, () => moveScene(i, 1), 'Move down'], [CopyPlus, () => dupScene(i), 'Duplicate'], [Trash2, () => delScene(i), 'Delete']].map(([I, fn, t]: any, k) => (
                    <button key={k} title={t} onClick={(e) => { e.stopPropagation(); fn(); }} className={cx('rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700', k === 4 && 'hover:!text-red-600')}><I className="size-3.5" /></button>))}
                </div>
              </div>); })}
          </div>
        </aside>

        {/* editor */}
        <section className="min-w-0 flex-1 overflow-hidden">
          <Tabs className="bg-white px-5 dark:bg-slate-900" value={tab} onChange={setTab} tabs={[{ id: 'scene', label: `Scene ${sel + 1}`, icon: LayoutPanelTop }, { id: 'details', label: 'Video details', icon: FileText }, { id: 'json', label: 'JSON', icon: FileJson }]} />
          <div className="scroll-thin h-[calc(100%-45px)] overflow-y-auto p-6">
            <div className="mx-auto max-w-3xl">
              {tab === 'scene' && scenes[sel] && <SceneEditor key={sel} slug={slug} scene={scenes[sel]} index={sel} style={s.style || 'slides'} onChange={(sc) => updateScene(sel, sc)} />}
              {tab === 'details' && <DetailsForm s={s} set={update} sheets={sheets} />}
              {tab === 'json' && <JsonEditor s={s} onApply={(x) => { setS(x); setDirty(true); }} />}
            </div>
          </div>
        </section>

        {/* preview */}
        <aside className="flex w-[300px] shrink-0 flex-col border-l 2xl:w-[400px] border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <Tabs className="px-4" value={right} onChange={setRight} tabs={[{ id: 'storyboard', label: 'Storyboard', icon: LayoutPanelTop, count: v.previews.length || null }, { id: 'test', label: '1s test', icon: TestTube2 }, { id: 'final', label: 'Final video', icon: Film }]} />
          <div className="scroll-thin flex-1 overflow-y-auto p-4">
            {right === 'storyboard' && (v.previews.length ? (
              <>
                {previewsStale && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">You have edits since this storyboard. Click <b>Storyboard</b> to refresh.</p>}
                <div className="grid grid-cols-2 gap-3">
                  {v.previews.map((p, i) => (
                    <button key={p.url} onClick={() => { setSel(i); setTab('scene'); }} className={cx('overflow-hidden rounded-lg border text-left transition hover:shadow-md', sel === i ? 'border-brand-500 ring-2 ring-brand-500/20' : 'border-slate-200 dark:border-slate-800')}>
                      <img src={p.url} className="aspect-[9/16] w-full bg-slate-100 object-cover dark:bg-slate-800" />
                      <p className="truncate px-2 py-1.5 text-[11px] text-slate-500"><b className="text-slate-700 dark:text-slate-200">{i + 1}</b> · {strip(scenes[i]?.headline || '')}</p>
                    </button>))}
                </div>
              </>) : <Empty icon={Eye} title="No storyboard yet" text="Get one still per scene in ~15 seconds before committing to a full render." action={<Button icon={Eye} onClick={() => run('preview')} disabled={!!job || needsDesign} title={needsDesign ? 'Design the film first' : ''}>Build storyboard</Button>} />)}
            {right === 'test' && (clip ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">Scene <b>{clip.scene + 1}</b> — 1.5 s with real motion, captions and sound. Check the hard effect here before spending 2 minutes on a full render.</p>
                <video key={clip.url} src={clip.url} controls autoPlay loop playsInline className="mx-auto aspect-[9/16] max-h-[520px] w-auto rounded-xl bg-black shadow-lg" />
                <Button className="w-full" icon={TestTube2} disabled={!!job} onClick={() => testClip(clip.scene)}>Re-test scene {clip.scene + 1}</Button>
              </div>) : <Empty icon={TestTube2} title="Test 1 second first" text="Pro habit: render one second of the trickiest scene (real motion + audio, ~5 s) before the full 2-minute render." action={<Button icon={TestTube2} disabled={!!job || needsDesign} onClick={() => testClip(sel)}>Test scene {sel + 1}</Button>} />)}
            {right === 'final' && (v.finalUrl ? (
              <div className="space-y-4">
                {v.stale && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">The script changed after this render. Re-render to include your edits.</p>}
                <video key={v.finalUrl} src={v.finalUrl} controls playsInline className="mx-auto aspect-[9/16] max-h-[560px] w-auto rounded-xl bg-black shadow-lg" />
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><p className="text-slate-500">Length</p><p className="font-semibold tabular-nums">{fmtDur(v.duration)}</p></div>
                  <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><p className="text-slate-500">Format</p><p className="font-semibold">1080×1920</p></div>
                  <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><p className="text-slate-500">Scenes</p><p className="font-semibold">{v.scenes}</p></div>
                </div>
                <div className="flex gap-2">
                  <a href={v.finalUrl} download={`${slug}.mp4`} className="flex-1"><Button className="w-full" icon={Download}>Download MP4</Button></a>
                  {v.youtube && <a href={v.youtube.url} target="_blank" rel="noreferrer" className="flex-1"><Button className="w-full" icon={ExternalLink}>YouTube</Button></a>}
                  {v.instagram && <a href={v.instagram.permalink} target="_blank" rel="noreferrer" className="flex-1"><Button className="w-full" icon={ExternalLink}>Instagram</Button></a>}
                </div>
                {v.thumbUrl && <div><p className="label">Thumbnail</p><img src={v.thumbUrl} className="w-full rounded-lg border border-slate-200 dark:border-slate-800" /></div>}
              </div>) : <Empty icon={Film} title="Not rendered yet" text="Rendering takes about 2 minutes. You can keep editing meanwhile." action={<Button variant="primary" icon={Clapperboard} onClick={() => run('render')} disabled={!!job}>Render video</Button>} />)}
          </div>
        </aside>
      </div>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Publish"
        footer={<><Button onClick={() => setUploadOpen(false)}>Close</Button></>}>
        <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
        <p className="flex items-center gap-2 font-semibold"><Youtube className="size-4 text-red-600" />YouTube Shorts</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Uploads <b>{s.title}</b> with its description, tags and thumbnail.</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-500">
          <li><b>Private</b> is recommended — review it in YouTube Studio, then publish or schedule.</li>
          <li>Unverified Google apps may force uploads to private regardless.</li>
          {v.youtube && <li className="text-amber-600">This video was already uploaded ({v.youtube.url}). Uploading again creates a second copy.</li>}
        </ul>
        <div className="mt-3 flex justify-end gap-2"><Button size="sm" onClick={() => upload('public')}>Upload as public</Button><Button size="sm" variant="primary" icon={Youtube} onClick={() => upload('private')}>Upload as private</Button></div>
        </div>
        <div className="mt-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
          <p className="flex items-center gap-2 font-semibold"><Instagram className="size-4 text-pink-600" />Instagram Reel</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Posts the video as a Reel with the title, description and hashtags as the caption.</p>
          <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">Instagram has no private mode: the Reel goes <b>public immediately</b> on your profile.</p>
          {v.instagram && <p className="mt-1 text-sm text-amber-600">Already posted: {v.instagram.permalink}. Posting again creates a second Reel.</p>}
          <div className="mt-3 flex justify-end"><Button size="sm" variant="primary" icon={Instagram} onClick={uploadIg}>Post Reel now</Button></div>
        </div>
      </Modal>
      <Modal open={archiveOpen} onClose={() => setArchiveOpen(false)} title="Archive this video?"
        footer={<><Button onClick={() => setArchiveOpen(false)}>Cancel</Button><Button variant="danger" icon={Archive} onClick={archive}>Archive</Button></>}>
        <p className="text-sm text-slate-600 dark:text-slate-300">It moves to <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">videos/_archive/</code> and disappears from the library. Nothing is deleted, and anything already on YouTube stays there.</p>
      </Modal>
    </div>
  );
}
