// Native iOS extras through Capacitor. Every call is a safe no-op in a normal browser.
(function (SA) {
  const cap = window.Capacitor;
  const isNative = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plugin = name => (isNative && cap.Plugins && cap.Plugins[name]) || null;
  const quiet = p => { if (p && p.catch) p.catch(() => {}); };

  // Sound effects that also get a little buzz on iPhone.
  const HAPTICS = {
    pop: 'light', jump: 'light', wrong: 'light', click: 'light', squeak: 'light', boing: 'light',
    collect: 'medium', shutter: 'medium',
    bump: 'heavy', zap: 'heavy', thud: 'medium', munch: 'light',
    cheer: 'success', card: 'success',
  };

  SA.native = {
    isNative,

    // iOS may clear web storage when the device is low on space, so saves are mirrored
    // in native Preferences and restored from there if the web copy is missing.
    // Covers the game save and the Space Journal's drawings (each has its own key).
    async restore() {
      const prefs = plugin('Preferences');
      if (!prefs) return;
      for (const key of [SA.SAVE_KEY, SA.JOURNAL_KEY]) {
        if (!key) continue;
        try {
          // A damaged web copy counts as missing: otherwise the game would start fresh and the
          // next save would overwrite the good backup.
          let has = false;
          try { const v = JSON.parse(localStorage.getItem(key)); has = !!v && typeof v === 'object'; } catch (e) { has = false; }
          if (has) continue;
          const r = await prefs.get({ key });
          if (r && r.value) localStorage.setItem(key, r.value);
        } catch (e) { /* play without the backup */ }
      }
    },

    persist(json, key) {
      const prefs = plugin('Preferences');
      if (prefs) quiet(prefs.set({ key: key || SA.SAVE_KEY, value: json }));
    },

    forget(key) {
      const prefs = plugin('Preferences');
      if (prefs) quiet(prefs.remove({ key }));
    },

    hapticFor(sfx) {
      const kind = HAPTICS[sfx];
      const h = plugin('Haptics');
      if (!kind || !h) return;
      try {
        if (kind === 'success') quiet(h.notification({ type: 'SUCCESS' }));
        else quiet(h.impact({ style: kind.toUpperCase() }));
      } catch (e) { /* ignore */ }
    },

    // Hide the launch screen once the first frame is ready.
    ready() {
      const s = plugin('SplashScreen');
      if (s) quiet(s.hide({ fadeOutDuration: 300 }));
    },
  };
})(window.SA);
