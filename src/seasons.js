// Bonus mission: "Seasons" (from Earth's card once Earth is explored). Earth goes around the Sun
// with its axis tilted, always pointing the same way. The child drags Earth around its orbit to the
// four glowing season spots, while a window shows the weather at their own home (Northern or
// Southern Hemisphere, from the grown-up setting): summer when their half leans toward the Sun,
// winter when it leans away, spring and autumn in between. Then the big myth-buster: seasons are
// not caused by Earth getting closer to the Sun (Earth is closest in January).
// Facts: NASA Space Place "What Causes the Seasons?", NASA Earth facts, NASA Earth Observatory.
(function (SA) {
  const TAU = Math.PI * 2;
  const TILT = 23.4 * Math.PI / 180;   // NASA: Earth's axis is tilted 23.4 degrees
  const HOLD = 0.4;
  // Orbit angle 0 is to the right of the Sun. The north pole always leans right (+x), so at
  // angle PI (Earth left of the Sun) the north leans toward the Sun: northern summer.
  const STOPS = [
    { a: Math.PI, north: 'summer' },
    { a: Math.PI * 1.5, north: 'autumn' },
    { a: 0, north: 'winter' },
    { a: Math.PI * 0.5, north: 'spring' },
  ];
  const OPPOSITE = { summer: 'winter', winter: 'summer', spring: 'autumn', autumn: 'spring' };
  const LOOK = {
    summer: { name: 'Summer', emoji: '☀️' }, autumn: { name: 'Autumn', emoji: '🍂' },
    winter: { name: 'Winter', emoji: '⛄' }, spring: { name: 'Spring', emoji: '🌸' },
  };

  class SeasonsScene {
    constructor() {
      this.stars = new SA.Starfield(220, 47);
      this.fx = new SA.Particles();
      this.t = 0;
    }

    layout() {
      const W = SA.W, H = SA.H;
      const phone = H < 720;
      this.sun = { x: W * 0.34, y: H * 0.52, r: H * 0.075 };
      this.rx = Math.min(W * 0.26, H * 0.42);
      this.ry = this.rx * 0.5;            // the orbit is seen at a slant
      this.er = H * (phone ? 0.06 : 0.05);
      const ww = Math.min(W * 0.3, H * 0.52);
      this.win = { x: W - ww / 2 - W * 0.03, y: H * 0.5, w: ww, h: ww * 0.82 };
    }
    resize() { this.layout(); }

    home() { return SA.state.hemi === 'south' ? 'south' : 'north'; }
    // The season at the child's home for an orbit angle (south: the opposite of the north).
    seasonAt(a) {
      const n = Math.cos(a) < -0.7 ? 'summer' : Math.cos(a) > 0.7 ? 'winter' : Math.sin(a) < 0 ? 'autumn' : 'spring';
      return this.home() === 'south' ? OPPOSITE[n] : n;
    }
    // How much the child's half leans toward the Sun: 1 (summer) to -1 (winter).
    lean(a) { return (this.home() === 'south' ? 1 : -1) * Math.cos(a); }
    earthPos(a) { return { x: this.sun.x + Math.cos(a) * this.rx, y: this.sun.y + Math.sin(a) * this.ry }; }

    enter() {
      this.visit = (this.visit || 0) + 1;   // timers from an earlier visit must not act on this one
      SA.ui.setScene('game');
      SA.audio.music('earth');
      this.layout();
      this.angle = Math.PI * 0.75;
      this.phase = 'intro';
      this.dragging = false;
      this.visited = {};
      this.n = 0;
      this.holdT = 0;
      this.sinceVisit = 0;
      this.nudged = false;
      this.leaves = [];
      this.updateInfo();
      const half = this.home() === 'south' ? 'south' : 'north';
      SA.ui.banner('Seasons', SA.NICKNAMES.seasons).then(() => SA.scene !== this ? new Promise(() => {}) : SA.ui.say(SA.introLines('seasons', [
        'Why is it hot in summer and cold in winter? Let\'s find out! 🍂',
        'See the stick through Earth? That\'s its axis. Earth is tilted, and it always leans the same way, all year long. 📐',
        'Your home is on the ' + half + ' half of Earth. 🏡 Drag Earth around the Sun to visit all four seasons. The window shows the weather at your home!',
      ]))).then(() => {
        if (SA.scene !== this) return;
        this.phase = 'play';
        SA.ui.hint('Drag Earth around the Sun to a glowing spot! 👆', 0);
      });
    }
    exit() { SA.ui.hideTalk(); this.dragging = false; }

    updateInfo() { SA.ui.setInfo('🍂 Seasons ' + this.n + ' / 4'); }

    // ---------- Input: drag anywhere around the Sun to move Earth along its orbit ----------
    onDown(x, y) {
      if (this.phase !== 'play') return;
      this.dragging = true;
      // Like the Moon mission: the tip makes room once the child starts dragging (on phones it
      // covers the bottom of the orbit). The 🔊 replay was already read aloud.
      SA.ui.hideTalk();
      this.drag(x, y);
    }
    onMove(x, y) { if (this.dragging) this.drag(x, y); }
    onUp() { this.dragging = false; }
    drag(x, y) {
      const dx = (x - this.sun.x) / this.rx, dy = (y - this.sun.y) / this.ry;
      if (Math.hypot(dx, dy) < 0.25 || Math.hypot(dx, dy) > 2.2) return;   // too close to the Sun, or far away
      const a = Math.atan2(dy, dx);
      if (Math.abs(SA.wrapAngle(a - this.angle)) > 0.03 && Math.random() < 0.3) SA.audio.play('spin');
      this.angle = a;
    }

    // ---------- Update ----------
    update(dt) {
      this.t += dt;
      this.fx.update(dt);
      const s = this.seasonAt(this.angle);
      // Falling leaves in the autumn window, snowflakes in winter.
      if (Math.random() < dt * (s === 'autumn' || s === 'winter' ? (SA.calm() ? 2 : 5) : 0)) {
        this.leaves.push({ u: Math.random(), v: 0, sp: 0.12 + Math.random() * 0.1, w: Math.random() * TAU, snow: s === 'winter' });
      }
      for (const l of this.leaves) { l.v += l.sp * dt; l.w += dt * 2; }
      this.leaves = this.leaves.filter(l => l.v < 1 && (l.snow ? s === 'winter' : s === 'autumn'));
      if (this.phase !== 'play') return;
      this.sinceVisit += dt;
      // The nearest season spot not visited yet: hold Earth there for a moment to visit it.
      const tol = SA.easy() ? 0.32 : 0.22;
      const stop = STOPS.find(o => !this.visited[o.north] && Math.abs(SA.wrapAngle(this.angle - o.a)) < tol);
      if (stop) this.holdT += dt; else this.holdT = Math.max(0, this.holdT - dt * 2);
      if (stop && this.holdT >= HOLD) this.visit(stop);
      if (this.sinceVisit > 14 && !this.nudged) {
        this.nudged = true;
        SA.ui.hint('Drag Earth to a glowing spot on its path around the Sun! ✨', 6);
      }
    }

    visit(stop) {
      this.visited[stop.north] = true;
      this.n++;
      this.holdT = 0;
      this.sinceVisit = 0;
      this.nudged = false;
      this.dragging = false;
      this.angle = stop.a;
      this.updateInfo();
      SA.ui.bumpInfo();
      const s = this.seasonAt(stop.a), other = OPPOSITE[s], p = this.earthPos(stop.a);
      SA.audio.play('collect');
      setTimeout(() => SA.audio.play('ding'), 200);
      this.fx.spawn('sparkle', p.x, p.y, SA.calm() ? 10 : 20, { color: '#ffe066' });
      this.fx.text(SA.clamp(p.x, 110, SA.W - 110), p.y - 60, LOOK[s].emoji + ' ' + LOOK[s].name + '!', '#fff3a0');
      const lines = {
        summer: 'SUMMER at your home! ☀️ Your half of Earth leans toward the Sun, so the sunlight hits it more directly. It\'s warm, and the Sun climbs high in the sky.',
        winter: 'WINTER at your home! ⛄ Your half of Earth leans away from the Sun, so the sunlight comes in low and slanted. Brrr, it\'s colder!',
        spring: 'SPRING at your home! 🌸 Neither half of Earth leans toward the Sun. Day and night are about the same length everywhere. It\'s getting warmer!',
        autumn: 'AUTUMN at your home! 🍂 Neither half of Earth leans toward the Sun. Day and night are about the same length everywhere. It\'s getting colder!',
      };
      SA.ui.hint(lines[s] + ' And on the other half of Earth, it\'s ' + LOOK[other].name.toLowerCase() + '!', 0);
      if (this.n >= STOPS.length) {
        this.phase = 'done';
        const visit = this.visit;
        setTimeout(() => { if (SA.scene === this && this.visit === visit) this.finish(); }, 4200);
      }
    }

    async finish() {
      SA.audio.play('cheer');
      SA.celebrate(120);
      await SA.ui.banner('Mission Complete!', '🍂 All 4 seasons visited', 'gold', 3);
      if (SA.scene !== this) return;
      await SA.ui.say([
        'You took Earth all the way around the Sun! That trip takes one whole year. 🎉',
        'Here\'s a surprise: seasons are NOT caused by Earth getting closer to the Sun. Earth is closest to the Sun in January, and that\'s winter in the north! 🤯',
        'It\'s the tilt that makes the seasons! 📐',
      ]);
      SA.finishPlanet('seasons', 3);
    }

    // ---------- Drawing ----------
    draw(ctx) {
      const W = SA.W, H = SA.H, t = this.t;
      SA.spaceBg(ctx, '#05071d', '#141039', 'ocean', 0.6);
      this.stars.draw(ctx, t, 0);
      const sun = this.sun;

      // The orbit (back half first, so Earth passes in front of the Sun at the bottom).
      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = 'rgba(200,210,255,0.35)';
      ctx.lineWidth = 2;
      SA.ellipse(ctx, sun.x, sun.y, this.rx, this.ry); ctx.stroke();
      ctx.setLineDash([]);

      // Season spots on the orbit (glowing until visited).
      for (const o of STOPS) {
        const p = this.earthPos(o.a), s = this.seasonAt(o.a), done = this.visited[o.north];
        const k = SA.calm() ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4 + o.a);
        ctx.fillStyle = done ? 'rgba(126,224,138,0.12)' : 'rgba(255,224,102,' + (0.06 + 0.08 * k) + ')';
        SA.circle(ctx, p.x, p.y, this.er * 1.3); ctx.fill();
        ctx.strokeStyle = done ? 'rgba(126,224,138,0.8)' : 'rgba(255,224,102,' + (0.45 + 0.4 * k) + ')';
        ctx.lineWidth = 3;
        SA.circle(ctx, p.x, p.y, this.er * 1.3 + (done ? 0 : k * 3)); ctx.stroke();
        SA.label(ctx, (done ? '✅ ' : '') + LOOK[s].emoji + ' ' + LOOK[s].name, p.x, p.y + this.er * 1.3 + 18, 15, done ? '#a8f0b8' : '#fff3c4');
      }

      const ep = this.earthPos(this.angle);
      const behind = Math.sin(this.angle) < 0;   // upper half of the slanted orbit is behind the Sun
      if (behind) this.drawEarth(ctx, ep, t);
      SA.drawBody(ctx, 'sun', sun.x, sun.y, sun.r, { t });
      if (!behind) this.drawEarth(ctx, ep, t);

      if (this.phase === 'play' && !this.dragging) {
        const hop = Math.abs(Math.sin(t * 3)) * 8;
        SA.emoji(ctx, '👆', ep.x + this.er + 16, ep.y + this.er + 18 + hop, 30);
      }
      this.drawWindow(ctx, t);
      this.fx.draw(ctx);
    }

    // Earth lit from the Sun, its tilted axis (always leaning right) and a pin at the child's home.
    drawEarth(ctx, p, t) {
      const r = this.er, sun = this.sun;
      const dx = sun.x - p.x, dy = sun.y - p.y, d = Math.hypot(dx, dy) || 1;
      SA.drawBody(ctx, 'earth', p.x, p.y, r, { t, lx: dx / d, ly: dy / d * 0.5 });
      const ax = Math.sin(TILT), ay = -Math.cos(TILT), L = r * 1.65;
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - ax * L, p.y - ay * L); ctx.lineTo(p.x + ax * L, p.y + ay * L); ctx.stroke();
      SA.label(ctx, 'N', p.x + ax * (L + 10), p.y + ay * (L + 10), 13, '#ffe066');
      // Home: a little pin on the child's half (north: upper part, south: lower part).
      const hy = this.home() === 'south' ? 0.5 : -0.5;
      SA.emoji(ctx, '🏡', p.x + ax * r * hy * 0.6 * (this.home() === 'south' ? -1 : 1) + 2, p.y + hy * r * 0.9, 16);
    }

    // The window: the weather at the child's home for where Earth is now.
    drawWindow(ctx, t) {
      const w = this.win, s = this.seasonAt(this.angle), lean = this.lean(this.angle);
      const x0 = w.x - w.w / 2, y0 = w.y - w.h / 2, horizon = y0 + w.h * 0.7;
      ctx.save();
      SA.rrect(ctx, x0, y0, w.w, w.h, 18);
      ctx.clip();
      // Sky: brighter and bluer when the Sun is high.
      const hi = (lean + 1) / 2;
      const quad = { spring: [0, 0], summer: [1, 0], autumn: [0, 1], winter: [1, 1] }[s], sz = SA.art.size('bg-seasons');
      if (sz) {
        const qw = sz[0] / 2, qh = sz[1] / 2, k = Math.max(w.w / qw, w.h / qh);
        ctx.save();
        ctx.translate(w.x - qw * k / 2 - quad[0] * qw * k, y0 + w.h - qh * k - quad[1] * qh * k);
        ctx.beginPath(); ctx.rect(quad[0] * qw * k, quad[1] * qh * k, qw * k, qh * k); ctx.clip();
        SA.art.prop(ctx, 'bg-seasons', sz[0] * k / 2, sz[1] * k, sz[0] * k);
        ctx.restore();
      } else {
      const sky = ctx.createLinearGradient(0, y0, 0, horizon);
      sky.addColorStop(0, s === 'winter' ? '#9fb7d8' : 'rgb(' + Math.round(80 - hi * 30) + ',' + Math.round(150 + hi * 30) + ',' + Math.round(225 + hi * 20) + ')');
      sky.addColorStop(1, s === 'winter' ? '#e4ecf7' : '#d6f0ff');
      ctx.fillStyle = sky;
      ctx.fillRect(x0, y0, w.w, w.h);
      }
      // The Sun: high in summer, low in winter, with its path over the day as a faint arc.
      const sunY = horizon - (0.18 + 0.6 * hi) * (horizon - y0), sunX = x0 + w.w * (sz ? 0.5 : 0.3);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0 + w.w * 0.04, horizon); ctx.quadraticCurveTo(sunX, sunY - (horizon - sunY) * 0.9, x0 + w.w * 0.62, horizon); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,230,120,0.45)';
      SA.circle(ctx, sunX, sunY, w.w * 0.085); ctx.fill();
      ctx.fillStyle = '#ffd84d';
      SA.circle(ctx, sunX, sunY, w.w * 0.055); ctx.fill();
      // Ground: green grass, or snow in winter.
      if (sz) { /* house and tree are in the picture */ } else {
      ctx.fillStyle = s === 'winter' ? '#f4f8ff' : s === 'autumn' ? '#8dbb5a' : '#6fcf6a';
      ctx.fillRect(x0, horizon, w.w, w.h);
      // A house.
      const hx = x0 + w.w * 0.32, hs = w.w * 0.16;
      ctx.fillStyle = '#ffe8c4';
      ctx.fillRect(hx - hs / 2, horizon - hs * 0.8, hs, hs * 0.8);
      ctx.fillStyle = s === 'winter' ? '#ffffff' : '#e5605f';
      ctx.beginPath(); ctx.moveTo(hx - hs * 0.62, horizon - hs * 0.78); ctx.lineTo(hx, horizon - hs * 1.3); ctx.lineTo(hx + hs * 0.62, horizon - hs * 0.78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a5a3a';
      ctx.fillRect(hx - hs * 0.1, horizon - hs * 0.4, hs * 0.2, hs * 0.4);
      // A tree that changes with the season.
      const tx = x0 + w.w * 0.72, th = w.h * 0.34;
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(tx - th * 0.06, horizon - th * 0.75, th * 0.12, th * 0.75);
      if (s === 'winter') {
        ctx.strokeStyle = '#7a5230';
        ctx.lineWidth = 3;
        for (const [a, l] of [[-0.7, 0.35], [0.6, 0.32], [-0.2, 0.42], [0.25, 0.3]]) {
          ctx.beginPath(); ctx.moveTo(tx, horizon - th * 0.6); ctx.lineTo(tx + Math.sin(a) * th * l, horizon - th * 0.6 - Math.cos(a) * th * l); ctx.stroke();
        }
      } else {
        const leaf = s === 'summer' ? '#2f9e44' : s === 'autumn' ? '#e8892b' : '#74c96a';
        ctx.fillStyle = leaf;
        for (const [ox, oy, rr] of [[0, -0.95, 0.32], [-0.22, -0.78, 0.26], [0.22, -0.78, 0.26]]) { SA.circle(ctx, tx + ox * th, horizon + oy * th, rr * th); ctx.fill(); }
        if (s === 'spring') {
          ctx.fillStyle = '#ffb3d1';
          for (let i = 0; i < 9; i++) { SA.circle(ctx, tx + Math.cos(i * 2.4) * th * 0.28, horizon - th * 0.88 + Math.sin(i * 1.7) * th * 0.2, th * 0.045); ctx.fill(); }
        }
      }
      }
      // Falling leaves or snow.
      for (const l of this.leaves) {
        const lx = x0 + w.w * l.u + Math.sin(l.w) * 8, ly = y0 + w.h * l.v;
        ctx.fillStyle = l.snow ? '#ffffff' : '#e8892b';
        SA.circle(ctx, lx, ly, l.snow ? 3 : 4); ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = '#8fa0ff';
      ctx.lineWidth = 5;
      SA.rrect(ctx, x0, y0, w.w, w.h, 18); ctx.stroke();
      SA.label(ctx, '🏡 At your home (' + this.home() + ' half)', w.x, y0 - 18, 16, '#e8ecff');
      SA.label(ctx, LOOK[s].emoji + ' ' + LOOK[s].name, w.x, y0 + w.h + 24, 22, '#fff3a0');
    }
  }
  SA.SeasonsScene = SeasonsScene;
})(window.SA);
