// Two builds from the same game files (plain HTML/CSS/JS, so no bundler is needed):
//
//   node scripts/build-web.mjs          -> www/   the folder Capacitor packs into the iOS app
//   node scripts/build-web.mjs --site   -> site/  the website for https://space.haiedutech.com
//
// The website adds a service worker (offline play), the support and privacy pages, robots.txt,
// a sitemap and the CNAME file for the custom domain. Neither build contacts any server.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';

const SITE = process.argv.includes('--site');
const OUT = SITE ? 'site' : 'www';
const DOMAIN = 'space.haiedutech.com';
const GAME = ['index.html', 'style.css', 'manifest.webmanifest', 'src', 'web', 'art', 'voice'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of GAME) cpSync(f, join(OUT, f), { recursive: true });
// The social preview picture is only for links shared on the web.
if (!SITE) rmSync(join(OUT, 'web', 'og.jpg'), { force: true });
// Only the recorded clips and their index are played; the recording lists and settings stay behind.
for (const f of ['lines.json', 'config.json', 'extra-lines.txt']) rmSync(join(OUT, 'voice', f), { force: true });

if (!SITE) {
  // The iOS app has no accounts and never connects to the internet (Apple's Kids Category):
  // the optional HaiEduTech account of the website is left out of the app completely.
  // The same goes for "learning right now" (presence.js) and its Realtime client, and the anonymous
  // play counts (stats.js).
  for (const f of ['account.js', 'presence.js', 'stats.js', 'realtime-client.mjs']) rmSync(join(OUT, 'src', f), { force: true });
  // The website's HaiEduTech title-screen badge stays out of the app too. (The web/icon-* files are
  // only the website's browser and home-screen icons; the app's icon comes from resources/.)
  rmSync(join(OUT, 'web', 'haiedutech-logo.png'), { force: true });
  const html = readFileSync(join(OUT, 'index.html'), 'utf8');
  let noScript = html;
  for (const f of ['account', 'presence', 'stats']) {
    const next = noScript.replace(new RegExp(`^<script src="src\\/${f}\\.js"><\\/script>\\r?\\n`, 'm'), '');
    if (next === noScript) throw new Error(`index.html: could not remove src/${f}.js from the app build`);
    noScript = next;
  }
  const noBadge = noScript.replace(/^\s*<img class="hai-badge"[^>]*>\r?\n/m, '');
  if (noBadge === noScript) throw new Error('index.html: could not remove the HaiEduTech badge from the app build');
  // The privacy link opens a web page, so it is website only too (the App Store page has its own link).
  const appHtml = noBadge.replace(/^\s*<a class="privacy-link"[^>]*>.*<\/a>\r?\n/m, '');
  if (appHtml === noBadge) throw new Error('index.html: could not remove the privacy link from the app build');
  writeFileSync(join(OUT, 'index.html'), appHtml);
  console.log(`Copied ${GAME.join(', ')} into ${OUT}/ (website-only account, learning-now and badge left out)`);
  process.exit(0);
}

// ---------- Website extras ----------
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const today = new Date().toISOString().slice(0, 10);

