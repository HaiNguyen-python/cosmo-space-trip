// "Studying now" for the WEBSITE only (space.haiedutech.com), for players signed in with a HaiEduTech
// account (see account.js). The iOS app never loads this file (scripts/build-web.mjs leaves it out).
//
// Shows how many HaiEduTech learners are learning right now, on haiedutech.com, coding.haiedutech.com and here,
// through one private Realtime presence channel that only signed-in accounts may join. Each player shares only a
// first name and "space"; nothing is stored. A grown-up can turn "Show me to other learners" off in Settings.
(function (SA) {
  if (!SA.web || !SA.web.isWeb || !SA.account) return;

  const TOPIC = 'studying-now';
  const SUBJECT = 'space';
  const VISIBLE_KEY = 'cosmo-space-trip-studying-visible';
  const REFRESH_MS = 5 * 60 * 1000;
  const VI_SURNAMES = ['nguyễn', 'trần', 'lê', 'phạm', 'hoàng', 'huỳnh', 'phan', 'vũ', 'võ', 'đặng', 'bùi', 'đỗ', 'hồ', 'ngô',
    'dương', 'lý', 'đinh', 'trịnh', 'đoàn', 'lâm', 'mai', 'trương', 'tạ', 'cao', 'lương', 'hà', 'tô', 'châu', 'quách', 'thái', 'tăng',
    'kiều', 'la', 'lưu', 'triệu', 'vương', 'đàm', 'khúc', 'nghiêm'];

  // Same rule as haiedutech.com: "Nguyễn Văn Minh" -> "Minh", "Anna Smith" -> "Anna".
  function firstName(full) {
    const words = String(full || '').normalize('NFC').trim().split(/\s+/).filter(w => /\p{L}/u.test(w));
    if (!words.length) return '';
    const pick = words.length > 1 && VI_SURNAMES.indexOf(words[0].toLowerCase()) >= 0 ? words[words.length - 1] : words[0];
    const clean = pick.replace(/[^\p{L}\p{M}'-]/gu, '').slice(0, 14);
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
  }

  let client = null, channel = null, joined = false, myKey = '', first = '', userId = '', timer = null;
  let starting = null, again = false;
  let learners = [];
  const listeners = [];
  const changed = () => listeners.forEach(f => { try { f(); } catch (e) { /* ignore */ } });

  const showMe = () => { try { return localStorage.getItem(VISIBLE_KEY) !== '0'; } catch (e) { return true; } };

  async function presenceKey(id) {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('studying-now:' + id)));
    return Array.from(bytes.slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
  }

  function syncTracking() {
    if (!channel || !joined) return;
    if (showMe() && document.visibilityState === 'visible') channel.track({ first, subject: SUBJECT });
    else channel.untrack();
  }

  async function stop() {
    clearInterval(timer); timer = null; joined = false;
    if (channel && client) { try { await client.removeChannel(channel); } catch (e) { /* ignore */ } }
    channel = null; learners = []; changed();
  }

  async function doStart() {
    if (!SA.account.signedIn()) { userId = ''; await stop(); return; }
    const id = SA.account.userId();
    if (id === userId && channel) return;
    await stop();
    userId = id;
    const tk = await SA.account.accessToken();
    if (!tk) return;
    first = firstName(await SA.account.profileName()) || firstName(SA.account.email().split('@')[0]);
    myKey = await presenceKey(userId);
    if (!client) {
      const mod = await import('./realtime-client.mjs');
      client = new mod.RealtimeClient(SA.account.db.url.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: SA.account.db.key } });
    }
    client.setAuth(tk);
    channel = client.channel(TOPIC, { config: { private: true, presence: { key: myKey } } });
    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        learners = Object.keys(state).map(key => {
          const m = state[key][0] || {};
          return { key, first: m.first || '', subject: m.subject || 'general', me: key === myKey };
        });
        changed();
      })
      .subscribe(status => { joined = status === 'SUBSCRIBED'; if (joined) syncTracking(); });
    changed();
    // The access token expires after an hour: hand the channel a fresh one regularly.
    timer = setInterval(async () => {
      try { const t = await SA.account.accessToken(); if (t && client) client.setAuth(t); } catch (e) { /* next time */ }
    }, REFRESH_MS);
  }

  function start() {
    if (starting) { again = true; return; }
    starting = doStart().catch(() => {}).then(() => {
      starting = null;
      if (again) { again = false; start(); }
    });
  }

  SA.presence = {
    learners: () => learners,
    onChange(f) { listeners.push(f); },
    showMe,
    setShowMe(on) {
      try { localStorage.setItem(VISIBLE_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
      syncTracking(); changed();
    },
    start() {
      start();
      SA.account.onChange(start);
      document.addEventListener('visibilitychange', syncTracking);
    },
  };

  // The pill on the title screen and the space map (style.css shows it only there).
  const stage = document.getElementById('stage');
  const pill = document.createElement('button');
  pill.id = 'snPill';
  pill.className = 'sn-pill';
  pill.type = 'button';
  pill.hidden = true;
  pill.addEventListener('click', () => { SA.audio.play('pop'); SA.ui.studyingNow(); });
  if (stage) stage.appendChild(pill);
  // Signed-in players always see it, even when nobody else is online yet.
  SA.presence.onChange(() => {
    pill.hidden = !channel;
    if (!channel) return;
    const others = learners.filter(l => !l.me).length;
    const n = learners.length;
    const text = others ? '🔥 ' + n + ' ' + (n === 1 ? 'explorer' : 'explorers') + ' learning now'
      : n ? "🔥 You're learning now" : '🔥 Learn together';
    pill.innerHTML = '<span class="sn-dot" aria-hidden="true"></span>' + text;
    pill.setAttribute('aria-label', others ? n + ' learners are learning on HaiEduTech right now' : text.slice(3));
  });
})(window.SA);
