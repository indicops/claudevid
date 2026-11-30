// List the female voices in your ElevenLabs account: node src/voices.mjs [--all]
import 'dotenv/config';
const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY || '' } });
if (!r.ok) { console.error(`ElevenLabs ${r.status}: ${await r.text()}`); process.exit(1); }
const all = process.argv.includes('--all');
for (const v of (await r.json()).voices) {
  const g = v.labels?.gender || '?';
  if (all || g === 'female') console.log(`${v.voice_id}  ${v.name.padEnd(28)} ${g.padEnd(7)} ${v.labels?.accent || ''} ${v.labels?.language || ''}`);
}
