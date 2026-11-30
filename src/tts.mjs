// Text-to-speech: ElevenLabs (default when ELEVENLABS_API_KEY is set) with a free macOS `say` fallback.
// Always a FEMALE voice by default. Returns { wav, dur, times } where `times` maps a character
// offset in the text to its start time (exact with ElevenLabs, estimated with `say`).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// ElevenLabs "Rachel" (female, also used by the Sansad AI Sandbox); override with ELEVENLABS_VOICE_ID.
export const DEFAULT_ELEVEN_VOICE = '21m00Tcm4TlvDq8ikWAM';
export const DEFAULT_SAY_VOICE = 'Lekha'; // female hi_IN macOS voice

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const ffDur = (f) => parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const CACHE = path.resolve('assets/tts-cache');

export function provider(spec = {}) {
  const p = spec.tts || process.env.TTS_PROVIDER;
  if (p) return p;
  return process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : 'say';
}

async function eleven(text, spec) {
  const voice = spec.elevenVoiceId || process.env.ELEVENLABS_VOICE_ID || DEFAULT_ELEVEN_VOICE;
  const model = spec.elevenModel || process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
  const settings = { stability: 0.45, similarity_boost: 0.75, style: 0.15, speed: spec.speed || 1.0, use_speaker_boost: true, ...(spec.voiceSettings || {}) };
  const key = crypto.createHash('sha1').update(JSON.stringify([text, voice, model, settings])).digest('hex');
  fs.mkdirSync(CACHE, { recursive: true });
  const cached = path.join(CACHE, key + '.json');
  if (fs.existsSync(cached)) return JSON.parse(fs.readFileSync(cached, 'utf8')); // don't spend credits twice

  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: model, voice_settings: settings, language_code: spec.lang || undefined }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  const out = { audio: j.audio_base64, starts: j.alignment?.character_start_times_seconds || [] };
  fs.writeFileSync(cached, JSON.stringify(out));
  return out;
}

export async function synth(text, spec, outWav, pad = 0.35) {
  const tmp = outWav.replace(/\.wav$/, '');
  if (provider(spec) === 'elevenlabs') {
    const { audio, starts } = await eleven(text, spec);
    fs.writeFileSync(tmp + '.mp3', Buffer.from(audio, 'base64'));
    run('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp + '.mp3', '-af', `apad=pad_dur=${pad}`, '-ar', '44100', '-ac', '2', outWav]);
    return { wav: outWav, dur: ffDur(outWav), times: (i) => starts[Math.min(i, starts.length - 1)] ?? 0 };
  }
  fs.writeFileSync(tmp + '.txt', text);
  run('say', ['-v', spec.voice || DEFAULT_SAY_VOICE, '-r', String(spec.rate || 175), '-f', tmp + '.txt', '-o', tmp + '.aiff']);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp + '.aiff', '-af', `apad=pad_dur=${pad}`, '-ar', '44100', '-ac', '2', outWav]);
  const dur = ffDur(outWav), speech = dur - pad;
  return { wav: outWav, dur, times: (i) => (speech * i) / text.length }; // estimate
}
