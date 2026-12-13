/* Landing hero: each masked building is filled with its own fluid, domain-warped green gradient
   (WebGL, one draw call), with the brand grain on top. Falls back to the CSS gradients if WebGL
   is unavailable. Pauses when off screen; renders a single still frame for reduced motion. */
(function () {
  const city = document.querySelector('[data-city]');
  if (!city) return;
  const canvas = city.querySelector('.city-gl');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false, alpha: false });
  if (!gl) return; // CSS fallback stays visible

  /* Building boxes in image UV (x, y, w, h), from the masks */
  const BOX = [
    [0.62265, 0.0765, 0.16678, 0.4395],
    [0.72133, 0.369, 0.10215, 0.2115],
    [0.17304, 0.8085, 0.19666, 0.1915],
    [0.82071, 0.2255, 0.16192, 0.3595],
    [0.34399, 0.239, 0.13968, 0.327],
  ];
  /* Green palettes, dark → light (4 stops) */
  const PALETTES = {
    canopy:  ['#04200f', '#146a36', '#4fa874', '#d6f1e2'],
    emerald: ['#03261a', '#0f8a55', '#3db37e', '#c8f0da'],
    pine:    ['#010f08', '#0d4d2b', '#2e8c55', '#9fd2b2'],
    mint:    ['#0b4a26', '#34a066', '#8fd3ab', '#f1fbf5'],
    moss:    ['#12200a', '#436a22', '#9cc46a', '#eef6df'],
    glow:    ['#06301b', '#1f7a45', '#9be78f', '#f4ffe9'],
  };
  const MODES = ['Canopy', 'Marble', 'Ribbons', 'Glow'];
  const DEFAULT_STYLES = [ // per building: palette, pattern mode, flow direction (x, y), scale multiplier, speed multiplier
    { pal: 'canopy', mode: 0, dir: [0.4, 1.0], sc: 0.9, sp: 1.0 },
    { pal: 'emerald', mode: 2, dir: [-0.8, 0.5], sc: 1.1, sp: 1.2 },
    { pal: 'mint', mode: 3, dir: [1.0, -0.2], sc: 0.8, sp: 0.8 },
    { pal: 'pine', mode: 1, dir: [-0.3, -1.0], sc: 1.0, sp: 1.1 },
    { pal: 'glow', mode: 1, dir: [0.9, 0.7], sc: 0.8, sp: 0.9 },
  ];
  const DEFAULTS = { speed: 1, warp: 1.8, scale: 1.0, contrast: 1.15, grain: 0.45, sat: 0 };
  let cfg = { ...DEFAULTS }, styles = DEFAULT_STYLES.map((s) => ({ ...s, dir: [...s.dir] }));
  try { const saved = JSON.parse(localStorage.getItem('novra.heroFluid.v3') || 'null'); if (saved) { Object.assign(cfg, saved.cfg || {}); if (saved.styles) styles = saved.styles; } } catch (e) { /* defaults */ }

  const VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
  const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uPhoto, uIds, uGrain;
