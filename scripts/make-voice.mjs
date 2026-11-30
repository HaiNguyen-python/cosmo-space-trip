// Records Cosmo's lines with ElevenLabs and saves them inside the game (voice/clips/*.mp3).
//
//   1. node scripts/voice-lines.mjs                 collect the sentences (voice/lines.json)
//   2. set the API key (PowerShell):   $env:ELEVENLABS_API_KEY = "..."    (never commit it)
//   3. node scripts/make-voice.mjs --dry            how many lines and credits are still to record
//      node scripts/make-voice.mjs --max 5000       record up to 5,000 characters (a test batch)
//      node scripts/make-voice.mjs                  record everything that is missing
//
// It can be stopped and run again at any time: clips already made are kept and skipped.
// Settings (voice, model, sound) live in voice/config.json. Changing the voice or model there
// makes every line count as missing again, so the whole game keeps one consistent voice.
// The game never talks to ElevenLabs: it only plays the saved files.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const maxAt = args.indexOf('--max');
const MAX = maxAt >= 0 ? +args[maxAt + 1] : Infinity;
const onlyAt = args.indexOf('--only');
const ONLY = onlyAt >= 0 ? args[onlyAt + 1].toLowerCase() : null;   // record lines containing this text

const config = JSON.parse(readFileSync('voice/config.json', 'utf8'));
const lines = JSON.parse(readFileSync('voice/lines.json', 'utf8'));
const indexFile = 'voice/index.json';
let index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : null;
const sameVoice = index && index.voice_id === config.voice_id && index.model_id === config.model_id;
if (!index || !sameVoice) {
  if (index && !sameVoice) console.log('Voice or model changed in voice/config.json: every line will be recorded again.');
  index = { voice_id: config.voice_id, model_id: config.model_id, clips: {} };
}
if (!existsSync('voice/clips')) mkdirSync('voice/clips', { recursive: true });

const todo = lines.filter(l => !index.clips[l.key] && (!ONLY || l.text.toLowerCase().includes(ONLY)));
const chars = todo.reduce((n, l) => n + l.text.length, 0);
console.log(`${lines.length} sentences; ${lines.length - todo.length} recorded; ${todo.length} to record (${chars} characters, about ${chars} credits).`);
if (DRY || !todo.length) process.exit(0);

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) { console.error('Set ELEVENLABS_API_KEY first (see the top of this file).'); process.exit(1); }

const save = () => writeFileSync(indexFile, JSON.stringify(index, null, 0) + '\n');
let spent = 0, made = 0, failed = 0;
const queue = [];
for (const l of todo) {
  if (spent + l.text.length > MAX) break;
  spent += l.text.length;
  queue.push(l);
}

async function record(l) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${config.voice_id}?output_format=${config.output_format}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: l.text, model_id: config.model_id, voice_settings: config.voice_settings, ...(config.seed ? { seed: config.seed } : {}) }),
    });
    if (r.ok) {
      const file = 'clips/' + l.key + '.mp3';
      writeFileSync('voice/' + file, Buffer.from(await r.arrayBuffer()));
      index.clips[l.key] = file;
      made++;
      if (made % 25 === 0) { save(); console.log(`  ${made}/${queue.length} recorded`); }
      return;
    }
    const body = await r.text();
    // Out of credits, a bad key or a voice the plan can't use: stop everything, keep what was made.
    if (r.status === 401 || r.status === 402 || r.status === 403 || /quota|credits/i.test(body)) {
      save();
      console.error(`Stopped: ElevenLabs said ${r.status}: ${body.slice(0, 300)}`);
      process.exit(2);
    }
    if (r.status === 429 || r.status >= 500) { await new Promise(res => setTimeout(res, 1500 * attempt)); continue; }
    console.error(`  failed (${r.status}) "${l.text}": ${body.slice(0, 200)}`);
    break;
  }
  failed++;
}

const WORKERS = Math.max(1, Math.min(4, config.parallel || 2));
let next = 0;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (next < queue.length) await record(queue[next++]);
}));
save();
// Clips of lines that no longer exist in the game are removed from the index (files are kept).
const live = new Set(lines.map(l => l.key));
for (const k of Object.keys(index.clips)) if (!live.has(k)) delete index.clips[k];
save();
console.log(`Done: ${made} recorded, ${failed} failed, ${spent} characters sent. ${Object.keys(index.clips).length}/${lines.length} lines now have Cosmo's recorded voice.`);
