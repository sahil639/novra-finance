/* Feature 01: dotted, interactive globe (canvas 2D, no libraries).
   Spins slowly on its own; drag to rotate, it eases back into the spin on release.
   Hover slows the spin and labels the nearest market. Pauses off screen; static for reduced motion. */
(function () {
  const host = document.querySelector('[data-globe]');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RAD = Math.PI / 180;

  const MARKETS = [
    ['New York', 40.7, -74], ['London', 51.5, -0.1], ['Frankfurt', 50.1, 8.7], ['Dubai', 25.2, 55.3], ['Singapore', 1.35, 103.8],
    ['Hong Kong', 22.3, 114.2], ['Tokyo', 35.7, 139.7], ['Sydney', -33.9, 151.2], ['São Paulo', -23.5, -46.6], ['Toronto', 43.7, -79.4],
  ];
  const ARCS = [[0, 1], [1, 3], [3, 4], [4, 6], [6, 7], [0, 8], [2, 5], [9, 1]];
  const vec = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
  const nodes = MARKETS.map(([n, la, lo]) => ({ n, v: vec(la, lo) }));
  // great-circle arcs, lifted off the surface in the middle
  const arcs = ARCS.map(([a, b]) => {
    const A = nodes[a].v, B = nodes[b].v, dot = A[0] * B[0] + A[1] * B[1] + A[2] * B[2], om = Math.acos(Math.min(1, dot)), pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om), lift = 1 + 0.18 * Math.sin(Math.PI * t) * om / 2;
      pts.push([(A[0] * s1 + B[0] * s2) * lift, (A[1] * s1 + B[1] * s2) * lift, (A[2] * s1 + B[2] * s2) * lift]);
    }
    return pts;
  });
  // graticule
  const grid = [];
  for (let la = -60; la <= 60; la += 30) { const l = []; for (let lo = -180; lo <= 180; lo += 4) l.push(vec(la, lo)); grid.push(l); }
  for (let lo = -180; lo < 180; lo += 30) { const l = []; for (let la = -84; la <= 84; la += 4) l.push(vec(la, lo)); grid.push(l); }

  let land = [];
  fetch('/assets/brand/globe-land.json').then((r) => r.json()).then((pts) => { land = pts.map(([la, lo]) => vec(la, lo)); draw(); }).catch(() => {});

  let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = Math.min(W, H) * 0.46; cx = W / 2; cy = H / 2;
  }

  const BASE_PITCH = -0.32, AUTO = 0.16; // rad, rad/s
  let yaw = -1.2, pitch = BASE_PITCH, vYaw = AUTO, vPitch = 0, dragging = false, hover = false, mouse = null;
  function proj(v) {
    const cy_ = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x = v[0] * cy_ + v[2] * sy, z1 = -v[0] * sy + v[2] * cy_;
    const y = v[1] * cp - z1 * sp, z = v[1] * sp + z1 * cp;
    return [cx + R * x, cy - R * y, z];
  }

  let t0 = performance.now();
  function draw(now = performance.now()) {
    if (!W) resize();
    ctx.clearRect(0, 0, W, H);
    // graticule (front only, dotted)
    ctx.lineWidth = 0.8; ctx.setLineDash([1, 4]); ctx.strokeStyle = 'rgba(10,61,31,0.22)';
    for (const l of grid) {
      ctx.beginPath(); let on = false;
      for (const v of l) { const [x, y, z] = proj(v); if (z > 0) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // land dots: back hemisphere faint, front by depth
    const rr = Math.max(1, R / 150);
    for (const v of land) {
      const [x, y, z] = proj(v);
      if (z < -0.05) { ctx.fillStyle = 'rgba(10,61,31,0.06)'; ctx.fillRect(x - rr * 0.5, y - rr * 0.5, rr, rr); continue; }
      const a = 0.25 + 0.6 * Math.max(0, z);
      ctx.fillStyle = `rgba(6,48,27,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, rr * (0.75 + 0.35 * z), 0, 6.283); ctx.fill();
    }
    // arcs with a travelling highlight
    const tt = Math.max(0, (now - t0) / 1000);
    arcs.forEach((pts, i) => {
      ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(31,122,69,0.55)'; ctx.beginPath(); let on = false;
      for (const v of pts) { const [x, y, z] = proj(v); if (z > -0.02) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; }
      ctx.stroke();
      const k = Math.min(pts.length - 1, Math.max(0, Math.floor(((tt * 0.35 + i * 0.37) % 1) * (pts.length - 1))));
      const [x, y, z] = proj(pts[k]);
      if (z > 0) { ctx.fillStyle = '#9be78f'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.283); ctx.fill(); }
    });
    // market nodes
    let near = null, best = 22;
    nodes.forEach((nd, i) => {
      const [x, y, z] = proj(nd.v); nd.p = [x, y, z];
      if (z <= 0) return;
      const pulse = reduce ? 0 : (Math.sin(tt * 2 + i) + 1) / 2;
      ctx.fillStyle = `rgba(155,231,143,${(0.25 * (1 - pulse)).toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y, 5 + pulse * 7, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#146a36'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.283); ctx.fill();
      if (mouse) { const d = Math.hypot(mouse[0] - x, mouse[1] - y); if (d < best) { best = d; near = nd; } }
    });
    if (near && !dragging) {
      const [x, y] = near.p; ctx.font = '500 12px "Helvetica Neue", Helvetica, Arial, sans-serif';
      const w = ctx.measureText(near.n).width + 16;
      ctx.fillStyle = 'rgba(17,17,17,0.88)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 32, w, 22, 11); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(near.n, x, y - 17);
    }
  }

  // motion loop
  let raf = 0, last = performance.now(), visible = true;
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dragging) {
      const target = reduce ? 0 : hover ? AUTO * 0.45 : AUTO;
      vYaw += (target - vYaw) * Math.min(1, dt * 1.6);            // ease back into the auto-spin
      vPitch *= Math.pow(0.04, dt);
      pitch += vPitch * dt; pitch += (BASE_PITCH - pitch) * Math.min(1, dt * 1.2);
      yaw += vYaw * dt;
    }
    draw(now);
    if (visible && (!reduce || dragging || Math.abs(vYaw) > 0.002)) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  // drag
  let px = 0, py = 0, pt = 0;
  host.addEventListener('pointerdown', (e) => { dragging = true; host.classList.add('drag'); host.setPointerCapture(e.pointerId); px = e.clientX; py = e.clientY; pt = performance.now(); vYaw = 0; vPitch = 0; kick(); });
  host.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top];
    if (dragging) {
      const now = performance.now(), dt = Math.max(0.008, (now - pt) / 1000);
      const dx = (e.clientX - px) / R, dy = (e.clientY - py) / R;
      yaw += dx; pitch = Math.max(-1.1, Math.min(1.1, pitch + dy));
      vYaw = dx / dt; vPitch = dy / dt; px = e.clientX; py = e.clientY; pt = now;
    }
    kick();
  });
  const end = () => { if (!dragging) return; dragging = false; host.classList.remove('drag'); vYaw = Math.max(-4, Math.min(4, vYaw)); kick(); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('pointerenter', () => { hover = true; kick(); });
  host.addEventListener('pointerleave', () => { hover = false; mouse = null; kick(); });

  new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(host);
  resize(); draw(); kick();
})();
