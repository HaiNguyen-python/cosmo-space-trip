// Records Cosmo's lines with Microsoft Azure Speech or ElevenLabs ("provider" in voice/config.json) and saves
// them inside the game (voice/clips/*.mp3).
//
//   1. node scripts/voice-lines.mjs                 collect the sentences (voice/lines.json)
//   2. set the key (never commit it). Azure:   setx AZURE_SPEECH_KEY "..."  and  setx AZURE_SPEECH_REGION "francecentral"
//      ElevenLabs:   $env:ELEVENLABS_API_KEY = "..."
//   3. node scripts/make-voice.mjs --dry            how many lines and credits are still to record
//      node scripts/make-voice.mjs --max 5000       record up to 5,000 characters (a test batch)
//      node scripts/make-voice.mjs                  record everything that is missing
//
// It can be stopped and run again at any time: clips already made are kept and skipped.
// Settings (voice, model, sound) live in voice/config.json. Changing the voice or model there
// makes every line count as missing again, so the whole game keeps one consistent voice.
// The game never talks to Azure or ElevenLabs: it only plays the saved files.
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
// Which text-to-speech service records the clips: "elevenlabs" (the settings at the top of voice/config.json)
// or "azure" (Microsoft Azure Speech, the "azure" block). The voice's signature goes in the index, so any change
// of service, voice, style, pitch or speed makes every line count as missing again (one consistent voice).
const PROVIDER = config.provider || 'elevenlabs';
const AZ = config.azure || {};
const signature = PROVIDER === 'azure'
  ? { voice_id: `azure:${AZ.voice}:${AZ.style || ''}:${AZ.pitch || '+0%'}:${AZ.rate || '+0%'}`, model_id: `azure:${AZ.output_format}` }
  : { voice_id: config.voice_id, model_id: config.model_id };
let index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : null;
const sameVoice = index && index.voice_id === signature.voice_id && index.model_id === signature.model_id;
if (!index || !sameVoice) {
  if (index && !sameVoice && Object.keys(index.clips || {}).length) console.log('Voice settings changed in voice/config.json: every line will be recorded again.');
  // The clips made before stay in use until each one is recorded again, so stopping half way never
  // leaves a line without a voice. `redo` lists the lines already recorded with the new settings.
  index = { ...signature, clips: (index && index.clips) || {}, redo: {} };
}
if (!existsSync('voice/clips')) mkdirSync('voice/clips', { recursive: true });

const todo = lines.filter(l => (!index.clips[l.key] || (index.redo && !index.redo[l.key])) && (!ONLY || l.text.toLowerCase().includes(ONLY)));
const chars = todo.reduce((n, l) => n + l.text.length, 0);
console.log(`${lines.length} sentences; ${lines.length - todo.length} recorded; ${todo.length} to record (${chars} characters` +
  (PROVIDER === 'azure' ? ', counted against the Azure free tier of 500,000 characters a month).' : `, about ${chars} credits).`));
if (DRY || !todo.length) process.exit(0);

const KEY = PROVIDER === 'azure' ? process.env.AZURE_SPEECH_KEY : process.env.ELEVENLABS_API_KEY;
const REGION = process.env.AZURE_SPEECH_REGION;
if (!KEY || (PROVIDER === 'azure' && !REGION)) {
  console.error(PROVIDER === 'azure' ? 'Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION first (see docs/VOICE.md).' : 'Set ELEVENLABS_API_KEY first (see the top of this file).');
  process.exit(1);
}

// One request to the chosen service. Returns { status, body?, audio? }.
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
async function synth(text) {
  let r;
  if (PROVIDER === 'azure') {
    let inner = `<prosody pitch="${AZ.pitch || '+0%'}" rate="${AZ.rate || '+0%'}">${xml(text)}</prosody>`;
    if (AZ.style) inner = `<mstts:express-as style="${AZ.style}"${AZ.style_degree ? ` styledegree="${AZ.style_degree}"` : ''}>${inner}</mstts:express-as>`;
    // A clear breath at every comma: young learners need the time to follow.
    if (AZ.comma_pause) inner = `<mstts:silence type="Comma-exact" value="${AZ.comma_pause}"/>${inner}`;
    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${AZ.lang || 'en-US'}"><voice name="${AZ.voice}">${inner}</voice></speak>`;
    r = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': KEY, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': AZ.output_format, 'User-Agent': 'cosmo-space-trip-voice' },
      body: ssml,
    });
  } else {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${config.voice_id}?output_format=${config.output_format}`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: config.model_id, voice_settings: config.voice_settings, ...(config.seed ? { seed: config.seed } : {}) }),
    });
  }
  if (r.ok) return { status: r.status, audio: Buffer.from(await r.arrayBuffer()) };
  return { status: r.status, body: await r.text(), retryAfter: +(r.headers.get('retry-after') || 0) };
}

const save = () => writeFileSync(indexFile, JSON.stringify(index, null, 0) + '\n');
let spent = 0, made = 0, failed = 0;
const queue = [];
for (const l of todo) {
  if (spent + l.text.length > MAX) break;
  spent += l.text.length;
  queue.push(l);
}

async function record(l) {
  // The Azure free tier allows only a few requests a minute, so "too many requests" (429) is waited out patiently.
  const attempts = PROVIDER === 'azure' ? 10 : 4;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let r;
    try { r = await synth(l.text); } catch (e) { r = { status: 0, body: String(e && e.message) }; }
    if (r.audio && r.audio.length > 0) {
      const file = 'clips/' + l.key + '.mp3';
      writeFileSync('voice/' + file, r.audio);
      index.clips[l.key] = file;
      if (index.redo) index.redo[l.key] = 1;
      made++;
      if (made % 25 === 0) { save(); console.log(`  ${made}/${queue.length} recorded`); }
      return;
    }
    const body = r.body || '';
    // Out of credits or quota, a bad key or a voice the plan can't use: stop everything, keep what was made.
    if (r.status === 401 || r.status === 402 || r.status === 403 || (r.status !== 429 && /quota|credits/i.test(body))) {
      save();
      console.error(`Stopped: ${PROVIDER} said ${r.status}: ${body.slice(0, 300)}`);
      process.exit(2);
    }
    if (r.status === 429 || r.status === 0 || r.status >= 500) {
      const wait = r.retryAfter ? r.retryAfter * 1000 : Math.min(60000, (PROVIDER === 'azure' ? 4000 : 1500) * attempt);
      await new Promise(res => setTimeout(res, wait));
      continue;
    }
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
if (index.redo && lines.every(l => index.redo[l.key])) delete index.redo;
save();
console.log(`Done: ${made} recorded, ${failed} failed, ${spent} characters sent. ${Object.keys(index.clips).length}/${lines.length} lines now have Cosmo's recorded voice.`);
