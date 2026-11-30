import { useEffect, useState } from 'react';
import { Sparkles, Wand2, FilePlus2, Loader2, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { api, STYLE_INFO, ago, type Job } from '../api';
import { Button, Badge, cx, useToast } from '../components/ui';
import { NewVideoModal } from './Library';
import { useJobs } from '../jobs';
import { go } from '../App';

const IDEAS = ['संसद में शपथ ग्रहण कैसे होता है', 'दल-बदल विरोधी कानून क्या है', 'बजट संसद से कैसे पास होता है', 'संसद का संयुक्त सत्र कब बुलाया जाता है', 'लोकसभा अध्यक्ष की भूमिका और शक्तियाँ', 'राज्यसभा चुनाव कैसे होता है'];

export default function Create() {
  const [topic, setTopic] = useState(''); const [style, setStyle] = useState('comic'); const [scenes, setScenes] = useState(7);
  const [language, setLanguage] = useState('Hindi'); const [notes, setNotes] = useState(''); const [busy, setBusy] = useState(false);
  const [blank, setBlank] = useState(false); const [jobId, setJobId] = useState<string | null>(null);
  const { jobs, byId, onDone } = useJobs(); const toast = useToast();
  const job = byId(jobId);
  useEffect(() => { api('/api/settings').then((s) => { setStyle(s.defaultStyle); setLanguage(s.language); }); }, []);
  useEffect(() => onDone((j) => { if (j.id === jobId && j.status === 'done' && j.result?.slug) go(`/v/${j.result.slug}`); }), [jobId]);

  async function generate() {
    setBusy(true);
    try { const j = await api<Job>('/api/generate', { method: 'POST', body: { topic, style, scenes, language, notes } }); setJobId(j.id); }
    catch (e: any) { toast({ tone: 'error', title: 'Could not start', text: e.message }); } finally { setBusy(false); }
  }
  const recent = jobs.filter((j) => j.kind === 'generate').slice(0, 6);
  const working = job && (job.status === 'running' || job.status === 'queued');

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-8 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Create</h1>
        <p className="mt-1 text-sm text-slate-500">Describe a topic — Claude researches it, writes a fact-checked story script in your channel’s format, and opens it in the editor.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="card p-6">
            <div className="flex items-center gap-2"><div className="rounded-lg bg-brand-600 p-2 text-white"><Wand2 className="size-4" /></div><h2 className="font-semibold">Generate with Claude</h2><Badge tone="green">Uses your Claude plan · no API cost</Badge></div>
            <label className="label mt-6">Topic</label>
            <textarea className="field min-h-[90px] text-[15px]" placeholder="e.g. संसद में प्राइवेट मेंबर बिल क्या होता है" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={!!working} />
            <div className="mt-2 flex flex-wrap gap-1.5">{IDEAS.map((i) => <button key={i} onClick={() => setTopic(i)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-brand-500 hover:text-brand-600 dark:border-slate-700 dark:text-slate-300">{i}</button>)}</div>

            <label className="label mt-6">Visual style</label>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
              {Object.entries(STYLE_INFO).filter(([k]) => k !== 'slides').map(([k, s]) => (
                <button key={k} onClick={() => setStyle(k)} disabled={!!working} className={cx('overflow-hidden rounded-xl border text-left transition', style === k ? 'border-brand-600 ring-4 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
                  <img src={`/style-samples/${k}.png`} className="aspect-video w-full bg-slate-100 object-cover object-top dark:bg-slate-800" onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
                  <div className="p-2.5"><p className="text-sm font-semibold">{s.name}</p><p className="line-clamp-1 text-xs text-slate-500">{s.best}</p></div>
                </button>))}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div><label className="label">Scenes · {scenes}</label><input type="range" min={4} max={10} value={scenes} onChange={(e) => setScenes(+e.target.value)} className="w-full accent-brand-600" /><p className="text-xs text-slate-500">≈ {Math.round(scenes * 8.5)}s video</p></div>
              <div><label className="label">Language</label><select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}><option>Hindi</option><option>English</option><option>Hinglish</option></select></div>
              <div><label className="label">Voice</label><div className="field bg-slate-50 text-slate-500 dark:bg-slate-800">Female (channel default)</div></div>
            </div>
            <label className="label mt-4">Notes for Claude (optional)</label>
            <input className="field" placeholder="e.g. focus on the 2023 changes, include one surprising number, keep it neutral" value={notes} onChange={(e) => setNotes(e.target.value)} />

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
              <p className="text-xs text-slate-500">Takes 30–90 s. Facts are checked with web search; unverifiable claims are left out.</p>
              <Button variant="primary" size="lg" icon={Sparkles} loading={busy || !!working} disabled={!topic.trim() || !!working} onClick={generate}>{working ? 'Writing…' : 'Generate script'}</Button>
            </div>
            {job && (
              <div className={cx('mt-4 flex items-center gap-3 rounded-lg px-4 py-3 text-sm', job.status === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-500/10' : 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-100')}>
                {job.status === 'error' ? <AlertTriangle className="size-4" /> : job.status === 'done' ? <CheckCircle2 className="size-4" /> : <Loader2 className="size-4 animate-spin" />}
                <span>{job.status === 'error' ? job.error : job.status === 'done' ? 'Script ready — opening editor…' : 'Claude is researching and writing your script…'}</span>
              </div>)}
          </div>

          <div className="space-y-6">
            <div className="card p-5">
              <div className="flex items-center gap-2"><FilePlus2 className="size-4 text-slate-500" /><h3 className="font-semibold">Start from scratch</h3></div>
              <p className="mt-1 text-sm text-slate-500">Write every scene yourself in the editor.</p>
              <Button className="mt-4 w-full" onClick={() => setBlank(true)}>New blank video</Button>
            </div>
            <div className="card p-5">
              <h3 className="font-semibold">Recent AI scripts</h3>
              <div className="mt-3 space-y-2">
                {!recent.length && <p className="text-sm text-slate-500">None yet this session.</p>}
                {recent.map((j) => (
                  <div key={j.id} className="flex items-center gap-2 text-sm">
                    {j.status === 'done' ? <CheckCircle2 className="size-4 shrink-0 text-emerald-500" /> : j.status === 'error' ? <AlertTriangle className="size-4 shrink-0 text-red-500" /> : <Loader2 className="size-4 shrink-0 animate-spin text-brand-600" />}
                    <span className="min-w-0 flex-1 truncate">{j.label.replace('AI script: ', '')}</span>
                    {j.result?.slug ? <a href={`#/v/${j.result.slug}`} className="text-brand-600"><ArrowRight className="size-4" /></a> : <span className="text-xs text-slate-400">{ago(j.createdAt)}</span>}
                  </div>))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <NewVideoModal open={blank} onClose={() => setBlank(false)} />
    </div>
  );
}
