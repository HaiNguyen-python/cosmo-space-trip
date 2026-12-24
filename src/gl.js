// Planets as real, turning 3D balls. Their surface maps (art/*.webp, drawn by tools/planets.html;
// Earth's coastlines are the real ones) are wrapped round a sphere by a small WebGL2 shader, with
// sunlight, night side, clouds, city lights, haze and rings. SA.drawBody uses this for every scene.
// Where WebGL2 is missing, or a map has not loaded yet, draw.js paints its simpler planet instead.
(function (SA) {
  const TAU = Math.PI * 2, D = Math.PI / 180;
  // tex: map; lon: longitude facing us at t = 0; rate: turn per unit of t (radians, + = to the right);
  // roll: how far the axis leans right; pitch: north pole tipped towards us; air: haze colour,
  // reach and strength; bump: how rough the light makes the ground; ring: see the shader.
  const B = SA.GLOBES = {
    mercury: { lon: 60, rate: 0.03, roll: 0, pitch: 0, air: [0.75, 0.7, 0.65, 0.0], bump: 0.9 },
    venus: { lon: 0, rate: -0.05, roll: 0.05, pitch: 0.05, air: [1.0, 0.83, 0.5, 0.75], bump: 0.15 },
    earth: { lon: 20, rate: 0.1, roll: 0.408, pitch: 0.15, air: [0.35, 0.68, 1.0, 1.0], bump: 0.5, earth: 1 },
    mars: { lon: -75, rate: 0.09, roll: 0.44, pitch: 0.1, air: [1.0, 0.6, 0.42, 0.45], bump: 0.9 },
    jupiter: { lon: 5, rate: 0.16, roll: 0.05, pitch: 0.05, air: [1.0, 0.82, 0.6, 0.3], bump: 0.12 },
    saturn: { lon: 0, rate: 0.15, roll: -0.32, pitch: 0.3, air: [1.0, 0.9, 0.68, 0.28], bump: 0.05, ring: 1 },
    uranus: { lon: 0, rate: -0.12, roll: 1.69, pitch: 0.23, air: [0.6, 0.97, 1.0, 0.65], bump: 0, ring: 2 },
    neptune: { lon: -10, rate: 0.13, roll: 0.49, pitch: 0.05, air: [0.38, 0.6, 1.0, 0.8], bump: 0.1 },
    moon: { lon: 0, rate: 0, roll: 0, pitch: 0, air: [0.8, 0.82, 0.95, 0.0], bump: 1 },
    europa: { lon: 0, rate: 0.03, roll: 0, pitch: 0, air: [0.8, 0.92, 1.0, 0.2], bump: 0.5 },
    titan: { lon: 0, rate: 0.03, roll: 0.05, pitch: 0.1, air: [1.0, 0.65, 0.3, 0.95], bump: 0 },
    pluto: { lon: 172, rate: 0, roll: 0, pitch: 0.1, air: [0.6, 0.75, 1.0, 0.4], bump: 0.7 },
  };

  const VS = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
  const HEAD = '#version 300 es\nprecision highp float; out vec4 o; uniform vec3 u_c; uniform float u_t;\n' +
    'float h1(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\n' +
    'float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1)),f.x),f.y),f.z); }\n' +
    'float fbm(vec3 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a * n3(p); a *= .5; p = p * 2.03 + 7.1; } return s; }\n';
  // u_c: centre x, y (pixels from the bottom left) and radius. u_r: longitude, roll, pitch.
  const FS = HEAD + `
uniform vec3 u_r, u_l; uniform vec4 u_air; uniform sampler2D u_m, u_f; uniform float u_bump, u_dark, u_w; uniform int u_ring; uniform bool u_e;
const float PI = 3.14159265;
vec3 toP(vec3 v){ float a = u_r.y, b = u_r.z;
  v = vec3(v.x*cos(a) - v.y*sin(a), v.x*sin(a) + v.y*cos(a), v.z);
  return vec3(v.x, v.y*cos(b) + v.z*sin(b), -v.y*sin(b) + v.z*cos(b)); }
vec4 ringAt(float r){
  if (u_ring == 1) {
    float x = r, f = .5 + .5*sin(x*95.) * sin(x*41. + 1.) , g = n3(vec3(x*120., 1., 1.));
    float c = smoothstep(1.14,1.2,x)*(1.-smoothstep(1.36,1.38,x))*.35, b = smoothstep(1.36,1.4,x)*(1.-smoothstep(1.71,1.725,x)), a = smoothstep(1.785,1.8,x)*(1.-smoothstep(1.98,2.,x))*.82*(1.-.85*exp(-pow((x-1.94)*160.,2.)));
    float d = max(c, max(b, a)) * (.72 + .28*mix(f, g, .5));
    return vec4(mix(vec3(.72,.58,.42), vec3(1.,.93,.77), clamp(b*.8 + g*.35, 0., 1.)), d);
  }
  float d = exp(-pow((r-1.62)*42.,2.))*.75 + exp(-pow((r-1.5)*60.,2.))*.35 + exp(-pow((r-1.42)*60.,2.))*.25;
  return vec4(vec3(.8,.97,1.), d); }
void main(){
  vec2 q = (gl_FragCoord.xy - u_c.xy) / u_c.z; float px = 1.3 / u_c.z, d = length(q);
  vec3 L = normalize(u_l), Lp = toP(L); vec4 col = vec4(0);
  // Haze round the ball, brighter on the sunny side.
  float side = clamp(dot(normalize(vec3(q, .25)), L)*.6 + .55, 0., 1.);
  float hz = exp(-max(d - 1., 0.) * 13.) * u_air.a * side * .75 * (1. - smoothstep(1.2, 1.3, d));
  col = vec4(u_air.rgb * hz, hz * .55);
  // Where the line of sight crosses the ring plane.
  vec4 rc = vec4(0); float rz = 0.;
  if (u_ring > 0) {
    vec3 n = vec3(0,1,0); vec3 o0 = toP(vec3(q, 0.)), dr = toP(vec3(0,0,1)); rz = -o0.y / dr.y; vec3 hp = o0 + dr*rz; float r = length(hp.xz);
    rc = ringAt(r); float aa = 1.; rc.a *= aa;
    // The ball's shadow falls across the far side of the rings.
    float along = dot(hp, Lp); float off = length(hp - Lp*along); if (along < 0.) rc.rgb *= mix(.16, 1., smoothstep(.93, 1.04, off));
    rc.rgb *= .75 + .35*abs(Lp.y) + .1;
  }
  if (u_ring > 0 && rz < 0.) col = vec4(mix(col.rgb, rc.rgb, rc.a), max(col.a, rc.a));
  if (d < 1. + px) {
    vec2 k = d > .9995 ? q * (.9995/d) : q; vec3 N = vec3(k, sqrt(max(0., 1. - dot(k,k)))); vec3 p = toP(N);
    float lat = asin(clamp(p.y,-1.,1.)), lon = atan(p.x, p.z) + u_r.x; vec2 uv = vec2(fract(lon/(2.*PI) + .5), .5 - lat/PI);
    float lod = max(0., log2(u_w / (6.2832 * u_c.z)) + .15/max(N.z,.12)*.6);
    vec3 m = textureLod(u_m, uv, lod).rgb;
    float mu = dot(N, L);
    if (u_bump > 0.) { float e = max(1.5/u_w, .0012); vec3 w = vec3(.3,.5,.2);
      float h = dot(m, w), hx = dot(textureLod(u_m, uv + vec2(e,0), lod).rgb, w), hy = dot(textureLod(u_m, uv - vec2(0,e), lod).rgb, w);
      vec3 E = normalize(vec3(N.z, 0, -N.x) + 1e-4), T = cross(N, E); vec3 Nb = normalize(N - (E*(hx-h) + T*(hy-h)) * u_bump * 2.2 * min(1., u_c.z/60.)); mu = mix(mu, dot(Nb, L), .8); }
    // Close up the map gets a little extra grain, so big planets never look smeared.
    m *= 1. + (fbm(p * 60.) - .47) * .35 * smoothstep(300., 900., u_c.z);
    float day = smoothstep(-.18, .55, mu); vec3 night = vec3(.055,.065,.16); vec3 c;
    float amb = mix(.2, .09, u_dark);
    if (u_e) {
      vec3 f = textureLod(u_f, uv, lod).rgb; float cl = textureLod(u_f, vec2(fract(uv.x - u_t*.004), uv.y), lod).g; float sh = textureLod(u_f, vec2(fract(uv.x - u_t*.004 - L.x*.004), uv.y + L.y*.004), lod).g;
      vec3 H = normalize(L + vec3(0,0,1)); float sp = pow(max(dot(N,H),0.), 42.) * f.r;
      m *= 1. - sh*.35; c = m * (day*1.08 + amb) + vec3(1.,.95,.8)*sp*.28*day; c = mix(c, vec3(.96,.98,1.)*(day*.9 + amb*.8), cl*.82);
      c += vec3(1.,.72,.32) * f.b * (1.-day) * (1.-cl*.7) * 1.6;
    } else c = m * (day*1.12 + amb);
    c += night * (1.-day) * .55;
    if (u_ring == 1) { float t0 = -p.y / Lp.y; if (t0 > 0.) { vec3 s = p + Lp*t0; c *= 1. - .55*ringAt(length(s.xz)).a*day; } }
    c *= .72 + .28*smoothstep(0., .55, N.z);
    float rim = pow(1. - N.z, 2.6); c += u_air.rgb * rim * u_air.a * (.12 + day) * .7;
    c += vec3(1.,.97,.9) * pow(max(dot(N, normalize(L + vec3(0,0,1.2))),0.), 16.) * .10 * day;
    float a = 1. - smoothstep(1. - px, 1. + px, d); col = vec4(mix(col.rgb, c, a), mix(col.a, 1., a));
  }
  if (u_ring > 0 && rz >= 0.) col = vec4(mix(col.rgb, rc.rgb, rc.a), max(col.a, rc.a));
  o = vec4(min(col.rgb, vec3(col.a > 0. ? max(col.a, .0) : 0.) + step(.999, col.a)), col.a);
}`;
  // The Sun: boiling gas, dark spots, a glowing edge and flames that lick outwards.
  const SUN = HEAD + `
uniform float u_h;
void main(){
  vec2 q = (gl_FragCoord.xy - u_c.xy) / u_c.z; float d = length(q), t = u_t; vec4 col = vec4(0);
  float an = atan(q.y, q.x); vec3 k = vec3(q/max(d,.001)*2.6, 0.);
  float fl = fbm(k + vec3(0, 0, t*.16 - d*2.2)), f2 = fbm(k*2.4 + vec3(4., 0, t*.3 - d*4.5));
  float e = max(d - .985, 0.), reach = (u_h - 1.);
  float cor = exp(-e*(9. - 6.*fl)/min(reach,1.1)*1.15) * (.35 + 1.0*fl*f2*2.2) + exp(-e*3.2/reach)*.32; cor *= 1. - smoothstep(u_h*.72, u_h, d);
  vec3 cc = mix(vec3(1.,.36,.07), vec3(1.,.88,.5), clamp(cor*1.15 - .1, 0., 1.)); col = vec4(cc*min(cor,1.), min(cor,1.)*.72);
  float px = 1.5/u_c.z;
  if (d < 1. + px) {
    vec2 g = d > .999 ? q*(.999/d) : q; vec3 N = vec3(g, sqrt(1. - dot(g,g))); float a = t*.03; vec3 p = vec3(N.x*cos(a) - N.z*sin(a), N.y, N.x*sin(a) + N.z*cos(a));
    float w = fbm(p*3.2 + vec3(0,t*.05,0)), b = fbm(p*7. + w*2.6 + vec3(t*.09,0,-t*.06)), c0 = fbm(p*19. + w*3. - t*.12);
    float v = b*.75 + c0*.45 + w*.25; vec3 c = mix(vec3(.9,.23,.02), vec3(1.,.56,.08), smoothstep(.40,.74,v)); c = mix(c, vec3(1.,.9,.5), smoothstep(.72,1.02,v));
    float sp = smoothstep(.70,.80, fbm(p*2.1 + 13.) + .10*(1.-abs(p.y)*2.)); c = mix(c, vec3(.42,.1,.02), sp*.75);
    c *= 1.05 + .25*N.z; c += vec3(1.,.5,.12)*pow(1.-N.z, 2.2)*.9;
    float s = 1. - smoothstep(1. - px, 1. + px, d); col = vec4(mix(col.rgb, min(c, 1.), s), mix(col.a, 1., s));
  }
  o = col; }`;

  let gl = null, cv = null, prog = null, sun = null, tried = false;
  const maps = {};   // name -> { img, ready, tex, w }
  const load = name => {
    let m = maps[name];
    if (m) return m;
    m = maps[name] = { ready: false, tex: null, w: 1024 };
    m.img = new Image();
    m.img.onload = () => { m.ready = true; m.w = m.img.naturalWidth; };
    m.img.src = 'art/' + name + '.webp';
    return m;
  };
  function build(fs, names) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = { p };
    names.split(' ').forEach(n => { u[n] = gl.getUniformLocation(p, 'u_' + n); });
    return u;
  }
  function start() {
    prog = build(FS, 'c t r l air m f bump dark w ring e');
    sun = build(SUN, 'c t h');
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function ok() {
    if (tried) return !!prog && !gl.isContextLost();
    tried = true;
    try {
      cv = document.createElement('canvas');
      cv.width = cv.height = 16;
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) return false;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = null; });
      cv.addEventListener('webglcontextrestored', () => {
        for (const k in maps) maps[k].tex = null;
        try { start(); } catch (e) { prog = null; }
      });
      start();
    } catch (e) { prog = null; console.warn('3D planets are off:', e && e.message); }
    return !!prog;
  }
  function texture(m) {
    if (m.tex) return m.tex;
    m.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, m.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m.img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return m.tex;
  }

  // Which way a globe faces at time t (o.lon, o.pitch and o.roll override it, in radians).
  function facing(id, o) {
    const b = B[id];
    return [o.lon != null ? o.lon : b.lon * D - (o.t || 0) * b.rate, o.roll != null ? o.roll : b.roll, o.pitch != null ? o.pitch : b.pitch];
  }
  // Where a place on a globe is on screen: x, y in radii from its centre (y down); z > 0 faces us.
  SA.globeSpot = function (id, latDeg, lonDeg, o) {
    const [lo, a, b] = facing(id, o || {}), la = latDeg * D, dl = lonDeg * D - lo;
    const x = Math.cos(la) * Math.sin(dl), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(dl);
    const y = y0 * Math.cos(b) - z0 * Math.sin(b), z = y0 * Math.sin(b) + z0 * Math.cos(b);
    return { x: x * Math.cos(a) + y * Math.sin(a), y: -(-x * Math.sin(a) + y * Math.cos(a)), z };
  };

  // Shades one ball into the shared WebGL canvas and copies it onto ctx. Only the part that is on
  // screen is drawn, so a planet much bigger than the screen costs no more than the screen does.
  const MAX = 1400;
  function paint(ctx, x, y, r, reachX, reachY, soft, setup) {
    const M = ctx.getTransform(), sc = Math.hypot(M.a, M.b) || 1, straight = Math.abs(M.b) + Math.abs(M.c) < 1e-4 && M.a > 0 && M.d > 0;
    let x0 = x - r * reachX, x1 = x + r * reachX, y0 = y - r * reachY, y1 = y + r * reachY;
    if (straight) {
      x0 = Math.max(x0, -M.e / M.a); x1 = Math.min(x1, (ctx.canvas.width - M.e) / M.a);
      y0 = Math.max(y0, -M.f / M.d); y1 = Math.min(y1, (ctx.canvas.height - M.f) / M.d);
      if (x1 <= x0 || y1 <= y0) return;
    }
    const big = Math.max(x1 - x0, y1 - y0), k = Math.min(sc * (soft || 1), (MAX * (SA.quality || 1)) / big);
    const w = Math.max(2, Math.ceil((x1 - x0) * k)), h = Math.max(2, Math.ceil((y1 - y0) * k));
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, Math.min(MAX, Math.ceil(w * 1.15))); cv.height = Math.max(cv.height, Math.min(MAX, Math.ceil(h * 1.15))); }
    gl.viewport(0, 0, w, h);
    // Clear a little more than is drawn, so nothing of the last planet bleeds in at the edges.
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, w + 4, h + 4);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    setup((x - x0) * k, h - (y - y0) * k, r * k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(cv, 0, cv.height - h, w, h, x0, y0, w / k, h / k);
  }

  function shade(ctx, id, x, y, r, o) {
    const b = B[id], m = maps[id], f = b.earth ? maps['earth-fx'] : null;
    const reach = b.ring === 1 ? [2.05, 1.3] : b.ring === 2 ? [1.35, 1.75] : [1.3, 1.3];
    const box = b.ring && o.roll != null ? [2.1, 2.1] : reach;
    paint(ctx, x, y, r, box[0], box[1], 1, (cx, cy, cr) => {
      gl.useProgram(prog.p);
      gl.uniform3f(prog.c, cx, cy, cr);
      gl.uniform1f(prog.t, o.t || 0);
      const a = facing(id, o);
      gl.uniform3f(prog.r, a[0] % TAU, a[1], a[2]);
      const lx = o.lx == null ? -0.8 : o.lx, ly = o.ly == null ? -0.3 : o.ly;
      gl.uniform3f(prog.l, lx, -ly, o.lz == null ? 0.62 : o.lz);
      gl.uniform4fv(prog.air, b.air);
      gl.uniform1f(prog.bump, b.bump);
      gl.uniform1f(prog.dark, o.night || 0);
      gl.uniform1f(prog.w, m.w);
      gl.uniform1i(prog.ring, o.noRing ? 0 : b.ring || 0);
      gl.uniform1i(prog.e, f ? 1 : 0);
      gl.uniform1i(prog.m, 0);
      gl.uniform1i(prog.f, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f ? texture(f) : texture(m));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(m));
    });
  }

  // Small planets (scenes can have a dozen of them) are kept as little pictures and redrawn a few
  // times a second; the WebGL copy is only made for the ones that changed.
  const small = new Map();
  function sprite(ctx, id, x, y, r, o) {
    const M = ctx.getTransform(), ps = Math.min(3, Math.hypot(M.a, M.b) || 1), R = Math.max(2, Math.ceil(r));
    const q = v => Math.round(v * 6);
    const lx = o.lx == null ? -0.8 : o.lx, ly = o.ly == null ? -0.3 : o.ly;
    const key = id + R + '|' + q(lx) + ',' + q(ly) + '|' + ps.toFixed(1);
    let s = small.get(key);
    if (!s) {
      if (small.size > 90) small.clear();
      const c = document.createElement('canvas');
      c.width = c.height = Math.ceil(R * 4.2 * ps);
      small.set(key, s = { c, tq: null });
    }
    const tq = Math.floor((o.t || 0) * 5);
    if (s.tq !== tq) {
      s.tq = tq;
      const g = s.c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, s.c.width, s.c.height);
      g.setTransform(ps, 0, 0, ps, 0, 0);
      shade(g, id, R * 2.1, R * 2.1, R, { t: tq / 5, lx, ly });
    }
    const d = 4.2 * r;
    ctx.drawImage(s.c, x - d / 2, y - d / 2, d, d);
  }

  // Returns true when the planet was drawn in 3D.
  SA.drawGlobe = function (ctx, id, x, y, r, o) {
    const b = B[id];
    if (!b || r < 1 || SA.flatPlanets) return false;
    const m = load(id), f = b.earth ? load('earth-fx') : null;
    if (!ok() || !m.ready || (f && !f.ready)) return false;
    if (r <= 26 && o.lon == null) sprite(ctx, id, x, y, r, o); else shade(ctx, id, x, y, r, o);
    return true;
  };
  SA.drawSunGL = function (ctx, x, y, r, t, halo) {
    if (r < 3 || SA.flatPlanets || !ok()) return false;
    const h = Math.min(halo || 2.1, 2.1);
    // The glow is soft, so a lower resolution is enough (it is the biggest thing on the map).
    paint(ctx, x, y, r, h, h, r > 60 ? 0.6 : 1, (cx, cy, cr) => {
      gl.useProgram(sun.p);
      gl.uniform3f(sun.c, cx, cy, cr);
      gl.uniform1f(sun.t, t % 5000);
      gl.uniform1f(sun.h, h);
    });
    return true;
  };

  // ---------- Space backdrops ----------
  // One of the painted skies over the scene's own gradient, drifting very slowly. Cropped to fill.
  const skies = {};
  SA.sky3 = function (ctx, name, t, alpha, px, py) {
    let s = skies[name];
    if (!s) { s = skies[name] = new Image(); s.src = 'art/sky-' + name + '.webp'; }
    if (!s.complete || !s.naturalWidth) return false;
    const W = SA.W, H = SA.H, k = Math.max(W / s.naturalWidth, H / s.naturalHeight) * 1.09, w = s.naturalWidth * k, h = s.naturalHeight * k;
    const mx = (w - W) / 2, my = (h - H) / 2, old = ctx.globalAlpha;
    const ox = SA.clamp(Math.sin(t * 0.03) * 0.5 + (px || 0) * 0.5, -1, 1) * Math.min(mx, H * 0.045), oy = SA.clamp(Math.cos(t * 0.024) * 0.5 + (py || 0) * 0.5, -1, 1) * Math.min(my, H * 0.04);
    ctx.globalAlpha = old * (alpha == null ? 1 : alpha);
    ctx.drawImage(s, W / 2 - w / 2 + ox, H / 2 - h / 2 + oy, w, h);
    ctx.globalAlpha = old;
    return true;
  };

  // Fetch every map while the title screen is up, so the first planets are ready at once.
  SA.preloadArt = function () {
    load('earth'); load('earth-fx'); load('saturn'); load('mars'); load('neptune');
    setTimeout(() => Object.keys(B).forEach(load), 300);
  };
  SA.preloadArt();
})(window.SA);