// Support and privacy pages (kept in docs/ for the App Store listing too).
writeFileSync(join(OUT, 'support.html'), readFileSync('docs/index.html', 'utf8'));
cpSync('docs/privacy-policy.html', join(OUT, 'privacy-policy.html'));
writeFileSync(join(OUT, 'CNAME'), DOMAIN + '\n');
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: https://${DOMAIN}/sitemap.xml\n`);
writeFileSync(join(OUT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  ['', 'support.html', 'privacy-policy.html'].map(p => `  <url><loc>https://${DOMAIN}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
  '\n</urlset>\n');
// Search and AI answer engines: what the game is, for whom, and who makes it (website only).
const ld = {
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name: "Cosmo's Space Trip",
  url: `https://${DOMAIN}/`,
  description: 'A hands-on Solar System game for kids aged 6 to 9. Fly with Cosmo, a young astronaut, to all eight planets: every planet is a short mission that is its main science fact. Bonus missions on Moon phases, seasons, comets, the Space Station and more; 11 real constellations; read-aloud everywhere; no ads.',
  image: `https://${DOMAIN}/web/og.jpg`,
  genre: ['Educational', 'Science'],
  about: ['Solar System', 'Astronomy', 'Planets', 'Moon phases'],
  audience: { '@type': 'PeopleAudience', suggestedMinAge: 6, suggestedMaxAge: 9 },
  inLanguage: 'en',
  isAccessibleForFree: true,
  applicationCategory: 'GameApplication',
  operatingSystem: 'Any (web browser)',
  gamePlatform: ['Web browser', 'iPad', 'iPhone'],
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  publisher: { '@type': 'EducationalOrganization', name: 'HaiEduTech', url: 'https://haiedutech.com' },
};
const siteHtml = readFileSync(join(OUT, 'index.html'), 'utf8');
const withLd = siteHtml.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
if (withLd === siteHtml) throw new Error('index.html: could not add the structured data');
writeFileSync(join(OUT, 'index.html'), withLd);
writeFileSync(join(OUT, 'llms.txt'), `# Cosmo's Space Trip

> A free, hands-on Solar System game for children aged 6 to 9, made by HaiEduTech (https://haiedutech.com). Plays in the browser at https://${DOMAIN}/ and as an iPad and iPhone app.

- 8 planet missions: every planet is a short mission that is its main science fact (spin Earth to make day and night, float a rover in Mars's weak gravity), each with a picture quiz, a fact card and a harder Expert version.
- Bonus missions: Moon phases, the seasons (Earth's tilt), the asteroid belt, the life of a star, a comet ride, the Space Station, Europa's ocean, a drone flight on Titan, Pluto and the black hole in the middle of the Milky Way.
- Mission Control quiz show (alone or as a family), Space Camp (a 3-minute daily astronaut routine), the Planet Song and the Moon Song.
- Toys: Mars Base builder, Rocket Workshop, gravity Playground, Night Sky telescope with 11 real constellations, a Moon Diary for real nights.
- Made for young children: no failure (no lives, timers or game over), every line read aloud, facts checked against NASA's pages, no ads, no tracking. Settings for grown-ups sit behind a parental gate.
- Optional on the website: a grown-up can sign in with the child's HaiEduTech account to keep progress online.

Support: https://${DOMAIN}/support.html
Privacy: https://${DOMAIN}/privacy-policy.html
`);

writeFileSync(join(OUT, '404.html'),
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Lost in space</title><meta http-equiv="refresh" content="3; url=/">' +
  '<body style="margin:0;background:#0a0d2c;color:#fff;font:22px/1.5 ui-rounded,-apple-system,Segoe UI,sans-serif;text-align:center;padding-top:30vh">' +
  '<p style="font-size:64px;margin:0">🛸</p><p>This page drifted off into space.</p><p><a style="color:#ffd84d" href="/">Fly back to Cosmo</a></p></body>\n');

// ---------- Service worker: keeps a copy of every game file for offline play ----------
const walk = dir => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const skip = new Set(['CNAME', 'robots.txt', 'sitemap.xml', 'llms.txt', '404.html', 'web/og.jpg']);
const files = walk(OUT).map(p => relative(OUT, p).split(sep).join('/')).filter(p => !skip.has(p)).sort();
// The cache name changes whenever any file changes, so a new upload replaces the old copy.
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(OUT, f)));
const cacheName = `cosmo-${version}-${hash.digest('hex').slice(0, 10)}`;
// Cosmo's recorded voice clips are saved the first time each one plays, not all up front.
// Their cache is named after the voice settings, so re-recording with another voice or model
// makes returning players fetch the new clips instead of keeping the old ones.
let voiceCfg = '';
try { voiceCfg = readFileSync('voice/config.json', 'utf8') + readFileSync('voice/index.json', 'utf8'); } catch (e) { /* no settings file */ }
const voiceCache = 'cosmovoice-' + createHash('sha256').update(voiceCfg).digest('hex').slice(0, 8);
const precache = ['./', ...files.filter(f => f !== 'index.html' && !f.startsWith('voice/clips/'))];

writeFileSync(join(OUT, 'sw.js'), `// Generated by scripts/build-web.mjs. Do not edit by hand.
// Keeps a copy of Cosmo's Space Trip on this device so it plays without the internet.
// It only ever fetches the game's own files from this website; nothing is sent anywhere.
const CACHE = ${JSON.stringify(cacheName)};
const VOICE = ${JSON.stringify(voiceCache)};
const FILES = ${JSON.stringify(precache, null, 0)};

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => (k.startsWith('cosmo-') && k !== CACHE) || (k.startsWith('cosmovoice-') && k !== VOICE)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pages open from the saved copy of the game (any ?query is ignored); everything else is
  // served from the copy first and from the website if it is missing.
  if (req.mode === 'navigate') {
    // An address that isn't saved goes to the website (so 404.html still shows); the saved game
    // is only the fallback when the network is down.
    e.respondWith(caches.match(req, { ignoreSearch: true })
      .then(r => r || fetch(req).catch(() => caches.match('./'))));
    return;
  }
  // Voice clips are named after their sentence; the cache name changes with the voice settings
  // (voice/config.json), so clips recorded with an older voice are dropped.
  if (url.pathname.includes('/voice/clips/')) {
    e.respondWith(caches.open(VOICE).then(c => c.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) e.waitUntil(c.put(req, res.clone()));
      return res;
    }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
`);

console.log(`Built the website in ${OUT}/ (${files.length} files, cache ${cacheName}) for https://${DOMAIN}`);
