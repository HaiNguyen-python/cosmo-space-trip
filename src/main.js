// Boot, resize, input routing, scene transitions and the main loop.
(function (SA) {
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const fade = document.getElementById('fade');
  // Screen-wide confetti draws on its own layer above the panels (lower resolution is fine).
  const fxCanvas = document.getElementById('fx');
  const fxCtx = fxCanvas.getContext('2d');
  let dpr = 1, scale = 1, fxDpr = 1, fxDirty = false;

  // Logical height is 720 (600 on short phone screens so everything draws bigger there);
  // width follows the screen shape, from iPad 4:3 up to wide phones.
  function resize() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    SA.H = vh < 520 ? 600 : 720;
    const minW = SA.H * 1.333, maxW = SA.H * 2.22;
    const want = SA.H * (vw / vh);
    SA.W = Math.round(SA.clamp(want, minW, maxW));
    let cw = vw, ch = vh;
    if (want < minW) ch = (vw * SA.H) / minW;
    else if (want > maxW) cw = (vh * maxW) / SA.H;
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    canvas.style.left = (vw - cw) / 2 + 'px';
    canvas.style.top = (vh - ch) / 2 + 'px';
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    dpr = Math.max(Math.min(dpr, 0.9), dpr * (SA.quality || 1));   // eased down on slow devices, but text stays readable
    // Big computer screens (a full-screen 4K monitor) would mean a huge canvas to repaint every
    // frame; above about an iPad Pro's pixel count the drawing resolution is eased down instead.
    const MAX_PX = 6.2e6;
    if (cw * ch * dpr * dpr > MAX_PX) dpr = Math.max(1, Math.sqrt(MAX_PX / (cw * ch)));
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = cw / SA.W;
    SA.pixelScale = dpr * scale;   // device pixels per logical unit (for baked layers)
    fxDpr = Math.min(dpr, 1.5);
    fxCanvas.style.cssText = 'width:' + cw + 'px;height:' + ch + 'px;left:' + (vw - cw) / 2 + 'px;top:' + (vh - ch) / 2 + 'px';
    fxCanvas.width = Math.round(cw * fxDpr);
    fxCanvas.height = Math.round(ch * fxDpr);
    fxDirty = true;
    if (SA.scene && SA.scene.resize) SA.scene.resize();
  }
  window.addEventListener('resize', resize);

  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SA.W, y: ((e.clientY - r.top) / r.height) * SA.H };
  }

  // Only the first finger of each touch steers the game. Children often rest a second finger
  // or a palm on the iPad; mixing its positions into a drag made Earth spin twice as far and
  // lifting either finger ended the drag. The browser marks the first finger of every new
  // touch as primary, so a new touch always takes over and nothing can get stuck.
  let activeId = null;
  canvas.addEventListener('pointerdown', e => {
    SA.audio.init();
    if (!e.isPrimary) return;
    activeId = e.pointerId;
    if (!SA.scene || SA.ui.blocking() || SA.transitioning) return;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = toLocal(e);
    if (SA.critters.tap(p.x, p.y)) return;   // found a shy critter peeking in
    if (SA.scene.onDown) SA.scene.onDown(p.x, p.y);
  });
  canvas.addEventListener('pointermove', e => {
    if (activeId !== null && e.pointerId !== activeId) return;
    const p = toLocal(e);
    if (e.pointerType === 'mouse') { SA.look.tx = SA.clamp((p.x / SA.W) * 2 - 1, -1, 1); SA.look.ty = SA.clamp((p.y / SA.H) * 2 - 1, -1, 1); }
    canvas.style.cursor = SA.scene && SA.scene.hover && SA.scene.hover(p.x, p.y) ? 'pointer' : '';
    if (SA.scene && SA.scene.onMove) SA.scene.onMove(p.x, p.y);
  });
  const up = e => {
    if (activeId !== null && e.pointerId !== activeId) return;
    activeId = null;
    const p = toLocal(e);
    if (SA.scene && SA.scene.onUp) SA.scene.onUp(p.x, p.y);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  document.addEventListener('pointerdown', e => { SA.audio.init(); if (e.target.closest && e.target.closest('button')) SA.audio.play('tap'); }, true);
  // Keyboard: space jumps / continues, for testing on a computer.
  window.addEventListener('keydown', e => {
    if (e.code !== 'Space' || !SA.scene) return;
    e.preventDefault();
    if (SA.ui.blocking()) { const n = document.getElementById('btnNext'); if (!document.getElementById('cosmoTalk').hidden && !n.hidden) n.click(); return; }
    if (!e.repeat && SA.scene.onDown) SA.scene.onDown(SA.W / 2, SA.H / 2);
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space' && SA.scene && SA.scene.onUp) SA.scene.onUp(SA.W / 2, SA.H / 2);
  });

  SA.setScene = function (scene, opts) {
    if (SA.scene && SA.scene.exit) SA.scene.exit();
    SA.scene = scene;
    scene.enter(opts || {});
    if (SA.stats) SA.stats.scene(scene);   // website only: anonymous play counts (src/stats.js)
  };

  // Fade to black, swap scenes, fade back in. Returns false (and does nothing) if another
  // transition is already running, so callers that must leave can simply try again.
  SA.go = function (scene, opts) {
    if (SA.transitioning) return false;
    SA.transitioning = true;
    fade.classList.add('on');
    setTimeout(() => {
      // Even if the new scene throws while opening, lift the fade and unblock input.
      try { SA.setScene(scene, opts); } catch (e) { console.error('scene error', e); }
      finally {
        fade.classList.remove('on');
        setTimeout(() => { SA.transitioning = false; }, 350);
      }
    }, 380);
    return true;
  };

  // Shared end of every planet mission: quiz, then the fact card, then back to the map.
  // missionStars (1-3) is how well the mission went; the quiz adds more.
  SA.finishPlanet = async function (id, missionStars) {
    if (SA.scene !== SA[id]) return;   // the player already went back to the map
    const b = SA.BODY[id];
    const quizStars = await SA.ui.quiz(b.quiz);
    if (SA.stats) SA.stats.finished(id, (missionStars || 3) + (quizStars || 0));
    const unlocked = SA.recordStars(id, missionStars || 3, quizStars);
    if (unlocked.length) SA.state.wardNew = true;
    const isNew = SA.giveCard(id);
    const first = !SA.state.done[id];
    if (first) SA.state.baseNew = true;   // a new souvenir sticker for the Space Base
    SA.state.done[id] = true;
    SA.state.at = id;
    SA.save();
    SA.ui.updateHud();
    await SA.ui.card(id, { isNew });
    SA.go(SA.map, { completed: id, unlocked, first });
  };

  // ★★☆ style text for banners.
  SA.starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  SA.screenFx = new SA.Particles();
  SA.celebrate = n => {
    SA.screenFx.confetti(SA.calm() ? Math.round(n * 0.3) : n);
    // Big moments (mission complete, Grand Tour) also fire party poppers from the corners.
    if (n >= 100 && !SA.calm()) SA.screenFx.cannons(Math.round(n * 0.5));
  };

  // ---------- Boot ----------
  async function boot() {
    await SA.native.restore();
    // Website only: finish a HaiEduTech sign-in and take the online progress if it is further along.
    if (SA.account) await SA.account.beforeLoad();
    SA.load();
    SA.audio.setMuted(SA.state.muted);
    SA.audio.setMusicOn(SA.state.music !== false);
    SA.ui.init();
    SA.title = new SA.TitleScene();
    SA.map = new SA.MapScene();
    SA.flight = new SA.FlightScene();
    SA.earth = new SA.EarthScene();
    SA.mars = new SA.MarsScene();
    SA.jupiter = new SA.JupiterScene();
    SA.saturn = new SA.SaturnScene();
    SA.venus = new SA.VenusScene();
    SA.mercury = new SA.MercuryScene();
    SA.uranus = new SA.UranusScene();
    SA.neptune = new SA.NeptuneScene();
    SA.moon = new SA.MoonScene();
    SA.seasons = new SA.SeasonsScene();
    SA.belt = new SA.BeltScene();
    SA.sun = new SA.SunScene();
    SA.comet = new SA.CometScene();
    SA.sky = new SA.SkyScene();
    SA.iss = new SA.IssScene();
    SA.workshop = new SA.WorkshopScene();
    SA.playground = new SA.PlaygroundScene();
    SA.europa = new SA.EuropaScene();
    SA.galaxy = new SA.GalaxyScene();
    SA.garden = new SA.GardenScene();
    SA.titan = new SA.TitanScene();
    SA.journal = new SA.JournalScene();
    SA.postcard = new SA.PostcardScene();
    SA.quizshow = new SA.QuizShowScene();
    SA.song = new SA.SongScene();
    SA.marsbase = new SA.MarsBaseScene();
    SA.camp = new SA.CampScene();
    SA.base = new SA.BaseScene();
    SA.viewer = new SA.ViewerScene();
    SA.dash = new SA.DashScene();
    SA.cosmos = new SA.CosmosScene();
    resize();
    SA.setScene(SA.title);
    if (SA.account) SA.account.afterLoad();
    // Website, signed-in players: "learning right now" across HaiEduTech (see presence.js).
    if (SA.presence) SA.presence.start();
    requestAnimationFrame(frame);
    requestAnimationFrame(() => SA.native.ready());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { SA.save(); SA.voice.stop(); SA.audio.suspend(); }
    else SA.audio.resume();
  });
  window.addEventListener('pagehide', SA.save);

  let last = performance.now();
  // One unexpected error must never freeze the game: it is reported once to the console and
  // the next frame is always scheduled.
  let frameErrors = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    try {
      step(now);
    } catch (e) {
      if (frameErrors++ < 3) console.error('frame error', e);
    }
  }
  // Slower devices: if frames keep taking too long, everything is drawn a little less sharp (twice
  // at most) instead of letting the game stutter.
  SA.quality = 1;
  let slow = 0, behind = 0;
  function watchSpeed(ms) {
    if (ms > 250 || SA.transitioning) return;   // a hidden tab or a scene opening
    slow = SA.clamp(slow + (ms > 32 ? ms / 1000 : -ms / 1500), 0, 9);
    if (slow > 4 && SA.quality > 0.6) { slow = 0; SA.quality *= 0.75; resize(); }
  }
  function step(now) {
    watchSpeed(now - last);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const lk = Math.min(1, dt * 2.5), calm = SA.calm();
    SA.look.x += ((calm ? 0 : SA.look.tx) - SA.look.x) * lk; SA.look.y += ((calm ? 0 : SA.look.ty) - SA.look.y) * lk;
    SA.scene.update(dt);
    SA.critters.update(dt);
    SA.screenFx.update(dt);
    SA.ui.tick(dt);
    SA.audio.tick();
    // Behind an open panel the scene is blurred anyway, so it is only repainted every third frame.
    behind = SA.ui.panelOpen() ? (behind + 1) % 3 : 0;
    if (!behind) {
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.clearRect(0, 0, SA.W, SA.H);
      SA.scene.draw(ctx);
      SA.critters.draw(ctx);
    }
    // The confetti layer is only redrawn while something is on it (and once more to clear it).
    if (SA.screenFx.list.length || fxDirty) {
      fxCtx.setTransform(fxDpr * scale, 0, 0, fxDpr * scale, 0, 0);
      fxCtx.clearRect(0, 0, SA.W, SA.H);
      SA.screenFx.draw(fxCtx);
      fxDirty = SA.screenFx.list.length > 0;
    }
  }
  boot();
})(window.SA);
