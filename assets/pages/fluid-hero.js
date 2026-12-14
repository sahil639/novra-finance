/* Hero background: interactive WebGL fluid (stable-fluids style), green ink on white.
   Pointer/touch movement pushes the fluid and adds ink; gentle ambient splats keep it alive.
   Low sim resolution, pauses off screen, static for reduced motion, CSS fallback without WebGL. */
(function () {
  const host = document.querySelector('[data-fluid-hero]');
  if (!host) return;
  const canvas = host.querySelector('canvas.fluid');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: false, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) { host.classList.add('no-gl'); return; }
  const hf = gl.getExtension('OES_texture_half_float');
  gl.getExtension('OES_texture_half_float_linear');
  if (!hf) { host.classList.add('no-gl'); return; }
  const HALF = hf.HALF_FLOAT_OES;

  const CFG = { sim: 128, dye: innerWidth < 760 ? 384 : 768, pressureIters: 18, curl: 22, velDiss: 0.985, dyeDiss: 0.984, radius: 0.0032, force: 5200 };

  const baseVS = `precision highp float; attribute vec2 aPos; varying vec2 vUv, vL, vR, vT, vB; uniform vec2 texel;
    void main(){ vUv = aPos * .5 + .5; vL = vUv - vec2(texel.x, 0.); vR = vUv + vec2(texel.x, 0.); vT = vUv + vec2(0., texel.y); vB = vUv - vec2(0., texel.y); gl_Position = vec4(aPos, 0., 1.); }`;
  const FS = {
    clear: `precision mediump float; varying vec2 vUv; uniform sampler2D uT; uniform float value; void main(){ gl_FragColor = value * texture2D(uT, vUv); }`,
    splat: `precision highp float; varying vec2 vUv; uniform sampler2D uT; uniform float aspect, radius; uniform vec3 color; uniform vec2 point;
      void main(){ vec2 p = vUv - point; p.x *= aspect; vec3 s = exp(-dot(p, p) / radius) * color; gl_FragColor = vec4(texture2D(uT, vUv).xyz + s, 1.); }`,
    advect: `precision highp float; varying vec2 vUv; uniform sampler2D uVel, uSrc; uniform vec2 texel; uniform float dt, diss;
      void main(){ vec2 c = vUv - dt * texture2D(uVel, vUv).xy * texel; gl_FragColor = diss * texture2D(uSrc, c); gl_FragColor.a = 1.; }`,
    div: `precision mediump float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVel;
      void main(){ float L = texture2D(uVel, vL).x, R = texture2D(uVel, vR).x, T = texture2D(uVel, vT).y, B = texture2D(uVel, vB).y; vec2 C = texture2D(uVel, vUv).xy;
        if (vL.x < 0.) L = -C.x; if (vR.x > 1.) R = -C.x; if (vT.y > 1.) T = -C.y; if (vB.y < 0.) B = -C.y; gl_FragColor = vec4(.5 * (R - L + T - B), 0., 0., 1.); }`,
    curl: `precision mediump float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVel;
      void main(){ float L = texture2D(uVel, vL).y, R = texture2D(uVel, vR).y, T = texture2D(uVel, vT).x, B = texture2D(uVel, vB).x; gl_FragColor = vec4(.5 * (R - L - T + B), 0., 0., 1.); }`,
    vort: `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVel, uCurl; uniform float curl, dt;
      void main(){ float L = texture2D(uCurl, vL).x, R = texture2D(uCurl, vR).x, T = texture2D(uCurl, vT).x, B = texture2D(uCurl, vB).x, C = texture2D(uCurl, vUv).x;
        vec2 f = .5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + .0001; f *= curl * C; f.y *= -1.;
        vec2 v = texture2D(uVel, vUv).xy + f * dt; gl_FragColor = vec4(clamp(v, -1000., 1000.), 0., 1.); }`,
    press: `precision mediump float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uP, uDiv;
      void main(){ float L = texture2D(uP, vL).x, R = texture2D(uP, vR).x, T = texture2D(uP, vT).x, B = texture2D(uP, vB).x, d = texture2D(uDiv, vUv).x; gl_FragColor = vec4((L + R + B + T - d) * .25, 0., 0., 1.); }`,
    grad: `precision mediump float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uP, uVel;
      void main(){ float L = texture2D(uP, vL).x, R = texture2D(uP, vR).x, T = texture2D(uP, vT).x, B = texture2D(uP, vB).x; vec2 v = texture2D(uVel, vUv).xy - vec2(R - L, T - B); gl_FragColor = vec4(v, 0., 1.); }`,
    // dye channels: r = deep green ink, g = mid green, b = mint/white highlight
    show: `precision highp float; varying vec2 vUv; uniform sampler2D uT;
      void main(){ vec3 d = clamp(texture2D(uT, vUv).rgb, 0., 1.);
        vec3 col = vec3(1.);
        col = mix(col, vec3(.85, .95, .89), smoothstep(0., .9, d.b));
        col = mix(col, vec3(.2, .58, .36), smoothstep(0., 1.3, d.g) * .92);
        col = mix(col, vec3(.06, .3, .16), smoothstep(.15, 1.8, d.r) * .9);
        gl_FragColor = vec4(col, 1.); }`,
  };

  function compile(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  let vs;
  const progs = {};
  try {
    vs = compile(gl.VERTEX_SHADER, baseVS);
    for (const k in FS) {
      const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      progs[k] = { p, u };
    }
  } catch (e) { console.warn('fluid hero: falling back', e); host.classList.add('no-gl'); return; }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function fbo(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, HALF, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h, tx: [1 / w, 1 / h] };
  }
  const dbl = (w, h) => { let a = fbo(w, h), b = fbo(w, h); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; }, wd: w, ht: h }; };
  const res = (n) => { const ar = canvas.width / Math.max(1, canvas.height); return ar >= 1 ? [Math.round(n * ar), n] : [n, Math.round(n / ar)]; };

  let vel, dye, divg, curlF, pres;
  function initFbos() {
    const [sw, sh] = res(CFG.sim), [dw, dh] = res(CFG.dye);
    vel = dbl(sw, sh); dye = dbl(dw, dh); divg = fbo(sw, sh); curlF = fbo(sw, sh); pres = dbl(sw, sh);
  }
  function resize() {
    const r = host.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1);
    const w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w; canvas.height = h; initFbos(); return true;
  }

  function use(k) { gl.useProgram(progs[k].p); return progs[k].u; }
  function tex(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return unit; }
  function blit(target) {
    if (target) { gl.viewport(0, 0, target.w, target.h); gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); }
    else { gl.viewport(0, 0, canvas.width, canvas.height); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function splat(x, y, dx, dy, color, radius = CFG.radius) {
    const aspect = canvas.width / canvas.height;
    let u = use('splat');
    gl.uniform1i(u.uT, tex(0, vel.r.t)); gl.uniform1f(u.aspect, aspect); gl.uniform2f(u.point, x, y);
    gl.uniform3f(u.color, dx, dy, 0); gl.uniform1f(u.radius, radius * (aspect > 1 ? aspect : 1)); blit(vel.w); vel.swap();
    u = use('splat');
    gl.uniform1i(u.uT, tex(0, dye.r.t)); gl.uniform1f(u.aspect, aspect); gl.uniform2f(u.point, x, y);
    gl.uniform3f(u.color, color[0], color[1], color[2]); gl.uniform1f(u.radius, radius * (aspect > 1 ? aspect : 1)); blit(dye.w); dye.swap();
  }
  // ink palettes: deep green, mid green, mint highlight (white areas stay white)
  const INKS = [[0.55, 0.15, 0.25], [0.12, 0.6, 0.3], [0.04, 0.2, 0.75], [0.3, 0.35, 0.1]];
  let inkI = 0;
  const nextInk = () => INKS[(inkI++) % INKS.length].map((c) => c * 0.42);

  function step(dt) {
    const st = [1 / vel.wd, 1 / vel.ht];
    let u = use('curl'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uVel, tex(0, vel.r.t)); blit(curlF);
    u = use('vort'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uVel, tex(0, vel.r.t)); gl.uniform1i(u.uCurl, tex(1, curlF.t)); gl.uniform1f(u.curl, CFG.curl); gl.uniform1f(u.dt, dt); blit(vel.w); vel.swap();
    u = use('div'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uVel, tex(0, vel.r.t)); blit(divg);
    u = use('clear'); gl.uniform1i(u.uT, tex(0, pres.r.t)); gl.uniform1f(u.value, 0.8); blit(pres.w); pres.swap();
    u = use('press'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uDiv, tex(1, divg.t));
    for (let i = 0; i < CFG.pressureIters; i++) { gl.uniform1i(u.uP, tex(0, pres.r.t)); blit(pres.w); pres.swap(); }
    u = use('grad'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uP, tex(0, pres.r.t)); gl.uniform1i(u.uVel, tex(1, vel.r.t)); blit(vel.w); vel.swap();
    u = use('advect'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uVel, tex(0, vel.r.t)); gl.uniform1i(u.uSrc, tex(1, vel.r.t)); gl.uniform1f(u.dt, dt); gl.uniform1f(u.diss, CFG.velDiss); blit(vel.w); vel.swap();
    u = use('advect'); gl.uniform2fv(u.texel, st); gl.uniform1i(u.uVel, tex(0, vel.r.t)); gl.uniform1i(u.uSrc, tex(1, dye.r.t)); gl.uniform1f(u.dt, dt); gl.uniform1f(u.diss, CFG.dyeDiss); blit(dye.w); dye.swap();
  }
  function render() { const u = use('show'); gl.uniform2f(u.texel, 1 / canvas.width, 1 / canvas.height); gl.uniform1i(u.uT, tex(0, dye.r.t)); blit(null); }

  // pointer
  const ptr = { x: 0, y: 0, px: 0, py: 0, moved: false, active: false, ink: nextInk() };
  function toUv(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, r]; }
  function onMove(e) {
    const [x, y, r] = toUv(e);
    if (x < 0 || x > 1 || y < 0 || y > 1) { ptr.active = false; return; }
    if (!ptr.active) { ptr.px = x; ptr.py = y; ptr.active = true; ptr.ink = nextInk(); }
    ptr.x = x; ptr.y = y; ptr.moved = true; kick();
  }
  if (!reduce) {
    addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerdown', (e) => { const [x, y] = toUv(e); ptr.ink = nextInk(); splat(x, y, 0, 0, ptr.ink.map((c) => c * 2.2), CFG.radius * 3); kick(); });
  }

  // ambient: slow drifting splats so the surface is alive without input
  let ambT = 0;
  function ambient(dt) {
    ambT -= dt; if (ambT > 0) return;
    ambT = 1.4 + Math.random() * 1.6;
    const x = 0.08 + Math.random() * 0.84, y = 0.1 + Math.random() * 0.8, a = Math.random() * Math.PI * 2, f = 260 + Math.random() * 380;
    splat(x, y, Math.cos(a) * f, Math.sin(a) * f, nextInk().map((c) => c * 1.1), CFG.radius * (2 + Math.random() * 3));
  }

  let raf = 0, last = performance.now(), visible = true;
  function frame(now) {
    raf = 0;
    if (resize()) seed();
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (ptr.moved) {
      const dx = (ptr.x - ptr.px) * CFG.force, dy = (ptr.y - ptr.py) * CFG.force;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) splat(ptr.x, ptr.y, dx, dy, ptr.ink);
      ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
    }
    ambient(dt); step(dt); render();
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  function seed() {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2, f = 500 + Math.random() * 600;
      splat(0.1 + Math.random() * 0.8, 0.15 + Math.random() * 0.7, Math.cos(a) * f, Math.sin(a) * f, nextInk().map((c) => c * 1.8), CFG.radius * (3 + Math.random() * 4));
    }
  }

  const hint = host.querySelector('.h3-hint'); if (hint && matchMedia('(hover: none)').matches) hint.textContent = 'Drag across the background to stir it';
  resize(); seed();
  if (reduce) { for (let i = 0; i < 90; i++) step(0.016); render(); }
  else kick();
  host.classList.add('gl-on');
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  new ResizeObserver(() => { if (reduce) { resize() && seed(); for (let i = 0; i < 60; i++) step(0.016); render(); } else kick(); }).observe(host);
})();
