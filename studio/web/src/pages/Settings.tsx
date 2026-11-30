import { useEffect, useRef, useState } from 'react';
import { Camera as Instagram, RefreshCw, Save, Mic, CirclePlay as Youtube, Tv, Cpu, Play, CheckCircle2, XCircle } from 'lucide-react';
import { api, STYLE_INFO } from '../api';
import { Badge, Button, useToast } from '../components/ui';

export default function Settings() {
  const [s, setS] = useState<any>(null); const [voices, setVoices] = useState<any[] | null>(null); const [sys, setSys] = useState<any>(null); const [ig, setIg] = useState<any>(null);
  const checkIg = () => { setIg(null); api('/api/instagram/status').then(setIg).catch((e) => setIg({ connected: false, reason: e.message })); };
  const [busy, setBusy] = useState(false); const [showAll, setShowAll] = useState(false); const audio = useRef<HTMLAudioElement | null>(null);
  const toast = useToast();
  useEffect(() => { api('/api/settings').then(setS); api('/api/voices').then(setVoices).catch(() => setVoices([])); api('/api/system').then(setSys); checkIg(); }, []);
  async function save() {
    setBusy(true);
    try { await api('/api/settings', { method: 'PUT', body: { handle: s.handle, series: s.series, defaultStyle: s.defaultStyle, language: s.language, voiceId: s.voiceId } }); toast({ tone: 'success', title: 'Settings saved' }); }
    catch (e: any) { toast({ tone: 'error', title: 'Save failed', text: e.message }); } finally { setBusy(false); }
  }
  const play = (url: string) => { audio.current?.pause(); audio.current = new Audio(url); audio.current.play(); };
  if (!s) return null;
  const list = (voices || []).filter((v) => showAll || v.gender === 'female');
  const Ok = ({ ok }: { ok: any }) => ok ? <CheckCircle2 className="size-4 text-emerald-500" /> : <XCircle className="size-4 text-red-500" />;

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl px-8 py-8">
        <div className="flex items-end justify-between">
          <div><h1 className="text-2xl font-semibold tracking-tight">Settings</h1><p className="mt-1 text-sm text-slate-500">Channel defaults, voice and connections. Secrets stay in <code>.env</code> and never reach the browser.</p></div>
          <Button variant="primary" icon={Save} loading={busy} onClick={save}>Save</Button>
        </div>

        <section className="card mt-6 p-6">
          <div className="mb-4 flex items-center gap-2"><Tv className="size-4 text-slate-500" /><h2 className="font-semibold">Channel</h2></div>
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="label">Handle (shown on every video)</label><input className="field" value={s.handle} onChange={(e) => setS({ ...s, handle: e.target.value })} /></div>
            <div><label className="label">Series label</label><input className="field" value={s.series} onChange={(e) => setS({ ...s, series: e.target.value })} /></div>
            <div><label className="label">Default style</label><select className="field" value={s.defaultStyle} onChange={(e) => setS({ ...s, defaultStyle: e.target.value })}>{Object.entries(STYLE_INFO).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}</select></div>
            <div><label className="label">Default language</label><select className="field" value={s.language} onChange={(e) => setS({ ...s, language: e.target.value })}><option>Hindi</option><option>English</option><option>Hinglish</option></select></div>
          </div>
        </section>

        <section className="card mt-6 p-6">
          <div className="mb-1 flex items-center justify-between"><div className="flex items-center gap-2"><Mic className="size-4 text-slate-500" /><h2 className="font-semibold">Voice</h2></div><Badge tone={s.voiceProvider === 'elevenlabs' ? 'green' : 'amber'}>{s.voiceProvider === 'elevenlabs' ? 'ElevenLabs connected' : s.voiceProvider}</Badge></div>
          <p className="mb-4 text-sm text-slate-500">Female voice by default. Click ▶ to hear a sample. Narration audio is cached, so re-renders don’t use credits.</p>
          {voices === null ? <p className="text-sm text-slate-500">Loading voices…</p> : !voices.length ? <p className="text-sm text-slate-500">Add <code>ELEVENLABS_API_KEY</code> to <code>.env</code> to choose a voice.</p> : (
            <>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {list.map((v) => (
                  <label key={v.id} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <input type="radio" name="voice" className="accent-brand-600" checked={s.voiceId === v.id} onChange={() => setS({ ...s, voiceId: v.id })} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{v.name}</p><p className="text-xs text-slate-500">{[v.gender, v.accent, v.language].filter(Boolean).join(' · ')}</p></div>
                    {v.preview && <button type="button" onClick={(e) => { e.preventDefault(); play(v.preview); }} className="rounded-full border border-slate-300 p-1.5 hover:bg-white dark:border-slate-600 dark:hover:bg-slate-700"><Play className="size-3.5" /></button>}
                  </label>))}
              </div>
              <button className="mt-2 text-xs text-slate-500 hover:underline" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show female voices only' : 'Show all voices'}</button>
            </>)}
        </section>

        <section className="card mt-6 p-6">
          <div className="mb-4 flex items-center gap-2"><Youtube className="size-4 text-slate-500" /><h2 className="font-semibold">YouTube</h2></div>
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2"><Ok ok={s.youtube.clientConfigured} />Google OAuth client (client_secret.json)</p>
            <p className="flex items-center gap-2"><Ok ok={s.youtube.loggedIn} />Signed in {s.youtube.loggedIn ? '' : '— the first upload opens a Google sign-in window'}</p>
            <p className="text-xs text-slate-500">Logins expire every 7 days while the Google app is in Testing mode; the next upload will ask again.</p>
          </div>
        </section>

        <section className="card mt-6 p-6">
          <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><Instagram className="size-4 text-slate-500" /><h2 className="font-semibold">Instagram</h2></div>
            <Button size="sm" variant="ghost" icon={RefreshCw} onClick={checkIg}>Re-check</Button></div>
          {!ig ? <p className="text-sm text-slate-500">Checking connection…</p> : ig.connected ? (
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2"><Ok ok />Connected as <b>@{ig.username}</b>{ig.type && <Badge>{ig.type}</Badge>}</p>
              <p className="text-xs text-slate-500">{ig.media} posts on the account · Reels upload directly (no public hosting needed). Long-lived tokens last 60 days.</p>
            </div>) : (
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-2"><Ok ok={false} />Not connected <span className="text-xs text-slate-500">— {ig.reason}</span></p>
              <ol className="list-decimal space-y-1.5 pl-5 text-slate-600 dark:text-slate-300">
                <li>Instagram app → Settings → Account type → switch to <b>Professional</b> (Creator).</li>
                <li>developers.facebook.com → Create app → use case <b>“Manage messaging &amp; content on Instagram”</b>.</li>
                <li>In the app: Instagram → <b>API setup with Instagram login</b> → Generate access tokens → add your account → copy the token.</li>
                <li>Paste it into <code>~/dev/video-studio/.env</code> as <code>IG_ACCESS_TOKEN=…</code>, save, then click Re-check.</li>
              </ol>
            </div>)}
        </section>

        {sys && <section className="card mt-6 p-6">
          <div className="mb-4 flex items-center gap-2"><Cpu className="size-4 text-slate-500" /><h2 className="font-semibold">System</h2></div>
          <div className="grid gap-2 text-sm md:grid-cols-2">
            {[['Node.js', sys.node], ['FFmpeg', sys.ffmpeg], ['Google Chrome', sys.chrome ? 'installed' : null], ['Claude Code', sys.claude], ['yt-dlp', sys.ytdlp]].map(([k, val]) => (
              <p key={k} className="flex items-center gap-2"><Ok ok={val} /><span className="font-medium">{k}</span><span className="truncate text-slate-500">{val || 'missing'}</span></p>))}
          </div>
          <p className="mt-3 text-xs text-slate-500">Project folder: <code>{sys.root}</code></p>
        </section>}
      </div>
    </div>
  );
}