uniform float uTime, uWarp, uScale, uContrast, uGrainAmt, uGrainPx, uSat, uFlash;
uniform vec4 uBox[5]; uniform vec4 uFlow[5]; uniform vec3 uPal[20]; uniform float uMode[5];
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 5; i++){ v += a * n(p); p = m * p; a *= .5; } return v; }
vec3 ramp(vec3 a, vec3 b, vec3 c, vec3 d, float t){ return t < .35 ? mix(a, b, t / .35) : t < .7 ? mix(b, c, (t - .35) / .35) : mix(c, d, (t - .7) / .3); }
void main(){
  vec3 photo = texture2D(uPhoto, vUv).rgb;
  float lum = dot(photo, vec3(.2126, .7152, .0722));
  photo = mix(vec3(lum), photo, uSat);   // black and white photo by default
  vec3 m = texture2D(uIds, vUv).rgb;
  float cov = m.g; int id = int(floor(m.r * 255. / 50. + .5)) - 1;
  if (cov < .003 || id < 0) { gl_FragColor = vec4(photo, 1.); return; }
  float mode = 0.; vec4 box = vec4(0.), fl = vec4(0.); vec3 c0 = vec3(0.), c1 = c0, c2 = c0, c3 = c0;
  for (int i = 0; i < 5; i++) { if (i == id) { mode = uMode[i]; box = uBox[i]; fl = uFlow[i]; c0 = uPal[i * 4]; c1 = uPal[i * 4 + 1]; c2 = uPal[i * 4 + 2]; c3 = uPal[i * 4 + 3]; } }
  vec2 local = (vUv - box.xy) / box.zw;
  vec2 p = vec2((vUv.x - box.x) * .7195, vUv.y - box.y) / box.w * uScale * fl.z * 2.2 + float(id) * 7.3;
  float t = uTime * fl.w;
  vec2 dir = fl.xy;
  vec2 q = vec2(fbm(p + dir * t * .10), fbm(p + vec2(5.2, 1.3) - dir.yx * t * .08));
  vec2 r = vec2(fbm(p + uWarp * q + vec2(1.7, 9.2) + t * .06), fbm(p + uWarp * q + vec2(8.3, 2.8) - t * .05));
  float f = fbm(p + uWarp * r);
  float v;
  if (mode < .5) {            // Canopy: deep at the top, light pooling below, soft diagonal sheen
    v = mix(f * 1.15 - .05, local.y, .5) + .10 * sin((local.x * .6 + local.y) * 6.283 - t * .25);
  } else if (mode < 1.5) {    // Marble: flowing veins of light through dark green
    v = smoothstep(.2, .8, f + .45 * (r.x - .5)) * .85 + local.y * .2;
  } else if (mode < 2.5) {    // Ribbons: bands that bend with the flow
    v = .5 + .5 * sin(f * 10. + local.y * 4. - t * .35); v = mix(v, local.y, .3);
  } else {                    // Glow: light rising from the base
    float d = length((local - vec2(.5, 1.08)) * vec2(1.1, .75));
    v = 1.05 - d * 1.05 + (f - .5) * .7;
  }
  v = clamp((v - .5) * uContrast + .5, 0., 1.);
  vec3 col = ramp(c0, c1, c2, c3, v);
  float g = texture2D(uGrain, gl_FragCoord.xy / uGrainPx).r;
  vec3 ov = mix(2. * col * g, 1. - 2. * (1. - col) * (1. - g), step(.5, col));
  col = mix(col, ov, uGrainAmt);
  if (abs(uFlash - float(id + 1)) < .5) col = mix(col, vec3(1.), .35);
  gl_FragColor = vec4(mix(photo, col, cov), 1.);
}`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  let prog;
  try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); }
  catch (e) { console.warn('hero-fluid: falling back to CSS', e); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(prog, k);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  function tex(unit, src, repeat) {
    return new Promise((res, rej) => {
      const img = new Image(); img.decoding = 'async';
      img.onload = () => {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        res();
      };
      img.onerror = rej; img.src = src;
    });
  }
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  function pushStyles() {
    gl.uniform4fv(U('uBox'), new Float32Array(BOX.flat()));
    gl.uniform4fv(U('uFlow'), new Float32Array(styles.flatMap((s) => [s.dir[0], s.dir[1], s.sc, s.sp])));
    gl.uniform3fv(U('uPal'), new Float32Array(styles.flatMap((s) => PALETTES[s.pal].flatMap(hex))));
    gl.uniform1fv(U('uMode'), new Float32Array(styles.map((s) => s.mode || 0)));
  }

  let dpr = 1, W = 0, H = 0;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(1.5, devicePixelRatio || 1);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
  }

  let t0 = performance.now(), simT = 0, last = t0, running = false, visible = true, paused = false, raf = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused && !reduce) simT += dt * cfg.speed;
    gl.uniform1f(U('uTime'), simT);
    gl.uniform1f(U('uWarp'), cfg.warp); gl.uniform1f(U('uScale'), cfg.scale);
    gl.uniform1f(U('uContrast'), cfg.contrast); gl.uniform1f(U('uGrainAmt'), cfg.grain);
    gl.uniform1f(U('uGrainPx'), 180 * dpr); gl.uniform1f(U('uSat'), cfg.sat);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (running && visible && !paused && !reduce) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  Promise.all([tex(0, '/assets/brand/hero/city.webp'), tex(1, '/assets/brand/hero/ids.png'), tex(2, '/assets/brand/grain.png', true)]).then(() => {
    gl.uniform1i(U('uPhoto'), 0); gl.uniform1i(U('uIds'), 1); gl.uniform1i(U('uGrain'), 2);
    simT = 12; // start mid-flow, not from a flat first frame
    pushStyles(); resize(); running = true; kick();
    city.classList.add('gl-on');
  }).catch((e) => console.warn('hero-fluid: textures failed, using CSS', e));

  new ResizeObserver(() => { resize(); kick(); }).observe(canvas);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(city);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });

  /* ---------- Controls ---------- */
  const btn = city.querySelector('[data-city-btn]'), panel = city.querySelector('[data-city-panel]');
  const save = () => { try { localStorage.setItem('novra.heroFluid.v3', JSON.stringify({ cfg, styles })); } catch (e) { /* ignore */ } };
  const fmt = (k, v) => (k === 'grain' || k === 'sat' ? `${Math.round(v * 100)}%` : `${(+v).toFixed(2)}×`);
  let sel = 0;
  const angOf = (d) => Math.round(((Math.atan2(d[1], d[0]) * 180) / Math.PI + 360) % 360);
  function syncPanel() {
    panel.querySelectorAll('input[data-k]').forEach((i) => { i.value = cfg[i.dataset.k]; panel.querySelector(`[data-o="${i.dataset.k}"]`).textContent = fmt(i.dataset.k, cfg[i.dataset.k]); });
    panel.querySelector('[data-cp="pause"]').textContent = paused ? 'Play' : 'Pause';
    const st = styles[sel];
    panel.querySelectorAll('[data-cp-tabs] button').forEach((b) => b.setAttribute('aria-selected', String(+b.dataset.b === sel)));
    panel.querySelector('[data-bk="pal"]').value = st.pal; panel.querySelector('[data-bk="mode"]').value = String(st.mode || 0);
    panel.querySelector('[data-bk="sp"]').value = st.sp; panel.querySelector('[data-bo="sp"]').textContent = `${(+st.sp).toFixed(2)}×`;
    panel.querySelector('[data-bk="sc"]').value = st.sc; panel.querySelector('[data-bo="sc"]').textContent = `${(+st.sc).toFixed(2)}×`;
    const ang = angOf(st.dir); panel.querySelector('[data-bk="ang"]').value = ang; panel.querySelector('[data-bo="ang"]').textContent = `${ang}°`;
  }
  btn.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); } });
  panel.addEventListener('input', (e) => {
    const k = e.target.dataset.k, bk = e.target.dataset.bk;
    if (k) cfg[k] = +e.target.value;
    else if (bk) {
      const st = styles[sel], v = e.target.value;
      if (bk === 'pal') st.pal = v; else if (bk === 'mode') st.mode = +v; else if (bk === 'ang') { const r = (+v * Math.PI) / 180; st.dir = [+Math.cos(r).toFixed(3), +Math.sin(r).toFixed(3)]; } else st[bk] = +v;
      pushStyles();
    } else return;
    syncPanel(); save(); kick();
  });
  panel.addEventListener('change', (e) => { if (e.target.matches('select')) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  panel.querySelector('[data-cp-tabs]').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; sel = +b.dataset.b; syncPanel(); flash(sel); });
  // briefly highlight the selected building so it's clear which one is being edited
  let flashT = 0;
  function flash(i) { gl.uniform1f(U('uFlash'), i + 1); clearTimeout(flashT); kick(); flashT = setTimeout(() => { gl.uniform1f(U('uFlash'), 0); kick(); }, 700); }
  panel.addEventListener('click', async (e) => {
    const a = e.target.dataset.cp; if (!a) return;
    if (a === 'pause') { paused = !paused; if (!paused) kick(); }
    if (a === 'shuffle') {
      const names = Object.keys(PALETTES).sort(() => Math.random() - 0.5);
      styles = styles.map((s, i) => { const ang = Math.random() * Math.PI * 2; return { pal: names[i % names.length], mode: Math.floor(Math.random() * MODES.length), dir: [+Math.cos(ang).toFixed(2), +Math.sin(ang).toFixed(2)], sc: +(0.7 + Math.random() * 0.9).toFixed(2), sp: +(0.7 + Math.random() * 0.7).toFixed(2) }; });
      pushStyles(); kick();
    }
    if (a === 'reset') { cfg = { ...DEFAULTS }; styles = DEFAULT_STYLES.map((s) => ({ ...s, dir: [...s.dir] })); pushStyles(); paused = false; kick(); }
    if (a === 'copy') { const txt = JSON.stringify({ cfg, styles }); try { await navigator.clipboard.writeText(txt); e.target.textContent = 'Copied'; } catch (err) { e.target.textContent = 'See console'; console.log(txt); } setTimeout(() => (e.target.textContent = 'Copy'), 1400); }
    save(); syncPanel();
  });
  syncPanel();
})();
