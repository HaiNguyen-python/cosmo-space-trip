// Web-only extras for the browser version (space.haiedutech.com). In the iOS app every part of
// this is switched off: the app has its own launch screen, storage backup and full screen.
//  - offline play: a service worker keeps a copy of the game (https only, see scripts/build-web.mjs)
//  - full screen on computers, Android and iPad
//  - "install" (add to home screen) for grown-ups, from Settings
//  - a backup file for progress, because browsers may clear a site's storage
// Nothing here talks to a server: the backup is a file saved on and loaded from this device.
(function (SA) {
  const isWeb = !SA.native.isNative && /^https?:$/.test(location.protocol);
  const doc = document, root = doc.documentElement;

  const fsElement = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const canFullscreen = isWeb && !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
    !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) ||
    navigator.standalone === true;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let installEvent = null;
  const listeners = [];
  const changed = () => listeners.forEach(f => { try { f(); } catch (e) { /* ignore */ } });

  SA.web = {
    isWeb,
    isIOS,
    canFullscreen,
    isFullscreen: () => !!fsElement(),
    onChange(f) { listeners.push(f); },

    toggleFullscreen() {
      if (!canFullscreen) return;
      try {
        if (fsElement()) {
          (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
        } else {
          const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
          // Phones play sideways; Android can hold that while in full screen.
          const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) { /* ignore */ } };
          if (p && p.then) p.then(lock).catch(() => {}); else lock();
        }
      } catch (e) { /* the browser said no: keep playing in the window */ }
    },

    // Install: Chrome, Edge and Android offer a prompt; iPhone and iPad use Share, Add to Home Screen.
    installKind() {
      if (!isWeb || standalone()) return null;
      if (installEvent) return 'prompt';
      if (isIOS) return 'ios';
      return null;
    },
    async install() {
      if (!installEvent) return false;
      const ev = installEvent;
      installEvent = null;
      try { ev.prompt(); const r = await ev.userChoice; return !!r && r.outcome === 'accepted'; } catch (e) { return false; }
      finally { changed(); }
    },

    // ---------- Progress backup file ----------
    backupText() {
      const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } };
      SA.save();
      return JSON.stringify({
        app: 'cosmo-space-trip', kind: 'backup', v: 1, made: new Date().toISOString(),
        // If the browser's storage is blocked or full, the save can't be read back: use the live one.
        save: read(SA.SAVE_KEY) || JSON.parse(JSON.stringify(SA.state)), journal: read(SA.JOURNAL_KEY),
      });
    },
    downloadBackup() {
      const blob = new Blob([SA.web.backupText()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      a.href = url;
      a.download = 'cosmo-space-trip-backup-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
      doc.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
    // Checks a backup file's text. Returns { ok, save, journal, stars } or { ok: false, why }.
    readBackup(text) {
      let d = null;
      try { d = JSON.parse(text); } catch (e) { return { ok: false, why: 'This file is not a Cosmo backup.' }; }
      const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
      if (!obj(d) || d.app !== 'cosmo-space-trip' || !obj(d.save)) return { ok: false, why: 'This file is not a Cosmo backup.' };
      if (+d.v > 1) return { ok: false, why: 'This backup comes from a newer version of the game.' };
      const best = obj(d.save.best) ? d.save.best : {};
      let stars = 0;
      for (const id of Object.keys(best)) {
        const b = SA.BODY[id];
        if (obj(best[id]) && b && b.quiz) stars += SA.clamp(Math.floor(+best[id].m) || 0, 0, 3) + SA.clamp(Math.floor(+best[id].q) || 0, 0, b.quiz.length);
      }
      return { ok: true, save: d.save, journal: obj(d.journal) ? d.journal : null, stars, made: typeof d.made === 'string' ? d.made : '' };
    },
    // Puts a checked backup in place and restarts the game, so the normal save repair runs on it.
    restoreBackup(b) {
      const saveJson = JSON.stringify(b.save);
      const put = (k, v) => { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
      let oldSave = null, oldJournal = null;
      try { oldSave = localStorage.getItem(SA.SAVE_KEY); oldJournal = localStorage.getItem(SA.JOURNAL_KEY); } catch (e) { /* ignore */ }
      try {
        localStorage.setItem(SA.SAVE_KEY, saveJson);
        put(SA.JOURNAL_KEY, b.journal ? JSON.stringify(b.journal) : null);
      } catch (e) {
        // Don't leave half a restore behind: put back what was there.
        try { put(SA.SAVE_KEY, oldSave); put(SA.JOURNAL_KEY, oldJournal); } catch (e2) { /* ignore */ }
        return false;
      }
      SA.restoring = true;   // stops the page-hide save from writing the old progress back
      location.reload();
      return true;
    },
  };

  if (!isWeb) return;
  root.classList.add('web');

  // Full screen button on the title screen (computers, Android, iPad). The F key works too.
  const btn = doc.getElementById('btnFull');
  const sync = () => {
    if (!btn) return;
    btn.hidden = !canFullscreen;
    const on = !!fsElement();
    btn.textContent = on ? '🗗' : '⛶';
    btn.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    btn.title = on ? 'Leave full screen (F)' : 'Full screen (F)';
  };
  if (btn) btn.addEventListener('click', () => { SA.audio.play('click'); SA.web.toggleFullscreen(); });
  doc.addEventListener('fullscreenchange', () => { sync(); changed(); });
  doc.addEventListener('webkitfullscreenchange', () => { sync(); changed(); });
  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyF' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) SA.web.toggleFullscreen();
  });
  sync();

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; changed(); });
  window.addEventListener('appinstalled', () => { installEvent = null; changed(); });

  // A long press or right click on the game should not open the browser's menu, and a pinch
  // should not zoom the page in Safari (children's hands land everywhere).
  doc.getElementById('stage').addEventListener('contextmenu', e => e.preventDefault());
  doc.addEventListener('gesturestart', e => e.preventDefault());

  // Ask the browser to keep this site's storage (the progress) when space runs low. Browsers
  // decide by themselves; asking again later, after some play, makes a yes more likely.
  const keep = () => { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ } };
  keep();
  doc.addEventListener('pointerdown', function once() { doc.removeEventListener('pointerdown', once, true); setTimeout(keep, 2000); }, true);

  // Offline copy of the game. Only on the published https site (the service worker file is
  // written by the build script), or on a local test server with ?sw=1.
  const swOk = 'serviceWorker' in navigator && window.isSecureContext &&
    (location.protocol === 'https:' || /[?&]sw=1/.test(location.search));
  if (swOk) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* play online only */ });
    });
  }
})(window.SA);
