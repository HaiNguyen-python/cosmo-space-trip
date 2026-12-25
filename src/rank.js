// Explorer ranks: everything a child does (stars, cards, critters, Expert badges, 3D discoveries, Star
// Dash words) fills one bar and earns the next rank. Points only ever go up and never run out.
(function (SA) {
  const RANKS = SA.RANKS = [
    { at: 0, name: 'Space Cadet', c: '#8fd3ff', d: '#2f7fd6' }, { at: 60, name: 'Star Scout', c: '#8ff0c0', d: '#1f9d6b' },
    { at: 160, name: 'Rocket Pilot', c: '#ffd76a', d: '#d98a12' }, { at: 320, name: 'Moon Walker', c: '#dfe4ff', d: '#7c86c9' },
    { at: 540, name: 'Planet Ranger', c: '#ffab7a', d: '#d4512a' }, { at: 820, name: 'Star Captain', c: '#ff9fd0', d: '#c93a86' },
    { at: 1150, name: 'Galaxy Commander', c: '#c9a6ff', d: '#6f3fd8' }, { at: 1550, name: 'Cosmic Legend', c: '#fff1a6', d: '#e0711a' },
  ];
  SA.points = function () {
    const s = SA.state;
    return SA.totalStars() * 10 + SA.cardCount() * 10 + SA.critters.count() * 10 + SA.expertCount() * 40 +
      Object.keys(s.spots).length * 5 + Object.keys(s.cosmos.p).length * 5 + Object.keys(s.cosmos.v).length * 5 + (s.cosmos.sorted ? 25 : 0) +
      Math.min(100, Object.keys(s.dash.words).length * 5) + Math.min(100, s.dash.trips * 10);
  };
  SA.rank = function () {
    const p = SA.points();
    let i = 0;
    while (i + 1 < RANKS.length && p >= RANKS[i + 1].at) i++;
    const next = RANKS[i + 1];
    return { i, p, r: RANKS[i], next, k: next ? (p - RANKS[i].at) / (next.at - RANKS[i].at) : 1 };
  };
  // The badge: a glossy shield in the rank's colour with one chevron per rank (a star from the
  // sixth rank on). The eight pictures are made by scripts/cut-icons.py.
  SA.rankBadge = function (i, px) {
    return '<img class="rk" src="art/rank-' + i + '.webp" width="' + px + '" height="' + px + '" alt="" draggable="false">';
  };
  // Tells the child about a new rank, once, when the map is quiet.
  SA.checkRank = function () {
    const s = SA.state, i = SA.rank().i;
    if (typeof s.rankSeen !== 'number') { s.rankSeen = i; return false; }   // first visit since ranks arrived
    if (i <= s.rankSeen) return false;
    s.rankSeen = i;
    SA.save();
    SA.audio.play('levelup');
    SA.celebrate(140);
    SA.ui.banner(RANKS[i].name + '!', 'New explorer rank', 'gold');
    return true;
  };
})(window.SA);
