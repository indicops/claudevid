import { useEffect, useMemo, useState } from 'react';
import { Camera as Instagram, Plus, Sparkles, Search, LayoutGrid, List, Film, CheckCircle2, CirclePlay as Youtube, Clock3, Loader2, Play, RefreshCw } from 'lucide-react';
import { api, ago, fmtDur, STYLE_INFO, type VideoSummary } from '../api';
import { Badge, Button, Empty, Modal, Progress, cx, useToast } from '../components/ui';
import { useJobs } from '../jobs';
import { go } from '../App';

const STYLE_GRADIENT: Record<string, string> = {
  comic: 'from-amber-300 via-orange-400 to-rose-400', gold: 'from-slate-900 via-indigo-950 to-slate-900', brick: 'from-lime-400 via-emerald-500 to-sky-400',
  flat: 'from-rose-200 via-amber-100 to-sky-200', pixel: 'from-sky-500 via-fuchsia-500 to-amber-400', techui: 'from-zinc-950 via-orange-950 to-zinc-900', slides: 'from-slate-700 to-slate-900',
};

export function StatusBadge({ v }: { v: VideoSummary }) {
  if (v.youtube && v.instagram) return <Badge tone="red"><Youtube className="size-3" />YouTube + Instagram</Badge>;
  if (v.instagram) return <Badge tone="red"><Instagram className="size-3" />On Instagram</Badge>;
  if (v.youtube) return <Badge tone="red"><Youtube className="size-3" />On YouTube</Badge>;
  if (!v.designed) return <Badge tone="blue">Needs design</Badge>;
  if (v.stale) return <Badge tone="amber">Needs re-render</Badge>;
  if (v.rendered) return <Badge tone="green"><CheckCircle2 className="size-3" />Rendered</Badge>;
  return <Badge>Draft</Badge>;
}

