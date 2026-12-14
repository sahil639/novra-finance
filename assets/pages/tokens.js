/* Bento card: asset tokens fall from the top and pile up (simple 2D circle physics on canvas).
   Each token: conic gradient in the asset's colours with the asset's official mark on top (no grain).
   Clipped to the card. When the pile has rested, the floor opens, tokens drop away and it refills. */
(function () {
  const host = document.querySelector('[data-tokens]');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

  // Official marks: crypto from cryptocurrency-icons (CC0), NVIDIA/Apple/Tesla from simple-icons (CC0).
  // Commodities and the index have no brand mark, so they use simple pictograms / the index name.
  const CRYPTO = {"btc": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><path fill=\"#FFF\" fill-rule=\"evenodd\" d=\"M16 32C7.163 32 0 24.837 0 16S7.163 0 16 0s16 7.163 16 16-7.163 16-16 16zm7.189-17.98c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z\"/></svg>", "eth": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><g fill=\"#FFF\" fill-rule=\"evenodd\"><path d=\"M16 32C7.163 32 0 24.837 0 16S7.163 0 16 0s16 7.163 16 16-7.163 16-16 16zm7.994-15.781L16.498 4 9 16.22l7.498 4.353 7.496-4.354zM24 17.616l-7.502 4.351L9 17.617l7.498 10.378L24 17.616z\"/><g fill-rule=\"nonzero\"><path fill-opacity=\".5\" d=\"M16.498 4v8.87l7.497 3.35z\"/><path opacity=\".8\" d=\"M16.498 4L9 16.22l7.498-3.35z\"/><path fill-opacity=\".5\" d=\"M16.498 21.968v6.027L24 17.616z\"/><path opacity=\".796\" d=\"M16.498 27.995v-6.028L9 17.616z\"/><path fill-opacity=\".5\" d=\"M9 16.22l7.498 4.353v-7.701z\"/></g></g></svg>", "sol": "<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M16 0c8.837 0 16 7.163 16 16s-7.163 16-16 16S0 24.837 0 16 7.163 0 16 0zm8.706 19.517H10.34a.59.59 0 00-.415.17l-2.838 2.815a.291.291 0 00.207.498H21.66a.59.59 0 00.415-.17l2.838-2.816a.291.291 0 00-.207-.497zm-3.046-5.292H7.294l-.068.007a.291.291 0 00-.14.49l2.84 2.816.07.06c.1.07.22.11.344.11h14.366l.068-.007a.291.291 0 00.14-.49l-2.84-2.816-.07-.06a.59.59 0 00-.344-.11zM24.706 9H10.34a.59.59 0 00-.415.17l-2.838 2.816a.291.291 0 00.207.497H21.66a.59.59 0 00.415-.17l2.838-2.815A.291.291 0 0024.706 9z\" fill=\"#FFF\" fill-rule=\"evenodd\"/></svg>", "usdc": "<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M16 0c8.837 0 16 7.163 16 16s-7.163 16-16 16S0 24.837 0 16 7.163 0 16 0zm3.352 5.56c-.244-.12-.488 0-.548.243-.061.061-.061.122-.061.243v.85l.01.104a.86.86 0 00.355.503c4.754 1.7 7.192 6.98 5.424 11.653-.914 2.55-2.925 4.491-5.424 5.402-.244.121-.365.303-.365.607v.85l.005.088a.45.45 0 00.36.397c.061 0 .183 0 .244-.06a10.895 10.895 0 007.13-13.717c-1.096-3.46-3.778-6.07-7.13-7.162zm-6.46-.06c-.061 0-.183 0-.244.06a10.895 10.895 0 00-7.13 13.717c1.096 3.4 3.717 6.01 7.13 7.102.244.121.488 0 .548-.243.061-.06.061-.122.061-.243v-.85l-.01-.08c-.042-.169-.199-.362-.355-.466-4.754-1.7-7.192-6.98-5.424-11.653.914-2.55 2.925-4.491 5.424-5.402.244-.121.365-.303.365-.607v-.85l-.005-.088a.45.45 0 00-.36-.397zm3.535 3.156h-.915l-.088.008c-.2.04-.346.212-.4.478v1.396l-.207.032c-1.708.304-2.778 1.483-2.778 2.942 0 2.002 1.218 2.791 3.778 3.095 1.707.303 2.255.668 2.255 1.639 0 .97-.853 1.638-2.011 1.638-1.585 0-2.133-.667-2.316-1.578-.06-.242-.244-.364-.427-.364h-1.036l-.079.007a.413.413 0 00-.347.418v.06l.033.18c.29 1.424 1.266 2.443 3.197 2.734v1.457l.008.088c.04.198.213.344.48.397h.914l.088-.008c.2-.04.346-.212.4-.477V21.34l.207-.04c1.713-.362 2.84-1.601 2.84-3.177 0-2.124-1.28-2.852-3.84-3.156-1.829-.243-2.194-.728-2.194-1.578 0-.85.61-1.396 1.828-1.396 1.097 0 1.707.364 2.011 1.275a.458.458 0 00.427.303h.975l.079-.006a.413.413 0 00.348-.419v-.06l-.037-.173a3.04 3.04 0 00-2.706-2.316V9.142l-.008-.088c-.04-.199-.213-.345-.48-.398z\" fill=\"#FFF\" fill-rule=\"evenodd\"/></svg>"};
  const PATHS = {
    nvidia: "M8.948 8.798v-1.43a6.7 6.7 0 0 1 .424-.018c3.922-.124 6.493 3.374 6.493 3.374s-2.774 3.851-5.75 3.851c-.398 0-.787-.062-1.158-.185v-4.346c1.528.185 1.837.857 2.747 2.385l2.04-1.714s-1.492-1.952-4-1.952a6.016 6.016 0 0 0-.796.035m0-4.735v2.138l.424-.027c5.45-.185 9.01 4.47 9.01 4.47s-4.08 4.964-8.33 4.964c-.37 0-.733-.035-1.095-.097v1.325c.3.035.61.062.91.062 3.957 0 6.82-2.023 9.593-4.408.459.371 2.34 1.263 2.73 1.652-2.633 2.208-8.772 3.984-12.253 3.984-.335 0-.653-.018-.971-.053v1.864H24V4.063zm0 10.326v1.131c-3.657-.654-4.673-4.46-4.673-4.46s1.758-1.944 4.673-2.262v1.237H8.94c-1.528-.186-2.73 1.245-2.73 1.245s.68 2.412 2.739 3.11M2.456 10.9s2.164-3.197 6.5-3.533V6.201C4.153 6.59 0 10.653 0 10.653s2.35 6.802 8.948 7.42v-1.237c-4.84-.6-6.492-5.936-6.492-5.936z",
    apple: "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701",
    tesla: "M12 5.362l2.475-3.026s4.245.09 8.471 2.054c-1.082 1.636-3.231 2.438-3.231 2.438-.146-1.439-1.154-1.79-4.354-1.79L12 24 8.619 5.034c-3.18 0-4.188.354-4.335 1.792 0 0-2.146-.795-3.229-2.43C5.28 2.431 9.525 2.34 9.525 2.34L12 5.362l-.004.002H12v-.002zm0-3.899c3.415-.03 7.326.528 11.328 2.28.535-.968.672-1.395.672-1.395C19.625.612 15.528.015 12 0 8.472.015 4.375.61 0 2.349c0 0 .195.525.672 1.396C4.674 1.989 8.585 1.435 12 1.46v.003z",
    ingots: 'M3.5 17.5L7 8.5h10l3.5 9zM8.6 10.2l-1.9 5.6h10.6l-1.9-5.6z',
    drop: 'M12 2.5c3.7 4.6 6.6 8.4 6.6 12a6.6 6.6 0 0 1-13.2 0c0-3.6 2.9-7.4 6.6-12z',
  };
  const ASSETS = [
    { crypto: 'btc', c: ['#f7931a', '#ffc46b', '#c96a00', '#f7931a'], big: true },          // Bitcoin
    { crypto: 'eth', c: ['#627eea', '#2f2a8f', '#9db0ff', '#627eea'], big: true },          // Ethereum
    { crypto: 'sol', c: ['#9945ff', '#19fb9b', '#00c2ff', '#9945ff'], big: true },          // Solana
    { path: 'nvidia', c: ['#76b900', '#2f6400', '#b6f05a', '#76b900'] },                    // NVIDIA
    { path: 'ingots', c: ['#f5c542', '#a8730b', '#ffe7a3', '#f5c542'] },                    // Gold
    { path: 'ingots', c: ['#dfe3e8', '#8a929c', '#f7f9fb', '#dfe3e8'], ink: '#3a404a' },    // Silver
    { path: 'apple', c: ['#3a3a3f', '#0e0e10', '#76767d', '#3a3a3f'] },                     // Apple
    { path: 'tesla', c: ['#e31937', '#7f0a1b', '#ff6b7d', '#e31937'] },                     // Tesla
    { path: 'drop', c: ['#3b2516', '#0d0703', '#7a5636', '#3b2516'] },                      // Oil
    { text: 'S&P 500', c: ['#1b2a5c', '#081030', '#4566c4', '#1b2a5c'] },                   // S&P 500
    { crypto: 'usdc', c: ['#2775ca', '#123d73', '#7fb2ee', '#2775ca'], big: true },         // USDC
  ];
  const cryptoImg = {};
  const ready = Promise.all(Object.entries(CRYPTO).map(([k, svg]) => new Promise((res) => {
    const im = new Image(); im.onload = () => { cryptoImg[k] = im; res(); }; im.onerror = res;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg ', '<svg width="256" height="256" '));
  })));


  const sprites = new Map();
  function sprite(a, r) {
    const key = (a.crypto || a.path || a.text) + Math.round(r);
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
    // inner rim
    g.lineWidth = Math.max(1.5, r * 0.07); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(m, m, r * 0.8, 0, 6.283); g.stroke();
    g.restore();
    g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(m, m, r - 0.5, 0, 6.283); g.stroke();
    // official mark on top
    g.save(); g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = r * 0.1; g.shadowOffsetY = r * 0.03;
    const ink = a.ink || '#ffffff';
    if (a.crypto && cryptoImg[a.crypto]) {
      // the white icon is a disc with the glyph knocked out: invert it to keep just the glyph
      const s = Math.round(r * 2.1), t = document.createElement('canvas'); t.width = t.height = s;
      const tg = t.getContext('2d'); tg.fillStyle = ink; tg.beginPath(); tg.arc(s / 2, s / 2, s / 2 - 1, 0, 6.283); tg.fill();
      tg.globalCompositeOperation = 'destination-out'; tg.drawImage(cryptoImg[a.crypto], 0, 0, s, s);
      const k = 1.02; g.drawImage(t, m - (s * k) / 2, m - (s * k) / 2, s * k, s * k);
    } else if (a.path) {
      const size = r * (a.path === 'nvidia' ? 1.15 : a.path === 'drop' || a.path === 'ingots' ? 1.0 : 1.05), sc = size / 24;
      g.translate(m - size / 2, m - size / 2 - (a.path === 'apple' ? r * 0.04 : 0)); g.scale(sc, sc);
      g.fillStyle = ink; g.fill(new Path2D(PATHS[a.path]), 'evenodd');
    } else if (a.text) {
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${r * 0.36}px ${FONT}`; g.fillText('S&P', m, m - r * 0.17);
      g.font = `700 ${r * 0.44}px ${FONT}`; g.fillText('500', m, m + r * 0.22);
    }
    g.restore();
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
  ready.then(() => { sprites.clear(); if (reduce) draw(); });
  new ResizeObserver(() => { const pw = W; layout(); if (Math.abs(W - pw) > 40) { tokens = []; phase = 'fill'; } if (reduce) settleStatic(); else draw(); }).observe(host);
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; if (reduce) settleStatic(); }
    if (!reduce) kick();
  }, { threshold: 0.15 }).observe(host);
})();
