// Anonymous play counts for the WEBSITE only (space.haiedutech.com), so HaiEduTech can see which missions
// children play and finish (Admin → Space Trip). The iOS app never loads this file
// (scripts/build-web.mjs drops it from the app build), so the app stays fully offline.
//
// What is sent: an event name ('visit', 'play', 'start', 'finish', 'stars') and the name of a mission or
// activity (for example 'earth' or 'quizshow'). Nothing else: no account, no device id, no cookie, nothing
// stored on the device. The server only adds 1 to that day's count (public.space_log).
(function (SA) {
  if (!SA.web || !SA.web.isWeb) return;
  if (!/(^|\.)haiedutech\.com$/i.test(location.hostname)) return;   // previews and local copies send nothing

  const URL_ = 'https://ldbrjxtqcnrbdimexrif.supabase.co/rest/v1/rpc/space_log';
  // Public (anon) key of HaiEduTech's database; it can only call space_log, which adds to a count.
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkYnJqeHRxY25yYmRpbWV4cmlmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxMDY1MjcsImV4cCI6MjA4OTY4MjUyN30.kdxoULo81AFuXO7d0CcWp_83hmDMmJXlAchOIKSeddI';
  const MAX_EVENTS = 80;              // per page visit, so a stuck loop can never flood the server
  // Scenes that are not an activity of their own.
  const SKIP = { title: 1, map: 1, flight: 1 };
  let sent = 0, played = false;

  function send(event, key, n) {
    if (sent >= MAX_EVENTS) return;
    sent++;
    try {
      fetch(URL_, {
        method: 'POST', keepalive: true, credentials: 'omit',
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_event: event, p_key: key || '', p_n: n || 1 }),
      }).catch(() => {});
    } catch (e) { /* offline or blocked: play on */ }
  }

  // The name the game uses for a scene object (SA.earth -> 'earth', SA.quizshow -> 'quizshow').
  function sceneKey(scene) {
    for (const k of Object.keys(SA)) if (k !== 'scene' && SA[k] === scene && /^[a-z][a-zA-Z0-9]*$/.test(k)) return k.toLowerCase().slice(0, 24);
    return '';
  }

  SA.stats = {
    // Called by SA.setScene for every scene that opens.
    scene(scene) {
      const k = sceneKey(scene);
      if (k === 'map' && !played) { played = true; send('play'); }   // pressed Play: really started playing
      if (!k || SKIP[k]) return;
      send('start', k);
    },
    // Called by SA.finishPlanet when a mission is finished, with the stars earned this time.
    finished(id, stars) {
      if (!/^[a-z0-9_-]{1,24}$/.test(id)) return;
      send('finish', id);
      const n = Math.max(0, Math.min(9, Math.floor(+stars) || 0));
      if (n) send('stars', id, n);
    },
  };

  send('visit');
})(window.SA);
