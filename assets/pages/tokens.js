/* Bento card: asset tokens fall from the top and pile up (simple 2D circle physics on canvas).
   Each coin is an editable SVG in /assets/brand/coins (official logos, brand-colour angular gradient); each appears once.
   Clipped to the card. When the pile has rested, the floor opens, tokens drop away and it refills. */
(function () {
  const host = document.querySelector('[data-tokens]');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

  // Coins are the editable SVGs in /assets/brand/coins (one file per asset, generated with official logos).
  // Each coin appears exactly once in the pile, so nothing repeats.
  let COINS = [];
  const ready = fetch('/assets/brand/coins/index.json').then((r) => r.json()).then((list) => Promise.all(list.map((c) => new Promise((res) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { COINS.push({ ...c, img: im }); res(); }; im.onerror = res; im.src = `/assets/brand/coins/${c.id}.svg`;
  })))).then(() => { COINS.sort(() => Math.random() - 0.5); });

  const sprites = new Map();
  function sprite(a, r) {
    const key = a.id + Math.round(r);
    if (sprites.has(key)) return sprites.get(key);
    const d = Math.ceil(r * 2), c = document.createElement('canvas'); c.width = c.height = Math.ceil(d * Math.min(2, devicePixelRatio || 1));
    c.getContext('2d').drawImage(a.img, 0, 0, c.width, c.height);
    c.logical = d; sprites.set(key, c); return c;
  }

  let W = 0, H = 0, dpr = 1, zoneX = 0, R0 = 30, tokens = [], phase = 'fill', spawnT = 0, restT = 0, target = 0, assetI = 0;
  function layout() {
    const r = host.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = W < 700;
    zoneX = narrow ? 0 : W * 0.42;            // tokens live on the right; copy keeps the left
    const area = (W - zoneX) * (narrow ? H * 0.62 : H * 0.92);
    target = COINS.length;                     // every coin once, no repeats
    R0 = Math.max(16, Math.min(62, Math.sqrt((area * 0.7) / (Math.PI * Math.max(1, target)))));
    sprites.clear();
  }
  const floorY = () => H - 2;
  function spawn() {
    const a = COINS[assetI++], r = R0 * (0.88 + Math.random() * 0.24);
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
      const sp = sprite(t.a, t.r), s = t.r * 2 * (100 / 96);   // the SVG coin fills 96/100 of its box
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang);
      ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = t.r * 0.35; ctx.shadowOffsetY = t.r * 0.12;
      ctx.drawImage(sp, -s / 2, -s / 2, s, s); ctx.restore();
    }
  }

  function tick(dt) {
    if (phase === 'fill') {
      spawnT -= dt;
      if (spawnT <= 0 && assetI < target) { spawn(); spawnT = 0.09 + Math.random() * 0.06; }
      physics(dt, false);
      const ke = tokens.reduce((s, t) => s + t.vx * t.vx + t.vy * t.vy, 0) / Math.max(1, tokens.length);
      if (target && assetI >= target && ke < 400) { restT += dt; if (restT > 2.6) { phase = 'drain'; restT = 0; } } else restT = 0;
    } else {
      physics(dt, true);
      tokens = tokens.filter((t) => t.y - t.r < H + 10);
      if (!tokens.length) { phase = 'fill'; spawnT = 0.4; assetI = 0; COINS.sort(() => Math.random() - 0.5); }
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
    tokens = []; phase = 'fill'; assetI = 0;
    for (let i = 0; i < target; i++) { spawn(); for (let k = 0; k < 20; k++) physics(1 / 120, false); }
    for (let k = 0; k < 600; k++) physics(1 / 120, false);
    draw();
  }

  layout();
  ready.then(() => { layout(); if (reduce) settleStatic(); else kick(); });
  new ResizeObserver(() => { const pw = W; layout(); if (Math.abs(W - pw) > 40) { tokens = []; phase = 'fill'; assetI = 0; } if (reduce) settleStatic(); else draw(); }).observe(host);
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; if (reduce) settleStatic(); }
    if (!reduce) kick();
  }, { threshold: 0.15 }).observe(host);
})();
