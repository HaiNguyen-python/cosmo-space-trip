// Universe Trip: zoom out from Earth, one step at a time, all the way to the whole Universe, and
// see where everything lives: Earth in the Solar System, the Solar System among the stars, the
// stars in the Milky Way, the Milky Way among its neighbour galaxies, those in the great flock
// called Laniakea, and all of it in the Universe. Each step shows where the step before is
// ("You are here"), has glowing pins with one fact each, and a line about how long light needs.
// When all seven steps have been seen, a sorting game (smallest to biggest) and a short quiz open.
// A toy: nothing can be lost, and every pin found stays found.
(function (SA) {
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2;
  const R = 9;   // each step out makes the picture before this many times smaller

  // The little Solar System picture: planet, orbit size, angle, drawn size (sizes are not to scale).
  const TILT = 0.58;
  const ORB = [['mercury', 0.15, 2.2, 0.019], ['venus', 0.215, 4.3, 0.027], ['earth', 0.29, 0.55, 0.029], ['mars', 0.37, 3.3, 0.022],
    ['jupiter', 0.53, 5.4, 0.06], ['saturn', 0.68, 1.5, 0.031], ['uranus', 0.82, 3.9, 0.037], ['neptune', 0.95, 0.1, 0.036]];
  const at = p => [Math.cos(p[2]) * p[1], Math.sin(p[2]) * p[1] * TILT];
  const EARTH_AT = at(ORB[2]), NEP_AT = at(ORB[7]);
  const MOON_AT = [0.74, -0.2], ISS_AT = [-0.42, 0.33];
  const SUN_AT = [0.37, 0.19];     // our Sun in the Milky Way picture
  const MW_AT = [-0.4, 0.24];      // the Milky Way among its neighbours
  const LG_AT = [0.43, 0.3];       // the Local Group in Laniakea
  const VIRGO_AT = [0.08, -0.04], HUB_AT = [-0.42, -0.16];

  // name, what it is, what Cosmo says on arriving, the light line, where the step before sits
  // (in this picture's own size), and the pins: [name, x, y, what Cosmo says]. Pin 0 is "you are here".
  const LEVELS = SA.COSMOS = [
    { id: 'earth', name: 'Earth', kind: 'Our home planet',
      say: 'This is Earth, our home! 🌍 Let\'s zoom out and see where it lives.',
      light: 'Light flies from Earth to the Moon in just over 1 second.',
      pins: [['You are here', -0.1, -0.12, 'You are here! About 8 billion people live on Earth. It is the only place we know that has life. 🌱'],
        ['The Moon', MOON_AT[0], MOON_AT[1], 'The Moon is Earth\'s closest neighbour. A rocket needs about 3 days to fly there! 🚀'],
        ['Space Station', ISS_AT[0], ISS_AT[1], 'The Space Station flies around Earth once every 90 minutes. Astronauts live and work up there!']] },
    { id: 'solar', name: 'Solar System', kind: 'The Sun and its 8 planets', home: EARTH_AT,
      say: 'Earth is one of eight planets going around the Sun. Together they are the Solar System! ☀️',
      light: 'Sunlight needs about 4 hours to reach Neptune.',
      pins: [['Earth', EARTH_AT[0], EARTH_AT[1], 'There is Earth, the third planet from the Sun. From here it is only a tiny blue dot! 🔵'],
        ['The Sun', 0, 0, 'The Sun is a star! It is so big that about one million Earths could fit inside. ☀️'],
        ['Neptune', NEP_AT[0], NEP_AT[1], 'Neptune is the farthest planet. Out here the Sun looks like a very bright star!']] },
    { id: 'stars', name: 'Star Neighbours', kind: 'The stars near our Sun', home: [0, 0],
      say: 'Now our Sun is just one little star! All these stars are suns too, and they are very, very far away. ✨',
      light: 'Light from the nearest stars travels for more than 4 years.',
      pins: [['Our Sun', 0, 0, 'That little star is our Sun, with all eight planets around it. They are too small to see from here!'],
        ['Alpha Centauri', -0.34, 0.46, 'These are the nearest stars to our Sun. Their light takes more than 4 years to reach us. That far is called 4 light-years!'],
        ['Sirius', -0.52, -0.22, 'Sirius is the brightest star in our night sky. It is bigger and hotter than our Sun! ⭐'],
        ['TRAPPIST-1', 0.58, -0.4, 'This small red star has seven planets of its own! Scientists have found thousands of planets around other stars.']] },
    { id: 'milky', name: 'Milky Way', kind: 'Our galaxy', home: SUN_AT,
      say: 'Wow! All those stars belong to one giant swirl. It is our galaxy, the Milky Way! 🌌',
      light: 'Light needs about 100,000 years to cross our galaxy.',
      pins: [['Our Sun', SUN_AT[0], SUN_AT[1], 'You are here! Our Sun lives in one of the galaxy\'s arms, about halfway from the middle.'],
        ['The middle', 0, 0, 'In the very middle hides a giant black hole. All the stars slowly travel around it!'],
        ['So many stars', -0.46, -0.13, 'The Milky Way has more than 100 billion stars. That is more than anyone could ever count! ✨']] },
    { id: 'group', name: 'Local Group', kind: 'Our galaxy\'s neighbours', home: MW_AT,
      say: 'Our galaxy has neighbours! This family of galaxies is called the Local Group.',
      light: 'Light from Andromeda travels for about 2.5 million years.',
      pins: [['Milky Way', MW_AT[0], MW_AT[1], 'That little swirl is our whole galaxy, with our Sun and all its stars inside!'],
        ['Andromeda', 0.42, -0.24, 'Andromeda is the nearest big galaxy. On a very dark night you can see it with your own eyes! 👀'],
        ['Small galaxies', 0.3, 0.6, 'Small galaxies travel with the big ones. The Local Group has more than 50 galaxies in all!']] },
    { id: 'laniakea', name: 'Laniakea', kind: 'A giant flock of galaxies', home: LG_AT,
      say: 'Look! Every little dot here is a whole galaxy. This giant flock of galaxies is called Laniakea.',
      light: 'Light needs about 500 million years to cross Laniakea.',
      pins: [['Local Group', LG_AT[0], LG_AT[1], 'Our family of galaxies is only one tiny clump in here!'],
        ['Virgo Cluster', VIRGO_AT[0], VIRGO_AT[1], 'This crowd is the Virgo Cluster. More than 1,000 galaxies live close together here!'],
        ['Laniakea', HUB_AT[0], HUB_AT[1], 'Laniakea is a word from Hawaii. It means something like "huge heaven". About 100,000 galaxies belong to it!']] },
    { id: 'universe', name: 'The Universe', kind: 'Everything there is', home: [0, 0],
      say: 'This is the Universe: everything there is! All the galaxies, all the stars, and us. 🌠',
      light: 'The oldest light we see has travelled for almost 14 billion years.',
      pins: [['Laniakea', 0, 0, 'We are in the middle of the part we can see. Space goes on beyond it, but that light has not reached us yet!'],
        ['Cosmic web', -0.5, 0.44, 'Galaxies line up in long threads, like a giant spider web. Between the threads are huge empty spaces! 🕸️'],
        ['The Big Bang', 0.5, -0.5, 'The Universe began about 13.8 billion years ago, very tiny and very hot. That start is called the Big Bang. The Universe is still growing today!']] },
  ];
  const N = LEVELS.length, PIN_R = 21;
  SA.COSMOS_PINS = LEVELS.reduce((n, l) => n + l.pins.length, 0);
  const SORT = [0, 1, 3, 4, 6];   // the sorting game uses five of the steps
  const QUIZ = [
    { q: 'Which one is the biggest?', options: [['🌠', 'The Universe'], ['🌌', 'A galaxy'], ['☀️', 'The Solar System']], answer: 0,
      explain: 'Yes! The Universe is everything. Galaxies, stars and planets are all inside it.' },
    { q: 'What is our Sun?', options: [['⭐', 'A star'], ['🪐', 'A planet'], ['🌙', 'A moon']], answer: 0,
      explain: 'Right! The Sun is a star, one of more than 100 billion stars in the Milky Way.' },
    { q: 'What is the Milky Way?', options: [['🌌', 'Our galaxy'], ['☄️', 'A comet'], ['🌍', 'A planet']], answer: 0,
      explain: 'Yes! The Milky Way is our galaxy: a giant swirl of stars. Our Sun is one of them.' },
  ];
  const ICON = {
    out: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="13.5" cy="13.5" r="9" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M20.300 20.300L28 28M9.500 13.500h8" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/></svg>',
    in: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="13.5" cy="13.5" r="9" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M20.300 20.300L28 28M9.500 13.500h8M13.500 9.500v8" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/></svg>',
    game: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="6.5" cy="21" r="3.5" fill="currentColor"/><circle cx="15" cy="18.500" r="6" fill="currentColor"/><circle cx="25" cy="14" r="5" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
  };

  // ---------- Pictures ----------
  // Baked once: the star neighbourhood, the flock of galaxies and the cosmic web.
  const baked = {};
  function bake(name, px, paint) {
    if (baked[name]) return baked[name];
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.translate(px / 2, px / 2);
    paint(g, px / 2);
    return (baked[name] = c);
  }
  function dot(g, x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, SA.rgba(col, a)); gr.addColorStop(0.35, SA.rgba(col, a * 0.45)); gr.addColorStop(1, SA.rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function starsPic() {
    return bake('stars', 760, (g, u) => {
      const rnd = SA.seeded(412), cols = ['#ffffff', '#cfe0ff', '#ffe9c4', '#ffc9a6', '#ffb08a'];
      for (let i = 0; i < 420; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.99, s = rnd();
        g.fillStyle = SA.rgba(cols[Math.floor(rnd() * 5)], 0.25 + s * 0.5);
        g.beginPath(); g.arc(Math.cos(a) * d * u, Math.sin(a) * d * u, 0.5 + s * 1.3, 0, TAU); g.fill();
      }
      dot(g, 0, 0, u, '#4f5bd6', 0.22);
      for (let i = 0; i < 64; i++) {
        const a = rnd() * TAU, d = 0.14 + Math.sqrt(rnd()) * 0.82, x = Math.cos(a) * d * u, y = Math.sin(a) * d * u, col = cols[Math.floor(rnd() * 5)], s = 2.4 + rnd() * 4.2;
        dot(g, x, y, s * 5.5, col, 0.6);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, s * 0.6, 0, TAU); g.fill();
      }
    });
  }
  // A flock of galaxies: clumps joined by streams that all lean towards one busy middle.
  function flockPic() {
    return bake('flock', 760, (g, u) => {
      const rnd = SA.seeded(77), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
      const hub = [HUB_AT[0] * u, HUB_AT[1] * u];
      const clumps = [[VIRGO_AT[0], VIRGO_AT[1], 0.11, 150], [LG_AT[0], LG_AT[1], 0.05, 26], [HUB_AT[0], HUB_AT[1], 0.15, 190]];
      for (let i = 0; i < 26; i++) { const a = rnd() * TAU, d = 0.2 + Math.sqrt(rnd()) * 0.72; clumps.push([Math.cos(a) * d, Math.sin(a) * d * 0.86, 0.03 + rnd() * 0.06, 14 + Math.floor(rnd() * 50)]); }
      // Soft glow of the whole flock, then the streams.
      dot(g, hub[0] * 0.4, hub[1] * 0.4, u * 0.98, '#6f5bd6', 0.3);
      g.lineCap = 'round';
      for (const c of clumps) {
        const x0 = c[0] * u, y0 = c[1] * u, mx = (x0 + hub[0]) / 2 + (rnd() - 0.5) * u * 0.3, my = (y0 + hub[1]) / 2 + (rnd() - 0.5) * u * 0.3;
        for (let k = 0; k < 3; k++) {
          g.strokeStyle = 'rgba(150,170,255,' + (0.05 + rnd() * 0.06) + ')'; g.lineWidth = 1 + rnd() * 3;
          g.beginPath(); g.moveTo(x0 + gauss() * 12, y0 + gauss() * 12); g.quadraticCurveTo(mx + gauss() * 18, my + gauss() * 18, hub[0] + gauss() * 20, hub[1] + gauss() * 20); g.stroke();
        }
        // galaxies sprinkled along the stream
        for (let k = 0; k < 16; k++) {
          const f = rnd(), q = 1 - f, x = q * q * x0 + 2 * q * f * mx + f * f * hub[0] + gauss() * 9, y = q * q * y0 + 2 * q * f * my + f * f * hub[1] + gauss() * 9;
          g.fillStyle = 'rgba(215,225,255,' + (0.3 + rnd() * 0.4) + ')'; g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.2, 0, TAU); g.fill();
        }
      }
      const cols = ['#ffffff', '#ffe6c2', '#cfdcff', '#ffd0e6'];
      for (const c of clumps) {
        dot(g, c[0] * u, c[1] * u, c[2] * u * 2.6, '#9db4ff', 0.22);
        for (let k = 0; k < c[3]; k++) {
          const x = (c[0] + gauss() * c[2]) * u, y = (c[1] + gauss() * c[2]) * u, s = 0.8 + rnd() * 1.9;
          g.fillStyle = SA.rgba(cols[Math.floor(rnd() * 4)], 0.55 + rnd() * 0.45);
          g.beginPath(); g.ellipse(x, y, s * 1.5, s * (0.5 + rnd() * 0.5), rnd() * TAU, 0, TAU); g.fill();
        }
      }
    });
  }
  // The cosmic web: knots joined by threads of galaxies, with empty spaces between, inside a ball.
  function webPic() {
    return bake('web', 820, (g, u) => {
      const rnd = SA.seeded(2026), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
      g.save();
      g.beginPath(); g.arc(0, 0, u * 0.97, 0, TAU); g.clip();
      const bg = g.createRadialGradient(0, 0, 0, 0, 0, u);
      bg.addColorStop(0, 'rgba(60,44,140,0.75)'); bg.addColorStop(0.7, 'rgba(34,22,96,0.7)'); bg.addColorStop(1, 'rgba(16,10,52,0.6)');
      g.fillStyle = bg; g.fillRect(-u, -u, u * 2, u * 2);
      const knots = [];
      for (let i = 0; i < 150; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 1.02; knots.push([Math.cos(a) * d * u, Math.sin(a) * d * u, 0.4 + rnd()]); }
      g.lineCap = 'round';
      const links = [];
      knots.forEach((k, i) => {
        const near = knots.map((o, j) => [Math.hypot(o[0] - k[0], o[1] - k[1]), j]).filter(d => d[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
        for (const [d, j] of near) if (j > i || !near.some(n => n[1] === i)) if (d < u * 0.3) links.push([k, knots[j], d]);
      });
      for (const [a, b, d] of links) {
        const mx = (a[0] + b[0]) / 2 + gauss() * d * 0.22, my = (a[1] + b[1]) / 2 + gauss() * d * 0.22;
        g.strokeStyle = 'rgba(190,150,255,0.16)'; g.lineWidth = 7; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.stroke();
        g.strokeStyle = 'rgba(210,225,255,0.3)'; g.lineWidth = 1.6; g.stroke();
        for (let k = 0; k < d / 5; k++) {
          const f = rnd(), q = 1 - f;
          g.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.5) + ')';
          g.beginPath(); g.arc(q * q * a[0] + 2 * q * f * mx + f * f * b[0] + gauss() * 4, q * q * a[1] + 2 * q * f * my + f * f * b[1] + gauss() * 4, 0.5 + rnd() * 0.9, 0, TAU); g.fill();
        }
      }
      for (const k of knots) {
        dot(g, k[0], k[1], 9 + k[2] * 13, rnd() < 0.3 ? '#ffd9a0' : '#cfd8ff', 0.75);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(k[0], k[1], 0.8 + k[2] * 1.3, 0, TAU); g.fill();
      }
      g.restore();
      // The edge of what we can see: a warm glowing rim (the oldest light).
      const rim = g.createRadialGradient(0, 0, u * 0.86, 0, 0, u);
      rim.addColorStop(0, 'rgba(255,170,90,0)'); rim.addColorStop(0.72, 'rgba(255,176,96,0.5)'); rim.addColorStop(0.9, 'rgba(255,222,160,0.85)'); rim.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = rim; g.beginPath(); g.arc(0, 0, u, 0, TAU); g.fill();
    });
  }
  function blob(ctx, x, y, r, col, a) { const o = ctx.globalAlpha; dot(ctx, x, y, r, col, a); ctx.globalAlpha = o; }
  function starAt(ctx, x, y, r, col, t, ph) {
    const tw = 0.8 + 0.2 * Math.sin(t * 2.4 + ph);
    blob(ctx, x, y, r * 4.2 * tw, col, 0.55);
    ctx.fillStyle = '#fff'; SA.starPath(ctx, x, y, r * 1.9 * tw, 0.2, 4, 0); ctx.fill();
    SA.circle(ctx, x, y, r * 0.62); ctx.fill();
  }
  const DRAW = [
    // 0 Earth, with the Moon's path, the Moon and the Space Station
    (ctx, x, y, u, t, lite) => {
      if (!lite) {
        ctx.strokeStyle = 'rgba(175,195,255,0.32)'; ctx.lineWidth = Math.max(1, u * 0.006); ctx.setLineDash([u * 0.03, u * 0.035]);
        SA.ellipse(ctx, x, y, u * 0.78, u * 0.3, -0.26); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(175,195,255,0.2)'; SA.ellipse(ctx, x, y, u * 0.54, u * 0.5, 0.5); ctx.stroke();
      }
      blob(ctx, x, y, u * 0.62, '#4aa3ff', 0.3);
      SA.drawBody(ctx, 'earth', x, y, u * 0.4, { t, lon: 1.2 + t * 0.1, pitch: 0.25 });
      if (lite) return;
      SA.drawBody(ctx, 'moon', x + MOON_AT[0] * u, y + MOON_AT[1] * u, u * 0.085, { t });
      SA.drawStation(ctx, x + ISS_AT[0] * u, y + ISS_AT[1] * u, u * 0.055, { t, ang: -0.5 });
    },
    // 1 The Solar System
    (ctx, x, y, u, t, lite) => {
      ctx.lineWidth = Math.max(1, u * 0.004);
      ORB.forEach((p, i) => { ctx.strokeStyle = i === 2 ? 'rgba(120,200,255,0.5)' : 'rgba(170,185,255,0.26)'; SA.ellipse(ctx, x, y, u * p[1], u * p[1] * TILT); ctx.stroke(); });
      if (!SA.drawSunGL(ctx, x, y, u * 0.07, t, 2.1)) { blob(ctx, x, y, u * 0.2, '#ffb347', 0.8); ctx.fillStyle = '#ffe58a'; SA.circle(ctx, x, y, u * 0.07); ctx.fill(); }
      for (const p of ORB) {
        const q = at(p), pr = u * p[3] * (lite ? 2 : 1);
        if (pr > 3.2) SA.drawBody(ctx, p[0], x + q[0] * u, y + q[1] * u, pr, { t: 1 });
        else { ctx.fillStyle = SA.BODY[p[0]].color; SA.circle(ctx, x + q[0] * u, y + q[1] * u, Math.max(1.3, pr)); ctx.fill(); }
      }
    },
    // 2 The stars near the Sun
    (ctx, x, y, u, t, lite) => {
      ctx.drawImage(starsPic(), x - u, y - u, u * 2, u * 2);
      if (lite) return;
      const P = LEVELS[2].pins;
      starAt(ctx, x, y, u * 0.02, '#ffd76a', t, 0);
      starAt(ctx, x + P[1][1] * u, y + P[1][2] * u, u * 0.019, '#ffe2a8', t, 1);
      starAt(ctx, x + (P[1][1] + 0.04) * u, y + (P[1][2] - 0.025) * u, u * 0.014, '#ffc48a', t, 2);
      starAt(ctx, x + P[2][1] * u, y + P[2][2] * u, u * 0.032, '#bcd6ff', t, 3);
      starAt(ctx, x + P[3][1] * u, y + P[3][2] * u, u * 0.014, '#ff9a7a', t, 4);
      ctx.strokeStyle = 'rgba(255,170,140,0.45)'; ctx.lineWidth = Math.max(1, u * 0.003);
      for (let i = 1; i <= 3; i++) { SA.ellipse(ctx, x + P[3][1] * u, y + P[3][2] * u, u * 0.022 * i, u * 0.011 * i); ctx.stroke(); }
    },
    // 3 The Milky Way
    (ctx, x, y, u, t) => { blob(ctx, x, y, u * 1.05, '#7c6bff', 0.22); SA.drawGalaxy(ctx, x, y, u * 0.98, { t, tilt: 0.6, rot: -0.35 }); },
    // 4 The Local Group
    (ctx, x, y, u, t, lite) => {
      const rnd = SA.seeded(9);
      for (let i = 0; i < 26; i++) {
        const a = rnd() * TAU, d = 0.12 + rnd() * 0.82, s = 0.008 + rnd() * 0.012, px = x + Math.cos(a) * d * u, py = y + Math.sin(a) * d * u * 0.8;
        blob(ctx, px, py, u * s * 2.4, rnd() < 0.5 ? '#cfd8ff' : '#ffe2c0', 0.8);
      }
      // The two Magellanic Clouds, close to the Milky Way.
      blob(ctx, x + (MW_AT[0] + 0.13) * u, y + (MW_AT[1] + 0.17) * u, u * 0.075, '#dfe6ff', 0.75);
      blob(ctx, x + (MW_AT[0] + 0.22) * u, y + (MW_AT[1] + 0.2) * u, u * 0.05, '#dfe6ff', 0.7);
      blob(ctx, x + 0.3 * u, y + 0.6 * u, u * 0.07, '#e8dcff', 0.75);
      SA.drawGalaxy(ctx, x + MW_AT[0] * u, y + MW_AT[1] * u, u * 0.21, { t, tilt: 0.6, rot: -0.35 });
      SA.drawGalaxy(ctx, x + 0.42 * u, y - 0.24 * u, u * 0.3, { t, tilt: 0.42, rot: 0.75 });
      SA.drawGalaxy(ctx, x + 0.66 * u, y + 0.2 * u, u * 0.11, { t, tilt: 0.8, rot: 2.1 });
    },
    // 5 Laniakea
    (ctx, x, y, u) => { ctx.drawImage(flockPic(), x - u, y - u, u * 2, u * 2); },
    // 6 The Universe we can see
    (ctx, x, y, u) => { ctx.drawImage(webPic(), x - u, y - u, u * 2, u * 2); },
  ];

  class CosmosScene {
    constructor() { this.stars = new SA.Starfield(220, 512); this.fx = new SA.Particles(); this.t = 0; this.z = 0; this.zTo = 0; }

    enter() {
      SA.ui.setScene('toy');
      SA.audio.music('galaxy');
      $('btnToyBack').textContent = '🗺️ Map';
      const pick = $('toyPick');
      pick.innerHTML = '<button class="round-btn toy-btn cz-in" aria-label="Zoom in">' + ICON.in + '</button><button class="round-btn toy-btn cz-out" aria-label="Zoom out">' + ICON.out + '</button>' +
        '<span class="sep"></span><button class="round-btn toy-btn cz-game" aria-label="Size game: smallest to biggest">' + ICON.game + '</button>';
      pick.querySelector('.cz-in').onclick = () => this.step(-1);
      pick.querySelector('.cz-out').onclick = () => this.step(1);
      pick.querySelector('.cz-game').onclick = () => { if (this.game) this.endGame(); else this.startGame(); };
      this.t = 0; this.z = 0; this.zTo = 0; this.at = -1; this.sel = -1; this.game = null; this.acc = 0; this.cool = 0; this.nudge = 0;
      this.sync();
      this.wheel = e => {
        if (SA.scene !== this || this.game || SA.ui.panelOpen()) return;
        this.acc += e.deltaY;
        if (Math.abs(this.acc) > 60 && this.cool <= 0) { this.step(this.acc > 0 ? 1 : -1); this.acc = 0; this.cool = 0.45; }
      };
      this.keys = e => {
        if (SA.scene !== this || this.game || SA.ui.panelOpen()) return;
        if (e.key === 'ArrowUp' || e.key === '-' ) this.step(1); else if (e.key === 'ArrowDown' || e.key === '+' || e.key === '=') this.step(-1);
      };
      window.addEventListener('wheel', this.wheel, { passive: true });
      window.addEventListener('keydown', this.keys);
    }
    exit() { window.removeEventListener('wheel', this.wheel); window.removeEventListener('keydown', this.keys); SA.ui.hideTalk(); this.game = null; }
    back() { SA.go(SA.map, {}); }
    resize() {}

    seen() { return Object.keys(SA.state.cosmos.v).length; }
    found(i) { return LEVELS[i].pins.filter((p, j) => SA.state.cosmos.p[i + '-' + j]).length; }
    sync() {
      SA.ui.setInfo('📍 ' + Object.keys(SA.state.cosmos.p).length + ' / ' + SA.COSMOS_PINS);
      const pick = $('toyPick'), g = pick.querySelector('.cz-game');
      if (!g) return;
      const open = this.seen() >= N;
      g.hidden = !open; pick.querySelector('.sep').hidden = !open;
      g.classList.toggle('on', !!this.game);
      g.classList.toggle('has-new', open && !SA.state.cosmos.sorted && !this.game);
      pick.querySelector('.cz-in').disabled = !!this.game || this.zTo <= 0;
      pick.querySelector('.cz-out').disabled = !!this.game || this.zTo >= N - 1;
    }
    step(d) {
      if (this.game || SA.ui.panelOpen() || SA.transitioning) return;
      const to = SA.clamp(Math.round(this.zTo) + d, 0, N - 1);
      if (to === this.zTo) return;
      this.goTo(to);
    }
    goTo(i) {
      this.zTo = i; this.sel = -1; this.nudge = 0;
      SA.audio.play(i > this.z ? 'warpup' : 'whoosh');
      SA.ui.hideTalk();
      this.sync();
    }
    arrive(i) {
      const s = SA.state.cosmos, first = !s.v[i], L = LEVELS[i];
      this.at = i;
      if (first) { s.v[i] = 1; SA.save(); SA.audio.play('found'); }
      const all = this.seen() >= N;
      if (first && all) {
        SA.celebrate(120);
        SA.audio.play('cheer');
        SA.ui.hint(L.say + ' You zoomed all the way out! Now try the size game. 🎉', 0);
      } else SA.ui.hint(i === 0 && !first ? 'Earth, our home planet! Everyone you know lives here. 🌍' : L.say, 0);
      this.sync();
    }

    // Where the pictures sit, and how big one picture is (its radius).
    geo() {
      const W = SA.W, H = SA.H, small = H < 700;
      return { x: W * 0.45, y: H * (small ? 0.47 : 0.52), u: H * (small ? 0.32 : Math.min(0.395, 0.26 + (W / H - 1.33) * 0.3)) };
    }
    // Centre and size of the picture of step i at the zoom we are at now; a is how solid it is.
    frames() {
      const g = this.geo(), b = Math.min(N - 1, Math.floor(this.z)), f = this.z - b, out = [];
      if (b + 1 < N && f > 0.001) {
        const h = LEVELS[b + 1].home, s1 = Math.pow(R, 1 - f), e = SA.easeInOut(f), k = g.u * s1 * (1 - e);
        const c1 = { i: b + 1, x: g.x - h[0] * k, y: g.y - h[1] * k, u: g.u * s1, a: SA.clamp((f - 0.12) / 0.5, 0, 1) };
        if (s1 < 6.5) out.push(c1);
        out.push({ i: b, x: c1.x + h[0] * c1.u, y: c1.y + h[1] * c1.u, u: g.u * Math.pow(R, -f), a: SA.clamp((0.97 - f) / 0.3, 0, 1) });
      } else out.push({ i: b, x: g.x, y: g.y, u: g.u, a: 1 });
      return out;
    }
    pins() {
      const g = this.geo(), i = this.at;
      if (i < 0 || Math.abs(this.z - i) > 0.02) return [];
      return LEVELS[i].pins.map((p, j) => ({ j, x: g.x + p[1] * g.u, y: g.y + p[2] * g.u }));
    }
    // The steps, from Earth at the bottom to the Universe at the top.
    ladder() {
      const k = SA.H / 720, x = SA.W - 66 * k, y0 = SA.H * 0.9, y1 = SA.H * 0.215;
      return LEVELS.map((L, i) => ({ i, x, y: y0 + (y1 - y0) * (i / (N - 1)), r: 25 * k }));
    }

    onDown(x, y) {
      if (this.game) { this.gameTap(x, y); return; }
      for (const s of this.ladder()) if (Math.hypot(x - s.x, y - s.y) < s.r * 1.3 || (Math.abs(y - s.y) < s.r * 1.1 && x > s.x - 230 * (SA.H / 720) && x < s.x + s.r * 1.3)) {
        if (s.i !== this.zTo) this.goTo(s.i); else if (this.at === s.i) this.arrive(s.i);
        return;
      }
      const near = this.pins().map(p => ({ p, d: Math.hypot(x - p.x, y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < (PIN_R + 22) * (SA.H / 720)) this.tapPin(near.p);
    }

    tapPin(p) {
      const i = this.at, pin = LEVELS[i].pins[p.j], key = i + '-' + p.j, s = SA.state.cosmos, isNew = !s.p[key];
      this.sel = p.j; this.nudge = -6;
      SA.audio.play(isNew ? 'found' : 'pop');
      this.fx.spawn('sparkle', p.x, p.y, isNew ? 18 : 8, { color: '#ffe066' });
      SA.ui.hint(pin[3], 0);
      if (!isNew) return;
      s.p[key] = 1;
      SA.save();
      this.sync(); SA.ui.bumpInfo();
      this.fx.text(p.x, p.y - 56, '+1', '#ffe066');
      if (Object.keys(s.p).length === SA.COSMOS_PINS) { SA.audio.play('cheer'); SA.celebrate(160); }
      else if (this.found(i) === LEVELS[i].pins.length) SA.celebrate(50);
    }

    // ---------- Size game: tap the pictures from the smallest to the biggest ----------
    startGame() {
      if (this.seen() < N || SA.ui.panelOpen()) return;
      SA.audio.play('pop');
      const order = SORT.slice().sort(() => Math.random() - 0.5);
      if (order.every((v, i) => v === SORT[i])) order.reverse();
      this.game = { cards: order.map((lv, k) => ({ lv, k, slot: -1, m: 0, shake: 0 })), next: 0, done: 0, t: 0 };
      SA.ui.hint('Which one is the smallest? Tap the pictures from the smallest to the biggest! 👆', 0);
      this.sync();
    }
    endGame() { this.game = null; SA.ui.hideTalk(); this.sync(); if (this.at >= 0) SA.ui.hint(LEVELS[this.at].name + '! Tap the glowing pins to explore. 📍', 5); }
    gameGeo() {
      const W = SA.W, H = SA.H, k = H / 720, n = SORT.length, small = H < 700, w = Math.min((small ? 128 : 178) * k, (W - 80 * k) / n - 14 * k), gap = 14 * k, x0 = W / 2 - (n * w + (n - 1) * gap) / 2 + w / 2;
      return { w, h: w * 1.12, xs: SORT.map((v, i) => x0 + i * (w + gap)), yTop: H * (small ? 0.31 : 0.36), ySlot: H * (small ? 0.31 : 0.36) + w * 1.12 + (small ? 12 : 22) * k };
    }
    gameTap(x, y) {
      const G = this.game, q = this.gameGeo();
      if (G.done) { if (G.done > 1.2) this.finishGame(); return; }
      const c = G.cards.find(c => c.slot < 0 && Math.abs(x - q.xs[c.k]) < q.w / 2 && Math.abs(y - q.yTop) < q.h / 2);
      if (!c) return;
      if (c.lv === SORT[G.next]) {
        c.slot = G.next; G.next++;
        SA.audio.play('ding');
        this.fx.spawn('sparkle', q.xs[c.k], q.yTop, 16, { color: '#ffe066' });
        if (G.next === SORT.length) {
          G.done = 0.01;
          SA.audio.play('cheer'); SA.celebrate(140);
          SA.ui.hint('You did it! Earth is in the Solar System. The Solar System is in the Milky Way. The Milky Way is in the Local Group. And all of it is in the Universe! 🌠', 0);
        } else SA.ui.hint(SA.pick(['Yes! What is the next bigger one?', 'Right! Now the next bigger one.', 'Great! Which one comes next?']), 0);
      } else {
        c.shake = 0.5;
        SA.audio.play('boop');
        SA.ui.hint('Not yet! ' + LEVELS[c.lv].name + ' is bigger. Look for something smaller. 🔎', 0);
      }
    }
    finishGame() {
      const s = SA.state.cosmos, first = !s.sorted;
      s.sorted = (s.sorted || 0) + 1;
      SA.save();
      this.game = null; SA.ui.hideTalk(); this.sync();
      if (!first) { if (this.at >= 0) SA.ui.hint('Zoom in and out as much as you like! 🔭', 5); return; }
      SA.ui.quiz(QUIZ, { kicker: '🌌 Universe Quiz' }).then(() => {
        if (SA.scene !== this) return;
        SA.ui.say(['You know where we live in the whole Universe now! You are a real Universe explorer! 🌠']);
      });
    }

    update(dt) {
      this.t += dt;
      this.cool -= dt;
      if (Math.abs(this.acc) > 0) this.acc *= Math.pow(0.02, dt);
      const d = this.zTo - this.z;
      if (Math.abs(d) > 0.0005) {
        const sp = SA.calm && SA.calm() ? 0.75 : 0.5 + Math.min(2, Math.abs(d)) * 0.35;   // steps per second
        this.z += Math.sign(d) * Math.min(Math.abs(d), sp * dt);
        this.at = -1;
      } else if (this.at !== this.zTo) { this.z = this.zTo; this.arrive(this.zTo); }
      if (this.game) { const G = this.game; G.t += dt; if (G.done) G.done += dt; for (const c of G.cards) { c.m = Math.min(1, c.m + (c.slot >= 0 ? dt * 3 : 0)); c.shake = Math.max(0, c.shake - dt); } }
      this.nudge += dt;
      this.fx.update(dt);
    }

    drawPicture(ctx, i, x, y, u, a, lite) {
      if (a <= 0.01 || u < 1) return;
      ctx.save();
      ctx.globalAlpha = a;
      DRAW[i](ctx, x, y, u, this.t, lite);
      ctx.restore();
    }

    draw(ctx) {
      const W = SA.W, H = SA.H, t = this.t, k = H / 720, g = this.geo();
      SA.spaceBg(ctx, '#04051a', '#130c33', 'violet', 0.5);
      this.stars.draw(ctx, t, this.z * 60);
      const moving = Math.abs(this.zTo - this.z) > 0.0005, dir = Math.sign(this.zTo - this.z);
      // Speed lines while we travel.
      if (moving && !(SA.calm && SA.calm())) {
        const rnd = SA.seeded(5);
        ctx.lineCap = 'round';
        for (let i = 0; i < 46; i++) {
          const a = rnd() * TAU, sp = 0.5 + rnd(), ph = ((t * sp * (dir > 0 ? -1 : 1) + rnd()) % 1 + 1) % 1, d0 = (0.25 + ph * 0.9) * H, len = (20 + ph * 70) * k;
          ctx.strokeStyle = 'rgba(190,205,255,' + (0.28 * Math.sin(ph * Math.PI)) + ')'; ctx.lineWidth = 1.6 * k;
          ctx.beginPath(); ctx.moveTo(g.x + Math.cos(a) * d0, g.y + Math.sin(a) * d0 * 0.8); ctx.lineTo(g.x + Math.cos(a) * (d0 + len), g.y + Math.sin(a) * (d0 + len) * 0.8); ctx.stroke();
        }
      }
      const fr = this.frames();
      for (const f of fr) this.drawPicture(ctx, f.i, f.x, f.y, f.u, f.a * (this.game ? 0.25 : 1), f.u < g.u * 0.35);
      // While travelling: a ring around the place we came from (or are going to).
      if (moving && fr.length > 1 && !this.game) {
        const s = fr[1], rr = Math.max(14 * k, s.u * 1.05);
        ctx.strokeStyle = 'rgba(255,224,102,' + (0.9 * fr[0].a) + ')'; ctx.lineWidth = 3 * k; ctx.setLineDash([8 * k, 7 * k]);
        SA.circle(ctx, s.x, s.y, rr); ctx.stroke(); ctx.setLineDash([]);
        if (fr[0].a > 0.5) SA.pill(ctx, LEVELS[s.i].name, s.x, s.y - rr - 18 * k, 16 * k, { edge: 'rgba(255,224,102,0.8)', alpha: fr[0].a });
      }

      if (!this.game) {
        // Pins of the step we are at.
        const pins = this.pins(), i = this.at;
        for (const p of pins) {
          const done = SA.state.cosmos.p[i + '-' + p.j], sel = this.sel === p.j, pu = (t * 0.8 + p.j * 0.3) % 1, here = p.j === 0, rr = PIN_R * k;
          // A ring, so the thing it marks stays in view; a tick on its edge once it is found.
          if (!done || sel) { ctx.strokeStyle = 'rgba(255,224,102,' + (1 - pu) + ')'; ctx.lineWidth = 3; SA.circle(ctx, p.x, p.y, rr + pu * 20 * k); ctx.stroke(); }
          ctx.strokeStyle = 'rgba(8,8,34,0.6)'; ctx.lineWidth = 7 * k; SA.circle(ctx, p.x, p.y, rr); ctx.stroke();
          ctx.strokeStyle = done ? '#58d68a' : '#ffd84d'; ctx.lineWidth = 3.6 * k; ctx.stroke();
          if (done) {
            const bx = p.x + rr * 0.72, by = p.y + rr * 0.72;
            ctx.fillStyle = '#58d68a'; SA.circle(ctx, bx, by, 8 * k); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * k; ctx.stroke();
            ctx.lineWidth = 2.2 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 3.4 * k, by); ctx.lineTo(bx - 1 * k, by + 2.8 * k); ctx.lineTo(bx + 3.6 * k, by - 2.8 * k); ctx.stroke();
          }
          const name = LEVELS[i].pins[p.j][0];
          if (here && i > 0) SA.pill(ctx, 'You are here: ' + name, p.x, p.y + rr + 20 * k, 16 * k, { edge: 'rgba(120,220,255,0.9)', bg: 'rgba(10,40,80,0.9)', bgTop: 'rgba(20,70,120,0.9)' });
          else if (done || sel) SA.pill(ctx, name, p.x, p.y - rr - 20 * k, 16 * k, { edge: 'rgba(255,224,102,0.8)' });
        }
        // What this step is, top left.
        const L = LEVELS[Math.round(this.z)], tx = 34 * k, ty = H * 0.215;
        SA.label(ctx, L.name, tx, ty, 44 * k, '#fff', { weight: 900, align: 'left' });
        SA.label(ctx, L.kind, tx + 2 * k, ty + 38 * k, 20 * k, '#ffe58a', { align: 'left' });
        if (!moving && this.at >= 0) {
          // The light line, with a little ray in front of it.
          const ly = ty + 72 * k, n = this.found(this.at), tot = L.pins.length;
          ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(tx + 3 * k, ly); ctx.lineTo(tx + 25 * k, ly); ctx.moveTo(tx + 18 * k, ly - 6 * k); ctx.lineTo(tx + 26 * k, ly); ctx.lineTo(tx + 18 * k, ly + 6 * k); ctx.stroke();
          const rows = this.wrap(ctx, L.light, tx + 36 * k, ly, Math.max(210 * k, Math.min(330 * k, g.x - g.u - tx - 30 * k)), 17 * k, '#cdefff');
          SA.label(ctx, n + ' of ' + tot + ' pins found', tx + 2 * k, ly + (rows * 21 + 14) * k, 17 * k, n === tot ? '#8ff0b4' : '#d6dcff', { align: 'left' });
        }
        // First time: point at the zoom-out button until it is used.
        if (this.at === 0 && this.seen() <= 1 && this.nudge > 5) {
          const b = document.querySelector('.cz-out'), c = $('game');
          if (b && c) {
            const r = b.getBoundingClientRect(), cr = c.getBoundingClientRect(), bx = (r.left + r.width / 2 - cr.left) / cr.width * W, by = (r.bottom - cr.top) / cr.height * H;
            SA.emoji(ctx, '👆', bx, by + (34 + Math.sin(t * 5) * 8) * k, 44 * k);
          }
        }
      } else this.drawGame(ctx);
      if (!this.game) this.drawLadder(ctx);
      this.fx.draw(ctx);
    }

    // Text in a few short lines (left aligned).
    wrap(ctx, str, x, y, maxW, size, color) {
      ctx.font = '800 ' + size + 'px ' + SA.FONT;
      const words = str.split(' '), lines = [];
      let line = '';
      for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
      lines.push(line);
      lines.forEach((l, i) => SA.label(ctx, l, x, y + i * size * 1.25, size, color, { align: 'left' }));
      return lines.length;
    }

    mini(i) {
      const key = 'mini' + i, ps = SA.clamp(SA.pixelScale || 1, 1, 2);
      if (baked[key] && baked[key].ok) return baked[key];
      const px = Math.round(210 * ps), c = baked[key] || document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      DRAW[i](g, px / 2, px / 2, px * (i === 0 ? 0.92 : i === 1 ? 0.5 : 0.48), 1, true);
      // The planets are pictures that may still be loading: bake again later until they are in.
      c.ok = i > 1 || (c.tries = (c.tries || 0) + 1) > 240;
      return (baked[key] = c);
    }

    drawLadder(ctx) {
      const k = SA.H / 720, L = this.ladder(), cur = Math.round(this.z), top = L[N - 1], bot = L[0];
      // The rail, and how far we have travelled along it.
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(160,175,255,0.3)'; ctx.lineWidth = 6 * k;
      ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      const zy = bot.y + (top.y - bot.y) * (this.z / (N - 1));
      ctx.strokeStyle = 'rgba(255,216,77,0.85)'; ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(bot.x, zy); ctx.stroke();
      for (const s of L) {
        const on = s.i === cur, seen = SA.state.cosmos.v[s.i], all = this.found(s.i) === LEVELS[s.i].pins.length;
        ctx.fillStyle = on ? 'rgba(60,48,130,0.95)' : 'rgba(18,16,62,0.9)'; SA.circle(ctx, s.x, s.y, s.r * 1.12); ctx.fill();
        ctx.save(); SA.circle(ctx, s.x, s.y, s.r * 1.02); ctx.clip();
        ctx.globalAlpha = seen ? 1 : 0.28;
        const m = this.mini(s.i), d = s.r * 2.1;
        ctx.drawImage(m, s.x - d / 2, s.y - d / 2, d, d);
        ctx.restore();
        ctx.strokeStyle = on ? '#ffd84d' : all ? '#58d68a' : 'rgba(170,185,255,0.5)'; ctx.lineWidth = (on ? 4 : 2.5) * k; SA.circle(ctx, s.x, s.y, s.r * 1.12); ctx.stroke();
        const name = seen ? LEVELS[s.i].name : '?';
        ctx.globalAlpha = on ? 1 : seen ? 0.85 : 0.6;
        SA.label(ctx, name, s.x - s.r * 1.5, s.y, (on ? 18 : 15) * k, on ? '#ffe58a' : '#fff', { align: 'right', weight: on ? 900 : 800 });
        ctx.globalAlpha = 1;
      }
      // The little rocket rides the rail.
      SA.drawRocket(ctx, top.x + 34 * k, zy, 0.3 * k, 0, { t: this.t, flame: Math.abs(this.zTo - this.z) > 0.001 ? 0.9 : 0.25 });
      SA.label(ctx, 'Our space address', top.x + 20 * k, top.y - 50 * k, 15 * k, '#bfc8ff', { align: 'right' });
    }

    drawGame(ctx) {
      const G = this.game, q = this.gameGeo(), k = SA.H / 720, H = SA.H, W = SA.W;
      if (H >= 700) SA.label(ctx, 'Smallest to biggest', W / 2, q.yTop - q.h / 2 - 30 * k, 32 * k, '#fff', { weight: 900 });
      // The slots, numbered, with an arrow that grows from small to big.
      q.xs.forEach((x, i) => {
        SA.rrect(ctx, x - q.w / 2, q.ySlot - q.h / 2, q.w, q.h, 18 * k);
        ctx.fillStyle = 'rgba(14,12,56,0.55)'; ctx.fill();
        ctx.strokeStyle = i === G.next && !G.done ? '#ffd84d' : 'rgba(170,185,255,0.4)'; ctx.lineWidth = (i === G.next ? 3.5 : 2) * k; ctx.setLineDash([8 * k, 7 * k]); ctx.stroke(); ctx.setLineDash([]);
        SA.label(ctx, String(i + 1), x, q.ySlot, 44 * k, 'rgba(200,210,255,0.35)', { stroke: false, weight: 900 });
      });
      ctx.fillStyle = 'rgba(200,210,255,0.5)';
      const ay = q.ySlot + q.h / 2 + 20 * k, ax0 = q.xs[0] - q.w / 2, ax1 = q.xs[SORT.length - 1] + q.w / 2;
      ctx.beginPath(); ctx.moveTo(ax0, ay); ctx.lineTo(ax1 - 16 * k, ay - 9 * k); ctx.lineTo(ax1 - 16 * k, ay - 16 * k); ctx.lineTo(ax1, ay); ctx.lineTo(ax1 - 16 * k, ay + 16 * k); ctx.lineTo(ax1 - 16 * k, ay + 9 * k); ctx.closePath(); ctx.fill();
      for (const c of G.cards) {
        const e = SA.easeInOut(c.m), tx = c.slot >= 0 ? q.xs[c.slot] : q.xs[c.k], x = SA.lerp(q.xs[c.k], tx, e) + Math.sin(c.shake * 40) * c.shake * 16 * k, y = SA.lerp(q.yTop, q.ySlot, e) + (c.slot < 0 ? Math.sin(this.t * 2 + c.k) * 4 * k : 0);
        SA.rrect(ctx, x - q.w / 2, y - q.h / 2 + 4 * k, q.w, q.h, 18 * k); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
        SA.rrect(ctx, x - q.w / 2, y - q.h / 2, q.w, q.h, 18 * k);
        const gr = ctx.createLinearGradient(0, y - q.h / 2, 0, y + q.h / 2); gr.addColorStop(0, '#3a2f8f'); gr.addColorStop(1, '#1b1558');
        ctx.fillStyle = gr; ctx.fill();
        ctx.strokeStyle = c.slot >= 0 ? '#58d68a' : '#fff'; ctx.lineWidth = 3 * k; ctx.stroke();
        const d = q.w * 0.74;
        ctx.drawImage(this.mini(c.lv), x - d / 2, y - q.h * 0.1 - d / 2, d, d);
        SA.label(ctx, LEVELS[c.lv].name, x, y + q.h * 0.38, Math.min(18 * k, q.w * 0.115), '#fff', { weight: 900 });
      }
      if (G.done > 1.2) SA.pill(ctx, 'Tap to go on', W / 2, q.yTop, 22 * k, { edge: '#ffd84d' });
    }
  }
  SA.CosmosScene = CosmosScene;
})(window.SA);
