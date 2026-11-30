// Collects every sentence Cosmo can say, for recording with ElevenLabs (scripts/make-voice.mjs).
//
//   node scripts/voice-lines.mjs            -> voice/lines.json  (and a summary)
//
// Sources:
//  - every text string in src/*.js (read with a real JavaScript parser, so comments and code are skipped)
//  - voice/extra-lines.txt: one line per row, for sentences the game builds from pieces
//    (names, numbers). Lines the game said without a clip can be copied there from
//    SA.voice.missing in the browser console.
// Lines are cleaned and split into sentences with the same code the game uses (src/audio.js),
// so the keys always match at play time.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import * as acorn from 'acorn';

// ---------- The game's own text helpers, taken from src/audio.js ----------
const audioSrc = readFileSync('src/audio.js', 'utf8');
function grab(name) {
  const at = audioSrc.indexOf('function ' + name + '(');
  if (at < 0) throw new Error('src/audio.js has no function ' + name);
  let depth = 0, i = audioSrc.indexOf('{', at);
  for (; i < audioSrc.length; i++) {
    if (audioSrc[i] === '{') depth++;
    else if (audioSrc[i] === '}' && --depth === 0) break;
  }
  return audioSrc.slice(at, i + 1);
}
const { speakable, sentences, clipKey } = new Function(
  [grab('speakable'), grab('sentences'), grab('norm'), grab('clipKey'), 'return { speakable, sentences, clipKey };'].join('\n'))();

// ---------- Collect text strings ----------
const pieces = [];
function walk(node) {
  if (!node || typeof node.type !== 'string') return;
  if (node.type === 'Literal' && typeof node.value === 'string') pieces.push(node.value);
  if (node.type === 'TemplateElement' && node.value && typeof node.value.cooked === 'string') pieces.push(node.value.cooked);
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object' && typeof v.type === 'string') walk(v);
  }
}
for (const f of readdirSync('src').filter(f => f.endsWith('.js'))) {
  walk(acorn.parse(readFileSync('src/' + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' }));
}
const extraFile = 'voice/extra-lines.txt';
const extra = existsSync(extraFile) ? readFileSync(extraFile, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')) : [];

// A piece is speech if it reads like words, not code, CSS, HTML, an id or a file name.
const looksLikeSpeech = t =>
  /[A-Za-z]{2}/.test(t) && !/[<>{}=_\\|`@#]|\bpx\b|rgba?\(|https?:|\.(js|png|json|mp3)\b|^\s*[.#][\w-]/.test(t) &&
  (/\s/.test(t.trim()) || /[A-Za-z][.!?]$/.test(t.trim()));

// ---------- Sentences the game builds from names and numbers ----------
// The game data (src/util.js + src/data.js) is loaded in a sandbox to get the planet names,
// nicknames, hats and paint jobs that are slotted into lines like "New card! Mars." or
// "Saturn Expert! You have 3 of 8 Expert badges."
const built = [];
try {
  const vm = await import('node:vm');
  const SA = {};
  const ctx = { window: { SA }, SA, console, Math, Date, JSON, Object, Array, String, Number,
    localStorage: { getItem() { return null; }, setItem() {} }, navigator: {}, document: {} };
  vm.createContext(ctx);
  for (const f of ['util', 'data']) vm.runInContext(readFileSync('src/' + f + '.js', 'utf8'), ctx);
  for (const b of SA.BODIES || []) built.push(b.name + '.', b.name + '!', b.name + ' Expert!');
  for (const n of Object.values(SA.NICKNAMES || {})) if (typeof n === 'string') built.push(n + '.');
  for (const it of [...(SA.HATS || []), ...(SA.PAINTS || [])]) if (it && it.name) built.push(it.name + '!', it.name + '.');
  for (let n = 1; n <= 8; n++) built.push('You have ' + n + ' of 8 Expert badges.');
} catch (e) { console.warn('Could not read the game data for built lines: ' + e.message); }

const lines = new Map();
const add = (text, from) => {
  for (const s of sentences(speakable(text))) {
    if (!/[a-z]{2}/i.test(s)) continue;
    // Sentence fragments cut from a longer line ("You have") are skipped: they would only be
    // used if the game said exactly that, and the full line falls back to the device voice anyway.
    const words = s.split(' ').length;
    if (from === 'code' && words > 1 && !/[.!?)"']$/.test(s)) continue;
    const key = clipKey(s);
    if (!lines.has(key)) lines.set(key, { key, text: s, from });
  }
};
for (const p of pieces) if (looksLikeSpeech(p)) add(p, 'code');
for (const l of built) add(l, 'built');
for (const l of extra) add(l, 'extra');

const list = [...lines.values()].sort((a, b) => a.text.localeCompare(b.text));
if (!existsSync('voice')) mkdirSync('voice');
writeFileSync('voice/lines.json', JSON.stringify(list, null, 1) + '\n');
const chars = list.reduce((n, l) => n + l.text.length, 0);
console.log(`voice/lines.json: ${list.length} sentences, ${chars} characters (${extra.length} extra lines read).`);
