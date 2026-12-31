/* Draws the shop's goods: topis and rumals, as lit 3D cloth in plain WebGL.
   Exposes window.Fabric. No dependencies. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Renderer
   * ------------------------------------------------------------------ */
  const VERT = `
    attribute vec3 aPos, aNor, aTan; attribute vec2 aUv;
    uniform mat4 uProj, uView;
    varying vec3 vP, vN, vT; varying vec2 vUv;
    void main(){
      vec4 p = uView * vec4(aPos, 1.);
      vP = p.xyz; vN = mat3(uView) * aNor; vT = mat3(uView) * aTan; vUv = aUv;
      gl_Position = uProj * p;
    }`;
  const FRAG = `
    precision highp float;
    varying vec3 vP, vN, vT; varying vec2 vUv;
    uniform sampler2D uCol, uHgt;
    uniform vec2 uPx; uniform float uBump, uFuzz, uGround;
    void main(){
      vec4 tex = texture2D(uCol, vUv);
      if (tex.a < .45) discard;
      vec3 n = normalize(vN), t = normalize(vT), b = cross(n, t);
      vec3 v = normalize(-vP);
      if (dot(n, v) < 0.) n = -n;
      float h = texture2D(uHgt, vUv).r;
      float hx = texture2D(uHgt, vUv + vec2(uPx.x, 0.)).r - h;
      float hy = texture2D(uHgt, vUv + vec2(0., uPx.y)).r - h;
      n = normalize(n - uBump * (hx * t + hy * b));
      vec3 col = pow(tex.rgb, vec3(2.2));
      float key  = max(0., (dot(n, normalize(vec3(-.45, .75, .75))) + .22) / 1.22);
      float fill = max(0., dot(n, normalize(vec3(.9, .1, .5))));
      float sky  = .5 + .5 * n.y;
      vec3 light = vec3(1.55, 1.42, 1.18) * key + vec3(.16, .24, .26) * fill + mix(vec3(.10, .10, .09), vec3(.34, .36, .34), sky);
      light *= mix(1., mix(.45, 1., smoothstep(0., .22, vUv.y)), uGround);
      float rim = pow(1. - max(dot(n, v), 0.), 3.);
      vec3 c = col * light * (.72 + .5 * h) + rim * uFuzz * (col * .8 + .035);
      gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
    }`;

  function perspective(fov, asp, n, f) {
    const s = 1 / Math.tan(fov / 2);
    return new Float32Array([s / asp, 0, 0, 0, 0, s, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  }
  function viewMatrix(yaw, pitch, dx, dy, dz) { // Rx(pitch) * Ry(yaw), then translate
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
    return new Float32Array([cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0, dx, dy, dz, 1]);
  }

  function Renderer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    const U = {};
    ['uProj', 'uView', 'uCol', 'uHgt', 'uPx', 'uBump', 'uFuzz', 'uGround'].forEach(k => { U[k] = gl.getUniformLocation(prog, k); });
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const texs = [gl.createTexture(), gl.createTexture()];
    const bufs = {}, sizes = { aPos: 3, aNor: 3, aTan: 3, aUv: 2 };
    Object.keys(sizes).forEach(k => { bufs[k] = gl.createBuffer(); });
    const ibuf = gl.createBuffer();
    let count = 0;

    return {
      grid(mesh) { // static parts: uv + indices
        gl.bindBuffer(gl.ARRAY_BUFFER, bufs.aUv); gl.bufferData(gl.ARRAY_BUFFER, mesh.uv, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
        count = mesh.idx.length;
      },
      skin(col, hgt) {
        [col, hgt].forEach((src, i) => {
          gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texs[i]);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        });
        gl.uniform1i(U.uCol, 0); gl.uniform1i(U.uHgt, 1);
        gl.uniform2f(U.uPx, 1 / col.width, 1 / col.height);
      },
      draw(mesh, o) {
        const w = canvas.width, h = canvas.height;
        gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        [['aPos', mesh.pos], ['aNor', mesh.nor], ['aTan', mesh.tan], ['aUv', null]].forEach(([k, data]) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, bufs[k]);
          if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
          const loc = gl.getAttribLocation(prog, k);
          gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, sizes[k], gl.FLOAT, false, 0, 0);
        });
        gl.uniformMatrix4fv(U.uProj, false, perspective(o.fov || .5, w / h, .1, 40));
        gl.uniformMatrix4fv(U.uView, false, viewMatrix(o.yaw || 0, o.pitch || 0, o.x || 0, o.y || 0, -(o.dist || 6)));
        gl.uniform1f(U.uBump, o.bump); gl.uniform1f(U.uFuzz, o.fuzz); gl.uniform1f(U.uGround, o.ground ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      }
    };
  }

  /* A (nu+1) x (nv+1) sheet; everything we sell can be made from one. */
  function Sheet(nu, nv) {
    const n = (nu + 1) * (nv + 1);
    const m = { nu, nv, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), tan: new Float32Array(n * 3), uv: new Float32Array(n * 2), idx: new Uint16Array(nu * nv * 6) };
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 2) { m.uv[k] = i / nu; m.uv[k + 1] = j / nv; }
    for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      m.idx.set([a, b, c, b, d, c], k); k += 6;
    }
    return m;
  }
  function relight(m, wrap) {
    const { nu, nv, pos: P, nor: N, tan: T } = m, R = nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = (j * R + i) * 3;
      const il = wrap ? (i + nu - 1) % nu : Math.max(0, i - 1), ir = wrap ? (i + 1) % nu : Math.min(nu, i + 1);
      const l = (j * R + il) * 3, r = (j * R + ir) * 3;
      const d = (Math.max(0, j - 1) * R + i) * 3, u = (Math.min(nv, j + 1) * R + i) * 3;
      const tx = P[r] - P[l], ty = P[r + 1] - P[l + 1], tz = P[r + 2] - P[l + 2];
      const bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2];
      let x = ty * bz - tz * by, y = tz * bx - tx * bz, z = tx * by - ty * bx;
      let L = Math.hypot(x, y, z);
      if (L < 1e-7) { x = 0; y = 1; z = 0; L = 1; }
      N[k] = x / L; N[k + 1] = y / L; N[k + 2] = z / L;
      const q = Math.hypot(tx, ty, tz);
      if (q < 1e-7) { T[k] = 1; T[k + 1] = 0; T[k + 2] = 0; } else { T[k] = tx / q; T[k + 1] = ty / q; T[k + 2] = tz / q; }
    }
  }

  /* ------------------------------------------------------------------ *
   *  Topi
   * ------------------------------------------------------------------ */
  // Profile from brim to crown as [radius, height]; `edge` is where the side turns into the top.
  const SHAPES = {
    turkish:   { pts: [[1, 0], [.955, .35], [.89, .85], [.835, 1.28], [.81, 1.36], [.74, 1.385], [.4, 1.395], [0, 1.4]], bump: 1.5, fuzz: 1.1, tassel: true },
    pakistani: { pts: [[1, 0], [.995, .3], [.985, .62], [.965, .74], [.9, .79], [.7, .82], [.35, .84], [0, .845]], bump: 2.4, fuzz: .25 },
    yarn:      { pts: [[1, 0], [1.01, .25], [.96, .52], [.83, .8], [.62, 1.03], [.38, 1.19], [.16, 1.28], [0, 1.31]], bump: 2.8, fuzz: .4 }
  };
  const NU = 96, NV = 48;

  function profile(pts) { // smooth, evenly spaced along its length
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s < 24; s++) {
        const t = s / 24, f = a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t);
        fine.push([Math.max(0, f(0)), f(1)]);
      }
    }
    fine.push(pts[pts.length - 1]);
    const len = [0];
    for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const out = [], total = len[len.length - 1];
    for (let j = 0, k = 1; j <= NV; j++) {
      const want = total * j / NV;
      while (k < len.length - 1 && len[k] < want) k++;
      const t = Math.min(1, (want - len[k - 1]) / (len[k] - len[k - 1] || 1));
      out.push([fine[k - 1][0] + (fine[k][0] - fine[k - 1][0]) * t, fine[k - 1][1] + (fine[k][1] - fine[k - 1][1]) * t]);
    }
    out[NV][0] = 0;
    return out;
  }
  function topiPositions(type) {
    const s = SHAPES[type], prof = profile(s.pts), P = new Float32Array((NU + 1) * (NV + 1) * 3);
    for (let j = 0, k = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k += 3) {
      const a = (i / NU - .5) * Math.PI * 2; // u = .5 faces the viewer
      const y = prof[j][1];
      let r = prof[j][0];
      if (s.tassel && j) { // the tassel stands proud of the velvet
        const v = j / NV, down = Math.min(1, Math.max(0, (.66 - v) / .08)) * Math.min(1, Math.max(0, (v - .13) / .05));
        r += .085 * down * Math.exp(-Math.pow((i / NU - .61) / .021, 4));
      }
      P[k] = Math.sin(a) * r * .93; P[k + 2] = Math.cos(a) * r * 1.06;
      P[k + 1] = y;
    }
    return P;
  }

  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
  };
  function grain(c, amount, size) { // woven tooth over the whole height map
    const p = canvasOf(8, 8), g = p.getContext('2d');
    for (let y = 0; y < 8; y += 2) for (let x = 0; x < 8; x += 2) {
      g.fillStyle = (x + y) / 2 % 2 ? '#fff' : '#000'; g.fillRect(x, y, 2, 2);
    }
    const ctx = c.getContext('2d'); ctx.save(); ctx.globalAlpha = amount; ctx.scale(size, size);
    ctx.fillStyle = ctx.createPattern(p, 'repeat'); ctx.globalCompositeOperation = 'source-atop';
    ctx.fillRect(0, 0, c.width / size, c.height / size); ctx.restore();
  }
  function starPath(ctx, x, y, R, sx, points = 8, inner = .7654) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = i * Math.PI / points, r = i % 2 ? R * inner : R;
      ctx.lineTo(x + Math.sin(a) * r * sx, y - Math.cos(a) * r);
    }
    ctx.closePath();
  }

  // Each painter runs twice: once with cloth colours, once with greys that act as height.
  const TOPI_PAINT = {
    turkish(ctx, W, H, c) { // velvet fez; the tassel hangs from the centre of the crown
      ctx.fillStyle = c.base; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { // nap of the velvet, brushed in soft patches
        const x = (i * 197.3) % W, y = (i * i * 31.7) % H, r = H * (.03 + (i % 7) * .012);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, i % 2 ? c.hi : c.lo); g.addColorStop(1, c.clear); ctx.globalAlpha = .05; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1; ctx.fillStyle = c.lo; ctx.fillRect(0, H * .985, W, H * .015);
      const x = W * .61, edge = H * .37, end = H * .84;
      ctx.lineCap = 'round';
      const strand = (dx, tone, w) => { ctx.strokeStyle = tone; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, edge * .9); ctx.quadraticCurveTo(x + dx * .3, edge * 1.15, x + dx, end - Math.abs(dx) * .3 + (dx * 7919 % 9) * H * .003); ctx.stroke(); };
      for (let k = -16; k <= 16; k++) strand(k * W * .0021, c.deep, W * .006);
      for (let k = -16; k <= 16; k++) strand(k * W * .0019, k % 2 ? c.tassel : c.sheen, W * .0013);
      ctx.fillStyle = c.sheen; ctx.fillRect(x - W * .012, edge * 1.12, W * .024, H * .022);
      ctx.fillStyle = c.lo; ctx.fillRect(0, 0, W, H * .012);
    },
    pakistani(ctx, W, H, c) { // stiff cap, couched embroidery
      ctx.fillStyle = c.base; ctx.fillRect(0, 0, W, H);
      const edge = H * .53, n = 18, s = W / n, sx = (W / 6.28) / (H / 1.72);
      ctx.fillStyle = ctx.strokeStyle = c.thread; ctx.lineJoin = 'round';
      const rule = (y, w) => ctx.fillRect(0, y - w / 2, W, w);
      rule(H * .985, H * .03); rule(H * .925, H * .008); rule(edge + H * .015, H * .02); rule(edge + H * .06, H * .008);
      const mid = (H * .925 + edge + H * .06) / 2, R = H * .125;
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * s;
        ctx.fillStyle = c.thread; starPath(ctx, x, mid, R, sx * .82); ctx.fill();
        ctx.fillStyle = c.base; starPath(ctx, x, mid, R * .72, sx * .82); ctx.fill();
        ctx.fillStyle = c.second; starPath(ctx, x, mid, R * .5, sx * .82); ctx.fill();
        ctx.fillStyle = c.mirror; ctx.beginPath(); ctx.ellipse(x, mid, R * .19 * sx, R * .19, 0, 0, 7); ctx.fill();
        [mid - R * .78, mid + R * .78].forEach(y => { ctx.fillStyle = c.second; starPath(ctx, x + s / 2, y, R * .33, sx, 4, .45); ctx.fill(); starPath(ctx, x - s / 2, y, R * .33, sx, 4, .45); ctx.fill(); });
        // crown: petals running to the centre
        ctx.strokeStyle = c.thread; ctx.lineWidth = H * .012;
        ctx.beginPath(); ctx.moveTo(x - s / 2, edge * .92); ctx.quadraticCurveTo(x - s * .42, edge * .45, x, edge * .34); ctx.quadraticCurveTo(x + s * .42, edge * .45, x + s / 2, edge * .92); ctx.stroke();
        ctx.fillStyle = c.second; ctx.beginPath(); ctx.ellipse(x, edge * .7, s * .14, edge * .13, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = c.thread; rule(edge * .25, H * .014); ctx.fillRect(0, 0, W, edge * .1);
    },
    yarn(ctx, W, H, c) { // crocheted dome with openwork
      ctx.fillStyle = c.lo; ctx.fillRect(0, 0, W, H);
      const n = 88, rows = 34, sw = W / n, sh = H / rows;
      ctx.lineCap = 'round'; ctx.lineWidth = sw * .4;
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const y = H - (r + .5) * sh, x = (i + (r % 2) * .5) * sw;
        const k = i % 11, open = r > 4 && r < 25 && Math.abs(k - 5) === Math.abs((r - 5) % 10 - 5);
        const band = r === 1 || r === 2 || r === 28;
        if (open) { ctx.fillStyle = c.hole; ctx.fillRect(x - sw * .15, y - sh * .5, sw * 1.1, sh); continue; }
        ctx.strokeStyle = band ? c.thread : (i + r) % 3 ? c.base : c.hi;
        ctx.beginPath(); ctx.moveTo(x, y - sh * .42); ctx.lineTo(x + sw * .5, y + sh * .4); ctx.lineTo(x + sw, y - sh * .42); ctx.stroke();
      }
    }
  };
  const GREY = { base: '#6a6a6a', hi: '#8a8a8a', lo: '#2e2e2e', thread: '#c4c4c4', second: '#aaaaaa', mirror: '#ffffff', hole: '#000000', tassel: '#8a8a8a', sheen: '#e0e0e0', deep: '#202020', clear: 'rgba(128,128,128,0)' };

  function topiSkin(type, colour, W = 2048) {
    const H = W / 4, col = canvasOf(W, H), hgt = canvasOf(W, H);
    TOPI_PAINT[type](col.getContext('2d'), W, H, {
      base: colour.hex, hi: shade(colour.hex, 1.12), lo: shade(colour.hex, .74), thread: colour.thread, second: colour.second, mirror: '#f7f3df', hole: shade(colour.hex, .28), tassel: shade(colour.hex, .72), sheen: shade(colour.hex, 1.4), deep: shade(colour.hex, .58), clear: 'rgba(0,0,0,0)'
    });
    TOPI_PAINT[type](hgt.getContext('2d'), W, H, GREY);
    grain(hgt, type === 'yarn' ? .08 : .14, W / 2048);
    return [col, hgt];
  }

  // Still pictures for the wall. One hidden renderer, many caps.
  function topiSprites(list, size) {
    const c = canvasOf(size, Math.round(size * .8)), r = Renderer(c);
    if (!r) return null;
    const mesh = Sheet(NU, NV); r.grid(mesh);
    return list.map(({ type, colour, yaw }) => {
      mesh.pos = topiPositions(type); relight(mesh, true);
      r.skin(...topiSkin(type, colour, 1024));
      const s = SHAPES[type];
      r.draw(mesh, { fov: .42, yaw, pitch: .2, y: -.6, dist: 6, bump: s.bump, fuzz: s.fuzz, ground: true });
      const out = canvasOf(c.width, c.height); out.getContext('2d').drawImage(c, 0, 0);
      return out;
    });
  }

  function fit(canvas) {
    const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
  }
  // Runs `tick` only while the element is on screen.
  function whileVisible(el, tick) {
    let on = false, last = 0;
    const loop = t => { if (!on) return; tick(Math.min(.1, (t - last) / 1000 || .016), t / 1000); last = t; requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      const now = e.isIntersecting; if (now && !on) { on = true; last = 0; requestAnimationFrame(loop); } on = now;
    }, { rootMargin: '80px' }).observe(el);
  }

  function TopiStage(canvas, still) {
    const r = Renderer(canvas); if (!r) return null;
    const mesh = Sheet(NU, NV); r.grid(mesh);
    let from = null, to = null, morph = 1, yaw = -.5, vel = still ? 0 : 5, drag = null, type, next = null;
    const idle = still ? 0 : .28;
    whileVisible(canvas, dt => {
      if (!to) return;
      fit(canvas);
      if (morph < 1) {
        morph = Math.min(1, morph + dt * 2);
        if (next && morph > .35) { r.skin(...next); next = null; }
        const e = 1 - Math.pow(1 - morph, 3);
        for (let i = 0; i < to.length; i++) mesh.pos[i] = from[i] + (to[i] - from[i]) * e;
        relight(mesh, true);
      }
      if (drag === null) { vel += (idle - vel) * Math.min(1, dt * 2.2); yaw += vel * dt; }
      const s = SHAPES[type], narrow = canvas.width / canvas.height;
      r.draw(mesh, { fov: .5, yaw, pitch: .24, y: -.9, dist: narrow < 1 ? 5.6 / Math.max(.62, narrow) : 5.6, bump: s.bump, fuzz: s.fuzz, ground: true });
    });
    canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (drag === null) return; const d = (e.clientX - drag) * .011; yaw += d; vel = d * 45; drag = e.clientX; });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
    return {
      show(t, colour) {
        const first = !to;
        from = first ? topiPositions(t) : mesh.pos.slice(); to = topiPositions(t); type = t;
        next = topiSkin(t, colour); morph = 0;
        if (first) { r.skin(...next); next = null; morph = .99; }
        else if (!still) vel = Math.max(vel, 6);
      }
    };
  }

  /* ------------------------------------------------------------------ *
   *  Rumal
   * ------------------------------------------------------------------ */
  function paisley(ctx, x, y, s, rot, c) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    const drop = k => { ctx.beginPath(); ctx.moveTo(0, 1 * k); ctx.bezierCurveTo(-1 * k, .9 * k, -.9 * k, -.35 * k, -.1 * k, -.75 * k); ctx.bezierCurveTo(.25 * k, -.95 * k, .55 * k, -1.05 * k, .5 * k, -1.4 * k); ctx.bezierCurveTo(1.05 * k, -.9 * k, .55 * k, -.5 * k, .75 * k, .05 * k); ctx.bezierCurveTo(.95 * k, .6 * k, .6 * k, 1 * k, 0, 1 * k); };
    ctx.fillStyle = c.thread; drop(1); ctx.fill();
    ctx.fillStyle = c.ground; drop(.8); ctx.fill();
    ctx.fillStyle = c.second; drop(.62); ctx.fill();
    ctx.fillStyle = c.ground; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.05) * .28, .35 + Math.sin(i * 1.05) * .28, .09, 0, 7); ctx.fill(); }
    ctx.fillStyle = c.thread; ctx.beginPath(); ctx.arc(0, .35, .13, 0, 7); ctx.fill();
    ctx.restore();
  }
  const S = 1024;
  const RUMAL_PAINT = {
    palestinian(ctx, c) { // net field, side panel, lower panel and a small square where they meet
      const L = 330, T = 90, B = 730, E = S - 90;
      ctx.fillStyle = ctx.strokeStyle = c.thread;
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, E - L, B - T); ctx.clip(); ctx.lineWidth = 7;
      const g = 38;
      for (let k = -S; k < S * 2; k += g) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + S, S); ctx.moveTo(k, 0); ctx.lineTo(k - S, S); ctx.stroke(); }
      for (let y = 0, r = 0; y < S; y += g / 2, r++) for (let x = r % 2 ? g / 2 : 0; x < S; x += g) { ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); }
      ctx.restore();
      const panel = (x, y, w, h) => { // fine lattice with a toothed edge
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.lineWidth = 4;
        for (let k = -S; k < S * 2; k += 14) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + S, S); ctx.moveTo(k, 0); ctx.lineTo(k - S, S); ctx.stroke(); }
        ctx.restore(); ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h);
      };
      panel(120, T, 110, B - T); panel(L, 810, E - L, 110); panel(120, 810, 110, 110);
      for (let y = T; y < B; y += 20) { ctx.fillRect(102, y, 18, 9); ctx.fillRect(230, y, 18, 9); }
      for (let x = L; x < E; x += 20) { ctx.fillRect(x, 792, 9, 18); ctx.fillRect(x, B, 9, 16); }
    },
    kashmiri(ctx, c) { // plain wool, dense woven border set in from the edge, a flower in each corner
      const o = 215, w = 104, far = S / 2 - o;
      for (let s = 0; s < 4; s++) {
        ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(s * Math.PI / 2);
        ctx.fillStyle = c.thread; ctx.fillRect(-far - w / 2, -far - w / 2, far * 2 + w, w);
        for (let i = 0; i < 15; i++) {
          const x = -far + i * far * 2 / 14, y = -far;
          paisley(ctx, x, y + (i % 2 ? 6 : -4), 30, i % 2 ? 2.6 : -.5, { thread: c.second, ground: c.thread, second: c.accent || c.second });
          ctx.strokeStyle = c.second; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + far / 14, y, 13, 0, 7); ctx.stroke();
        }
        ctx.strokeStyle = c.thread; ctx.lineWidth = 5; // looped outer edge
        for (let i = 0; i < 26; i++) { const x = -far - w / 2 + 10 + i * (far * 2 + w - 20) / 25; ctx.beginPath(); ctx.moveTo(x, -far - w / 2); ctx.lineTo(x, -far - w / 2 - 14); ctx.arc(x, -far - w / 2 - 19, 5, 1.57, 7.8); ctx.stroke(); }
        ctx.restore();
        ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(s * Math.PI / 2); paisley(ctx, -155, -150, 64, -.75, { thread: c.thread, ground: c.second, second: c.thread }); ctx.restore();
      }
    },
    china(ctx, c) { // light cloth, scrolled border, a motif in each corner
      const band = (o, w) => { ctx.lineWidth = w; ctx.strokeRect(o, o, S - 2 * o, S - 2 * o); };
      ctx.strokeStyle = c.thread; band(100, 92); ctx.strokeStyle = c.ground; band(60, 5); band(140, 5);
      for (let s = 0; s < 4; s++) for (let i = 0; i < 22; i++) {
        ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(s * Math.PI / 2); ctx.translate(-S / 2 + 100 + i * 39.2, -S / 2 + 100);
        ctx.strokeStyle = c.ground; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 20, i % 2 ? 0 : Math.PI, i % 2 ? Math.PI : Math.PI * 2); ctx.stroke();
        ctx.fillStyle = c.second; for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(Math.cos(p * 1.257) * 8, Math.sin(p * 1.257) * 8, 5, 0, 7); ctx.fill(); }
        ctx.fillStyle = c.thread; ctx.beginPath(); ctx.moveTo(-10, 48); ctx.lineTo(10, 48); ctx.lineTo(0, 74); ctx.fill();
        ctx.restore();
      }
      for (let s = 0; s < 4; s++) { ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(s * Math.PI / 2); paisley(ctx, -230, -215, 78, -.7, c); ctx.restore(); }
      ctx.fillStyle = c.second; for (let y = 400; y < 680; y += 74) for (let x = 400; x < 680; x += 74) { starPath(ctx, x, y, 11, 1, 4, .4); ctx.fill(); }
    },
    afghan(ctx, c) { // chain-stitched vine between two lines, a leaf turned into each corner
      ctx.lineCap = 'round';
      const leaf = (x, y, a, r, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * .5, -r * .5, r, 0); ctx.quadraticCurveTo(r * .5, r * .5, 0, 0); ctx.stroke(); ctx.restore(); };
      ctx.strokeStyle = c.thread; ctx.lineWidth = 7; [84, 236].forEach(o => ctx.strokeRect(o, o, S - 2 * o, S - 2 * o));
      for (let s = 0; s < 4; s++) {
        ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(s * Math.PI / 2); ctx.translate(-S / 2, -S / 2);
        ctx.strokeStyle = c.thread; ctx.lineWidth = 7; ctx.beginPath();
        for (let x = 150; x <= S - 150; x += 6) ctx.lineTo(x, 160 + 26 * Math.sin((x - 150) / 724 * Math.PI * 8)); ctx.stroke();
        for (let i = 0; i < 16; i++) {
          const x = 172 + i * 45.2, y = 160 + 26 * Math.sin((x - 150) / 724 * Math.PI * 8), up = i % 2 ? 1 : -1;
          leaf(x, y, up * .85, 50, i % 3 ? c.second : c.thread);
          ctx.strokeStyle = c.second; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 12, y - up * 27, 11, 0, 4.6); ctx.stroke();
        }
        ctx.translate(330, 330); ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = c.thread; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.quadraticCurveTo(20, 26, 90, 0); ctx.stroke();
        leaf(-10, 6, -.7, 62, c.second); leaf(16, 12, .7, 62, c.second); leaf(44, 8, -.6, 56, c.thread); leaf(84, 0, 0, 66, c.thread);
        ctx.beginPath(); ctx.arc(-58, -12, 14, .8, 6.6); ctx.stroke();
        ctx.restore();
      }
    },
    pakistani(ctx, c) { // plain shawl, fine ruled lines crossing near the edges
      ctx.fillStyle = shade(c.ground, .9); for (let y = 0; y < S; y += 12) ctx.fillRect(0, y, S, 5);
      ctx.fillStyle = c.thread; [[120, 9], [142, 4], [250, 4]].forEach(([o, w]) => { ctx.fillRect(o, 0, w, S); ctx.fillRect(S - o - w, 0, w, S); ctx.fillRect(0, o, S, w); ctx.fillRect(0, S - o - w, S, w); });
      ctx.fillStyle = c.second; ctx.fillRect(0, S - 44, S, 24); ctx.fillRect(0, 0, 14, S); ctx.fillRect(S - 14, 0, 14, S);
    }
  };
  function rumalSkin(kind, dye) {
    const make = c => {
      const cv = canvasOf(S, S), ctx = cv.getContext('2d');
      ctx.fillStyle = c.ground; ctx.fillRect(0, 0, S, S); RUMAL_PAINT[kind](ctx, c);
      for (let k = 0; k < S; k += 10) { ctx.clearRect(k, S - 20, 5, 20); } // fringe
      return cv;
    };
    const col = make(dye), hgt = make({ ground: '#707070', thread: '#a8a8a8', second: '#c0c0c0' });
    grain(hgt, .28, .75);
    return [col, hgt];
  }

  function RumalStage(canvas, still) {
    const r = Renderer(canvas); if (!r) return null;
    const NX = 34, NY = 30, W = 2.5, H = 2.5, mesh = Sheet(NX, NY), R = NX + 1, n = R * (NY + 1);
    r.grid(mesh);
    const P = mesh.pos, Q = new Float32Array(n * 3), pin = new Uint8Array(n);
    const at = (i, j) => (j * R + i) * 3; // j = NY is the top edge
    const links = [], dx = W / NX, dy = H / NY;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      if (i < NX) links.push([at(i, j), at(i + 1, j), dx]);
      if (j < NY) links.push([at(i, j), at(i, j + 1), dy]);
      if (i < NX && j < NY) { const d = Math.hypot(dx, dy) * 1.02; links.push([at(i, j), at(i + 1, j + 1), d], [at(i + 1, j), at(i, j + 1), d]); }
    }
    const LA = Int32Array.from(links, l => l[0]), LB = Int32Array.from(links, l => l[1]), LL = Float32Array.from(links, l => l[2]);
    const pegs = [0, .5, 1].map(f => Math.round(f * NX));
    pegs.forEach(i => { pin[NY * R + i] = 1; });
    const reset = rolled => {
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const k = at(i, j), u = i / NX, down = (NY - j) / NY;
        P[k] = (u - .5) * W * .93;
        P[k + 1] = H / 2 - .06 * Math.sin(u * Math.PI * 2) ** 2 * (1 - down) - (rolled ? down * .28 : down * H);
        P[k + 2] = .05 * Math.sin(u * 19) + (rolled ? .12 * Math.sin(down * 40) : 0);
      }
      Q.set(P);
    };
    let ready = false, time = 0, gust = 0, hit = null;
    function step(dt) {
      time += dt; gust *= .985;
      const damp = .985, g = -9 * dt * dt;
      for (let q = 0; q < n; q++) {
        if (pin[q]) continue;
        const k = q * 3, x = P[k], y = P[k + 1], z = P[k + 2];
        const wind = (Math.sin(time * 1.3 + x * 1.7 + y * .9) + .6 * Math.sin(time * 2.3 - x * 2.6)) * (.32 + gust) * dt * dt;
        let ax = wind * .25, az = wind;
        if (hit) { const d = Math.hypot(x - hit.x, y - hit.y), f = Math.exp(-d * d * 7); ax += hit.vx * f * .35; az -= f * hit.v * .5; }
        P[k] += (x - Q[k]) * damp + ax; P[k + 1] += (y - Q[k + 1]) * damp + g; P[k + 2] += (z - Q[k + 2]) * damp + az;
        Q[k] = x; Q[k + 1] = y; Q[k + 2] = z;
      }
      if (hit) { hit.v *= .8; hit.vx *= .8; }
      for (let it = 0; it < 9; it++) for (let l = 0; l < links.length; l++) {
        const a = LA[l], b = LB[l], L = LL[l], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2];
        const d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (d <= L && it > 2) continue;
        const pa = pin[a / 3], pb = pin[b / 3]; if (pa && pb) continue;
        const s = (d - L) / d * (pa || pb ? 1 : .5) * (d < L ? .25 : 1);
        if (!pa) { P[a] += x * s; P[a + 1] += y * s; P[a + 2] += z * s; }
        if (!pb) { P[b] -= x * s; P[b + 1] -= y * s; P[b + 2] -= z * s; }
      }
    }
    const cam = { fov: .5, yaw: .16, pitch: .03, y: .06, dist: 6.3, bump: 1.5, fuzz: .15 };
    const paint = () => { fit(canvas); const a = canvas.width / canvas.height; cam.dist = 6.3 / Math.min(1, a); relight(mesh, false); r.draw(mesh, cam); };
    if (still) new ResizeObserver(() => ready && paint()).observe(canvas);
    else {
      let owed = 0;
      whileVisible(canvas, dt => {
        if (!ready) return;
        for (owed += dt; owed >= 1 / 60; owed -= 1 / 60) step(1 / 60);
        paint();
      });
    }
    canvas.addEventListener('pointermove', e => {
      if (still) return;
      const b = canvas.getBoundingClientRect(), h = Math.tan(cam.fov / 2) * cam.dist;
      const x = ((e.clientX - b.left) / b.width * 2 - 1) * h * b.width / b.height, y = -((e.clientY - b.top) / b.height * 2 - 1) * h;
      const v = hit ? Math.min(.035, Math.hypot(x - hit.x, y - hit.y) * .2) : 0;
      hit = { x, y, v, vx: hit ? Math.max(-.03, Math.min(.03, (x - hit.x) * .3)) : 0 };
    });
    canvas.addEventListener('pointerleave', () => { hit = null; });
    return {
      show(kind, dye, unroll) {
        r.skin(...rumalSkin(kind, dye));
        if (still) { reset(false); for (let i = 0; i < 200; i++) step(1 / 60); ready = true; paint(); return; }
        if (!ready || unroll) reset(true);
        gust = unroll ? 1.2 : 3.2; ready = true;
      }
    };
  }

  window.Fabric = { topiSprites, TopiStage, RumalStage, whileVisible };
})();
