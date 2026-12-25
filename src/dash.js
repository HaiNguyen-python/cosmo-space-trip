// Star Dash: steer the rocket through space, scoop up stars and catch letters to spell space words.
// Like everything in the game it can't be lost: a bump only wobbles the rocket and ends the combo.
(function (SA) {
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2;
  // [word, picture, what it means, world that floats past]
  const WORDS = [
    ['SUN', '☀️', 'The Sun is our star.', 'mercury'], ['MOON', '🌙', 'The Moon goes around Earth.', 'moon'], ['STAR', '⭐', 'A star is a giant ball of hot gas.', 'neptune'],
    ['MARS', '🔴', 'Mars is the red planet.', 'mars'], ['EARTH', '🌍', 'Earth is our home.', 'earth'], ['COMET', '☄️', 'A comet is a ball of ice and dust with a long tail.', 'uranus'],
    ['ORBIT', '🔄', 'An orbit is a path around something in space.', 'saturn'], ['ROCKET', '🚀', 'A rocket carries people into space.', 'earth'], ['PLANET', '🪐', 'A planet goes around a star.', 'jupiter'],
    ['VENUS', '🟡', 'Venus is the hottest planet.', 'venus'], ['SATURN', '🪐', 'Saturn has big, bright rings.', 'saturn'], ['CRATER', '🌑', 'A crater is a hole made by a space rock.', 'moon'],
    ['GALAXY', '🌌', 'A galaxy is a giant family of stars.', 'pluto'], ['ALIEN', '👽', 'An alien is a living thing from another world. Nobody has found one yet!', 'titan'], ['SPACE', '✨', 'Space is the big, dark place between the stars.', 'uranus'],
    ['JUPITER', '🟠', 'Jupiter is the biggest planet.', 'jupiter'], ['GRAVITY', '🧲', 'Gravity pulls things together.', 'neptune'], ['ASTRONAUT', '👩‍🚀', 'An astronaut travels in space.', 'mars'],
  ];
  SA.DASH_WORDS = WORDS.length;
  const PER_TRIP = 4, SKIES = ['violet', 'ocean', 'rose', 'jade', 'ember'];
  const COL = ['#ff6b8b', '#ffd84d', '#5fc8ff', '#7ee08a', '#b48cff', '#ff9f4a'];

  class DashScene {
    constructor() { this.stars = new SA.Starfield(180, 47); this.fx = new SA.Particles(); this.t = 0; }

    enter() {
      SA.ui.setScene('toy');
      SA.audio.music('dash');
      $('btnToyBack').textContent = '🗺️ Map';
      $('toyPick').innerHTML = '';
      this.keys = {};
      this.key = e => {
        const d = { ArrowUp: 'u', ArrowDown: 'd', KeyW: 'u', KeyS: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyA: 'l', KeyD: 'r' }[e.code];
        if (d) { this.keys[d] = e.type === 'keydown'; e.preventDefault(); }
      };
      window.addEventListener('keydown', this.key); window.addEventListener('keyup', this.key);
      this.startTrip();
      SA.ui.hint('Move your finger to fly! Catch the golden letters to spell a word. 🚀', 5);
    }
    exit() { window.removeEventListener('keydown', this.key); window.removeEventListener('keyup', this.key); SA.ui.hideTalk(); }
    back() { SA.go(SA.map, {}); }
    resize() { if (this.r) { this.r.x = Math.min(this.r.x, SA.W * 0.7); this.r.y = SA.clamp(this.r.y, 90, SA.H - 60); } }

    startTrip() {
      const seen = SA.state.dash.words, easy = SA.easy();
      // New words first, short ones before long ones, a little shuffled.
      this.words = WORDS.filter(w => !easy || w[0].length <= 6).map(w => ({ w, k: (seen[w[0]] ? 50 : 0) + w[0].length + Math.random() * 3 })).sort((a, b) => a.k - b.k).slice(0, PER_TRIP).map(o => o.w);
      this.phase = 'fly'; this.wi = 0; this.li = 0; this.got = 0; this.combo = 0; this.bestCombo = 0; this.bumps = 0;
      this.items = []; this.spawnT = 0.6; this.letterT = 1.6; this.powT = 9; this.lane = 0.5; this.dist = 0; this.speed = 0; this.warp = 0; this.shield = 0; this.magnet = 0; this.shake = 0; this.wob = 0; this.flash = 0; this.done = 0; this.lastText = 0;
      this.r = { x: SA.W * 0.2, y: SA.H * 0.5, vy: 0 };
      this.aim = null; this.worldX = SA.W * 1.25; this.sky = SA.pick(SKIES);
      this.info();
    }
    get word() { return this.words[this.wi][0]; }
    info() { SA.ui.setInfo('⭐ ' + this.got); }
    top() { return 120 * SA.H / 720; }

    onDown(x, y) {
      if (this.phase === 'end') {
        if (this.done > 1 && this.btn && Math.abs(x - this.btn.x) < this.btn.w / 2 && Math.abs(y - this.btn.y) < this.btn.h / 2) { SA.audio.play('launch'); this.startTrip(); }
        return;
      }
      this.aim = { x, y };
    }
    onMove(x, y) { if (this.phase === 'fly' && !this.hover0 && (this.aim || x)) this.aim = { x, y }; }
    onUp() {}

    spawnStars() {
      const H = SA.H, y0 = this.top(), y1 = H - 70, x = SA.W + 60, n = 5 + Math.floor(Math.random() * 4), kind = Math.floor(Math.random() * 4);
      const cy = SA.rand(y0 + 90, y1 - 90);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5;
        const [dx, dy] = kind === 0 ? [i * 56, Math.sin(i * 0.9) * 70] : kind === 1 ? [i * 52, u * 190] : kind === 2 ? [(0.25 - u * u) * 260, u * 230] : [Math.cos((i / n) * TAU) * 70 + 70, Math.sin((i / n) * TAU) * 70];
        this.items.push({ k: 'star', x: x + dx, y: SA.clamp(cy + dy, y0, y1), r: 17, a: i });
      }
    }
    spawnRock() {
      const big = Math.random() < 0.35;
      this.items.push({ k: 'rock', x: SA.W + 90, y: SA.rand(this.top(), SA.H - 60), r: big ? 46 : 28, a: Math.random() * 6, sp: SA.rand(-1.4, 1.4), vx: SA.rand(20, 90), seed: 1 + Math.floor(Math.random() * 6) });
    }
    spawnLetter() {
      const need = this.word[this.li], y = SA.rand(this.top() + 30, SA.H - 100);
      this.items.push({ k: 'letter', ch: need, x: SA.W + 70, y, y0: y, r: 34, a: Math.random() * 6 });
      // Now and then a wrong letter drifts along too (it just bounces off).
      if (!SA.easy() && this.wi > 0 && Math.random() < 0.55) {
        let ch; do { ch = SA.pick('ABCDEGHILMNOPRSTUVXY'.split('')); } while (ch === need);
        const y2 = y > SA.H * 0.55 ? y - SA.H * 0.33 : y + SA.H * 0.3;
        this.items.push({ k: 'letter', bad: true, ch, x: SA.W + 90, y: y2, y0: y2, r: 30, a: 2 });
      }
    }

    update(dt) {
      this.t += dt;
      const H = SA.H, r = this.r, k = H / 720;
      this.fx.update(dt);
      this.shake = Math.max(0, this.shake - dt * 2.5); this.wob = Math.max(0, this.wob - dt * 1.6); this.flash = Math.max(0, this.flash - dt * 2);
      if (this.phase === 'end') { this.done += dt; this.speed = SA.lerp(this.speed, 120, dt * 2); this.dist += this.speed * dt; r.x = SA.lerp(r.x, SA.W * 1.3, dt * 1.2); return; }
      if (SA.ui.panelOpen()) return;
      this.warp = Math.max(0, this.warp - dt); this.shield = Math.max(0, this.shield - dt); this.magnet = Math.max(0, this.magnet - dt);
      const want = ((SA.easy() ? 250 : 320) + this.wi * 26 + (this.warp > 0 ? 330 : 0)) * k;
      this.speed = SA.lerp(this.speed, want, Math.min(1, dt * 2.2));
      const v = this.speed;
      this.dist += v * dt; this.worldX -= v * dt * 0.16;
      // Steering: the rocket glides towards the finger (or the arrow keys).
      const K = this.keys, ks = 520 * dt * k;
      if (K.u || K.d || K.l || K.r) { this.aim = { x: SA.clamp(r.x + 40 + (K.r ? ks * 9 : 0) - (K.l ? ks * 9 : 0), 0, SA.W), y: r.y + (K.d ? ks * 9 : 0) - (K.u ? ks * 9 : 0) }; }
      const ty = this.aim ? SA.clamp(this.aim.y, this.top() - 20, H - 45) : H * 0.5 + Math.sin(this.t) * 40;
      const tx = this.aim ? SA.clamp(this.aim.x - 40, SA.W * 0.09, SA.W * 0.55) : SA.W * 0.2;
      const oy = r.y;
      r.y = SA.lerp(r.y, ty, 1 - Math.pow(0.0008, dt)); r.x = SA.lerp(r.x, tx, 1 - Math.pow(0.01, dt));
      r.vy = SA.lerp(r.vy, (r.y - oy) / Math.max(dt, 0.001), 0.2);
      const trail = this.warp > 0 ? SA.pick(COL) : null;
      if (trail) for (let i = 0; i < 2; i++) this.fx.list.push({ kind: 'sparkle', x: r.x - 46 * k, y: r.y + SA.rand(-12, 12), vx: -v * 0.6, vy: SA.rand(-30, 30), life: 0, max: 0.6, size: SA.rand(6, 11), rot: 0, color: trail });
      else this.fx.spawn('puff', r.x - 46 * k, r.y, 1, { vx: -v * 0.7, vy: 0 });

      this.spawnT -= dt * (v / (320 * k)); this.letterT -= dt; this.powT -= dt;
      if (this.spawnT <= 0) { this.spawnT = SA.rand(0.9, 1.5); if (Math.random() < 0.62) this.spawnStars(); else { this.spawnRock(); if (this.wi > 1) this.spawnRock(); } }
      if (this.letterT <= 0 && !this.items.some(i => i.k === 'letter' && !i.bad)) { this.letterT = 1.1; this.spawnLetter(); }
      if (this.powT <= 0) { this.powT = SA.rand(11, 16); this.items.push({ k: 'pow', p: SA.pick(['magnet', 'shield', 'warp']), x: SA.W + 60, y: SA.rand(this.top() + 20, H - 80), r: 30, a: 0 }); }

      for (const it of this.items) {
        it.x -= (v + (it.vx || 0)) * dt;
        it.a += dt * (it.sp || 2);
        if (it.y0) it.y = it.y0 + Math.sin(this.t * 2 + it.a * 0.01) * 16;
        if (it.vy) { it.y += it.vy * dt; it.vy *= 0.97; }
        const dx = r.x - it.x, dy = r.y - it.y, d = Math.hypot(dx, dy);
        if ((it.k === 'star' && (this.magnet > 0 || this.warp > 0) && d < 300 * k) || (it.k === 'letter' && !it.bad && this.magnet > 0 && d < 240 * k)) { const f = Math.min(1, dt * 9); it.x += dx * f; it.y += dy * f; if (it.y0) it.y0 += dy * f; }
        if (!it.hit && d < it.r + 30 * k) this.touch(it);
      }
      this.items = this.items.filter(i => !i.gone && i.x > -140);
    }

    touch(it) {
      const r = this.r;
      if (it.k === 'star') {
        it.gone = true; this.got++; this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo);
        SA.audio.coin(this.combo);
        this.fx.spawn('sparkle', it.x, it.y, 4);
        if (this.combo % 10 === 0) { this.fx.text(r.x + 60, r.y - 96, 'Combo ' + this.combo + '!', SA.pick(COL)); this.got += 3; }
        this.info();
      } else if (it.k === 'letter') {
        if (it.bad) { it.hit = true; it.vy = (it.y < r.y ? -1 : 1) * 320; it.y0 = 0; SA.audio.play('boing'); return; }
        it.gone = true; this.li++; this.flash = 0.4;
        SA.audio.letter(this.li - 1);
        this.fx.spawn('sparkle', it.x, it.y, 16, { color: '#ffd84d' });
        this.fx.text(it.x, it.y - 30, it.ch, '#fff3b0');
        this.letterT = 0.9;
        if (this.li >= this.word.length) this.wordDone();
      } else if (it.k === 'pow') {
        it.gone = true;
        this[it.p] = it.p === 'warp' ? 4 : 8;
        SA.audio.play(it.p === 'warp' ? 'warpup' : 'power');
        this.fx.spawn('sparkle', it.x, it.y, 18, { color: '#9ff0ff' });
        this.fx.text(r.x + 70, r.y - 56, { magnet: 'Star magnet!', shield: 'Bubble shield!', warp: 'Rainbow boost!' }[it.p], '#bff4ff');
      } else if (it.k === 'rock') {
        it.hit = true;
        if (this.shield > 0 || this.warp > 0) {
          it.gone = true; this.got += 2; this.info();
          SA.audio.play('crack'); this.fx.spawn('sparkle', it.x, it.y, 14, { color: '#d8c8b8' }); this.fx.text(it.x, it.y, 'Pow! +2', '#ffe066');
          return;
        }
        it.vy = (it.y < r.y ? -1 : 1) * 260;
        this.combo = 0; this.bumps++; this.wob = 1; if (!SA.calm()) this.shake = 1;
        this.speed *= 0.35;
        SA.audio.play('bump');
        this.fx.text(r.x + 40, r.y - 46, SA.pick(['Bonk!', 'Oops!', 'Boing!']), '#ffb08a');
      }
    }

    wordDone() {
      const [w, e, mean] = this.words[this.wi], d = SA.state.dash;
      d.words[w] = 1; SA.save();
      this.got += 10; this.info(); this.warp = 2.6; this.big = { w, e, t: 0 };
      SA.audio.play('word'); SA.celebrate(50);
      SA.ui.hint(e + ' ' + w[0] + w.slice(1).toLowerCase() + '! ' + mean, 5);
      this.wi++; this.li = 0; this.letterT = 3.6; this.worldX = SA.W * 1.2;
      this.sky = SKIES[(SKIES.indexOf(this.sky) + 1) % SKIES.length];
      if (this.wi >= this.words.length) this.finish();
    }
    finish() {
      const d = SA.state.dash;
      this.wi = this.words.length - 1; this.li = this.word.length;
      this.phase = 'end'; this.done = 0; this.items = [];
      this.record = this.got > d.best; d.best = Math.max(d.best, this.got); d.trips++;
      SA.save();
      setTimeout(() => { if (SA.scene === this) { SA.audio.play('tada'); SA.celebrate(140); } }, 700);
      if (SA.stats) SA.stats.finished('dash', 0);
    }

    draw(ctx) {
      const W = SA.W, H = SA.H, t = this.t, k = H / 720, r = this.r;
      ctx.save();
      if (this.shake > 0) ctx.translate(Math.sin(t * 70) * 9 * this.shake, Math.cos(t * 59) * 7 * this.shake);
      SA.spaceBg(ctx, '#060820', '#1a1040', this.sky);
      this.stars.draw(ctx, t, this.dist * 0.25);
      const world = this.words[Math.min(this.wi, this.words.length - 1)][3];
      if (this.worldX > -W * 0.3) SA.drawBody(ctx, world, this.worldX, H * 0.62, H * (world === 'saturn' ? 0.17 : 0.25), { t, lx: -0.7, ly: -0.5 });
      // Speed lines.
      const n = SA.calm() ? 0 : this.warp > 0 ? 46 : 14, rnd = SA.seeded(5);
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const y = rnd() * H, sp = 1 + rnd() * 1.6, len = (this.warp > 0 ? 190 : 60) * sp * k, x = W + 200 - ((rnd() * W * 2 + this.dist * sp * 1.3) % (W + 500));
        ctx.strokeStyle = this.warp > 0 ? SA.rgba(COL[i % COL.length], 0.45) : 'rgba(200,215,255,0.16)'; ctx.lineWidth = this.warp > 0 ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      }
      for (const it of this.items) this.drawItem(ctx, it, t, k);
      this.fx.draw(ctx);
      if (this.magnet > 0) { ctx.strokeStyle = 'rgba(255,120,150,' + (0.25 + 0.15 * Math.sin(t * 8)) + ')'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -t * 60; SA.circle(ctx, r.x, r.y, 120 * k); ctx.stroke(); ctx.setLineDash([]); }
      const tilt = SA.clamp(r.vy * 0.0011, -0.6, 0.6) + Math.sin(this.wob * 20) * 0.4 * this.wob;
      SA.drawRocket(ctx, r.x, r.y, 0.82 * k, Math.PI / 2 + tilt, { t, flame: this.warp > 0 ? 1.3 : 0.9 });
      if (this.shield > 0) {
        const fade = Math.min(1, this.shield), g = ctx.createRadialGradient(r.x - 14, r.y - 18, 8, r.x, r.y, 62 * k);
        g.addColorStop(0, 'rgba(190,245,255,0.05)'); g.addColorStop(1, 'rgba(120,220,255,' + 0.42 * fade + ')');
        ctx.fillStyle = g; SA.circle(ctx, r.x, r.y, 62 * k); ctx.fill(); ctx.strokeStyle = 'rgba(220,250,255,' + 0.8 * fade + ')'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      ctx.restore();
      this.drawWord(ctx, k, t);
      if (this.phase === 'end') this.drawEnd(ctx, k, t);
    }

    drawItem(ctx, it, t, k) {
      if (it.k === 'star') {
        const s = it.r * k * (1 + 0.1 * Math.sin(t * 6 + it.a));
        ctx.save(); ctx.translate(it.x, it.y); ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(t * 2.2 + it.a * 0.4)), 1);
        ctx.fillStyle = 'rgba(255,220,90,0.2)'; SA.circle(ctx, 0, 0, s * 1.6); ctx.fill();
        SA.starPath(ctx, 0, 0, s, 0.5, 5); const g = ctx.createLinearGradient(0, -s, 0, s); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#ffb31f'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#c97a00'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      } else if (it.k === 'rock') {
        SA.drawRock(ctx, it.x, it.y, it.r * k, { rot: it.a, seed: it.seed });
      } else if (it.k === 'letter') {
        const R = it.r * k, pu = 1 + 0.05 * Math.sin(t * 5);
        if (!it.bad) { const g = ctx.createRadialGradient(it.x, it.y, R * 0.6, it.x, it.y, R * 2.1); g.addColorStop(0, 'rgba(255,216,77,0.55)'); g.addColorStop(1, 'rgba(255,216,77,0)'); ctx.fillStyle = g; SA.circle(ctx, it.x, it.y, R * 2.1); ctx.fill(); }
        const g = ctx.createRadialGradient(it.x - R * 0.35, it.y - R * 0.4, R * 0.1, it.x, it.y, R * pu);
        const c = it.bad ? ['#b9c2ea', '#5b659c'] : ['#fff8c8', '#ffb81f'];
        g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); ctx.fillStyle = g; SA.circle(ctx, it.x, it.y, R * pu); ctx.fill();
        ctx.strokeStyle = it.bad ? '#dfe4ff' : '#fff'; ctx.lineWidth = 4 * k; ctx.stroke();
        SA.label(ctx, it.ch, it.x, it.y + 2, 42 * k, it.bad ? '#2a3160' : '#5a3200', { stroke: false, weight: 900 });
      } else {
        const R = it.r * k;
        ctx.save(); ctx.translate(it.x, it.y + Math.sin(t * 3) * 8);
        ctx.fillStyle = 'rgba(120,230,255,0.22)'; SA.circle(ctx, 0, 0, R * 1.5); ctx.fill();
        ctx.fillStyle = '#17265c'; SA.circle(ctx, 0, 0, R); ctx.fill(); ctx.strokeStyle = '#8fe9ff'; ctx.lineWidth = 3.5; ctx.stroke();
        SA.emojiCached(ctx, { magnet: '🧲', shield: '🛡️', warp: '🌈' }[it.p], 0, 0, R * 1.05);
        ctx.restore();
      }
    }

    // The word being spelled, along the top.
    drawWord(ctx, k, t) {
      const w = this.word, s = Math.min(52, 470 / w.length) * k, gap = 7 * k, n = w.length, x0 = SA.W / 2 - ((n - 1) * (s + gap)) / 2 + 20 * k, y = 46 * k;
      SA.emojiCached(ctx, this.words[Math.min(this.wi, this.words.length - 1)][1], x0 - s * 1.15, y, s * 0.8);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (s + gap), on = i < this.li, next = i === this.li, up = next ? Math.sin(t * 5) * 2.5 : 0;
        SA.rrect(ctx, x - s / 2, y - s / 2 + up, s, s, 11 * k);
        if (on) { const g = ctx.createLinearGradient(0, y - s / 2, 0, y + s / 2); g.addColorStop(0, '#fff09a'); g.addColorStop(1, '#ffb91f'); ctx.fillStyle = g; } else ctx.fillStyle = 'rgba(14,16,58,0.72)';
        ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = on ? '#fff' : next ? '#ffd84d' : 'rgba(170,185,255,0.45)'; ctx.stroke();
        SA.label(ctx, w[i], x, y + up + 1, s * 0.66, on ? '#5a3200' : next ? '#ffe58a' : 'rgba(200,210,255,0.5)', { stroke: false, weight: 900 });
      }
      // Progress dots: one per word of this trip.
      for (let i = 0; i < this.words.length; i++) { const x = SA.W / 2 + (i - (this.words.length - 1) / 2) * 22 * k; ctx.fillStyle = i < this.wi || this.phase === 'end' ? '#58d68a' : i === this.wi ? '#ffd84d' : 'rgba(170,185,255,0.35)'; SA.circle(ctx, x, y + s * 0.5 + 17 * k, 5 * k); ctx.fill(); }
    }

    drawEnd(ctx, k, t) {
      const u = SA.easeBack(SA.clamp((this.done - 0.6) / 0.45, 0, 1));
      if (this.done < 0.6) return;
      const W = SA.W, H = SA.H, w = 520 * k, h = 400 * k;
      ctx.fillStyle = 'rgba(5,6,28,' + 0.5 * Math.min(1, u) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(W / 2, H * 0.52); ctx.scale(u, u);
      SA.rrect(ctx, -w / 2, -h / 2, w, h, 34 * k); const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#3b2f9c'); g.addColorStop(1, '#17144f'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 5 * k; ctx.stroke();
      SA.label(ctx, this.record ? 'New record!' : 'Great flying!', 0, -h * 0.36, 42 * k, '#ffe58a', { weight: 900 });
      SA.starPath(ctx, -84 * k, -h * 0.13, 38 * k, 0.5, 5); ctx.fillStyle = '#ffc928'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * k; ctx.stroke();
      SA.label(ctx, String(Math.round(this.got * SA.clamp((this.done - 0.8) / 0.9, 0, 1))), 40 * k, -h * 0.13, 70 * k, '#fff', { weight: 900 });
      SA.label(ctx, 'Best: ' + SA.state.dash.best + '    Longest combo: ' + this.bestCombo, 0, h * 0.045, 20 * k, '#cfd6ff', { stroke: false });
      SA.label(ctx, this.words.map(x => x[1]).join('   '), 0, h * 0.165, 34 * k, '#fff', { stroke: false });
      const bw = 270 * k, bh = 66 * k, by = h * 0.35; SA.rrect(ctx, -bw / 2, by - bh / 2, bw, bh, bh / 2); const b = ctx.createLinearGradient(0, by - bh / 2, 0, by + bh / 2); b.addColorStop(0, '#fff09a'); b.addColorStop(1, '#ffc21f'); ctx.fillStyle = b; ctx.fill();
      SA.label(ctx, 'Fly again', 0, by + 1, 30 * k, '#4a2d00', { stroke: false, weight: 900 });
      ctx.restore();
      this.btn = { x: W / 2, y: H * 0.52 + by, w: bw, h: bh };
    }
  }
  SA.DashScene = DashScene;
})(window.SA);
