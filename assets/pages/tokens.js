/* Bento card: asset tokens fall from the top and pile up (simple 2D circle physics on canvas).
   Each token: conic gradient in the asset's colours + grain blended in + the asset symbol.
   Clipped to the card. When the pile has rested, the floor opens, tokens drop away and it refills. */
(function () {
  const host = document.querySelector('[data-tokens]');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

  const ASSETS = [
    { s: '₿', c: ['#f7931a', '#ffc46b', '#c96a00', '#f7931a'], big: true },          // Bitcoin
    { s: 'Ξ', c: ['#627eea', '#2f2a8f', '#9db0ff', '#627eea'], big: true },          // Ethereum
    { s: '◎', c: ['#9945ff', '#19fb9b', '#00c2ff', '#9945ff'], big: true },          // Solana
    { s: 'NVDA', c: ['#76b900', '#2f6400', '#b6f05a', '#76b900'] },                  // NVIDIA
    { s: 'Au', c: ['#f5c542', '#a8730b', '#ffe7a3', '#f5c542'] },                    // Gold
    { s: 'Ag', c: ['#dfe3e8', '#8a929c', '#f7f9fb', '#dfe3e8'], ink: '#2b3038' },   // Silver
    { s: 'AAPL', c: ['#3a3a3f', '#0e0e10', '#76767d', '#3a3a3f'] },                  // Apple
    { s: 'TSLA', c: ['#e31937', '#7f0a1b', '#ff6b7d', '#e31937'] },                  // Tesla
    { s: 'OIL', c: ['#3b2516', '#0d0703', '#7a5636', '#3b2516'] },                   // Oil
    { s: 'S&P', c: ['#1b2a5c', '#081030', '#4566c4', '#1b2a5c'] },                   // S&P 500
    { s: '$', c: ['#2775ca', '#123d73', '#7fb2ee', '#2775ca'], big: true },          // USDC
  ];

  const grain = new Image(); grain.src = '/assets/brand/grain.png';
  const sprites = new Map();
  function sprite(a, r) {
    const key = a.s + Math.round(r);
    if (sprites.has(key)) return sprites.get(key);
    const d = Math.ceil(r * 2 + 4), c = document.createElement('canvas'); c.width = c.height = d;
    const g = c.getContext('2d'), m = d / 2;
    g.save(); g.beginPath(); g.arc(m, m, r, 0, 6.283); g.clip();
    let fill;
    if (g.createConicGradient) { fill = g.createConicGradient(-Math.PI / 3, m, m); a.c.forEach((col, i) => fill.addColorStop(i / (a.c.length - 1), col)); }
    else { fill = g.createRadialGradient(m * 0.7, m * 0.6, 0, m, m, r); fill.addColorStop(0, a.c[2]); fill.addColorStop(1, a.c[1]); }
    g.fillStyle = fill; g.fillRect(0, 0, d, d);
    // soft light from the top-left, shade toward the bottom-right
    const sh = g.createRadialGradient(m - r * 0.4, m - r * 0.45, r * 0.1, m, m, r * 1.05);
    sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = sh; g.fillRect(0, 0, d, d);
    // grain blended into the gradient
    if (grain.complete && grain.naturalWidth) { g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, d, d); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // inner rim
    g.lineWidth = Math.max(1.5, r * 0.07); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(m, m, r * 0.8, 0, 6.283); g.stroke();
    g.restore();
    g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(m, m, r - 0.5, 0, 6.283); g.stroke();
    // symbol on top of the noise
    const fs = a.s.length >= 3 ? r * 0.42 : a.s.length === 2 ? r * 0.62 : r * 0.9;
    g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = a.ink || 'rgba(255,255,255,0.96)'; g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = r * 0.12; g.shadowOffsetY = r * 0.03;
    g.fillText(a.s, m, m + fs * 0.04);
    sprites.set(key, c);
    return c;
  }

  let W = 0, H = 0, dpr = 1, zoneX = 0, R0 = 30, tokens = [], phase = 'fill', spawnT = 0, restT = 0, target = 0, assetI = 0;
  function layout() {
    const r = host.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = W < 700;
    zoneX = narrow ? 0 : W * 0.42;            // tokens live on the right; copy keeps the left
    R0 = Math.max(18, Math.min(46, (narrow ? W : W - zoneX) * 0.07));
    const area = (W - zoneX) * (narrow ? H * 0.55 : H * 0.88);
    target = Math.max(10, Math.min(70, Math.round((area / (Math.PI * R0 * R0)) * 0.72)));
    sprites.clear();
  }
  const floorY = () => H - 2;
  function spawn() {
    const a = ASSETS[assetI++ % ASSETS.length], r = R0 * (a.big ? 1.08 : 0.92) * (0.9 + Math.random() * 0.2);
    tokens.push({ a, r, x: zoneX + r + Math.random() * (W - zoneX - 2 * r), y: -r - Math.random() * 40, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 80, ang: Math.random() * 6.283, w: (Math.random() - 0.5) * 2 });
  }

  const G = 1900, REST = 0.28, FRICTION = 0.985;
  function physics(dt, floorOpen) {
    for (const t of tokens) { t.vy += G * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.ang += t.w * dt; }
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < tokens.length; i++) {
        const a = tokens[i];
        if (a.x - a.r < zoneX) { a.x = zoneX + a.r; a.vx = Math.abs(a.vx) * REST; }
        if (a.x + a.r > W) { a.x = W - a.r; a.vx = -Math.abs(a.vx) * REST; }
        if (!floorOpen && a.y + a.r > floorY()) { a.y = floorY() - a.r; if (a.vy > 0) a.vy = -a.vy * REST; a.vx *= 0.92; a.w = a.vx / a.r; }
        for (let j = i + 1; j < tokens.length; j++) {
          const b = tokens[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { const imp = -(1 + REST) * rv / 2; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; a.w -= imp * ny / a.r * 0.5; b.w += imp * ny / b.r * 0.5; }
        }
      }
    }
    for (const t of tokens) { t.vx *= FRICTION; t.w *= 0.97; }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const t of tokens) {
      const sp = sprite(t.a, t.r), s = sp.width;
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang);
      ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = t.r * 0.35; ctx.shadowOffsetY = t.r * 0.12;
      ctx.drawImage(sp, -s / 2, -s / 2, s, s); ctx.restore();
    }
  }

  function tick(dt) {
    if (phase === 'fill') {
      spawnT -= dt;
      if (spawnT <= 0 && tokens.length < target) { spawn(); spawnT = 0.09 + Math.random() * 0.06; }
      physics(dt, false);
      const ke = tokens.reduce((s, t) => s + t.vx * t.vx + t.vy * t.vy, 0) / Math.max(1, tokens.length);
      if (tokens.length >= target && ke < 400) { restT += dt; if (restT > 2.6) { phase = 'drain'; restT = 0; } } else restT = 0;
    } else {
      physics(dt, true);
      tokens = tokens.filter((t) => t.y - t.r < H + 10);
      if (!tokens.length) { phase = 'fill'; spawnT = 0.4; }
    }
  }

  let raf = 0, last = 0, visible = false, started = false;
  function loop(now) {
    raf = 0; const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
    tick(dt / 2); tick(dt / 2); draw();
    if (visible) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  function settleStatic() { // reduced motion: build the pile instantly and draw one frame
    tokens = []; phase = 'fill';
    for (let i = 0; i < target; i++) { spawn(); for (let k = 0; k < 20; k++) physics(1 / 120, false); }
    for (let k = 0; k < 600; k++) physics(1 / 120, false);
    draw();
  }

  layout();
  grain.onload = () => { sprites.clear(); if (reduce) draw(); };
  new ResizeObserver(() => { const pw = W; layout(); if (Math.abs(W - pw) > 40) { tokens = []; phase = 'fill'; } if (reduce) settleStatic(); else draw(); }).observe(host);
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; if (reduce) settleStatic(); }
    if (!reduce) kick();
  }, { threshold: 0.15 }).observe(host);
})();