export function NewVideoModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState(''); const [style, setStyle] = useState('comic'); const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function create() {
    setBusy(true);
    try { const v = await api<VideoSummary>('/api/videos', { method: 'POST', body: { title, style } }); onClose(); go(`/v/${v.slug}`); }
    catch (e: any) { toast({ tone: 'error', title: 'Could not create video', text: e.message }); } finally { setBusy(false); }
  }
  return (
    <Modal open={open} onClose={onClose} title="New blank video"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!title.trim()} onClick={create}>Create</Button></>}>
      <label className="label">Working title</label>
      <input autoFocus className="field" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && title.trim() && create()} placeholder="e.g. संसद में शपथ कैसे होती है" />
      <label className="label mt-4">Style</label>
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(STYLE_INFO).map(([k, s]) => (
          <button key={k} onClick={() => setStyle(k)} className={cx('overflow-hidden rounded-lg border text-left text-xs transition', style === k ? 'border-brand-600 ring-4 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
            <img src={`/style-samples/${k}.png`} className="aspect-[4/3] w-full object-cover object-top" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
            <p className="px-2 py-1.5 font-medium">{s.name}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export default function Library() {
  const [videos, setVideos] = useState<VideoSummary[] | null>(null);
  const [q, setQ] = useState(''); const [style, setStyle] = useState('all'); const [status, setStatus] = useState('all');
  const [view, setView] = useState<'grid' | 'table'>(() => (localStorage.getItem('vs-view') as any) || 'grid');
  const [newOpen, setNewOpen] = useState(false);
  const { jobs, onDone } = useJobs();
  const load = () => api<VideoSummary[]>('/api/videos').then(setVideos).catch(() => setVideos([]));
  useEffect(() => { load(); return onDone(() => load()); }, []);
  useEffect(() => localStorage.setItem('vs-view', view), [view]);

  const filtered = useMemo(() => (videos || []).filter((v) =>
    (style === 'all' || v.style === style) &&
    (status === 'all' || (status === 'draft' && !v.rendered) || (status === 'rendered' && v.rendered && !v.youtube) || (status === 'uploaded' && v.youtube) || (status === 'stale' && v.stale)) &&
    (!q || `${v.title} ${v.slug}`.toLowerCase().includes(q.toLowerCase()))), [videos, q, style, status]);

  const kpis = [
    { label: 'Videos', value: videos?.length ?? '—', icon: Film },
    { label: 'Rendered', value: videos?.filter((v) => v.rendered).length ?? '—', icon: CheckCircle2 },
    { label: 'On YouTube', value: videos?.filter((v) => v.youtube).length ?? '—', icon: Youtube },
    { label: 'Total runtime', value: videos ? fmtDur(videos.reduce((s, v) => s + (v.duration || 0), 0)) : '—', icon: Clock3 },
  ];
  const runningFor = (slug: string) => jobs.find((j) => j.slug === slug && (j.status === 'running' || j.status === 'queued'));

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-7xl px-8 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-2xl font-semibold tracking-tight">Library</h1><p className="mt-1 text-sm text-slate-500">All your Shorts and Reels — draft, preview, render and publish.</p></div>
          <div className="flex gap-2">
            <Button icon={RefreshCw} variant="ghost" onClick={load}>Refresh</Button>
            <Button icon={Plus} onClick={() => setNewOpen(true)}>Blank video</Button>
            <Button icon={Sparkles} variant="primary" onClick={() => go('/create')}>Generate with AI</Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="card flex items-center gap-4 p-4">
              <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/15 dark:text-brand-100"><k.icon className="size-5" /></div>
              <div><p className="text-xs font-medium text-slate-500">{k.label}</p><p className="text-xl font-semibold tabular-nums">{k.value}</p></div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="relative w-72"><Search className="absolute left-3 top-2.5 size-4 text-slate-400" /><input className="field pl-9" placeholder="Search videos…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className="field !w-44" value={style} onChange={(e) => setStyle(e.target.value)}>
            <option value="all">All styles</option>{Object.entries(STYLE_INFO).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}
          </select>
          <select className="field !w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option><option value="draft">Draft</option><option value="rendered">Rendered</option><option value="stale">Needs re-render</option><option value="uploaded">On YouTube</option>
          </select>
          <div className="ml-auto flex rounded-lg border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {([['grid', LayoutGrid], ['table', List]] as const).map(([k, I]) => (
              <button key={k} onClick={() => setView(k)} className={cx('rounded-md p-1.5', view === k ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white' : 'text-slate-400')}><I className="size-4" /></button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {videos === null ? <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-slate-400" /></div>
            : !filtered.length ? <Empty icon={Film} title={videos.length ? 'No videos match your filters' : 'No videos yet'} text="Create a blank video or let Claude write one for you." action={<Button variant="primary" icon={Sparkles} onClick={() => go('/create')}>Generate with AI</Button>} />
            : view === 'grid' ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((v) => { const j = runningFor(v.slug); return (
                  <a key={v.slug} href={`#/v/${v.slug}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
                    <div className={cx('relative aspect-video overflow-hidden bg-gradient-to-br', STYLE_GRADIENT[v.style] || STYLE_GRADIENT.slides)}>
                      {v.thumbUrl && <img src={v.thumbUrl} className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />}
                      {v.duration && <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">{fmtDur(v.duration)}</span>}
                      <div className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100"><div className="rounded-full bg-white/95 p-3 shadow-lg"><Play className="size-5 fill-slate-900 text-slate-900" /></div></div>
                      {j && <div className="absolute inset-x-0 bottom-0 bg-slate-950/80 px-3 py-2 text-[11px] text-white"><div className="mb-1 flex items-center gap-1.5"><Loader2 className="size-3 animate-spin" />{j.stage}</div><Progress value={j.progress} className="!bg-white/20" /></div>}
                    </div>
                    <div className="p-4">
                      <p className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug">{v.title.replace(/#\w+/g, '').trim()}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5"><StatusBadge v={v} /><Badge tone="brand">{STYLE_INFO[v.style]?.name || v.style}</Badge></div>
                      <p className="mt-3 text-xs text-slate-500">{v.scenes} scenes · ~{v.estSeconds}s · {ago(v.updatedAt)}</p>
                    </div>
                  </a>); })}
              </div>
            ) : (
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900/60">
                    <tr><th className="px-4 py-3">Video</th><th className="px-4 py-3">Style</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Scenes</th><th className="px-4 py-3">Length</th><th className="px-4 py-3">Updated</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filtered.map((v) => (
                      <tr key={v.slug} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40" onClick={() => go(`/v/${v.slug}`)}>
                        <td className="px-4 py-3"><div className="flex items-center gap-3">
                          <div className={cx('h-9 w-16 shrink-0 overflow-hidden rounded bg-gradient-to-br', STYLE_GRADIENT[v.style])}>{v.thumbUrl && <img src={v.thumbUrl} className="size-full object-cover" />}</div>
                          <div className="min-w-0"><p className="truncate font-medium">{v.title.replace(/#\w+/g, '').trim()}</p><p className="text-xs text-slate-500">{v.slug}</p></div></div></td>
                        <td className="px-4 py-3">{STYLE_INFO[v.style]?.name || v.style}</td>
                        <td className="px-4 py-3">{runningFor(v.slug) ? <Badge tone="brand"><Loader2 className="size-3 animate-spin" />Working</Badge> : <StatusBadge v={v} />}</td>
                        <td className="px-4 py-3 tabular-nums">{v.scenes}</td>
                        <td className="px-4 py-3 tabular-nums">{v.duration ? fmtDur(v.duration) : `~${v.estSeconds}s`}</td>
                        <td className="px-4 py-3 text-slate-500">{ago(v.updatedAt)}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </div>
      <NewVideoModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
