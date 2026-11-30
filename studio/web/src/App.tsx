import { useEffect, useState } from 'react';
import { Clapperboard, LayoutGrid, Sparkles, Palette, Settings as Cog, Activity, Moon, Sun, X, Loader2, CheckCircle2, AlertTriangle, Ban } from 'lucide-react';
import { ToastProvider, Progress, Badge, cx, useToast } from './components/ui';
import { JobsProvider, useJobs } from './jobs';
import { api, ago } from './api';
import Library from './pages/Library';
import Workspace from './pages/Workspace';
import Create from './pages/Create';
import Styles from './pages/Styles';
import Settings from './pages/Settings';

export function useRoute() {
  const [hash, setHash] = useState(location.hash || '#/');
  useEffect(() => { const f = () => setHash(location.hash || '#/'); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return hash.slice(1);
}
export const go = (p: string) => { location.hash = p; };

const NAV = [
  { href: '/', label: 'Library', icon: LayoutGrid },
  { href: '/create', label: 'Create', icon: Sparkles },
  { href: '/styles', label: 'Styles', icon: Palette },
  { href: '/settings', label: 'Settings', icon: Cog },
];

function JobsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { jobs } = useJobs();
  const [expanded, setExpanded] = useState<string | null>(null);
  if (!open) return null;
  return (
    <div className="fixed inset-y-0 right-0 z-40 flex w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div><h3 className="font-semibold">Activity</h3><p className="text-xs text-slate-500">Renders run one at a time; uploads and AI scripts run alongside.</p></div>
        <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="size-4" /></button>
      </div>
      <div className="scroll-thin flex-1 space-y-2 overflow-y-auto p-4">
        {!jobs.length && <p className="py-10 text-center text-sm text-slate-500">No jobs yet.</p>}
        {jobs.map((j) => (
          <div key={j.id} className="card p-3">
            <div className="flex items-start gap-2.5">
              {j.status === 'running' ? <Loader2 className="mt-0.5 size-4 animate-spin text-brand-600" /> : j.status === 'done' ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-500" /> : j.status === 'error' ? <AlertTriangle className="mt-0.5 size-4 text-red-500" /> : <Activity className="mt-0.5 size-4 text-slate-400" />}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium">{j.label}</p>
                  <span className="shrink-0 text-[11px] text-slate-400">{ago(j.createdAt)}</span>
                </div>
                <p className="truncate text-xs text-slate-500">{j.slug ? <a className="hover:underline" href={`#/v/${j.slug}`}>{j.slug}</a> : '—'} · {j.error || j.stage}</p>
                {(j.status === 'running' || j.status === 'queued') && <Progress value={j.progress} indeterminate={j.kind === 'generate' || j.kind === 'upload'} className="mt-2" />}
                <div className="mt-2 flex gap-3 text-xs">
                  <button className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200" onClick={() => setExpanded(expanded === j.id ? null : j.id)}>{expanded === j.id ? 'Hide log' : 'Show log'}</button>
                  {(j.status === 'running' || j.status === 'queued') && <button className="inline-flex items-center gap-1 text-red-600 hover:underline" onClick={() => api(`/api/jobs/${j.id}/cancel`, { method: 'POST' })}><Ban className="size-3" />Cancel</button>}
                </div>
                {expanded === j.id && <pre className="scroll-thin mt-2 max-h-56 overflow-auto rounded-lg bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">{j.log.join('\n') || '(no output yet)'}</pre>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Shell() {
  const route = useRoute();
  const { jobs, onDone } = useJobs();
  const toast = useToast();
  const [dark, setDark] = useState(() => localStorage.getItem('vs-theme') === 'dark');
  const [panel, setPanel] = useState(false);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('vs-theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => onDone((j) => {
    if (j.status === 'done') toast({ tone: 'success', title: `${j.label} finished`, text: j.slug || undefined });
    else toast({ tone: 'error', title: `${j.label} failed`, text: j.error || undefined });
  }), []);
  const running = jobs.filter((j) => j.status === 'running' || j.status === 'queued');
  const active = (href: string) => (href === '/' ? route === '/' || route.startsWith('/v/') : route.startsWith(href));

  let page;
  if (route.startsWith('/v/')) page = <Workspace slug={decodeURIComponent(route.slice(3))} />;
  else if (route.startsWith('/create')) page = <Create />;
  else if (route.startsWith('/styles')) page = <Styles />;
  else if (route.startsWith('/settings')) page = <Settings />;
  else page = <Library />;

  return (
    <div className="flex h-full">
      <aside className="flex w-16 shrink-0 flex-col xl:w-60 bg-slate-900 text-slate-300 dark:bg-slate-950 dark:border-r dark:border-slate-800">
        <div className="flex items-center gap-2.5 px-4 py-5 xl:px-5">
          <div className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white shadow-lg shadow-brand-600/30"><Clapperboard className="size-4" /></div>
          <div className="hidden xl:block"><p className="text-sm font-semibold text-white">Video Studio</p><p className="text-[11px] text-slate-400">Local · @Indicopstube</p></div>
        </div>
        <nav className="mt-2 flex-1 space-y-0.5 px-3">
          {NAV.map((n) => (
            <a key={n.href} href={`#${n.href}`} className={cx('flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition', active(n.href) ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white')}>
              <n.icon className="size-4 shrink-0" /><span className="hidden xl:inline">{n.label}</span>
            </a>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/10 p-3">
          <button onClick={() => setPanel(true)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-white/5">
            <span className="flex items-center gap-2.5"><Activity className="size-4 shrink-0" /><span className="hidden xl:inline">Activity</span></span>
            {running.length > 0 && <Badge tone="brand" className="!bg-brand-600 !text-white !ring-0"><Loader2 className="size-3 animate-spin" />{running.length}</Badge>}
          </button>
          <button onClick={() => setDark(!dark)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-white/5">
            {dark ? <Sun className="size-4 shrink-0" /> : <Moon className="size-4 shrink-0" />}<span className="hidden xl:inline">{dark ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-hidden">{page}</main>
      <JobsPanel open={panel} onClose={() => setPanel(false)} />
    </div>
  );
}

export default function App() {
  return <ToastProvider><JobsProvider><Shell /></JobsProvider></ToastProvider>;
}
