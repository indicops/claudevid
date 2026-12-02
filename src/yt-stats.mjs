// Read-only channel report: views, retention, swipe-through and traffic sources for every uploaded video.
//   node src/yt-stats.mjs           → table in the terminal
//   node src/yt-stats.mjs --json    → also writes out/channel-stats.json
// Needs the yt-analytics.readonly scope; if the saved login lacks it, a browser opens once to re-consent
// (the new login keeps upload access, so uploads keep working).
import fs from 'node:fs';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { google } from 'googleapis';

const SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube', 'https://www.googleapis.com/auth/yt-analytics.readonly'];
const { installed, web } = JSON.parse(fs.readFileSync('client_secret.json', 'utf8')); const cfg = installed || web;
const PORT = 53682, REDIRECT = `http://localhost:${PORT}`;
const auth = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, REDIRECT);
const tokenFile = '.tokens/youtube.json';
auth.on('tokens', (t) => { const old = fs.existsSync(tokenFile) ? JSON.parse(fs.readFileSync(tokenFile, 'utf8')) : {}; fs.mkdirSync('.tokens', { recursive: true }); fs.writeFileSync(tokenFile, JSON.stringify({ ...old, ...t }), { mode: 0o600 }); });

const saved = fs.existsSync(tokenFile) ? JSON.parse(fs.readFileSync(tokenFile, 'utf8')) : null;
if (saved && SCOPES.every((s) => (saved.scope || '').includes(s))) auth.setCredentials(saved);
else {
  const url = auth.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: SCOPES });
  const code = await new Promise((resolve) => {
    const srv = http.createServer((req, res) => { const c = new URL(req.url, REDIRECT).searchParams.get('code'); res.end('YouTube analytics connected. You can close this tab.'); srv.close(); resolve(c); })
      .listen(PORT, () => { console.log('Opening browser: sign in to the @Indicopstube Google account and allow analytics access…'); execFile('open', [url]); });
  });
  const { tokens } = await auth.getToken(code);
  fs.mkdirSync('.tokens', { recursive: true }); fs.writeFileSync(tokenFile, JSON.stringify(tokens), { mode: 0o600 });
  auth.setCredentials(tokens);
}

const yt = google.youtube({ version: 'v3', auth });
const ya = google.youtubeAnalytics({ version: 'v2', auth });
const ch = (await yt.channels.list({ part: ['snippet', 'statistics', 'contentDetails'], mine: true })).data.items[0];
const ids = []; let pageToken;
do { const r = await yt.playlistItems.list({ part: ['contentDetails'], playlistId: ch.contentDetails.relatedPlaylists.uploads, maxResults: 50, pageToken }); ids.push(...r.data.items.map((i) => i.contentDetails.videoId)); pageToken = r.data.nextPageToken; } while (pageToken);
const vids = (await yt.videos.list({ part: ['snippet', 'statistics', 'status', 'contentDetails'], id: ids })).data.items;
const secs = (d) => { const m = d.match(/PT(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 60 + (+m[2] || 0); };

const today = new Date().toISOString().slice(0, 10);
const range = { ids: 'channel==MINE', startDate: ch.snippet.publishedAt.slice(0, 10), endDate: today };
const q = async (p) => { try { const r = (await ya.reports.query({ ...range, ...p })).data; const cols = r.columnHeaders.map((c) => c.name); return (r.rows || []).map((row) => Object.fromEntries(row.map((v, i) => [cols[i], v]))); }
  catch (e) { const m = e?.errors?.[0]?.message || e.message; if (/has not been used|disabled|accessNotConfigured/i.test(m)) { console.error('\n' + m + '\n'); process.exit(1); } return { error: m }; } };

let per = await q({ dimensions: 'video', metrics: 'views,engagedViews,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained', sort: '-views', maxResults: 200 });
if (per.error) per = await q({ dimensions: 'video', metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained', sort: '-views', maxResults: 200 });
const byId = Object.fromEntries((Array.isArray(per) ? per : []).map((r) => [r.video, r]));
const traffic = await q({ dimensions: 'insightTrafficSourceType', metrics: 'views', sort: '-views' });

const rows = [];
for (const v of vids) {
  const a = byId[v.id] || {}; const len = secs(v.contentDetails.duration);
  let curve = [];
  if (a.views) { const c = await q({ dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio', filters: `video==${v.id}` }); if (Array.isArray(c)) curve = c; }
  const at = (x) => { if (!curve.length) return null; const p = curve.reduce((b, r) => (Math.abs(r.elapsedVideoTimeRatio - x) < Math.abs(b.elapsedVideoTimeRatio - x) ? r : b)); return +(p.audienceWatchRatio * 100).toFixed(0); };
  rows.push({ id: v.id, title: v.snippet.title.replace(/\s*#shorts/i, ''), status: v.status.privacyStatus, published: v.snippet.publishedAt.slice(0, 10), len,
    views: +v.statistics.viewCount || 0, analyticsViews: a.views ?? null, engagedViews: a.engagedViews ?? null,
    stayedPct: a.views && a.engagedViews != null ? Math.round((a.engagedViews / a.views) * 100) : null,
    avgViewSec: a.averageViewDuration ?? null, avgViewPct: a.averageViewPercentage != null ? Math.round(a.averageViewPercentage) : null,
    retain3s: len ? at(Math.min(1, 3 / len)) : null, retainMid: at(0.5), retainEnd: at(0.95),
    likes: +v.statistics.likeCount || 0, shares: a.shares ?? null, subs: a.subscribersGained ?? null });
}
rows.sort((x, y) => y.views - x.views);
const pad = (s, n) => String(s ?? '–').padStart(n);
console.log(`\n${ch.snippet.title} (${ch.snippet.customUrl}) · ${ch.statistics.subscriberCount} subscribers · ${ch.statistics.viewCount} views · analytics to ${today} (YouTube Analytics lags ~1–2 days)\n`);
console.log('  views  stayed%  avg s / len  avg%  @3s%  mid%  end%  subs  title');
for (const r of rows) console.log(`${pad(r.views, 7)}  ${pad(r.stayedPct, 7)}  ${pad(r.avgViewSec, 5)} / ${pad(r.len, 3)}  ${pad(r.avgViewPct, 4)}  ${pad(r.retain3s, 4)}  ${pad(r.retainMid, 4)}  ${pad(r.retainEnd, 4)}  ${pad(r.subs, 4)}  ${r.status === 'public' ? '' : `[${r.status}] `}${r.title.slice(0, 60)}`);
console.log('\nstayed% = engaged views ÷ views (for Shorts, roughly "viewed" vs "swiped away"); @3s/mid/end = % of viewers still watching (can exceed 100 with replays)');
if (Array.isArray(traffic)) console.log('\ntraffic sources:', traffic.map((t) => `${t.insightTrafficSourceType} ${t.views}`).join(' · ') || 'none yet');
if (process.argv.includes('--json')) { fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/channel-stats.json', JSON.stringify({ at: new Date().toISOString(), channel: ch.statistics, traffic, videos: rows }, null, 2)); console.log('\nwrote out/channel-stats.json'); }
process.exit(0);
