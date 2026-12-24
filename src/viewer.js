// Planet Explorer 3D: turn any world with a finger, zoom in, switch to its night side and tap the
// glowing pins to learn what is there. A toy: nothing to lose, and every pin found stays found.
(function (SA) {
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2, D = Math.PI / 180;
  // [place, latitude, longitude, what Cosmo says, distance from the centre in radii (rings)]
  const SPOTS = SA.SPOTS = {
    mercury: [['Caloris Basin', 30, 170, 'This giant crater is about 1,500 km wide. A huge space rock made it long, long ago! 💥'],
      ['Craters everywhere', -10, 60, 'Mercury has almost no air to burn up falling rocks, so it is covered in craters!'],
      ['Hidden ice', 83, 60, 'Some deep craters at the pole never see the Sun. Ice hides inside them! 🧊']],
    venus: [['Acid clouds', 5, 0, 'These thick yellow clouds are full of acid drops. Don\'t go out in that rain! ☔'],
      ['Super winds', -28, 55, 'The clouds race all the way around Venus in about four days! 💨'],
      ['Maxwell Montes', 62, 3, 'A mountain hides under the clouds here. It is 11 km high, taller than Mount Everest! ⛰️']],
    earth: [['Amazon rainforest', -4, -63, 'The Amazon is the biggest rainforest on Earth. Monkeys, jaguars and parrots live here! 🦜'],
      ['Sahara Desert', 23, 10, 'The Sahara is the biggest hot desert in the world. Hello, camels! 🐪'],
      ['Vietnam', 16, 107.5, 'Vietnam is shaped like a long letter S. People here say "Xin chào" for hello! 👋'],
      ['Finland', 62.5, 26, 'Finland has more than 180,000 lakes! In the far north, the summer Sun shines all night. 🌲'],
      ['Great Barrier Reef', -18, 148, 'This is the biggest coral reef in the world. Tiny sea animals built it! 🐠'],
      ['Antarctica', -78, 20, 'Antarctica is the coldest place on Earth. Penguins live along its coasts! 🐧']],
    mars: [['Olympus Mons', 18.6, -134, 'Olympus Mons is the tallest volcano we know. It is more than twice as high as Mount Everest! 🌋'],
      ['Valles Marineris', -12, -62, 'This canyon is about 4,000 km long. It would stretch right across the United States!'],
      ['Jezero Crater', 18.4, 77.6, 'The Perseverance rover landed here in 2021. It looks for signs of tiny life from long ago! 🤖'],
      ['North pole ice', 84, 0, 'This white cap is ice. Yes, Mars has frozen water! ❄️']],
    jupiter: [['Great Red Spot', -22, 20, 'This storm is wider than the whole Earth, and people have watched it for more than 150 years! 🌀'],
      ['Cloud stripes', 13, -25, 'Jupiter\'s stripes are clouds. Strong winds blow them around the planet!'],
      ['Polar lights', 80, 30, 'Jupiter has glowing lights at its poles, like Earth\'s northern lights but much stronger! ✨']],
    saturn: [['The rings', 0, 25, 'The rings are made of ice and rock. Some pieces are tiny like sand, and some are as big as a house! 🧊', 1.55],
      ['Six-sided storm', 80, 0, 'The clouds at the north pole make a shape with six sides. Each side is longer than Earth is wide!'],
      ['Light giant', -22, -20, 'Saturn is so light for its size that it could float in a giant bathtub! 🛁']],
    uranus: [['Tipped over', 84, 0, 'This is the pole. Uranus lies on its side and rolls around the Sun like a ball! 🎱'],
      ['Blue-green gas', 8, 20, 'A gas called methane gives Uranus its blue-green colour.'],
      ['Thin rings', 0, 60, 'Uranus has 13 thin, dark rings. They are very hard to see! 👀', 1.62]],
    neptune: [['The Dark Spot', -21, -18, 'In 1989, Voyager 2 saw a giant storm here. Later, it faded away!'],
      ['Fastest winds', 27, 50, 'Neptune has the fastest winds of all: more than 2,000 km an hour! 💨'],
      ['A very long year', -48, 70, 'One year on Neptune is as long as 165 years on Earth. Imagine waiting for your birthday! 🎂']],
    moon: [['Apollo 11', 0.7, 23.5, 'Neil Armstrong and Buzz Aldrin landed here in 1969. They were the first people on the Moon! 👩‍🚀'],
      ['Tycho crater', -43, -11, 'See the bright streaks? A space rock crashed here and splashed dust far and wide! 💥'],
      ['Sea of Rains', 33, -16, 'The dark patches are called seas, but they are not water. They are very old lava!']],
    europa: [['Icy cracks', 10, 20, 'Europa is wrapped in ice. Jupiter\'s pull squeezes it and makes these long cracks! 🧊'],
      ['Secret ocean', -20, -40, 'Under the ice hides an ocean. It may hold twice as much water as all of Earth\'s seas! 🌊'],
      ['Smooth world', 38, 75, 'Europa is one of the smoothest worlds in the Solar System. It has very few big craters.']],
    titan: [['Orange haze', 15, 0, 'Titan has thick orange air. It is the only moon with thick air like a planet!'],
      ['Strange lakes', 72, 40, 'There are lakes near this pole, but not of water. They are full of liquid methane!'],
      ['Huygens landing', -10, 100, 'A probe called Huygens floated down to Titan with parachutes in 2005! 🪂']],
    pluto: [['Icy heart', 20, 172, 'Pluto has a giant heart made of ice! 💙'],
      ['Dark red land', -6, 105, 'This long dark patch is red-brown. Sunlight slowly made it that colour.'],
      ['Tiny Pluto', 45, -110, 'Pluto is smaller than our Moon. Aww, tiny Pluto!']],
  };
  const IDS = Object.keys(SPOTS);
  SA.SPOT_TOTAL = IDS.reduce((n, id) => n + SPOTS[id].length, 0);
  const SKY = { mercury: 'ember', venus: 'ember', earth: 'ocean', mars: 'rose', jupiter: 'ember', saturn: 'violet', uranus: 'jade', neptune: 'ocean', moon: 'violet', europa: 'ocean', titan: 'rose', pluto: 'jade' };

  class ViewerScene {
    constructor() { this.stars = new SA.Starfield(200, 91); this.fx = new SA.Particles(); this.t = 0; this.id = 'earth'; }

    enter(opts) {
      SA.ui.setScene('toy');
      SA.audio.music('viewer');
      this.from = opts.from || null;
      $('btnToyBack').textContent = '🗺️ Map';
      const pick = $('toyPick');
      pick.innerHTML = '<button class="round-btn toy-btn vw-zoom" aria-label="Zoom">🔍</button><button class="round-btn toy-btn vw-light" aria-label="Day or night">🌙</button>';
      pick.querySelector('.vw-zoom').onclick = () => { SA.audio.play('pop'); this.zoomTo = this.zoomTo > 1.7 ? 1 : this.zoomTo + 0.5; };
      pick.querySelector('.vw-light').onclick = () => { SA.audio.play('whoosh'); this.night = !this.night; pick.querySelector('.vw-light').textContent = this.night ? '☀️' : '🌙'; };
      this.night = false; this.sun = 0; this.zoom = 0.5;
      this.open(opts.id && SPOTS[opts.id] ? opts.id : this.id, true);
      this.wheel = e => { if (SA.scene === this) this.zoomTo = SA.clamp(this.zoomTo - e.deltaY * 0.0012, 0.8, 2.1); };
      window.addEventListener('wheel', this.wheel, { passive: true });
    }
    exit() { window.removeEventListener('wheel', this.wheel); SA.ui.hideTalk(); }
    back() { SA.go(SA.map, {}); }
    resize() {}

    open(id, first) {
      this.id = id;
      const b = SA.GLOBES[id];
      this.lon = (id === 'earth' ? 62 : SPOTS[id][0][2] - 25) * D; this.pitch = Math.max(0.12, b.pitch); this.v = 0; this.target = null; this.sel = -1;
      this.zoomTo = 1; this.zoom = 0.6; this.idle = 0; this.used = !first;
      this.info();
      const n = SPOTS[id].length, left = n - this.found(id);
      SA.ui.hint(first ? 'Drag to turn ' + SA.BODY[id].name.replace(/^The /, 'the ') + ', and tap the glowing pins! 👆' : SA.BODY[id].name + '! ' + (left ? 'Tap the glowing pins to explore. 📍' : 'You found every pin here! 🌟'), 6);
    }
    found(id) { return SPOTS[id].filter((s, i) => SA.state.spots[id + i]).length; }
    info() { SA.ui.setInfo('📍 ' + Object.keys(SA.state.spots).length + ' / ' + SA.SPOT_TOTAL); }

    geo() {
      // A little higher and smaller on phones, where Cosmo's bubble covers more of the screen.
      const W = SA.W, H = SA.H, small = H < 700, base = H * (this.id === 'saturn' ? 0.2 : this.id === 'uranus' ? 0.23 : 0.31) * (small ? 0.9 : 1);
      return { x: W * 0.47, y: H * (small ? 0.46 : 0.51), r: base * this.zoom };
    }
    face() { return { lon: this.lon, pitch: this.pitch, roll: this.id === 'saturn' ? -0.2 : this.id === 'uranus' ? 1.5 : 0 }; }
    pins() {
      const g = this.geo(), f = this.face();
      return SPOTS[this.id].map((s, i) => {
        const p = SA.globeSpot(this.id, s[1], s[2], f), k = s[4] || 1.01, x = p.x * k, y = p.y * k;
        return { i, x: g.x + x * g.r, y: g.y + y * g.r, show: p.z > 0.06 || (s[4] && Math.hypot(x, y) > 1.02) };
      });
    }
    // The other worlds, in two columns on the right.
    shelf() {
      const k = SA.H / 720, x0 = SA.W - 160 * k;
      return IDS.map((id, i) => ({ id, x: x0 + (i % 2) * 88 * k, y: (150 + Math.floor(i / 2) * 92) * k, r: 30 * k }));
    }

    onDown(x, y) {
      for (const s of this.shelf()) if (Math.hypot(x - s.x, y - s.y) < s.r * 1.35) {
        if (s.id !== this.id) { SA.audio.play('whoosh'); this.fx.spawn('sparkle', s.x, s.y, 10, { color: SA.BODY[s.id].color }); this.open(s.id); }
        return;
      }
      const near = this.pins().filter(p => p.show).map(p => ({ p, d: Math.hypot(x - p.x, y - p.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 38) { this.tapPin(near.p); return; }
      this.drag = { x, y, t: performance.now() }; this.v = 0; this.target = null; this.used = true; this.idle = 0;
    }
    onMove(x, y) {
      const d = this.drag;
      if (!d) return;
      const g = this.geo(), now = performance.now(), dx = x - d.x, side = this.id === 'uranus';
      const a = (side ? y - d.y : dx) / g.r, b = (side ? -dx : y - d.y) / g.r;
      this.lon -= a; this.pitch = SA.clamp(this.pitch + b, -1.35, 1.35);
      this.v = SA.lerp(this.v, -a / Math.max(0.008, (now - d.t) / 1000), 0.4);
      d.x = x; d.y = y; d.t = now;
    }
    onUp() { if (this.drag && performance.now() - this.drag.t > 120) this.v = 0; this.drag = null; }

    tapPin(p) {
      const s = SPOTS[this.id][p.i], key = this.id + p.i, isNew = !SA.state.spots[key];
      this.sel = p.i; this.used = true; this.idle = -8;
      // Turn the ball so the place faces us (rings only need a nudge).
      let dl = s[2] * D - this.lon; while (dl > Math.PI) dl -= TAU; while (dl < -Math.PI) dl += TAU;
      this.v = 0;
      if (!s[4]) this.target = { lon: this.lon + dl, pitch: SA.clamp(s[1] * D, -1.1, 1.1) };
      SA.audio.play(isNew ? 'found' : 'pop');
      this.fx.spawn('sparkle', p.x, p.y, isNew ? 18 : 8, { color: '#ffe066' });
      SA.ui.hint(s[0] + ': ' + s[3], 0);
      if (!isNew) return;
      SA.state.spots[key] = 1;
      SA.save();
      this.info(); SA.ui.bumpInfo();
      this.fx.text(p.x, p.y - 34, '+1 📍', '#ffe066');
      if (this.found(this.id) === SPOTS[this.id].length) {
        SA.audio.play('cheer');
        SA.celebrate(Object.keys(SA.state.spots).length === SA.SPOT_TOTAL ? 160 : 60);
      }
    }

    update(dt) {
      this.t += dt;
      this.zoom = SA.lerp(this.zoom, this.zoomTo, Math.min(1, dt * 5));
      this.sun = SA.lerp(this.sun, this.night ? 1 : 0, Math.min(1, dt * 3));
      if (this.target) {
        const k = Math.min(1, dt * 4);
        this.lon = SA.lerp(this.lon, this.target.lon, k); this.pitch = SA.lerp(this.pitch, this.target.pitch, k);
      } else if (!this.drag) {
        this.lon += this.v * dt; this.v *= Math.pow(0.18, dt);
        this.idle += dt;
        if (this.idle > 3) this.lon -= dt * 0.12 * Math.min(1, (this.idle - 3) / 2) * (this.id === 'venus' ? -1 : 1);
      }
      this.fx.update(dt);
    }

    draw(ctx) {
      const W = SA.W, H = SA.H, t = this.t, g = this.geo(), b = SA.BODY[this.id], k = H / 720;
      SA.spaceBg(ctx, '#060820', '#150f36', SKY[this.id]);
      this.stars.draw(ctx, t, -this.lon * 40);
      const glow = ctx.createRadialGradient(g.x, g.y, g.r * 0.7, g.x, g.y, g.r * 2);
      glow.addColorStop(0, SA.rgba(b.color, 0.3)); glow.addColorStop(1, SA.rgba(b.color, 0));
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      // The sunlight swings round to the back to show the night side.
      const a = this.sun * 2.5;
      SA.drawBody(ctx, this.id, g.x, g.y, g.r, Object.assign({ t: t, lx: -0.75 * Math.cos(a * 0.6), ly: -0.35, lz: 0.62 * Math.cos(a) - this.sun * 0.5 }, this.face()));

      const pins = this.pins();
      for (const p of pins) {
        if (!p.show) continue;
        const done = SA.state.spots[this.id + p.i], sel = this.sel === p.i, pu = (t * 0.8 + p.i * 0.3) % 1;
        if (!done || sel) {
          ctx.strokeStyle = 'rgba(255,224,102,' + (1 - pu) + ')'; ctx.lineWidth = 3;
          SA.circle(ctx, p.x, p.y, (11 + pu * 22) * k); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(8,8,34,0.55)'; SA.circle(ctx, p.x, p.y, 14 * k); ctx.fill();
        ctx.fillStyle = done ? '#58d68a' : '#ffd84d'; SA.circle(ctx, p.x, p.y, 10 * k); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
        if (done) { ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x - 4 * k, p.y); ctx.lineTo(p.x - 1 * k, p.y + 3.5 * k); ctx.lineTo(p.x + 4.5 * k, p.y - 3.5 * k); ctx.stroke(); }
        if (done || sel) SA.pill(ctx, SPOTS[this.id][p.i][0], p.x, p.y - 32 * k, 16 * k, { edge: 'rgba(255,224,102,0.8)' });
      }
      SA.label(ctx, b.name.replace(/^The /, ''), 34 * k, H * 0.215, 44 * k, '#fff', { weight: 900, align: 'left' });
      SA.label(ctx, this.found(this.id) + ' of ' + pins.length + ' pins found', 36 * k, H * 0.215 + 38 * k, 19 * k, '#ffe58a', { align: 'left' });
      for (const s of this.shelf()) {
        const on = s.id === this.id, n = this.found(s.id), all = n === SPOTS[s.id].length;
        ctx.fillStyle = on ? 'rgba(255,216,77,0.22)' : 'rgba(20,20,70,0.5)'; SA.circle(ctx, s.x, s.y, s.r * 1.25); ctx.fill();
        ctx.strokeStyle = on ? '#ffd84d' : all ? '#58d68a' : 'rgba(170,185,255,0.4)'; ctx.lineWidth = on ? 4 : 2.5; ctx.stroke();
        SA.drawBody(ctx, s.id, s.x, s.y, s.r * (s.id === 'saturn' ? 0.52 : s.id === 'uranus' ? 0.64 : 0.8), { t: 1 });
        SA.pill(ctx, n + '/' + SPOTS[s.id].length, s.x, s.y + s.r * 1.2, 12 * k, { edge: all ? '#58d68a' : undefined });
      }
      this.fx.draw(ctx);
      if (!this.used) {
        const hx = g.x + Math.sin(t * 2) * g.r * 0.5;
        SA.emoji(ctx, '👆', hx, g.y + g.r * 0.35, 54 * k);
      }
    }
  }
  SA.ViewerScene = ViewerScene;
})(window.SA);
