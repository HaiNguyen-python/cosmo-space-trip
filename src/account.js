// HaiEduTech account for the WEBSITE only (space.haiedutech.com): optional, set up by a grown-up in
// Settings (behind the parental gate). The iOS app never loads this file (scripts/build-web.mjs drops
// it from the app build), so the app stays fully offline.
//
// With an account, the game's progress (the same data as the save, never the Space Journal drawings)
// is also saved to the student's HaiEduTech account, so it carries on on another device. Without one,
// this file sends nothing.
//
// One account for every HaiEduTech site. haiedutech.com is the sign-in hub:
//   1. The game goes to https://haiedutech.com/sso?return=<this page>&state=<random>.
//   2. The hub signs the student in if needed and comes back with #hai_sso=<one-time code>&hai_state=<random>.
//   3. The game checks the state it saved and swaps the code for its own session.
// A cookie on .haiedutech.com, "hai_signed_in=1" (no token in it), says someone is signed in on a
// HaiEduTech site on this device; only then does the game sign in by itself (once per tab).
(function (SA) {
  if (!SA.web || !SA.web.isWeb) return;

  const DB = {
    url: 'https://ldbrjxtqcnrbdimexrif.supabase.co',
    // Public (anon) key of HaiEduTech's database. Row Level Security lets each account touch only its own row.
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkYnJqeHRxY25yYmRpbWV4cmlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxMDY1MjcsImV4cCI6MjA4OTY4MjUyN30.kdxoULo81AFuXO7d0CcWp_83hmDMmJXlAchOIKSeddI',
  };
  const HUB = 'https://haiedutech.com/sso';
  const KEY = 'cosmo-space-trip-account';
  const SSO_KEY = 'cosmo-space-trip-sso';
  const TRIED_KEY = 'cosmo-space-trip-sso-tried';
  // Set when a grown-up signs out or deletes the online copy: the game then never signs in by itself
  // on this device, until a grown-up chooses "Sign in" again.
  const OFF_KEY = 'cosmo-space-trip-account-off';
  const autoOff = () => { try { return localStorage.getItem(OFF_KEY) === '1'; } catch (e) { return true; } };
  const setAutoOff = on => { try { if (on) localStorage.setItem(OFF_KEY, '1'); else localStorage.removeItem(OFF_KEY); } catch (e) { /* ignore */ } };
  const MARKER = 'hai_signed_in';
  const PUSH_DELAY = 5000;
  const onHaiEduTech = /(^|\.)haiedutech\.com$/i.test(location.hostname);

  // ---------- Session ----------
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const listeners = [];
  const changed = () => listeners.forEach(f => { try { f(); } catch (e) { /* ignore */ } });
  function keep(s) {
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { /* blocked */ }
    // Only ever set the shared marker: signing out of this game does not touch the other HaiEduTech sites.
    if (s && onHaiEduTech) {
      try {
        document.cookie = MARKER + '=1; Domain=.haiedutech.com; Path=/; Secure; SameSite=Lax; Max-Age=' + 60 * 60 * 24 * 400;
      } catch (e) { /* cookies blocked */ }
    }
    changed();
  }
  const fromAuth = (j, old) => ({
    access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in || 3600) * 1000,
    email: (j.user && j.user.email) || (old && old.email) || '', userId: (j.user && j.user.id) || (old && old.userId) || '',
    lastPush: (old && old.lastPush) || 0,
  });
  const hasMarker = () => document.cookie.split(';').some(c => c.trim() === MARKER + '=1');
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    remove(k) { try { sessionStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };

  async function auth(path, body, token) {
    const res = await fetch(DB.url + '/auth/v1/' + path, {
      method: 'POST',
      headers: Object.assign({ apikey: DB.key, 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
      body: JSON.stringify(body || {}),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(j.msg || j.error_description || 'HTTP ' + res.status); e.status = res.status; throw e; }
    return j;
  }

  // A fresh access token. The refresh token works once, so only one refresh runs at a time.
  let refreshing = null;
  async function token() {
    let s = load();
    if (!s) return null;
    if (Date.now() > s.expires - 60000) {
      if (!refreshing) {
        const old = s;
        refreshing = auth('token?grant_type=refresh_token', { refresh_token: old.refresh })
          .then(j => { const next = fromAuth(j, old); keep(next); return next; })
          .catch(e => { if (e.status === 400 || e.status === 401) { keep(null); return null; } throw e; })
          .finally(() => { refreshing = null; });
      }
      s = await refreshing;
      if (!s) return null;
    }
    return s.access;
  }

  async function rest(path, opts) {
    opts = opts || {};
    const tk = await token();
    if (!tk) throw new Error('signed out');
    const res = await fetch(DB.url + '/rest/v1/' + path, {
      method: opts.method || 'GET', keepalive: !!opts.keepalive,
      headers: Object.assign({ apikey: DB.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, opts.headers || {}),
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.status === 204 || res.status === 201 ? null : res.json();
  }

  // ---------- The hub (steps 1 and 3) ----------
  function goToHub(silent, provider) {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    session.set(SSO_KEY, JSON.stringify({ state, silent: !!silent }));
    const q = new URLSearchParams({ return: location.origin + location.pathname, state });
    if (silent) q.set('silent', '1');
    // "Continue with Google": the hub starts Google sign-in straight away (Gmail or any Google account).
    if (provider === 'google') q.set('provider', 'google');
    location.assign(HUB + '?' + q.toString());
  }

  // Finish step 3 when the address carries the hub's answer. Returns an error text, or ''.
  async function finishHub() {
    const p = new URLSearchParams(location.hash.replace(/^#/, ''));
    const code = p.get('hai_sso'), failed = p.get('hai_sso_error');
    if (!code && !failed) return '';
    let saved = null;
    try { saved = JSON.parse(session.get(SSO_KEY) || 'null'); } catch (e) { /* ignore */ }
    session.remove(SSO_KEY);
    history.replaceState(null, '', location.pathname + location.search);
    // Only a code this tab asked for: nobody can sign a child in to someone else's account with a link.
    if (!saved || p.get('hai_state') !== saved.state) return '';
    if (failed) return saved.silent ? '' : 'Signing in did not work. Please try again.';
    try { keep(fromAuth(await auth('verify', { type: 'magiclink', token_hash: code }))); return ''; }
    catch (e) { return 'Signing in did not work. Please try again.'; }
  }

  // ---------- Progress online ----------
  // How far a save has got: stars (as counted for backups) plus finished missions.
  function score(save) {
    if (!save || typeof save !== 'object') return -1;
    const b = SA.web.readBackup(JSON.stringify({ app: 'cosmo-space-trip', v: 1, save }));
    const done = save.done && typeof save.done === 'object' ? Object.keys(save.done).length : 0;
    return (b.ok ? b.stars : 0) * 100 + done;
  }
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(SA.SAVE_KEY) || 'null'); } catch (e) { return null; } };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

  let ready = false;          // the online copy was checked this visit: saving to it is safe
  let pushAfterLoad = false;  // this device is ahead of the online copy
  let timer = null, saving = false, lastError = '';

  async function push(keepalive) {
    const s = load();
    if (!s || !ready) return;
    const state = JSON.parse(JSON.stringify(SA.state, (k, v) => (k === 'pop' ? undefined : v)));
    await rest('space_progress?on_conflict=user_id', {
      method: 'POST', keepalive,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { user_id: s.userId, state, updated_at: new Date().toISOString() },
    });
    const now = load();
    if (now) { now.lastPush = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) { /* ignore */ } }
    lastError = '';
    changed();
  }
  function schedule() {
    if (!load() || !ready || SA.restoring) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      saving = true;
      push(false).catch(() => { lastError = 'Could not save online just now. It will try again.'; changed(); })
        .finally(() => { saving = false; });
    }, PUSH_DELAY);
  }

  // Every save of the game also saves online a few seconds later (and right away when the page closes).
  const plainSave = SA.save;
  SA.save = function () {
    plainSave.apply(this, arguments);
    if (document.visibilityState === 'hidden') {
      // The page may be closing: save online now (keepalive lets the request finish after it closes).
      clearTimeout(timer); timer = null;
      if (load() && ready && !SA.restoring) push(true).catch(() => {});
      return;
    }
    schedule();
  };

  SA.account = {
    onChange(f) { listeners.push(f); },
    signedIn: () => !!load(),
    email: () => (load() || {}).email || '',
    lastSaved: () => (load() || {}).lastPush || 0,
    saving: () => saving || !!timer,
    error: () => lastError,
    signIn(provider) { setAutoOff(false); goToHub(false, provider || ''); },

    // For presence.js ("studying now"): the database address and public key, the account id, a fresh
    // access token and the name on the HaiEduTech profile (the player's own row only).
    db: { url: DB.url, key: DB.key },
    userId: () => (load() || {}).userId || '',
    accessToken: () => token(),
    async profileName() {
      const s = load();
      if (!s) return '';
      try {
        const rows = await rest('profiles?id=eq.' + encodeURIComponent(s.userId) + '&select=full_name');
        return (rows && rows[0] && rows[0].full_name) || '';
      } catch (e) { return ''; }
    },

    // Before the game reads its save: finish a sign-in, and take the online progress if it is further along.
    async beforeLoad() {
      const err = await finishHub();
      if (err) lastError = err;
      if (!load()) {
        // Signed in on another HaiEduTech site on this device but not here: sign in here too (once per tab).
        if (onHaiEduTech && !autoOff() && hasMarker() && !session.get(TRIED_KEY)) {
          session.set(TRIED_KEY, '1');
          goToHub(true);
          return new Promise(() => {});   // the page is leaving
        }
        return;
      }
      try {
        const s = load();
        const rows = await withTimeout(rest('space_progress?user_id=eq.' + encodeURIComponent(s.userId) + '&select=state,updated_at'), 4000);
        const cloud = rows && rows[0] ? rows[0].state : null;
        const local = readLocal();
        if (cloud && score(cloud) > score(local)) localStorage.setItem(SA.SAVE_KEY, JSON.stringify(cloud));
        else pushAfterLoad = score(local) >= 0;
        ready = true;
      } catch (e) {
        // Offline or the server is busy: play on this device; online saving waits for the next visit.
        lastError = load() ? 'Could not reach the online save. Progress is kept on this device.' : '';
      }
    },
    afterLoad() {
      if (pushAfterLoad) { pushAfterLoad = false; push(false).catch(() => { lastError = 'Could not save online just now.'; changed(); }); }
    },

    async signOut() {
      clearTimeout(timer); timer = null;
      try { await push(false); } catch (e) { /* the device keeps its copy anyway */ }
      const s = load();
      if (s) { try { await auth('logout', {}, s.access); } catch (e) { /* offline */ } }
      ready = false;
      setAutoOff(true);
      keep(null);
    },
    // Deletes the online copy and signs out (staying signed in would just save it again).
    // The progress on this device stays.
    async deleteOnline() {
      const s = load();
      if (!s) return;
      clearTimeout(timer); timer = null;
      ready = false;
      await rest('space_progress?user_id=eq.' + encodeURIComponent(s.userId), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      try { await auth('logout', {}, s.access); } catch (e) { /* offline */ }
      setAutoOff(true);
      keep(null);
    },
  };
})(window.SA);
