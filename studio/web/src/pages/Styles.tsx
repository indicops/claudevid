import { useEffect, useState } from 'react';
import { Save, Ruler, Volume2, Captions, ZoomIn } from 'lucide-react';
import { api, STYLE_INFO } from '../api';
import { Badge, Button, Toggle, useToast } from '../components/ui';

function Num({ label, value, onChange, step = 0.01, min, max, hint }: any) {
  return <div><label className="label">{label}</label><input type="number" className="field" step={step} min={min} max={max} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : +e.target.value)} />{hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}</div>;
}

export default function Styles() {
  const [data, setData] = useState<any>(null); const [sheet, setSheet] = useState<any>(null); const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { api('/api/styles').then((d) => { setData(d); setSheet(d.channelSheet); }); }, []);
  const set = (sec: string, k: string, v: any) => { setSheet((s: any) => ({ ...s, [sec]: { ...(s[sec] || {}), [k]: v } })); setDirty(true); };
  async function save() { setBusy(true); try { await api('/api/stylesheet', { method: 'PUT', body: sheet }); setDirty(false); toast({ tone: 'success', title: 'Channel edit rules saved', text: 'Applies to the next preview or render.' }); } catch (e: any) { toast({ tone: 'error', title: 'Save failed', text: e.message }); } finally { setBusy(false); } }

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-7xl px-8 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Styles</h1>
        <p className="mt-1 text-sm text-slate-500">Visual styles decide the look. Edit rules (style sheets) decide captions, pacing, sound and loudness.</p>

        <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">Visual styles</h2>
        <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(STYLE_INFO).map(([k, s]) => (
            <div key={k} className="card overflow-hidden">
              <img src={`/style-samples/${k}.png`} className="aspect-video w-full bg-slate-100 object-cover object-top dark:bg-slate-800" onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
              <div className="p-4">
                <div className="flex items-center justify-between"><p className="font-semibold">{s.name}</p><code className="text-xs text-slate-400">{k}</code></div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{s.blurb}</p>
                <p className="mt-2 text-xs text-slate-500"><b>Best for:</b> {s.best}</p>
                <div className="mt-3"><Badge>{s.visual === 'icons' ? 'Uses line icons' : 'Uses emoji characters'}</Badge></div>
              </div>
            </div>))}
        </div>

        <div className="mt-10 flex items-end justify-between">
          <div><h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Channel edit rules</h2><p className="text-sm text-slate-500">style_sheet.json — the default for every video.</p></div>
          <Button variant="primary" icon={Save} loading={busy} disabled={!dirty} onClick={save}>Save rules</Button>
        </div>
        {sheet && (
          <div className="mt-3 grid gap-5 lg:grid-cols-2">
            <div className="card p-5"><div className="mb-4 flex items-center gap-2"><Captions className="size-4 text-slate-500" /><h3 className="font-semibold">Captions</h3></div>
              <div className="mb-4"><Toggle checked={sheet.captions?.mode === 'word-pop'} onChange={(v) => set('captions', 'mode', v ? 'word-pop' : 'chunk')} label="Word-by-word pop captions (synced to the voice)" /></div>
              <div className="grid grid-cols-3 gap-3">
                <Num label="Words on screen" step={1} min={2} max={8} value={sheet.captions?.maxWords} onChange={(v) => set('captions', 'maxWords', v)} />
                <Num label="Highlight scale" min={1} max={1.5} value={sheet.captions?.highlightScale} onChange={(v) => set('captions', 'highlightScale', v)} />
                <Num label="Unspoken opacity" min={0} max={1} value={sheet.captions?.dimUnspoken} onChange={(v) => set('captions', 'dimUnspoken', v)} />
              </div></div>
            <div className="card p-5"><div className="mb-4 flex items-center gap-2"><ZoomIn className="size-4 text-slate-500" /><h3 className="font-semibold">Pacing</h3></div>
              <div className="mb-4"><Toggle checked={!!sheet.pacing?.punchIn} onChange={(v) => set('pacing', 'punchIn', v)} label="Punch-in zoom on every caption change" /></div>
              <div className="grid grid-cols-2 gap-3">
                <Num label="Zoom amount" min={1} max={1.15} value={sheet.pacing?.punchZoom} onChange={(v) => set('pacing', 'punchZoom', v)} hint="1.03 calm · 1.08 hype" />
                <Num label="Zoom speed (s)" min={0.1} max={1} value={sheet.pacing?.punchDur} onChange={(v) => set('pacing', 'punchDur', v)} />
              </div></div>
            <div className="card p-5"><div className="mb-4 flex items-center gap-2"><Volume2 className="size-4 text-slate-500" /><h3 className="font-semibold">Sound</h3></div>
              <div className="mb-4 space-y-2"><Toggle checked={sheet.sfx?.enabled !== false} onChange={(v) => set('sfx', 'enabled', v)} label="Sound effects (whoosh, hit, pop)" /><Toggle checked={sheet.music?.enabled !== false} onChange={(v) => set('music', 'enabled', v)} label="Background music (composed per video, ducks under the voice)" /></div>
              <div className="grid grid-cols-3 gap-3">
                <Num label="SFX volume" min={0} max={1.5} value={sheet.sfx?.volume} onChange={(v) => set('sfx', 'volume', v)} />
                <Num label="Music volume" min={0} max={1} value={sheet.music?.volume} onChange={(v) => set('music', 'volume', v)} hint="0.32 default · ducks under voice" />
                <div><label className="label">Loudness (LUFS)</label><input type="number" className="field" step={1} value={sheet.loudness ?? -14} onChange={(e) => { setSheet({ ...sheet, loudness: +e.target.value }); setDirty(true); }} /><p className="mt-1 text-[11px] text-slate-500">−14 = YouTube/IG</p></div>
              </div></div>
            <div className="card p-5"><div className="mb-3 flex items-center gap-2"><Ruler className="size-4 text-slate-500" /><h3 className="font-semibold">Cloned style sheets</h3></div>
              <p className="mb-3 text-sm text-slate-500">Made by measuring reference reels (<code>/clone-style</code> in Claude Code). Pick one per video under Video details.</p>
              {(data?.sheets || []).map((x: any) => (
                <div key={x.file} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
                  <div className="flex items-center justify-between"><p className="font-medium">{x.name}</p>{x.style && <Badge tone="brand">{STYLE_INFO[x.style]?.name || x.style}</Badge>}</div>
                  {x.measured && <p className="mt-1 text-xs text-slate-500">Beat every {x.measured.visual_beat_every_s}s · {x.measured.loudness_lufs} LUFS · brightness {x.measured.brightness}</p>}
                  {x.look && <p className="mt-1 text-xs text-slate-500">{x.look.background}; {x.look.accent}</p>}
                </div>))}
            </div>
          </div>)}
      </div>
    </div>
  );
}
