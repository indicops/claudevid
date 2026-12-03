export type Scene = {
  headline: string; narration: string;
  characters?: string[]; icons?: string[]; emoji?: string;
  sfx?: string; stat?: { big: string; label?: string }; meter?: { label: string; from?: number; value: number };
  bg?: 'parliament'; theme?: number;
  media?: { src: string; kind: 'image' | 'video'; layout?: 'card' | 'full'; start?: number; zoom?: boolean };
  overlays?: Overlay[];
};
export type Overlay = { text: string; x: number; y: number; size?: number; look?: 'pill' | 'plain' | 'marker' | 'box' | 'sticker';
  color?: string; bg?: string; at?: number; dur?: number; anim?: 'pop' | 'fade' | 'slide' | 'type' | 'none' };
export type MediaFile = { src: string; name: string; kind: 'image' | 'video'; size: number; url: string; duration?: number; poster?: string };
export type Script = {
  style?: string; series?: string; handle?: string; voice?: string; rate?: number; styleSheet?: string | object;
  title: string; thumbnailText?: string; scenes: Scene[]; description?: string; tags?: string[]; hashtags?: string[];
  music?: boolean | string; musicWorld?: string; musicScore?: string;
};
// Composed background-music worlds (src/music.mjs). 'auto' = the one that goes with the art style.
export const MUSIC_WORLDS: Record<string, { name: string; feel: string; style?: string }> = {
  funk: { name: 'Funk', feel: 'live kit, slap bass, clav — playful', style: 'comic' },
  pulse: { name: 'Pulse', feel: 'marimba, strings, pizzicato — elegant, no drums', style: 'gold' },
  toybox: { name: 'Toy box', feel: 'ukulele, glockenspiel — light and bouncy', style: 'brick' },
  lofi: { name: 'Lo-fi', feel: 'kalimba, rhodes, lazy beat — warm', style: 'flat' },
  chip: { name: 'Chiptune', feel: '8-bit arpeggios — game-like', style: 'pixel' },
  techno: { name: 'Minimal techno', feel: 'four-on-the-floor, pad — focused', style: 'techui' },
  cinema: { name: 'Cinematic', feel: 'piano over low strings — serious', style: 'cinematic' },
};
export type VideoSummary = {
  slug: string; title: string; style: string; scenes: number; words: number; estSeconds: number; updatedAt: number;
  rendered: boolean; stale: boolean; designed: boolean; duration: number | null; finalUrl: string | null; thumbUrl: string | null;
  youtube: { id: string; url: string; at: string } | null; instagram: { id: string; permalink: string; username: string } | null; running: string | null;
};
export type VideoDetail = VideoSummary & { script: Script; previews: { t: number; url: string }[]; meta: any };
export type Job = {
  id: string; kind: 'preview' | 'render' | 'upload' | 'generate' | 'design'; slug: string | null; label: string;
  status: 'queued' | 'running' | 'done' | 'error'; progress: number; stage: string; log: string[]; result: any; error: string | null;
  createdAt: number; startedAt?: number; finishedAt?: number; updatedAt?: number;
};

export async function api<T = any>(path: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const method = opts.method || 'GET';
  const r = await fetch(path, {
    method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Studio': '1' },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j as T;
}

export const STYLE_INFO: Record<string, { name: string; blurb: string; best: string; visual: 'characters' | 'icons' }> = {
  comic: { name: 'Comic book', blurb: 'Sunburst panels, ink outlines, starbursts and speech bubbles.', best: 'Stories, history, big moments', visual: 'characters' },
  gold: { name: 'Gold line art', blurb: 'Midnight navy with gold line icons that draw themselves.', best: 'Constitution, rules, premium explainers', visual: 'icons' },
  brick: { name: 'Toy brick', blurb: 'Studded plates and brick-mosaic characters that drop in.', best: 'Comparisons, “building blocks” topics', visual: 'characters' },
  flat: { name: 'Flat vector', blurb: 'Pastel cards, floating shapes, clean infographic type.', best: 'Processes, numbers, how-it-works', visual: 'characters' },
  pixel: { name: 'Pixel art', blurb: 'True pixel art, RPG dialog box, game framing.', best: 'Votes, contests, “boss battles”', visual: 'characters' },
  techui: { name: 'Tech dashboard', blurb: 'Dark grid, warm glow, STEP pills, glowing icon tiles.', best: 'Tools, workflows, step-by-step', visual: 'icons' },
  cinematic: { name: 'Cinematic (HyperFrames)', blurb: 'Bespoke motion design per video — Claude composes it with the HyperFrames skills.', best: 'Flagship videos, launches, big stories', visual: 'icons' },
  slides: { name: 'Simple slides', blurb: 'Plain gradient slides with zoom. Fastest render.', best: 'Quick drafts', visual: 'characters' },
};

export const strip = (h: string) => (h || '').replace(/<[^>]+>/g, '');
export const wordsOf = (t: string) => (t || '').split(/\s+/).filter(Boolean).length;
export const fmtDur = (s?: number | null) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`);
export function ago(ms: number) {
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
