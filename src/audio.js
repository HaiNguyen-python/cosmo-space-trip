// Synthesized sound effects (no audio files) and Cosmo's read-aloud voice.
(function (SA) {
  const quietly = p => { if (p && p.catch) p.catch(() => {}); };
  let ac = null, master = null, noiseBuf = null, muted = false, room = null;

  function tone(freq, dur, type, vol, freqEnd, delay) {
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); out(g);
    o.start(t); o.stop(t + dur + 0.03);
  }

  // Every effect goes to the speakers, plus a little into the "space hall" (reverb).
  function out(g, send) {
    g.connect(master);
    if (!room) return;
    const s = ac.createGain();
    s.gain.value = send == null ? 0.22 : send;
    g.connect(s); s.connect(room);
  }

  // A glassy bell (two-operator FM): the sparkle in rewards, letters and the music's tunes.
  function bell(f, dur, vol, delay, bright, dest) {
    const t = Math.max(ac.currentTime, dest ? delay : ac.currentTime + (delay || 0));
    const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    o.frequency.value = f; m.frequency.value = f * 3.01;
    mg.gain.setValueAtTime(f * (bright == null ? 1.1 : bright), t);
    mg.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + dur * 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    m.connect(mg); mg.connect(o.frequency); o.connect(g);
    if (dest) g.connect(dest); else out(g, 0.4);
    o.start(t); m.start(t); o.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
  }
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

  function noise(dur, vol, freq, delay, type, freqEnd) {
    const t = ac.currentTime + (delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.setValueAtTime(freq || 1000, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + Math.min(0.05, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); out(g);
    src.start(t, Math.random()); src.stop(t + dur + 0.03);
  }

  const SFX = {
    click() { tone(520, 0.05, 'triangle', 0.09, 780); noise(0.025, 0.05, 3500, 0, 'highpass'); },
    pop() { tone(420, 0.09, 'sine', 0.17, 1250); tone(1250, 0.05, 'triangle', 0.05, 1800, 0.05); },
    blip() { bell(1046, 0.16, 0.06, 0, 0.5); },
    launch() { noise(1.7, 0.34, 140, 0, 'bandpass', 2600); noise(1.5, 0.22, 90, 0, 'lowpass', 500); tone(70, 1.4, 'sawtooth', 0.06, 420); tone(140, 1.3, 'triangle', 0.07, 840, 0.05); [0, 1, 2, 3].forEach(i => bell(784 * Math.pow(1.26, i), 0.5, 0.03, 0.7 + i * 0.09)); },
    whoosh() { noise(0.75, 0.2, 260, 0, 'bandpass', 2600); noise(0.5, 0.06, 5000, 0.12, 'highpass'); tone(180, 0.5, 'sine', 0.05, 520); },
    ding() { bell(1318, 0.7, 0.12); bell(1760, 0.9, 0.09, 0.09); },
    collect() { [988, 1319, 1760].forEach((f, i) => bell(f, 0.5, 0.09, i * 0.055, 0.8)); },
    jump() { tone(220, 0.45, 'sine', 0.18, 660); },
    land() { noise(0.18, 0.12, 400); },
    bump() { tone(140, 0.2, 'square', 0.1, 70); noise(0.12, 0.14, 600); },
    wrong() { tone(330, 0.16, 'triangle', 0.12, 260); tone(260, 0.2, 'triangle', 0.1, 220, 0.14); },
    cheer() { [523, 659, 784, 1047, 1319].forEach((f, i) => { bell(f, 0.8, 0.1, i * 0.075); tone(f / 2, 0.2, 'triangle', 0.07, null, i * 0.075); }); [523, 659, 784].forEach(f => tone(f, 0.9, 'triangle', 0.05, null, 0.42)); },
    card() { [784, 988, 1175, 1568, 1976].forEach((f, i) => bell(f, 1.1, 0.08, i * 0.09)); noise(1.1, 0.04, 6000, 0.1, 'highpass'); },
    crow() { tone(600, 0.15, 'sawtooth', 0.08, 900); tone(900, 0.5, 'sawtooth', 0.07, 700, 0.16); },
    hoot() { tone(420, 0.25, 'sine', 0.18, 380); tone(400, 0.4, 'sine', 0.16, 340, 0.35); },
    lullaby() { [659, 587, 523].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.3)); },
    spin() { noise(0.12, 0.05, 1800, 0, 'bandpass'); },
    shutter() { noise(0.05, 0.25, 3000, 0, 'highpass'); noise(0.06, 0.18, 2000, 0.09, 'highpass'); tone(1800, 0.08, 'square', 0.04, null, 0.02); },
    giggle() { [880, 1046, 932, 1174, 1046, 1318].forEach((f, i) => tone(f, 0.09, 'triangle', 0.09, f * 1.15, i * 0.07)); },
    ping() { tone(1500, 0.5, 'sine', 0.08, 900); tone(2200, 0.25, 'sine', 0.04, null, 0.05); },
    zap() { noise(0.35, 0.3, 4000, 0, 'highpass', 600); tone(900, 0.3, 'sawtooth', 0.08, 120); },
    // A critter's little squeak, and a springy boing.
    squeak() { tone(1200, 0.08, 'sine', 0.1, 1900); tone(1500, 0.1, 'sine', 0.08, 2300, 0.09); },
    boing() { tone(180, 0.35, 'triangle', 0.16, 420); tone(420, 0.25, 'sine', 0.06, 200, 0.12); },
    // Space station snacks, rocket engines, and space rocks landing on the Moon.
    munch() { [0, 0.11, 0.22].forEach((d, i) => noise(0.07, 0.16, 1300 - i * 200, d, 'bandpass')); },
    fizzle() { noise(0.9, 0.14, 2500, 0, 'highpass', 400); tone(300, 0.5, 'triangle', 0.06, 120, 0.2); },
    rumble() { noise(1.6, 0.32, 160, 0, 'lowpass', 900); tone(70, 1.4, 'sawtooth', 0.06, 140); },
    thud() { tone(120, 0.3, 'sine', 0.25, 45); noise(0.35, 0.2, 500, 0, 'lowpass', 120); },
    gulp() { tone(500, 0.12, 'sine', 0.14, 220); tone(260, 0.2, 'sine', 0.12, 140, 0.1); },
    // Underwater bubbles, ice cracking, and a watering can.
    bubble() { [0, 0.07, 0.15].forEach((d, i) => tone(300 + i * 140 + Math.random() * 60, 0.09, 'sine', 0.07, 900 + i * 200, d)); },
    crack() { noise(0.16, 0.22, 2600, 0, 'bandpass', 900); tone(180, 0.12, 'triangle', 0.06, 90, 0.02); },
    pour() { noise(0.9, 0.08, 1400, 0, 'bandpass', 2600); },
    // Mission Control (the quiz show): a buzzer, the wheel's ticks, a drum roll, a fanfare and clapping.
    buzz() { tone(196, 0.28, 'square', 0.07, 185); tone(294, 0.28, 'square', 0.05, 280); },
    tick() { tone(1900, 0.03, 'square', 0.04); },
    drumroll() { for (let i = 0; i < 16; i++) noise(0.06, 0.05 + i * 0.006, 1800, i * 0.07, 'bandpass'); },
    tada() { [523, 659, 784].forEach((f, i) => { tone(f, 0.16, 'sawtooth', 0.045, null, i * 0.11); bell(f * 2, 0.5, 0.06, i * 0.11); }); [523, 659, 784, 1047].forEach(f => { tone(f, 1.1, 'triangle', 0.07, null, 0.36); bell(f * 2, 1.4, 0.05, 0.36); }); noise(1.2, 0.05, 5000, 0.36, 'highpass'); },
    applause() { for (let i = 0; i < 26; i++) noise(0.05, 0.04 + Math.random() * 0.05, 1500 + Math.random() * 2500, Math.random() * 1.4, 'bandpass'); },
    // Buttons: a soft tick as the finger lands; the mouse brushing a planet.
    tap() { tone(900, 0.025, 'triangle', 0.045, 620); },
    hover() { bell(1568, 0.12, 0.018, 0, 0.3); },
    // Planet Explorer 3D pins, ranks and Star Dash.
    found() { [784, 1175, 1568, 2349].forEach((f, i) => bell(f, 0.9, 0.08, i * 0.07)); tone(392, 0.4, 'triangle', 0.08, 784); },
    levelup() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { bell(f, 0.9, 0.08, i * 0.085); tone(f, 0.15, 'sawtooth', 0.03, null, i * 0.085); }); [523, 659, 784, 1047].forEach(f => tone(f, 1.6, 'triangle', 0.06, null, 0.62)); noise(1.6, 0.06, 4000, 0.6, 'highpass'); },
    power() { [0, 1, 2, 3, 4, 5].forEach(i => tone(330 * Math.pow(1.19, i), 0.1, 'square', 0.035, 330 * Math.pow(1.19, i + 1), i * 0.05)); bell(1760, 0.8, 0.07, 0.3); },
    warpup() { noise(1.1, 0.25, 300, 0, 'bandpass', 5000); tone(160, 0.9, 'sawtooth', 0.07, 1280); [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => bell(PENTA[i], 0.4, 0.045, 0.1 + i * 0.05)); },
    word() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { bell(f, 0.7, 0.1, i * 0.09); tone(f / 2, 0.13, 'triangle', 0.08, null, i * 0.09); }); },
    // Building the Mars Base: a clunk as a part locks into place.
    clunk() { tone(160, 0.18, 'square', 0.08, 90); noise(0.12, 0.15, 900, 0.02, 'lowpass'); tone(620, 0.08, 'triangle', 0.05, null, 0.1); },
  };

  // ---------- Generated background music ----------
  // Soft pad chords, picked notes, a bell tune, and a light beat in the livelier places, scheduled ahead of time.
  // Notes are MIDI numbers. Each mood loops a 4-chord progression, 2 bars per chord.
  const MOODS = {
    space: { bpm: 66, plucks: 0.3, chords: [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 55, 62]], scale: [72, 74, 76, 79, 81, 84, 86, 88] },
    earth: { bpm: 72, plucks: 0.38, chords: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], scale: [74, 76, 78, 81, 83, 86, 88] },
    mars: { bpm: 100, plucks: 0.62, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]], scale: [69, 72, 74, 76, 79, 81, 84] },
    jupiter: { bpm: 62, plucks: 0.4, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64]], scale: [74, 77, 79, 81, 84, 86, 89] },
    saturn: { bpm: 84, plucks: 0.45, chords: [[41, 48, 57, 64], [40, 47, 55, 62], [38, 45, 53, 60], [36, 43, 52, 59]], scale: [72, 76, 77, 79, 81, 84, 88] },
    venus: { bpm: 70, plucks: 0.4, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]], scale: [69, 72, 74, 76, 79, 81] },
    mercury: { bpm: 92, plucks: 0.5, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [53, 57, 60, 65], [50, 55, 59, 62]], scale: [72, 74, 76, 79, 81, 84] },
    uranus: { bpm: 60, plucks: 0.3, chords: [[44, 51, 56, 60], [42, 49, 54, 58], [40, 47, 52, 56], [42, 49, 54, 61]], scale: [68, 71, 73, 75, 78, 80, 83] },
    neptune: { bpm: 112, plucks: 0.7, chords: [[45, 52, 57, 61], [47, 54, 59, 62], [42, 49, 54, 57], [44, 51, 56, 59]], scale: [69, 71, 73, 76, 78, 81, 83] },
    belt: { bpm: 88, plucks: 0.45, chords: [[43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57], [40, 47, 52, 59]], scale: [67, 69, 71, 74, 76, 79, 81] },
    sun: { bpm: 64, plucks: 0.35, chords: [[45, 52, 57, 64], [41, 48, 57, 60], [48, 55, 60, 67], [43, 50, 59, 62]], scale: [69, 72, 76, 79, 81, 84, 88] },
    comet: { bpm: 80, plucks: 0.5, chords: [[50, 57, 62, 69], [46, 53, 62, 65], [48, 55, 64, 67], [45, 52, 60, 64]], scale: [74, 76, 79, 81, 83, 86, 88] },
    sky: { bpm: 56, plucks: 0.28, chords: [[45, 52, 59, 64], [41, 48, 57, 60], [43, 50, 55, 62], [40, 47, 55, 59]], scale: [76, 79, 81, 83, 86, 88] },
    base: { bpm: 76, plucks: 0.42, chords: [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 64], [43, 50, 59, 65]], scale: [72, 74, 76, 79, 81, 84] },
    iss: { bpm: 68, plucks: 0.34, chords: [[43, 50, 59, 66], [40, 47, 55, 62], [45, 52, 61, 64], [38, 45, 54, 61]], scale: [74, 78, 79, 81, 83, 86, 90] },
    workshop: { bpm: 104, plucks: 0.55, chords: [[48, 55, 60, 64], [45, 52, 57, 64], [50, 57, 62, 65], [43, 50, 55, 62]], scale: [72, 74, 76, 79, 81, 84] },
    play: { bpm: 90, plucks: 0.45, chords: [[41, 48, 57, 64], [43, 50, 59, 62], [45, 52, 60, 64], [40, 47, 55, 62]], scale: [69, 72, 74, 77, 79, 81, 84] },
    europa: { bpm: 58, plucks: 0.3, chords: [[38, 45, 53, 60], [41, 48, 55, 62], [36, 43, 52, 59], [40, 47, 55, 62]], scale: [69, 72, 74, 76, 79, 81, 84] },
    galaxy: { bpm: 60, plucks: 0.32, chords: [[40, 47, 55, 62], [36, 43, 52, 59], [43, 50, 57, 64], [38, 45, 54, 61]], scale: [71, 74, 76, 78, 81, 83, 86] },
    garden: { bpm: 84, plucks: 0.5, chords: [[48, 55, 64, 67], [53, 60, 65, 69], [45, 52, 60, 64], [50, 57, 62, 65]], scale: [72, 74, 76, 79, 81, 84] },
    titan: { bpm: 66, plucks: 0.36, chords: [[41, 48, 55, 60], [44, 51, 56, 63], [39, 46, 55, 58], [43, 50, 55, 62]], scale: [67, 70, 72, 75, 77, 79, 82] },
    journal: { bpm: 78, plucks: 0.3, chords: [[48, 55, 64, 67], [52, 59, 64, 71], [45, 52, 60, 64], [50, 57, 62, 66]], scale: [72, 74, 76, 79, 81, 83] },
    story: { bpm: 70, plucks: 0.4, chords: [[46, 53, 62, 65], [43, 50, 58, 62], [48, 55, 62, 67], [41, 48, 57, 60]], scale: [70, 72, 74, 77, 79, 82, 84] },
    show: { bpm: 116, plucks: 0.6, chords: [[48, 55, 64, 67], [45, 52, 60, 64], [50, 57, 62, 65], [43, 50, 59, 62]], scale: [72, 74, 76, 79, 81, 84] },
    camp: { bpm: 108, plucks: 0.55, chords: [[43, 50, 59, 62], [48, 55, 64, 67], [45, 52, 60, 64], [50, 57, 62, 66]], scale: [67, 71, 74, 76, 79, 83, 86] },
    marsbase: { bpm: 84, plucks: 0.42, chords: [[45, 52, 57, 64], [41, 48, 57, 60], [43, 50, 55, 62], [40, 47, 55, 59]], scale: [69, 72, 74, 76, 79, 81] },
    tour: { bpm: 120, plucks: 0.8, chords: [[48, 55, 60, 64], [53, 60, 65, 69], [55, 62, 67, 71], [48, 55, 64, 67]], scale: [72, 76, 79, 84, 88, 91] },
    viewer: { bpm: 74, plucks: 0.42, chords: [[41, 48, 57, 64], [43, 50, 59, 66], [45, 52, 60, 67], [48, 55, 64, 71]], scale: [72, 74, 76, 79, 81, 83, 84, 88] },
    dash: { bpm: 126, plucks: 0.62, chords: [[45, 52, 57, 60], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 59, 62]], scale: [69, 72, 74, 76, 79, 81, 84, 86] },
    warp: { bpm: 132, plucks: 0.9, chords: [[48, 55, 60, 64], [50, 57, 62, 65], [52, 59, 64, 67], [53, 60, 65, 69]], scale: [72, 76, 79, 84, 88, 91] },
  };
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  let musicBus = null, musicOn = true, mood = null, nextTime = 0, stepN = 0, timer = null, ducked = false;

  function buildMusicBus() {
    musicBus = ac.createGain();
    musicBus.gain.value = 1;
    const vol = ac.createGain();
    vol.gain.value = 0.55;
    const echo = ac.createDelay(1);
    echo.delayTime.value = 0.38;
    const fb = ac.createGain();
    fb.gain.value = 0.32;
    const wet = ac.createGain();
    wet.gain.value = 0.4;
    musicBus.connect(vol);
    musicBus.connect(echo);
    echo.connect(fb); fb.connect(echo);
    echo.connect(wet); wet.connect(vol);
    vol.connect(master);
    const hall = ac.createGain();
    hall.gain.value = 0.3;
    vol.connect(hall); hall.connect(room);
  }

  function padNote(m, t, dur, vol) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1100;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(1.4, dur * 0.3));
    g.gain.setValueAtTime(vol, t + dur - Math.min(1.2, dur * 0.3));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    f.connect(g); g.connect(musicBus);
    for (const det of [-6, 6]) {
      const o = ac.createOscillator();
      o.type = 'triangle';
      o.frequency.value = midi(m);
      o.detune.value = det;
      o.connect(f);
      o.start(t); o.stop(t + dur + 0.5);
    }
  }

  // The tune of each mood: eight bars worked out once from the mood's own notes, so every place has a
  // melody of its own that comes back (A A' B A'), instead of random notes.
  const tunes = {};
  function tuneOf(name) {
    if (tunes[name]) return tunes[name];
    const M = MOODS[name], sc = M.scale, rnd = SA.seeded(name.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    const phrase = start => {
      const p = []; let n = start;
      for (let i = 0; i < 32; i++) {
        const strong = i % 8 === 0, beat = i % 2 === 0;
        if (strong || (beat && rnd() < 0.2 + M.plucks * 0.55) || (!beat && rnd() < M.plucks * 0.22)) {
          n = SA.clamp(n + (rnd() < 0.72 ? (rnd() < 0.5 ? -1 : 1) : (rnd() < 0.5 ? -2 : 2)), 0, sc.length - 1);
          p.push([i, n]);
        }
      }
      return p;
    };
    const a = phrase(Math.floor(sc.length / 2)), b = phrase(sc.length - 2);
    const a2 = a.map(([k, n], i) => (i > a.length - 3 ? [k, Math.max(0, n - 1)] : [k, n]));
    return (tunes[name] = [a, a2, b, a2]);
  }
  // Moods with a beat, and how strong it is; the rest float.
  const GROOVE = { mars: 0.6, workshop: 0.8, neptune: 0.8, warp: 1, tour: 1, dash: 1, show: 0.9, camp: 0.8, play: 0.45, mercury: 0.45, belt: 0.4, saturn: 0.35, comet: 0.35, garden: 0.35, base: 0.3, marsbase: 0.35 };

  function thump(t, v) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.26);
  }
  function shaker(t, v, f, len) {
    const n = ac.createBufferSource(), h = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noiseBuf; h.type = 'highpass'; h.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(h); h.connect(g); g.connect(musicBus); n.start(t, Math.random()); n.stop(t + len + 0.02);
  }
  function bass(m, t, dur, v) {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = midi(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(620, t); f.frequency.exponentialRampToValueAtTime(180, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.03);
  }
  // Soft picked chord notes running up and down under the tune, wandering from ear to ear.
  function arp(m, t, v, pan) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = midi(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g);
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(musicBus); } else g.connect(musicBus);
    o.start(t); o.stop(t + 0.45);
  }

  function scheduleMusic() {
    if (!ac || !mood || !musicOn) return;
    const M = MOODS[mood], eighth = 60 / M.bpm / 2, gr = GROOVE[mood] || 0, tune = tuneOf(mood);
    if (nextTime < ac.currentTime) nextTime = ac.currentTime + 0.05;
    while (nextTime < ac.currentTime + 0.3) {
      const t = nextTime, bar16 = stepN % 16, loop = Math.floor(stepN / 128), chord = M.chords[Math.floor(stepN / 16) % M.chords.length];
      // The parts come in one after another: pad, then picked notes, then beat and tune; every
      // third time round the beat rests, so a long visit never sounds like a short loop.
      const full = stepN >= 32, rest = loop % 3 === 2 && stepN % 128 < 32;
      if (bar16 === 0) {
        chord.forEach(n => padNote(n, t, eighth * 16, 0.021));
        padNote(chord[0] - 12, t, eighth * 16, 0.03);
      }
      if (stepN >= 16) {
        const up = [0, 1, 2, 3, 2, 1, 3, 2][stepN % 8];
        if (gr > 0.25 || stepN % 2 === 0) arp(chord[up] + 12, t, (gr > 0.25 ? 0.017 : 0.014) * (stepN % 4 === 0 ? 1.3 : 1), Math.sin(stepN * 0.4) * 0.6);
      }
      if (full && gr && !rest) {
        if (bar16 % 8 === 0 || (gr > 0.7 && (bar16 === 6 || bar16 === 11))) thump(t, 0.13 * gr);
        if (bar16 % 8 === 4) shaker(t, 0.05 * gr, 1800, 0.11);
        shaker(t, (stepN % 2 ? 0.024 : 0.012) * gr, 7000, 0.05);
        if ([0, 3, 6, 8, 11, 14].indexOf(bar16) >= 0) bass(chord[0] - (chord[0] > 45 ? 12 : 0), t, eighth * 1.6, 0.075 * gr);
      }
      if (full) {
        const ph = tune[Math.floor(stepN / 32) % 4], hit = ph.find(q => q[0] === stepN % 32);
        if (hit) bell(midi(M.scale[hit[1]]), 1.5, 0.036 + (hit[0] % 8 === 0 ? 0.012 : 0), t, 0.55, musicBus);
        if (Math.random() < 0.02) bell(midi(SA.pick(M.scale) + 12), 1.8, 0.012, t, 0.3, musicBus);   // a far-off twinkle
      }
      nextTime += eighth;
      stepN++;
    }
  }

  SA.audio = {
    init() {
      // iOS also has an 'interrupted' state (a phone call, Siri, an alarm): resume from anything but closed.
      if (ac) { if (ac.state !== 'running' && ac.state !== 'closed') quietly(ac.resume()); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.6;
        // A gentle limiter keeps big moments (fanfare, music and voice together) from crackling.
        const lim = ac.createDynamicsCompressor();
        lim.threshold.value = -14; lim.knee.value = 14; lim.ratio.value = 5; lim.attack.value = 0.004; lim.release.value = 0.2;
        master.connect(lim); lim.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        // The "space hall": two seconds of fading, slightly dark noise used as the echo of a big room.
        const len = Math.floor(ac.sampleRate * 2.1), ir = ac.createBuffer(2, len, ac.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const d = ir.getChannelData(ch); let lp = 0;
          for (let i = 0; i < len; i++) { const u = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - u * 0.6); d[i] = lp * Math.pow(1 - u, 2.6); }
        }
        room = ac.createGain(); room.gain.value = 0.9;
        const conv = ac.createConvolver(); conv.buffer = ir;
        room.connect(conv); conv.connect(master);
        buildMusicBus();
        timer = setInterval(scheduleMusic, 80);
      } catch (e) { ac = null; }
    },
    context() { return ac; },
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.6;
    },
    play(name) {
      if (SA.native) SA.native.hapticFor(name);
      if (!ac || muted || !SFX[name]) return;
      try { SFX[name](); } catch (e) { /* ignore audio errors */ }
    },
    // Star Dash: stars climb the scale as the combo grows; letters play the next note of a chord.
    coin(n) { if (SA.native) SA.native.hapticFor('blip'); if (ac && !muted) try { bell(PENTA[Math.min(PENTA.length - 1, (n - 1) % 16)], 0.35, 0.07, 0, 0.7); } catch (e) { /* ignore */ } },
    letter(n) { if (SA.native) SA.native.hapticFor('ding'); if (ac && !muted) try { const f = PENTA[Math.min(PENTA.length - 1, n)]; bell(f, 0.9, 0.12); bell(f * 1.5, 0.9, 0.06, 0.06); tone(f / 2, 0.2, 'triangle', 0.09); } catch (e) { /* ignore */ } },
    // Switch the background music mood ('space' | 'earth' | 'mars' | 'warp' | null).
    music(name) {
      if (name === mood) return;
      mood = name;
      stepN = 0;
      if (ac && musicBus) {
        musicBus.gain.cancelScheduledValues(ac.currentTime);
        musicBus.gain.setValueAtTime(0.0001, ac.currentTime);
        musicBus.gain.linearRampToValueAtTime(!musicOn ? 0.0001 : ducked ? 0.4 : 1, ac.currentTime + 1.2);
        nextTime = ac.currentTime + 0.1;
      }
    },
    setMusicOn(on) {
      musicOn = on;
      if (musicBus) {
        ducked = !!(SA.voice && SA.voice.speaking);   // may be stale from while the music was off
        musicBus.gain.setTargetAtTime(on ? (ducked ? 0.4 : 1) : 0.0001, ac.currentTime, 0.2);
      }
    },
    // ---------- Notes scheduled ahead of time (the Planet Song plays its own music with these) ----------
    now: () => (ac ? ac.currentTime : 0),
    ready: () => !!ac && ac.state === 'running',
    // A melodic note at an exact time. kind: 'voice' (soft, with vibrato), 'bell', 'bass' or 'pad'.
    note(m, when, dur, kind, vol) {
      if (!ac || muted) return;
      try {
        const t = Math.max(when, ac.currentTime), f = midi(m), g = ac.createGain();
        const v = vol || 0.08;
        g.gain.setValueAtTime(0.0001, t);
        if (kind === 'pad') {
          g.gain.linearRampToValueAtTime(v, t + Math.min(0.5, dur * 0.3));
          g.gain.setValueAtTime(v, t + dur * 0.7);
          g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
        } else {
          g.gain.exponentialRampToValueAtTime(v, t + (kind === 'voice' ? 0.05 : 0.01));
          g.gain.exponentialRampToValueAtTime(v * (kind === 'voice' ? 0.7 : 0.3), t + dur * 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (kind === 'bell' ? 0.6 : 0.1));
        }
        g.connect(master);
        const types = kind === 'voice' ? ['triangle', 'sine'] : kind === 'bass' ? ['triangle'] : kind === 'pad' ? ['triangle', 'triangle'] : ['sine'];
        types.forEach((type, i) => {
          const o = ac.createOscillator();
          o.type = type;
          o.frequency.value = kind === 'bell' && i === 0 ? f : f * (kind === 'voice' && i === 1 ? 2 : 1);
          if (kind === 'pad') o.detune.value = i ? 7 : -7;
          if (kind === 'voice') {
            // A gentle vibrato, so the melody sounds sung rather than beeped.
            const lfo = ac.createOscillator(), lg = ac.createGain();
            lfo.frequency.value = 5.5; lg.gain.value = f * 0.012 * (i + 1);
            lfo.connect(lg); lg.connect(o.frequency);
            lfo.start(t + 0.12); lfo.stop(t + dur + 0.2);
          }
          const og = ac.createGain();
          og.gain.value = kind === 'voice' && i === 1 ? 0.25 : 1;
          o.connect(og); og.connect(g);
          o.start(t); o.stop(t + dur + 0.7);
        });
      } catch (e) { /* ignore audio errors */ }
    },
    // Soft drums: 'kick', 'snare', 'hat' and 'clap'.
    drum(kind, when) {
      if (!ac || muted) return;
      try {
        const d = Math.max(0, when - ac.currentTime);
        if (kind === 'kick') tone(120, 0.22, 'sine', 0.22, 45, d);
        else if (kind === 'snare') { noise(0.14, 0.09, 1800, d, 'bandpass'); tone(190, 0.08, 'triangle', 0.05, 140, d); }
        else if (kind === 'hat') noise(0.04, 0.035, 7000, d, 'highpass');
        else if (kind === 'clap') { noise(0.03, 0.08, 1400, d, 'bandpass'); noise(0.09, 0.09, 1200, d + 0.02, 'bandpass'); }
      } catch (e) { /* ignore audio errors */ }
    },
    // Pause everything while the app is in the background.
    suspend() { if (ac && ac.state === 'running') ac.suspend(); },
    resume() {
      if (ac && ac.state !== 'running' && ac.state !== 'closed') quietly(ac.resume());
      try { if (synth && synth.paused) synth.resume(); } catch (e) { /* ignore */ }   // iOS can leave speech paused after the background
    },
    // Quietly lower the music while Cosmo is talking.
    tick() {
      if (!musicBus || !musicOn) return;
      const want = !!SA.voice.speaking;
      if (want !== ducked) {
        ducked = want;
        musicBus.gain.setTargetAtTime(want ? 0.4 : 1, ac.currentTime, 0.3);
      }
    },
  };

  // ---------- Read-aloud (Web Speech API; works in iOS WKWebView) ----------
  const synth = window.speechSynthesis;
  let voice = null, current = null, speakCap = 0;
  // Picking the device voice: the most natural-sounding English voice wins. Neural ("Natural",
  // "Enhanced", "Premium") voices sound close to a person; the old robotic ones (Windows David
  // and Zira, eSpeak, Apple's novelty voices) are only used when nothing else exists. Warm,
  // friendly voices that suit children get a bonus, and Ana (a child's voice in Edge) the most.
  // Online voices (Edge's Natural voices, Google's) only ever receive the game's own lines:
  // nothing about the child is in them.
  const ROBOTIC = /\b(David|Zira|Mark|Hazel|George|Susan|eSpeak|espeak|Fred|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox|Junior|Ralph|Kathy|Princess|Good News|Deranged|Hysterical|Pipe Organ)\b/;
  const WARM = /\b(Ana|Jenny|Aria|Ava|Samantha|Emma|Michelle|Sonia|Libby|Natasha|Karen|Moira|Tessa|Allison|Nicky|Zoe|Evan|Guy|Andrew|Emily)\b/;
  let voiceKind = 'plain';   // 'child' | 'natural' | 'plain': sets pitch and speed in speakDevice
  function voiceScore(v) {
    const id = v.name + ' ' + (v.voiceURI || '');
    let s = 0;
    if (/^en[-_]US/i.test(v.lang)) s += 3; else if (/^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang)) s += 2; else s += 1;
    if (/natural|neural|premium|enhanced|siri|wavenet|studio/i.test(id)) s += 12;
    if (/Google US English|Google UK English Female/.test(v.name)) s += 7;
    if (/\bAna\b/.test(v.name)) s += 8;
    else if (WARM.test(v.name)) s += 3;
    if (ROBOTIC.test(v.name)) s -= 15;
    if (v.localService !== false) s += 1;   // when two voices are equally good, keep it on the device
    return s;
  }
  function rankedVoices() {
    if (!synth) return [];
    const seen = {};
    let all = synth.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    // After an online voice failed (no network), keep to voices that work on the device.
    if (avoidOnline) { const local = all.filter(v => v.localService !== false); if (local.length) all = local; }
    return all.sort((a, b) => voiceScore(b) - voiceScore(a))
      .filter(v => (seen[v.name] ? false : (seen[v.name] = true)));
  }
  let avoidOnline = false;
  window.addEventListener('online', () => { if (avoidOnline) { avoidOnline = false; pickVoice(); } });
  function pickVoice() {
    const list = rankedVoices();
    if (!list.length) return;
    // A grown-up's choice in Settings wins while that voice exists on this device.
    const want = SA.state && SA.state.voiceName;
    voice = (want && list.find(v => v.name === want)) || list[0];
    const id = voice.name + ' ' + (voice.voiceURI || '');
    voiceKind = /\bAna\b/.test(voice.name) ? 'child'
      : /natural|neural|premium|enhanced|siri|wavenet|studio|Google/i.test(id) ? 'natural' : 'plain';
  }
  if (synth) {
    pickVoice();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
  }

  // Turn display text into something a speech engine reads naturally.
  function speakable(text) {
    return String(text)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/°C/g, ' degrees Celsius')
      .replace(/(\d)°/g, '$1 degrees')
      // A typographic minus (−180 °C) is skipped by some voices, which would turn a freezing
      // night into a hot one; say it as a word. "2×" is said as "2 times".
      .replace(/−\s?(\d)/g, 'minus $1')
      .replace(/(\d)\s?×/g, '$1 times')
      // Short forms from the fact cards' stats: "115+", "¼ of Earth", "24 h 40 min", "400 km".
      .replace(/(\d[\d,]*)\+/g, 'at least $1')
      .replace(/¼/g, 'a quarter').replace(/½/g, 'a half')
      .replace(/(\d) h (\d+) min\b/g, '$1 hours $2 minutes')
      .replace(/\bkm\b/g, 'kilometres')
      .replace(/—|–/g, ', ')
      .replace(/…/g, '...')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ---------- Recorded voice (ElevenLabs clips made by scripts/make-voice.mjs) ----------
  // Every spoken line is split into sentences. When every sentence of a line has a recorded clip
  // in voice/index.json, the clips play back to back; otherwise the whole line uses the device
  // voice, so one line never mixes two voices. The clips are files inside the game: nothing is
  // fetched from the internet.
  // A sentence ends at . ! ? (plus any closing quote or bracket) followed by a space, so "2.5" stays whole.
  function sentences(clean) {
    const out = [];
    let start = 0;
    for (let i = 0; i < clean.length; i++) {
      if ('.!?'.indexOf(clean[i]) < 0) continue;
      let j = i + 1;
      while (j < clean.length && '.!?"\')]'.indexOf(clean[j]) >= 0) j++;
      if (j >= clean.length || clean[j] === ' ') { out.push(clean.slice(start, j)); start = j; i = j; }
    }
    out.push(clean.slice(start));
    return out.map(t => t.trim()).filter(t => /[a-z0-9]/i.test(t));
  }
  function norm(t) { return t.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim(); }
  function clipKey(t) {
    const n = norm(t);
    let h = 0x811c9dc5;
    for (let i = 0; i < n.length; i++) { h ^= n.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0') + n.length.toString(36);
  }
  let rec = null;           // { clips: { key: file } } once voice/index.json has loaded
  const bufs = new Map();   // decoded clips, most recent last (a small cache)
  let recToken = null, recSrc = null, voiceGain = null;
  const missing = new Set();
  try {
    fetch('voice/index.json').then(r => (r.ok ? r.json() : null)).then(j => {
      if (j && j.clips && typeof j.clips === 'object') rec = j;
    }).catch(() => {});
  } catch (e) { /* no recorded voice: the device voice reads everything */ }

  // Each recorded clip starts with about 0.2 s and ends with about 0.8 s of silence. Played back to
  // back, that left a pause of more than a second between the sentences of one line, so Cosmo
  // sounded hesitant. Only the spoken part of a clip is played (plus a short natural margin).
  function voicedPart(b) {
    const d = b.getChannelData(0), n = d.length;
    let peak = 0;
    for (let i = 0; i < n; i += 4) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
    const th = Math.max(0.004, peak * 0.02);
    let a = 0, z = n - 1;
    while (a < n && Math.abs(d[a]) < th) a++;
    while (z > a && Math.abs(d[z]) < th) z--;
    if (z <= a) return { start: 0, dur: b.duration };
    const sr = b.sampleRate;
    const start = Math.max(0, a / sr - 0.04);
    const end = Math.min(b.duration, z / sr + 0.12);   // keep the tail of the last sound
    return { start, dur: Math.max(0.05, end - start) };
  }
  async function clipBuffer(ac, file) {
    if (bufs.has(file)) { const b = bufs.get(file); bufs.delete(file); bufs.set(file, b); return b; }
    const data = await (await fetch('voice/' + file)).arrayBuffer();
    const buf = await new Promise((ok, no) => { const p = ac.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); });
    const b = { buf, part: voicedPart(buf) };
    bufs.set(file, b);
    while (bufs.size > 80) bufs.delete(bufs.keys().next().value);
    return b;
  }
  async function playClips(ac, files, clean, parts) {
    const token = {};
    recToken = token;
    SA.voice.speaking = true;
    clearTimeout(speakCap);
    speakCap = setTimeout(() => { if (recToken === token) { SA.voice.speaking = false; lineDone(); } }, 7000 + clean.length * 190);
    try {
      if (!voiceGain) { voiceGain = ac.createGain(); voiceGain.gain.value = 1; voiceGain.connect(ac.destination); }
      const list = await Promise.all(files.map(f => clipBuffer(ac, f)));
      for (let i = 0; i < list.length; i++) {
        if (recToken !== token) return;
        const src = ac.createBufferSource();
        const { buf, part } = list[i];
        src.buffer = buf;
        src.connect(voiceGain);
        recSrc = src;
        // If the audio context is stuck (iOS interruption), onended never fires: give up after the
        // clip's own length plus a margin, and the catch below reads the line with the device voice.
        await new Promise((done, fail) => {
          const dog = setTimeout(() => fail(new Error('clip did not play')), (part.dur + 1.5) * 1000);
          src.onended = () => { clearTimeout(dog); done(); };
          src.start(0, part.start, part.dur);
        });
        if (recToken !== token) return;
        if (soft) break;   // asked to stop: the sentence is finished, the rest is not said
        // A short breath between sentences, a little longer after a question or an exclamation.
        if (i < list.length - 1) await new Promise(r => setTimeout(r, /[?!]["')\]]*$/.test(parts[i]) ? 620 : 520));
      }
    } catch (e) {
      // A clip could not be played: read the line with the device voice instead.
      if (recToken === token) { recToken = null; speakDevice(clean); }
      return;
    }
    if (recToken === token) { recToken = null; recSrc = null; SA.voice.speaking = false; lineDone(); }
  }
  function stopClips() {
    recToken = null;
    if (recSrc) { try { recSrc.onended = null; recSrc.stop(); } catch (e) { /* already ended */ } recSrc = null; }
  }

  // The device voice reads a line one sentence at a time: it pauses more naturally between
  // sentences, and Chrome's online voices stop by themselves after about 15 seconds of one long
  // utterance (long fact cards used to be cut off).
  // The players are young children learning English: every voice reads slowly (about 130 words a
  // minute) with a clear pause between sentences.
  const TUNE = {
    child: { rate: 0.8, pitch: 1.0 },      // already a child's voice
    natural: { rate: 0.78, pitch: 1.06 },  // a little brighter and younger, still human
    plain: { rate: 0.76, pitch: 1.12 },    // older voices: slower and higher sounds friendlier
  };
  function speakDevice(clean, retried) {
    if (!synth) { SA.voice.speaking = false; lineDone(); return; }
    try {
      // Chrome drops (or reports "interrupted" for) a line spoken in the same moment as cancel():
      // after stopping a line that was still being read, wait a moment before starting the next one.
      const busy = synth.speaking || synth.pending;
      synth.cancel();
      const tune = TUNE[voiceKind] || TUNE.plain;
      const parts = sentences(clean);
      if (!parts.length) parts.push(clean);
      const us = parts.map(t => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = (voice && voice.lang) || 'en-US';
        u.rate = tune.rate;
        u.pitch = tune.pitch;
        if (voice) u.voice = voice;
        return u;
      });
      const first = us[0], lastU = us[us.length - 1];
      // cancel() makes the previous line fire onend late; only the newest line may clear the flag.
      current = lastU;
      SA.voice.speaking = false;   // the new line hasn't started yet
      first.onstart = () => { if (current === lastU) SA.voice.speaking = true; };
      lastU.onend = () => { if (current === lastU) { SA.voice.speaking = false; lineDone(); } };
      us.forEach(u => {
        // Asked to stop: this sentence is finished, the ones still waiting are dropped.
        if (u !== lastU) u.onend = () => {
          if (current !== lastU || !soft) return;
          current = null;
          try { synth.cancel(); } catch (e) { /* ignore */ }
          SA.voice.speaking = false;
          lineDone();
        };
        u.onerror = e => {
          if (current !== lastU) return;
          SA.voice.speaking = false;
          // An online voice that can't reach its server stays silent: read the line again once
          // with a voice that lives on the device, and keep to those until the network is back.
          const why = e && e.error;
          if (!retried && why !== 'canceled' && why !== 'interrupted' && voice && voice.localService === false) {
            avoidOnline = true;
            pickVoice();
            speakDevice(clean, true);
            return;
          }
          if (why !== 'canceled' && why !== 'interrupted') lineDone();
        };
      });
      // iOS sometimes drops a line spoken right after cancel() and sends no events at all;
      // never let "still speaking" outlast the line, or timed tips would stay up forever.
      clearTimeout(speakCap);
      speakCap = setTimeout(() => { if (current === lastU) { SA.voice.speaking = false; lineDone(); } }, 4000 + clean.length * 150);
      const go = () => { if (current === lastU) us.forEach(u => synth.speak(u)); };
      if (busy) setTimeout(go, 80); else go();
    } catch (e) { lineDone(); /* speech unsupported */ }
  }

  // ---------- Never cut Cosmo off in the middle of a sentence ----------
  // Lines the game says by itself (a banner, a toast, the next tip of a mission, the next line
  // after a timer) used to stop the line Cosmo was still saying, so he moved on before finishing
  // his sentence. Now such a line waits until the current one is finished. Only something the
  // player just did (a tap or a key: Next, an answer, a button) interrupts at once, because then
  // the old line is no longer wanted. If several lines wait, only the newest is kept, and a line
  // that waited too long is dropped (it would no longer match what is on screen).
  // Timed lines (the song, the workout count) pass { now: true } and always start on time.
  //
  // Two kinds of taps are told apart. A tap on a button or a panel (Next, Read to me, an answer,
  // a planet's card) asks for something new, so the old line stops at once. A tap in the game
  // itself (a jump, a pin, a drag) is just play: a line it brings waits until the sentence being
  // said is finished ("soft" stop), so Cosmo is never cut off in the middle of a word. The same
  // soft stop is used when a tip is put away or the scene changes by itself.
  let lastGesture = -1e9, lastUi = -1e9, pending = null, lineOn = false, lineAt = 0, soft = false;
  const nowMs = () => (window.performance && performance.now ? performance.now() : Date.now());
  ['pointerdown', 'touchstart', 'keydown'].forEach(type =>
    window.addEventListener(type, e => {
      lastGesture = nowMs();
      const el = e.target;
      if (el && el.closest && el.closest('button, a, input, select, label, #panel, #cosmoTalk')) lastUi = lastGesture;
    }, { capture: true, passive: true }));
  function lineDone() {
    if (!lineOn) return;
    lineOn = false;
    const next = pending;
    pending = null;
    if (next && nowMs() - next.at < 20000) setTimeout(() => { if (!lineOn) startLine(next.text); }, 200);
  }
  function startLine(text) {
    if (!SA.state.voice) return;
    if (SA.state.voiceName && voice && voice.name !== SA.state.voiceName) pickVoice();
    const clean = speakable(text);
    if (!clean) return;
    stopClips();
    lineOn = true;
    lineAt = nowMs();
    soft = false;
    const ac = SA.audio.context();
    if (ac && ac.state !== 'running' && ac.state !== 'closed') quietly(ac.resume());
    if (rec && ac) {
      const parts = sentences(clean);
      const files = parts.map(p => rec.clips[clipKey(p)]);
      // Only play clips while the audio context is really running; a suspended one would sit
      // silent, so the device voice reads this line instead and the next one can use clips.
      if (parts.length && files.every(Boolean) && ac.state === 'running') {
        try { if (synth) synth.cancel(); } catch (e) { /* ignore */ }
        current = null;
        playClips(ac, files, clean, parts);
        return;
      }
      parts.forEach((p, i) => { if (!files[i] && missing.size < 5000) missing.add(p); });
    }
    speakDevice(clean);
  }

  SA.voice = {
    speaking: false,
    speakable, sentences, clipKey,
    missing,                                     // sentences said that have no clip (for the voice scripts)
    hasRecorded: () => !!(rec && Object.keys(rec.clips).length),
    // Settings: the best few device voices, and choosing one ('' = automatic).
    choices() { return rankedVoices().slice(0, 6).map(v => v.name); },
    current() { return voice ? voice.name : ''; },
    choose(name) { SA.state.voiceName = name || ''; pickVoice(); },
    // opts.now: start at once even if Cosmo is still talking (lines timed to music or a count).
    say(text, opts) {
      if (!SA.state.voice) return;
      if (!speakable(text)) return;
      const at = nowMs(), asked = at - lastUi < 1200;
      if (lineOn && !asked && !(opts && opts.now)) {
        pending = { text, at };
        if (at - lastGesture < 1200) soft = true;   // brought by play: after this sentence
        return;
      }
      pending = null;
      lastUi = -1e9;   // one tap asks for one line: what follows by itself waits its turn
      startLine(text);
    },
    // True while a line is being said (or is just about to start).
    busy: () => lineOn && (SA.voice.speaking || nowMs() - lineAt < 1500),
    // Stop gently: the sentence being said is finished, the rest of the line and any waiting
    // line are dropped. Used when a tip is put away or a scene ends by itself.
    hush() {
      pending = null;
      if (lineOn) soft = true;
    },
    // A panel opening or closing: at once if the player tapped for it, gently if the game did it.
    cut() { if (nowMs() - lastGesture < 1200) SA.voice.stop(); else SA.voice.hush(); },
    stop() {
      SA.voice.speaking = false;
      pending = null;
      lineOn = false;
      soft = false;
      stopClips();
      current = null;
      try { if (synth) synth.cancel(); } catch (e) { /* ignore */ }
    },
  };
})(window.SA);
