/* Draws the rest of the shop's goods in 3D: pagri, abaya, attar, surma, miswak, tasbih.
   One hidden WebGL canvas draws every scene and is copied into each visible one.
   Needs fabric.js first. Exposes window.Goods. */
(function () {
  'use strict';
  const { whileVisible } = window.Fabric;
  const PI = Math.PI, TAU = PI * 2, { sin, cos, min, max, abs, pow, hypot } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  const lin = hex => [1, 3, 5].map(i => pow(parseInt(hex.substr(i, 2), 16) / 255, 2.2));

  /* ---------- Matrices (column major) ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const all = (...m) => m.reduce(mul);
  const move = (x, y, z = 0) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const scale = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const rx = a => new Float32Array([1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1]);
  const ry = a => new Float32Array([cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1]);
  const rz = a => new Float32Array([cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const lens = (fov, asp) => { const s = 1 / Math.tan(fov / 2), n = .1, f = 60; return new Float32Array([s / asp, 0, 0, 0, 0, s, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };

  /* ---------- Shaders ---------- */
  const VERT = `
    attribute vec3 aPos, aNor, aPar; attribute vec2 aUv;
    uniform mat4 uProj, uMV; uniform float uReveal, uSplay; uniform vec2 uSway;
    varying vec3 vP, vN, vPar; varying vec2 vUv;
    void main(){
      vec3 p = aPos;
      if (uReveal >= 0.) { // the loose end of a cloth that is still being wound
        float d = smoothstep(uReveal - .07, uReveal, aPar.x); d *= d;
        p.xz *= 1. + d * .36; p.y -= d * .5;
      } else { // fibres and tassels
        float k = aPar.x * aPar.x;
        p += k * vec3(aPar.y * uSplay + uSway.x, 0., aPar.z * uSplay + uSway.y);
      }
      vec4 q = uMV * vec4(p, 1.);
      vP = q.xyz; vN = mat3(uMV) * aNor; vPar = aPar; vUv = aUv;
      gl_Position = uProj * q;
    }`;
  const FRAG = `
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec3 vP, vN, vPar; varying vec2 vUv;
    uniform sampler2D uTex; uniform vec3 uA, uB; uniform vec2 uMetal, uRep;
    uniform float uReveal, uFlat, uPat, uBump, uFuzz, uGloss, uGlass, uAo;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    // A lit cabinet: warm lamps above, a tall window on the left, a cool one on the right.
    vec3 room(vec3 r){
      vec3 c = mix(vec3(.05, .05, .045), vec3(.30, .30, .26), smoothstep(-.3, .9, r.y));
      c += vec3(2.9, 2.5, 1.8) * (1. - smoothstep(.10, .20, abs(r.x + .52))) * smoothstep(-.55, .15, r.y);
      c += vec3(.75, .95, 1.) * (1. - smoothstep(.03, .10, abs(r.x - .74))) * smoothstep(-.7, 0., r.y);
      c += vec3(2.4, 1.95, 1.2) * smoothstep(.72, .95, r.y);
      c *= mix(.35, 1., smoothstep(-.12, .02, abs(r.y + .12) - .05));
      return c;
    }
    void main(){
      if (uReveal >= 0. && vPar.x > uReveal) discard;
      vec3 dx = dFdx(vP), dy = dFdy(vP);
      vec3 n = uFlat > .5 ? normalize(cross(dx, dy)) : normalize(vN);
      vec3 v = normalize(-vP);
      if (dot(n, v) < 0.) n = -n;
      vec2 q = vUv * uRep;
      vec4 tex = texture2D(uTex, vUv);
      float h = tex.r * .8, tone = 1.;
      if (uPat > .5 && uPat < 1.5) { // fine woven cloth
        float fade = 1. - smoothstep(.08, .3, max(fwidth(q.x), fwidth(q.y)));
        h += .5 * fade * sin(q.x * 6.2832) * sin(q.y * 6.2832); tone = 1. + .06 * (noise(q * .4) - .5);
      } else if (uPat > 1.5 && uPat < 2.5) { // bark
        float s = noise(vec2(q.x * 3., q.y * .5)) * .6 + noise(vec2(q.x * 8., q.y * 1.3)) * .4;
        h += s * 1.6; tone = .5 + s * .95;
      } else if (uPat > 2.5) { // veined stone
        float s = noise(q + 2.5 * noise(q * .7)); tone = .55 + .9 * smoothstep(.2, .8, s);
      }
      vec3 a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a);
      n = normalize(abs(det) * n - uBump * sign(det) * (dFdx(h) * a + dFdy(h) * b));
      float nv = max(dot(n, v), 0.);
      vec3 base = mix(uA * tone, uB, tex.r) * (1. - .8 * tex.g);
      float metal = mix(uMetal.x, uMetal.y, tex.r), glass = uGlass * (1. - tex.r);
      float key  = max(0., (dot(n, normalize(vec3(-.45, .75, .75))) + .22) / 1.22);
      float fill = max(0., dot(n, normalize(vec3(.9, .1, .5))));
      vec3 light = vec3(1.55, 1.42, 1.18) * key + vec3(.16, .24, .26) * fill + mix(vec3(.10, .10, .09), vec3(.34, .36, .34), .5 + .5 * n.y);
      if (uAo > .5) light *= vPar.y;
      float fr = pow(1. - nv, 5.), rim = pow(1. - nv, 3.);
      vec3 refl = room(reflect(-v, n));
      vec3 c = base * light + rim * uFuzz * (base * .8 + .035);
      vec3 through = base * (2.3 * room(refract(-v, n, .62)) + 1.5 * room(refract(-v, -n * .4 + v * .6, .9).zyx) + .5 * nv * nv + 1.3 * nv * smoothstep(.75, .1, vUv.y));
      c = mix(c, through, glass);
      c = mix(c, refl * mix(base, vec3(1.), fr * .5) * (tex.g > .5 ? .3 : 1.) + base * (.12 + .3 * nv * uMetal.y * (1. - uMetal.x)), metal);
      c += refl * (.05 + .8 * fr) * uGloss * (1. - metal);
      c = c / (1. + .16 * max(max(c.r, c.g), c.b));
      gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
    }`;

  const SIZES = { aPos: 3, aNor: 3, aUv: 2, aPar: 3 };
  const FLOATS = ['uReveal', 'uFlat', 'uPat', 'uBump', 'uFuzz', 'uGloss', 'uGlass', 'uAo', 'uSplay'];
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) { window.Goods = null; return; }
  const prog = gl.createProgram(), U = {}, LOC = {};
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
    const s = gl.createShader(type); gl.shaderSource(s, src.trim()); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  });
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  [...FLOATS, 'uProj', 'uMV', 'uTex', 'uA', 'uB', 'uMetal', 'uRep', 'uSway'].forEach(k => { U[k] = gl.getUniformLocation(prog, k); });
  Object.keys(SIZES).forEach(k => { LOC[k] = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(LOC[k]); });
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function texture(src) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (!src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  const PLAIN = texture(null);

  /* ---------- Meshes ---------- */
  // fn(u, v) gives [x, y, z] or [x, y, z, a, b, c] with extra values for the shader.
  function Surf(nu, nv, fn, wrap) {
    const R = nu + 1, n = R * (nv + 1), m = { buf: {}, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), par: new Float32Array(n * 3), idx: new Uint16Array(nu * nv * 6) };
    for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++, k += 6) { const a = j * R + i, c = a + R; m.idx.set([a, a + 1, c, a + 1, c + 1, c], k); }
    m.shape = f => {
      const P = m.pos, N = m.nor;
      for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
        const q = f(i / nu, j / nv); P[k * 3] = q[0]; P[k * 3 + 1] = q[1]; P[k * 3 + 2] = q[2];
        if (q.length > 3) { m.par[k * 3] = q[3]; m.par[k * 3 + 1] = q[4]; m.par[k * 3 + 2] = q[5] || 0; }
        m.uv[k * 2] = i / nu; m.uv[k * 2 + 1] = j / nv;
      }
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const k = (j * R + i) * 3, l = (j * R + (wrap ? (i + nu - 1) % nu : max(0, i - 1))) * 3, r = (j * R + (wrap ? (i + 1) % nu : min(nu, i + 1))) * 3;
        const d = (max(0, j - 1) * R + i) * 3, t = (min(nv, j + 1) * R + i) * 3;
        const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[t] - P[d], by = P[t + 1] - P[d + 1], bz = P[t + 2] - P[d + 2];
        let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, L = hypot(x, y, z); if (L < 1e-8) { x = 0; y = L = 1; z = 0; }
        N[k] = x / L; N[k + 1] = y / L; N[k + 2] = z / L;
      }
      m.dirty = true; return m;
    };
    return m.shape(fn);
  }
  function spline(pts, t) { // smooth curve through any-size points, t from 0 to 1
    const n = pts.length - 1, x = clamp(t) * n, i = min(n - 1, x | 0), f = x - i;
    const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(n, i + 2)];
    return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  }
  function Lathe(pts, nu = 48, nv = 48, mod) { // pts: [radius, height]
    return Surf(nu, nv, (u, v) => { const [r, y] = spline(pts, v), a = u * TAU, k = max(0, r) * (mod ? mod(a, v) : 1); return [sin(a) * k, y, cos(a) * k]; }, true);
  }
  function Strands(list, seg = 5) { // thin ribbons: {x,y,z, dx,dy,dz (direction x length), w, face, sx, sz}
    const V = list.length * (seg + 1) * 2, m = { buf: {}, dirty: true, pos: new Float32Array(V * 3), nor: new Float32Array(V * 3), uv: new Float32Array(V * 2), par: new Float32Array(V * 3), idx: new Uint16Array(list.length * seg * 6) };
    let k = 0, q = 0;
    list.forEach(s => {
      const cx = cos(s.face), cz = sin(s.face);
      for (let i = 0; i <= seg; i++) {
        const t = i / seg;
        for (let e = -1; e <= 1; e += 2, k++) {
          m.pos.set([s.x + s.dx * t + cx * s.w * e, s.y + s.dy * t, s.z + s.dz * t + cz * s.w * e], k * 3);
          const nx = -cz + cx * e * .7, nz = cx + cz * e * .7, L = hypot(nx, nz); m.nor.set([nx / L, 0, nz / L], k * 3);
          m.uv.set([s.tint || 0, t], k * 2); m.par.set([t, s.sx, s.sz], k * 3);
        }
        if (i < seg) { const a = k - 2; m.idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], q); q += 6; }
      }
    });
    return m;
  }

  /* ---------- Drawing ---------- */
  let W = 1, H = 1, proj;
  function begin(w, h, fov) {
    if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
    W = w; H = h; proj = lens(fov, w / h);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uProj, false, proj);
  }
  function put(mesh, mv, m) {
    if (!mesh.buf.i) { Object.keys(SIZES).concat('i').forEach(k => { mesh.buf[k] = gl.createBuffer(); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.buf.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.buf.i);
    [['aPos', mesh.pos], ['aNor', mesh.nor], ['aUv', mesh.uv], ['aPar', mesh.par]].forEach(([k, d]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf[k]); if (mesh.dirty) gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(LOC[k], SIZES[k], gl.FLOAT, false, 0, 0);
    });
    mesh.dirty = false;
    gl.uniformMatrix4fv(U.uMV, false, mv);
    FLOATS.forEach(k => gl.uniform1f(U[k], m[k.slice(1).toLowerCase()] ?? (k === 'uReveal' ? -1 : 0)));
    gl.uniform3fv(U.uA, m.a); gl.uniform3fv(U.uB, m.b || m.a);
    gl.uniform2fv(U.uMetal, m.metal || [0, 0]); gl.uniform2fv(U.uRep, m.rep || [1, 1]); gl.uniform2fv(U.uSway, m.sway || [0, 0]);
    gl.bindTexture(gl.TEXTURE_2D, m.tex || PLAIN);
    gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0);
  }
  // Where a point in a scene lands on the canvas, in pixels.
  function spot(mv, x, y, z) { const m = mul(proj, mv), w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / w) / 2 * W, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * H]; }

  let running = null; // the scene that times the frames
  const arrive = (el, fn) => new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: .35 }).observe(el);
  let quality = 1, slow = 0, stamp = 0; // on a slow phone every scene drops to fewer pixels, not fewer frames
  function pace() {
    const now = performance.now(), gap = now - stamp; stamp = now; if (gap > 400) return;
    slow = gap > 38 ? slow + 1 : max(0, slow - 1); if (slow > 14 && quality > .45) { quality *= .72; slow = 0; }
  }
  function size(canvas) {
    const d = min(2, window.devicePixelRatio || 1) * quality, w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
  }
  function Stage(canvas, fov, paint, onTap) {
    const ctx = canvas.getContext('2d'), s = { yaw: 0, vel: 0, drag: null };
    whileVisible(canvas, (dt, t) => {
      if (!running || running === canvas || performance.now() - stamp > 500) { running = canvas; pace(); } size(canvas); const w = canvas.width, h = canvas.height; if (!w || !h) return;
      if (s.drag === null) { s.yaw += s.vel * dt; s.vel *= Math.exp(-dt * 2.4); s.yaw *= Math.exp(-dt * .5); }
      begin(w, h, fov); const after = paint(dt, t, w / h, s);
      ctx.clearRect(0, 0, w, h); ctx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
      if (after) after(ctx, w, h);
    });
    let moved = 0;
    canvas.addEventListener('pointerdown', e => { s.drag = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (s.drag === null) return; const d = (e.clientX - s.drag) * .011; moved += abs(d); s.yaw += d; s.vel = d * 40; s.drag = e.clientX; });
    ['pointerup', 'pointercancel'].forEach(k => canvas.addEventListener(k, () => { s.drag = null; }));
    canvas.addEventListener('click', () => { if (moved < .08 && onTap) onTap(); });
    return s;
  }
  // Keeps a scene of the given size inside the canvas.
  const reach = (fov, asp, w, h) => max(h / 2, w / 2 / asp) / Math.tan(fov / 2);

  const GOLD = { a: lin('#e8b23a'), metal: [1, 1] };
  function Art(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; draw(x, w, h); return texture(c); }

  /* ---------- Pagri: one long cloth wound seven times round a cap ---------- */
  function Pagri(canvas, still) {
    const TURNS = 7, FOLDS = 4;
    const tilt = s => { const n = s * TURNS + .5, i = Math.floor(n), f = smooth(.0, .22, n - i), side = k => (k % 2 ? 1 : -1) * (.17 - k * .008); return mix(side(i - 1), side(i), f); }; // changes slope behind the head
    const wind = Surf(620, 20, (s, w) => {
      const a = s * TURNS * TAU, layer = s * TURNS, e = abs(2 * w - 1);
      const pleat = abs(sin(w * PI * FOLDS + .5 * sin(a * 1.5 + layer)));
      const y = .06 + w * .5 + layer * .045 + tilt(s) * sin(a), head = y < .45 ? 1 : Math.sqrt(max(.04, 1 - pow((y - .45) / .72, 2)));
      const full = .985 + layer * .03 + .12 * sin(PI * clamp((y + .22) / 1.25)) + 0.02 * pleat - .02 * pow(e, 5) + .008 * sin(a * 9 + w * 20);
      const r = mix(full, min(full, head + .02 + .03 * layer), smooth(.62, 1, w)); // the upper edge lies against the cap
      return [sin(a) * r, y, cos(a) * r * 1.06, s, (.42 + .58 * pow(pleat, .6)) * (1 - .5 * pow(e, 6)), 0];
    });
    const cap = Lathe([[.98, 0], [1.0, .3], [.97, .62], [.86, .86], [.6, 1.02], [.3, 1.09], [0, 1.11]], 64, 30);
    const tail = Surf(14, 50, (u, v) => { // the end that hangs behind one shoulder
      const x = u - .5, d = 1 - v, wide = .3 + .2 * smooth(0, .5, d), a = 2.15 + x * wide * 1.5, r = 1.2 + .1 * sin(d * 5) * d + .035 * sin(u * PI * 5);
      return [sin(a) * r, .42 - d * 1.22, cos(a) * r, 0, .55 + .45 * abs(sin(u * PI * 2.5)), 0];
    });
    const weave = Art(256, 512, (x, w, h) => { x.fillStyle = '#c00'; for (let i = 0; i < 3; i++) x.fillRect(0, h - 26 - i * 16, w, 6); });
    let cloth = lin('#f1efe8'), wound = still ? 1 : 0, going = still, spin = 0;
    const st = Stage(canvas, .5, (dt, t, asp, s) => {
      if (going && wound < 1) wound = min(1, wound + dt / 3.6);
      const p = 1 - pow(1 - wound, 1.7), reveal = p * 1.08;
      spin += ((still ? 0 : (1 - p) * -9) - spin) * min(1, dt * 6);
      const yaw = -.35 + s.yaw + spin + (still ? 0 : sin(t * .45) * .4);
      const mv = all(move(0, -.42, -reach(.5, asp, 3.15, 2.75)), rx(.16), ry(yaw), rz(.02));
      const m = { a: cloth, b: cloth, pat: 1, bump: .005, fuzz: .5, ao: 1 };
      put(cap, mv, { a: cloth.map(c => c * .72 + .01), pat: 1, rep: [150, 66], bump: .008, fuzz: .4 });
      put(wind, mv, { ...m, rep: [2600, 26], reveal });
      if (p > .8) put(tail, all(mv, move(0, .42), scale(1, smooth(.8, 1, p), 1), move(0, -.42)), { ...m, b: lin('#c79a35'), rep: [24, 90], tex: weave, metal: [0, .35] });
    }, () => { if (!still) { wound = 0; going = true; } });
    arrive(canvas, () => { going = true; });
    return { show(hex) { cloth = lin(hex); if (!still && going) { wound = 0; } }, stage: st };
  }

  /* ---------- Abaya: hung on a rail, hem moving in the air ---------- */
  function Abaya(canvas, still) {
    const CUT = [[1.5, .66, -2.2], [1.3, .55, -1.35], [1.1, .45, -.4], [.98, .4, .45], [.97, .38, 1.05], [.95, .33, 1.42], [.76, .27, 1.66], [.44, .22, 1.82], [.25, .2, 1.93], [.235, .19, 2.0]];
    const profile = Array.from({ length: 61 }, (_, i) => spline(CUT, i / 60));
    const body = (open, t) => (u, v) => {
      const [w, d, y] = profile[Math.round(v * 60)], a = (u - .5) * TAU, low = 1 - v, k = pow(low, 1.25);
      const deep = sin(a * 11 + 1.3 * sin(a * 3) + .5 * sin(t * .9 + low * 3)), f = 1 + k * (.105 + .12 * (1 - open)) * deep;
      const air = k * k * .16;
      return [sin(a) * w * f * mix(.72, 1, open) + air * sin(t * 1.1 - low * 2.6), 2 + (y - 2) * open, cos(a) * d * f + air * cos(t * .8 - low * 2.2 + a), 0, mix(1, .62 + .38 * (deep * .5 + .5), min(1, low * 1.6)), 0];
    };
    const sleeve = (side, open, t) => (u, v) => {
      const a = u * TAU, fold = 1 + .07 * v * sin(a * 5 + 1), up = mix(.24, .5, v) * fold, deep = mix(.24, .27, v) * fold;
      const drop = open * v, x = .56 + 1.04 * v, y = 1.42 - 1.73 * drop, tx = .44, ty = .9; // across the arm
      return [side * (x + cos(a) * up * ty) + .03 * v * v * sin(t * 1.1), y + cos(a) * up * tx * 1.1, sin(a) * deep + .05 * v * v * sin(t * .9 + side), 0, .72 + .28 * sin(a * 5 + 1), 0];
    };
    const m0 = Surf(150, 60, body(1, 0), true), arms = [-1, 1].map(s => Surf(40, 26, sleeve(s, 1, 0), true));
    const vine = (x, y0, y1, amp, step, s) => { // a stitched stem with leaves either side
      x.beginPath(); for (let y = y0; y <= y1; y += 4) x.lineTo(amp * sin(y / step * PI), y); x.stroke();
      for (let y = y0 + step / 2, i = 0; y < y1; y += step, i++) { const d = i % 2 ? -1 : 1; for (const q of [-.7, 0, .7]) { x.save(); x.translate(amp * d * .8, y); x.rotate(d * (-PI / 2) + q * d + PI * (d < 0)); x.beginPath(); x.ellipse(0, -s * .75, s * .26, s * .7, 0, 0, TAU); x.fill(); x.restore(); } x.beginPath(); x.arc(-amp * d * .7, y, s * .3, 0, TAU); x.fill(); }
    };
    const stitched = Art(2048, 2048, (x, w, h) => {
      x.strokeStyle = x.fillStyle = '#f00';
      [-1, 1].forEach(d => { x.save(); x.translate(w / 2 + d * 62, 0); x.lineWidth = 7; vine(x, 90, h - 150, 20, 64, 26); x.lineWidth = 6; [-42, 42].forEach(o => { x.beginPath(); x.moveTo(o, 60); x.lineTo(o, h); x.stroke(); }); x.restore(); });
      x.save(); x.translate(0, h - 74); x.rotate(-PI / 2); x.lineWidth = 7; vine(x, 0, w, 20, 64, 28); x.lineWidth = 6; [-50, 50].forEach(o => { x.beginPath(); x.moveTo(o, 0); x.lineTo(o, w); x.stroke(); }); x.restore();
      x.fillRect(0, 0, w, 14); x.fillStyle = '#0f0'; x.fillRect(w / 2 - 5, 0, 10, h);
    });
    const cuff = Art(1024, 1024, (x, w, h) => { x.strokeStyle = x.fillStyle = '#f00'; x.save(); x.translate(0, 120); x.rotate(-PI / 2); x.translate(0, 0); x.lineWidth = 9; vine(x, 0, w, 26, 85, 38); x.restore(); [30, 210].forEach(y => x.fillRect(0, y, w, 12)); });
    const bar = Surf(40, 10, (u, v) => { const x = (u - .5) * 1.5, a = v * TAU, r = .05; return [x, 1.93 - .34 * pow(abs(x) / .75, 1.7) + cos(a) * r, sin(a) * r]; });
    const hook = Surf(40, 10, (u, v) => { const a = v * TAU, r = .026, b = mix(-PI * .5, PI * 1.05, clamp((u - .3) / .7)), up = u < .3; const x = up ? 0 : .13 * cos(b), y = up ? 1.93 + u / .3 * .22 : 2.28 + .13 * sin(b); return [x + cos(a) * r * (up ? 1 : cos(b)), y + (up ? 0 : cos(a) * r * sin(b)), sin(a) * r]; });
    let look = { cloth: lin('#17181a'), thread: lin('#d9ab3f') }, open = still ? 1 : .08, speed = 0, going = still;
    Stage(canvas, .42, (dt, t, asp, s) => {
      if (going && !still) { speed += (1 - open) * 26 * dt; speed *= Math.exp(-dt * 5.2); open += speed * dt; }
      const time = still ? 0 : t; m0.shape(body(open, time)); arms.forEach((m, i) => m.shape(sleeve(i ? 1 : -1, clamp(open, .1, 1.1), time)));
      const d = reach(.42, asp, 4.75, 5.0);
      const mv = all(move(0, min(.06, d * Math.tan(.21) - 2.62), -d), move(0, 2.36), rz(still ? 0 : sin(t * .8) * .012), move(0, -2.36), ry(-.22 + s.yaw + (still ? 0 : sin(t * .5) * .16)));
      const m = { a: look.cloth, b: look.thread, metal: [0, .55], pat: 1, rep: [420, 420], bump: .02, fuzz: 1.5, gloss: .25, ao: 1 };
      put(m0, mv, { ...m, tex: stitched }); arms.forEach(a => put(a, mv, { ...m, rep: [120, 150], tex: cuff }));
      put(bar, mv, { a: lin('#7a4a22'), pat: 2, rep: [2, 8], bump: .01, gloss: .6 }); put(hook, mv, GOLD);
      const rail = (spot(mv, 0, 2.38, 0)[1] / H * 100).toFixed(1) + '%'; if (rail !== s.rail) canvas.parentNode.style.setProperty('--rail', s.rail = rail);
    }, () => { if (!still) { open = .35; speed = 0; } });
    arrive(canvas, () => { going = true; });
    return { show(cloth, thread) { look = { cloth: lin(cloth), thread: lin(thread) }; if (!still && going) { open = .3; speed = 0; } } };
  }

  /* ---------- Attar: three cut-glass bottles with gold work ---------- */
  function Attar(canvas, still) {
    const eight = a => { const s = PI / 4, k = ((a % s) + s) % s - s / 2; return cos(s / 2) / cos(k); };
    const glass = Lathe([[.02, .06], [.5, .06], [.6, .1], [.62, .45], [.62, .9], [.57, 1.12], [.36, 1.34], [.2, 1.44], [.19, 1.6]], 64, 60, eight);
    const foot = Lathe([[0, -.08], [.66, -.08], [.7, -.03], [.66, .06], [.62, .12], [.58, .13]], 64, 20, eight);
    const collar = Lathe([[.2, 1.4], [.3, 1.42], [.31, 1.48], [.23, 1.52], [.22, 1.6], [.29, 1.64], [.28, 1.7], [.16, 1.71]], 48, 24);
    const dome = Lathe([[.1, -.02], [.22, 0], [.25, .05], [.17, .1], [.2, .17], [.31, .32], [.31, .46], [.2, .63], [.09, .77], [.05, .84], [.075, .89], [.05, .94], [.015, 1.02], [0, 1.12]], 64, 60, (a, v) => 1 + .07 * abs(cos(a * 6)) * smooth(.3, .45, v) * (1 - smooth(.6, .8, v)));
    const rod = Lathe([[0, -.95], [.03, -.93], [.035, -.5], [.045, 0]], 12, 6);
    const lace = Art(2048, 1024, (x, w, h) => { // gold laid over each face: an arch, a star, a band
      x.strokeStyle = x.fillStyle = '#f00';
      for (let i = 0; i < 8; i++) {
        x.save(); x.translate((i + .5) * w / 8, 0); const top = h * .36, foot = h * .74, r = 84;
        x.lineWidth = 9; x.beginPath(); x.moveTo(-r, foot); x.lineTo(-r, top + 90); x.quadraticCurveTo(-r, top + 30, 0, top - 40); x.quadraticCurveTo(r, top + 30, r, top + 90); x.lineTo(r, foot); x.stroke();
        x.translate(0, (top + foot) / 2 + 24); x.beginPath(); for (let k = 0; k < 16; k++) { const q = k * PI / 8, R = k % 2 ? 30 : 50; x.lineTo(sin(q) * R, cos(q) * R); } x.closePath(); x.fill();
        [-1, 1].forEach(d => { x.lineWidth = 7; x.beginPath(); x.moveTo(0, d * 62); x.bezierCurveTo(46, d * 70, 58, d * 104, 26, d * 112); x.moveTo(0, d * 62); x.bezierCurveTo(-46, d * 70, -58, d * 104, -26, d * 112); x.stroke(); });
        x.restore();
      }
      x.fillRect(0, h * .77, w, 10); x.fillRect(0, h * .83, w, 10); for (let i = 0; i < 64; i++) { x.beginPath(); x.arc((i + .5) * w / 64, h * .805, 9, 0, TAU); x.fill(); }
      x.fillRect(0, h * .245, w, 12); for (let i = 0; i < 32; i++) { x.beginPath(); x.moveTo(i * w / 32, h * .245); x.lineTo((i + .5) * w / 32, h * .2); x.lineTo((i + 1) * w / 32, h * .245); x.fill(); }
    });
    const oils = [lin('#c9741a'), lin('#1f7a4c'), lin('#a3263f')];
    let lift = 0, want = 0, clock = 1.5, scent = 0;
    Stage(canvas, .4, (dt, t, asp, s) => {
      if (!still) { clock -= dt; if (clock < 0) { want = want ? 0 : 1; clock = want ? 5 : 3.5; } }
      lift += (want - lift) * min(1, dt * 2.6); scent += ((want ? 1 : 0) - scent) * min(1, dt * 1.1);
      const wide = asp > .95, cam = all(move(0, -1.38, -reach(.4, asp, wide ? 3.7 : 2.7, 3.5)), rx(.1));
      let mouth; [[0, 0, .15, 1], [-1.18, -.35, -.35, .68], [1.16, -.3, -.3, .78]].forEach(([x, , z, k], i) => {
        const mv = all(cam, move(wide ? x : x * .8, .08 * k, z), scale(k), ry(s.yaw * (i ? .6 : 1) + i * .3 + (still ? .2 : t * (i ? -.12 : .2))));
        put(glass, mv, { a: oils[i], b: GOLD.a, metal: [0, 1], glass: 1, gloss: 1.1, flat: 1, bump: .02, tex: lace });
        put(foot, mv, { ...GOLD, flat: 1 }); put(collar, mv, GOLD);
        const up = i ? 0 : lift, cap = all(mv, move(0, 1.7 + up * .62, 0), ry(up * 3), rz(up * .16));
        put(dome, cap, GOLD); if (!i) { put(rod, cap, { a: oils[0], glass: .7, gloss: 1 }); mouth = mv; }
      });
      const [mx, my] = spot(mouth, 0, 1.72, 0);
      return (x, w, h) => { // scent rising from the open bottle
        if (scent < .03) return; x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          x.beginPath(); for (let k = 0; k <= 26; k++) { const f = k / 26, a = f * 5 + i * 1.9 - t * 1.1; x.lineTo(mx + sin(a) * f * w * (.045 + i * .012) + (i - 2) * f * w * .028, my - f * h * .4 * scent); }
          const g = x.createLinearGradient(0, my, 0, my - h * .4 * scent); g.addColorStop(0, `rgba(255,214,120,${.34 * scent})`); g.addColorStop(1, 'rgba(255,214,120,0)');
          x.strokeStyle = g; x.lineWidth = w * (.006 + .003 * i); x.stroke();
        } x.restore();
      };
    }, () => { want = want ? 0 : 1; clock = 5; });
  }

  /* ---------- Surma: an engraved brass holder and its stick ---------- */
  function Surma(canvas, still) {
    const pot = Lathe([[0, 0], [.5, 0], [.54, .05], [.44, .12], [.2, .22], [.16, .34], [.3, .46], [.52, .7], [.6, .98], [.52, 1.26], [.3, 1.5], [.18, 1.68], [.16, 1.86], [.25, 1.92], [.26, 1.98], [.19, 2.02], [.1, 2.02]], 72, 90);
    const knob = Lathe([[.08, -.04], [.25, 0], [.27, .05], [.14, .1], [.1, .16], [.2, .28], [.21, .38], [.1, .52], [.06, .58], [.09, .64], [.04, .74], [0, .86]], 48, 50);
    const stick = Lathe([[0, -1.62], [.035, -1.56], [.05, -1.4], [.035, -1.2], [.03, -.5], [.04, 0]], 14, 20);
    const cut = Art(1024, 1024, (x, w, h) => { // green channel = cut lines
      x.strokeStyle = x.fillStyle = '#0f0'; const Y = v => h * (1 - v);
      [.4, .43, .72, .75, .83].forEach(v => x.fillRect(0, Y(v), w, 5));
      for (let i = 0; i < 12; i++) {
        x.save(); x.translate((i + .5) * w / 12, Y(.575)); x.lineWidth = 6;
        x.beginPath(); x.moveTo(0, 120); x.bezierCurveTo(-62, 50, -40, -60, 0, -124); x.bezierCurveTo(40, -60, 62, 50, 0, 120); x.stroke();
        x.beginPath(); x.moveTo(0, 74); x.bezierCurveTo(-26, 30, -18, -20, 0, -56); x.bezierCurveTo(18, -20, 26, 30, 0, 74); x.fill(); x.restore();
      }
      for (let i = 0; i < 36; i++) { x.beginPath(); x.arc((i + .5) * w / 36, Y(.415), 7, 0, TAU); x.arc((i + .5) * w / 36, Y(.735), 7, 0, TAU); x.fill(); }
    });
    const brass = { a: lin('#d99a3c'), metal: [1, 1] }; let lift = 0, want = 0, clock = 2.4;
    Stage(canvas, .4, (dt, t, asp, s) => {
      if (!still) { clock -= dt; if (clock < 0) { want = want ? 0 : 1; clock = want ? 3.4 : 3; } }
      lift += (want - lift) * min(1, dt * 2.2);
      const mv = all(move(0, -1.78, -reach(.4, asp, 1.9, 4.3)), rx(.12), move(0, .05), ry(s.yaw + (still ? .3 : t * .35)));
      put(pot, mv, { ...brass, tex: cut, bump: -.02 });
      const top = all(mv, move(.16 * lift, 2.02 + lift * 1.05, 0), rz(-lift * .22), ry(lift * 5));
      put(knob, top, brass); put(stick, top, { a: lin('#caa25a'), metal: [1, 1] });
      const tip = spot(top, 0, -1.55, 0), a = smooth(.6, 1, lift);
      return (x, w, h) => { if (a <= 0 || still) return; // dark powder catching the light
        for (let i = 0; i < 22; i++) { const f = (t * .32 + i * .137) % 1, px = tip[0] + sin(i * 7.7 + f * 3) * w * .05 * (.3 + f), py = tip[1] + f * h * .13; x.fillStyle = `rgba(${i % 3 ? '226,205,160' : '150,170,190'},${a * (1 - f) * .75})`; x.beginPath(); x.arc(px, py, w * .0035 * (1 + i % 3 * .5), 0, TAU); x.fill(); } };
    }, () => { want = want ? 0 : 1; clock = 4; });
  }

  /* ---------- Miswak: bark peels back and the fibres open ---------- */
  function Miswak(canvas, still) {
    const R = .2, bend = y => .07 * sin(y * 1.1), knot = y => 1 + .13 * Math.exp(-pow((y + .75) * 9, 2)) + .1 * Math.exp(-pow((y - .15) * 10, 2));
    const twig = top => Surf(30, 70, (u, v) => { const y = mix(-2, top, v), a = u * TAU, end = pow(clamp(min(v, 1 - v) * 45), .5), r = R * knot(y) * end * (1 + .03 * sin(a * 3 + y * 4)); return [sin(a) * r + bend(y), y, cos(a) * r]; }, true);
    const bark = twig(.82), whole = twig(1.7), core = Surf(24, 8, (u, v) => { const a = u * TAU, y = mix(.7, 1.16, v), r = .15 * (v > .95 ? .6 : 1); return [sin(a) * r + bend(y), y, cos(a) * r]; }, true);
    const fibres = Strands(Array.from({ length: 300 }, () => { const a = rand() * TAU, q = pow(rand(), .5) * .145; return { x: sin(a) * q + bend(1.1), y: 1.08, z: cos(a) * q, dx: sin(a) * q * .25, dy: .5 + rand() * .12, dz: cos(a) * q * .25, w: .008, face: rand() * PI, sx: sin(a) * (q * 2.6 + rand() * .12), sz: cos(a) * (q * 2.6 + rand() * .12), tint: rand() }; }), 6);
    const NP = 6, peel = (i, curl) => (u, v) => { // each strip of bark rolls outward from its root
      const a = (i + .04 + u * .92) / NP * TAU, mid = (i + .5) / NP * TAU, len = .62 + .12 * sin(i * 2.3), n = 14; let r = 0, y = .8; for (let k = 0; k < v * n; k++) { const q = curl * (k / n) * (2.7 + .5 * sin(i * 3)); r += sin(q) * len / n; y += cos(q) * len / n; }
      const rr = R * 1.0, taper = 1 - .45 * v * v, b = mid + (a - mid) * taper; return [sin(b) * rr + sin(mid) * r + bend(.8), y, cos(b) * rr + cos(mid) * r];
    };
    const peels = Array.from({ length: NP }, (_, i) => Surf(6, 14, peel(i, 0)));
    let open = still ? 1 : 0, want = open, clock = 0, live = still, last = -1;
    Stage(canvas, .4, (dt, t, asp, s) => {
      if (live && !still) { clock -= dt; if (clock < 0) { want = want ? 0 : 1; clock = want ? 6 : 2; } }
      open += (want - open) * min(1, dt * 1.7);
      if (abs(open - last) > .001) { last = open; peels.forEach((m, i) => m.shape(peel(i, smooth(0, .8, open)))); }
      const cam = all(move(0, 0, -reach(.4, asp, 3.1, 3.7)), rx(.08), ry(s.yaw * .4)), roll = s.yaw + (still ? .4 : t * .3), skin = { a: lin('#7d5a3a'), pat: 2, rep: [9, 22], bump: .035, fuzz: .2, gloss: .15 };
      put(whole, all(cam, move(.12, -.12, -.42), rz(.56), ry(1 - roll * .6)), { ...skin, a: lin('#8d6a48') });
      const mv = all(cam, move(-.12, .05, .1), rz(-.5), ry(roll));
      put(bark, mv, skin); put(core, mv, { a: lin('#dcc08a'), fuzz: .3 }); peels.forEach(m => put(m, mv, { ...skin, rep: [2, 6] }));
      put(fibres, mv, { a: lin('#efdcae'), fuzz: .5, splay: smooth(.35, 1, open) * 1.15 });
    }, () => { want = want ? 0 : 1; clock = 6; });
    arrive(canvas, () => { live = true; });
  }

  /* ---------- Tasbih: thirty-three beads that move when you count ---------- */
  function Tasbih(canvas, still) {
    const N = 33, path = f => { const a = PI + f * TAU; return [1.42 * sin(a) * (1 + .1 * cos(a)), 1.36 * cos(a) - .16 * pow(max(0, -cos(a)), 6), .1 * sin(a * 2)]; };
    const M = 600, pts = Array.from({ length: M + 1 }, (_, i) => path(i / M)), len = [0]; for (let i = 1; i <= M; i++) len.push(len[i - 1] + hypot(...pts[i].map((c, k) => c - pts[i - 1][k])));
    const L = len[M], gap = .5, step = (L - gap) / (N - 1);
    const at = s => { s = ((s % L) + L) % L; let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] > s) b = m; else a = m; } const f = (s - len[a]) / (len[b] - len[a]); return pts[a].map((c, k) => mix(c, pts[b][k], f)); };
    const bead = Lathe([[0, -1], [.5, -.88], [.86, -.52], [1, 0], [.86, .52], [.5, .88], [0, 1]], 20, 14), r = step * .485;
    const thread = Surf(200, 6, (u, v) => { const p = path(u), a = v * TAU; const k = hypot(p[0], p[1]); return [p[0] + p[0] / k * cos(a) * .014, p[1] + p[1] / k * cos(a) * .014, p[2] + sin(a) * .014]; });
    const imam = Lathe([[0, -.02], [.09, 0], [.1, .05], [.06, .09], [.12, .18], [.15, .3], [.1, .44], [.06, .5], [.08, .54], [0, .56]], 28, 40);
    const tassel = Strands(Array.from({ length: 130 }, () => { const a = rand() * TAU, q = pow(rand(), .5) * .075; return { x: sin(a) * q, y: 0, z: cos(a) * q, dx: sin(a) * q * .5, dy: -.82 - rand() * .1, dz: cos(a) * q * .5, w: .009, face: rand() * PI, sx: sin(a) * .1, sz: cos(a) * .1 }; }), 8);
    let pos = 0, goal = 0, kick = 0;
    Stage(canvas, .4, (dt, t, asp, s) => {
      const before = pos; pos += (goal - pos) * (still ? 1 : min(1, dt * 9)); kick += ((pos - before) / max(dt, .001) * .05 - kick) * min(1, dt * 5);
      const mv = all(move(0, .62, -reach(.4, asp, 3.35, 4.75)), rx(-.05), ry(s.yaw * .6 + (still ? 0 : sin(t * .6) * .1)));
      put(thread, mv, { a: lin('#b8262e'), fuzz: .4 });
      for (let i = 0; i < N; i++) {
        const p = ((i + pos) % N + N) % N, [x, y, z] = at(gap / 2 + (p <= N - 1 ? p * step : (N - 1) * step + (p - N + 1) * gap)), a = Math.atan2(x, y);
        put(bead, all(mv, move(x, y, z), rz(-a + PI / 2), ry(p * .9), scale(r, r, r)), { a: lin(i % 11 === 0 ? '#d79a2c' : '#8a2f16'), pat: 3, rep: [4, 3], glass: .5, gloss: 1.2 });
      }
      const [x, y, z] = at(0), sway = (still ? 0 : sin(t * 1.3) * .06) + kick * .25, hang = all(mv, move(x, y - .5, z), rz(sway * .5));
      put(imam, hang, GOLD); put(tassel, all(hang, move(0, .02, 0)), { a: lin('#c8202b'), fuzz: .5, splay: 1, sway: [sway, 0] });
    });
    return { count() { goal++; } };
  }

  window.Goods = { Pagri, Abaya, Attar, Surma, Miswak, Tasbih };
})();
