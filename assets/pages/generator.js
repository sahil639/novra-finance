/* Novra design generator.
   Aesthetic: light grey boards, white rounded panels, soft frosted multi-hue gradient cards with grain,
   two-tone Helvetica headlines, small uppercase labels, dotted lines and dot-matrix details.
   A seed is three 4-hex parts (gradient-layout-lines). Each part drives one aspect, so one can be
   locked while the others reroll. Everything renders to one <canvas> so it exports as PNG. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Seeded random ---------- */
  function hash(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; }
  function rng(seed) {
    let a = hash(seed)();
    const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = (lo, hi) => lo + r() * (hi - lo);
    r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    r.weighted = (pairs) => { const t = pairs.reduce((s, p) => s + p[1], 0); let x = r() * t; for (const [v, w] of pairs) { if ((x -= w) < 0) return v; } return pairs[0][0]; };
    return r;
  }
  const hex4 = () => Math.floor(Math.random() * 0x10000).toString(16).toUpperCase().padStart(4, '0');

  /* ---------- Look ---------- */
  // Gradient families, index 0 = richest, 5 = palest (frosted cards in the references)
  // Green families for the brand tool (index 0 = darkest canopy, 5 = palest light)
  const PAL = {
    forest:  ['#021a0c', '#0a3d1f', '#146a36', '#2e8c55', '#7fcb9f', '#cfeedd'],
    emerald: ['#03261a', '#075c3a', '#0f8a55', '#3db37e', '#92dcb5', '#e0f6ea'],
    pine:    ['#01140b', '#06301b', '#0d4d2b', '#1d6e40', '#4f9a6b', '#a9d6b8'],
    sage:    ['#16301f', '#335c43', '#557f63', '#86ad91', '#bfd8c4', '#eef5ef'],
    mint:    ['#0b4a26', '#1f7a45', '#4fb07a', '#8fd3ab', '#c9ecd7', '#f1fbf5'],
    moss:    ['#12200a', '#284414', '#436a22', '#719c44', '#b2d197', '#eaf4df'],
  };
  const BOARDS = ['#ebebeb', '#e7e7e5', '#efefef', '#e4e5e7'];
  const INK = '#111111', INK2 = '#8d8d8d';
  const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  const NAMES = { canopy: 'Canopy', horizon: 'Horizon', bloom: 'Bloom', mesh: 'Mesh', bands: 'Bands', beam: 'Beam', dusk: 'Sunset', topleft: 'Top left', bottomleft: 'Bottom left', center: 'Centre', split: 'Split', right: 'Right', lower: 'Lower third', stack: 'Stacked', margins: 'Margins', grid: 'Grid', cross: 'Crosshair', diagonal: 'Diagonal', matrix: 'Dot matrix', baseline: 'Baselines', frame: 'Frame', orbit: 'Orbit', none: 'None', dotted: 'Dotted', dashed: 'Dashed', card: 'Card', inset: 'Inset', full: 'Full bleed' };
  const PAL_NAMES = { forest: 'Forest', emerald: 'Emerald', pine: 'Pine', sage: 'Sage', mint: 'Mint', moss: 'Moss' };
  // [label, headline (| switches tone), caption]
  const PRESETS = [
    ['', 'Smarter Money,\nCompounding', 'Novra makes it simple to grow a portfolio across stocks, crypto and funds, and to let your returns compound over time.'],
    ['Portfolio', 'Every market,|one account.', 'Trade global markets, invest in real-world assets and manage your money on-chain, all from one platform.'],
    ['Overview', 'Smarter money,|compounding.', 'Novra makes it simple to grow a portfolio across stocks, crypto and funds, and to let your returns compound over time.'],
    ['Trade', 'Access global markets.|Invest without boundaries.', 'Crypto, tokenized stocks, ETFs and commodities, side by side in one self-custodial account.'],
    ['Bank', 'Your money,|your keys.', 'Hold and move stablecoins, send money globally and spend anywhere, while you stay in control of your assets.'],
    ['Invest', 'Know what it earns.|Bonds, funds, real-world assets.', 'Tokenized government bonds and funds with terms, yield and liquidity laid out before you commit.'],
    ['Manage', 'The overview says how much,|this screen says where.', 'One unified portfolio with allocation, performance and every transaction, updated as markets move.'],
  ];
  const CARD_LABELS = [['Portfolio value', 'across 6 assets'], ['Income', 'this month'], ['Yield earned', 'since January'], ['Available to spend', 'USDC balance'], ['Payment rhythm', '42 payments'], ['Net cash flow', 'this month']];
  const TAGS = ['Trade', 'Invest', 'Bank', 'Manage', 'Discover'];

  /* ---------- State ---------- */
  const st = {
    g: hex4(), l: hex4(), d: hex4(),
    pattern: 'auto', tone: 'auto', surface: 'auto', layout: 'auto', lines: 'auto', dash: 'auto',
    grain: 55, ratio: '3:2', visual: 'auto', tags: false, logo: true, shuffle: false,
    label: PRESETS[0][0], head: PRESETS[0][1], sub: PRESETS[0][2],
    locks: { g: false, l: false, d: false },
  };
  const seedStr = () => `${st.g}-${st.l}-${st.d}`;
  const KEYS = ['pattern', 'tone', 'surface', 'layout', 'lines', 'dash', 'visual', 'ratio'];

  const q = new URLSearchParams(location.search);
  if (q.get('s')) setSeed(q.get('s'));
  KEYS.forEach((k) => { if (q.get(k)) st[k] = q.get(k); });
  if (q.get('grain')) st.grain = Math.max(0, Math.min(100, +q.get('grain')));
  ['tags', 'logo', 'shuffle'].forEach((k) => { if (q.has(k)) st[k] = q.get(k) === '1'; });
  if (q.has('lb')) st.label = q.get('lb');
  if (q.has('h')) st.head = q.get('h');
  if (q.has('sub')) st.sub = q.get('sub');

  function setSeed(text) {
    const t = String(text).trim().toUpperCase();
    const m = t.match(/^([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/);
    if (m) { st.g = m[1]; st.l = m[2]; st.d = m[3]; return; }
    const h = hash(t || 'novra'); // any word works as a seed
    [st.g, st.l, st.d] = [h(), h(), h()].map((n) => (n & 0xffff).toString(16).toUpperCase().padStart(4, '0'));
  }

  const grainImg = new Image();
  grainImg.src = '/assets/brand/grain.png';
  grainImg.onload = () => render();

  const canvas = $('[data-canvas]');
  const ctx = canvas.getContext('2d');

  /* ---------- Helpers ---------- */
  function size() { const [a, b] = st.ratio.split(':').map(Number), r = a / b; return r >= 1 ? [2000, Math.round(2000 / r)] : [Math.round(2000 * r), 2000]; }
  function linGrad(c, w, h, deg, stops) {
    const rad = ((deg - 90) * Math.PI) / 180, cx = w / 2, cy = h / 2;
    const len = Math.abs(w * Math.cos(rad)) / 2 + Math.abs(h * Math.sin(rad)) / 2;
    const g = c.createLinearGradient(cx - Math.cos(rad) * len, cy - Math.sin(rad) * len, cx + Math.cos(rad) * len, cy + Math.sin(rad) * len);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); return g;
  }
  function alpha(hexc, a) { const n = parseInt(hexc.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function blob(c, x, y, rx, ry, rot, fill, blur) { c.save(); c.filter = `blur(${blur}px)`; c.translate(x, y); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); c.restore(); }
  function lum(data) { let s = 0, n = 0; for (let i = 0; i < data.length; i += 16) { s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; n++; } return n ? s / n / 255 : 1; }
  const font = (s, w) => `${w} ${s}px ${FONT}`;
  function setType(s, w, track = -0.03) { ctx.font = font(s, w); ctx.letterSpacing = `${track * s}px`; }
  function wrap(text, maxW) {
    const out = [];
    text.split('\n').forEach((para) => {
      let line = '';
      para.split(/\s+/).filter(Boolean).forEach((wd) => { const t = line ? `${line} ${wd}` : wd; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; });
      if (line) out.push(line);
    });
    return out;
  }

  /* ---------- Gradient patterns: painted small, scaled up for softness ---------- */
  const PAINT = {
    canopy(c, w, h, P, R) {
      c.fillStyle = linGrad(c, w, h, 160 + R.range(-15, 15), [[0, P[1]], [R.range(0.3, 0.45), P[2]], [R.range(0.65, 0.8), P[4]], [1, P[5]]]); c.fillRect(0, 0, w, h);
      const rot = (R.range(-42, -22) * Math.PI) / 180;
      for (let i = 0, n = R.int(3, 5); i < n; i++) { const dark = R.chance(0.5); blob(c, R.range(-0.1, 1.1) * w, R.range(0.1, 1) * h, R.range(0.45, 1.1) * w, R.range(0.04, 0.12) * h, rot + R.range(-0.12, 0.12), alpha(dark ? P[0] : P[5], dark ? R.range(0.35, 0.55) : R.range(0.4, 0.7)), w * R.range(0.03, 0.06)); }
    },
    horizon(c, w, h, P, R) {
      c.fillStyle = linGrad(c, w, h, 180, [[0, P[0]], [R.range(0.35, 0.5), P[2]], [R.range(0.72, 0.84), P[4]], [1, P[5]]]); c.fillRect(0, 0, w, h);
      blob(c, R.range(0.25, 0.75) * w, h * R.range(0.95, 1.1), w * R.range(0.5, 0.8), h * R.range(0.25, 0.4), 0, alpha(P[5], 0.9), w * 0.07);
    },
    bloom(c, w, h, P, R) {
      c.fillStyle = P[1]; c.fillRect(0, 0, w, h);
      const [x, y] = R.pick([[0, 0], [w, 0], [0, h], [w, h], [w / 2, h * 1.05], [w * 1.05, h / 2]]), rad = Math.max(w, h) * R.range(0.9, 1.3);
      const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, P[5]); g.addColorStop(R.range(0.25, 0.4), P[4]); g.addColorStop(0.75, alpha(P[2], 0.6)); g.addColorStop(1, alpha(P[1], 0));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      blob(c, w - x, h - y, w * 0.5, h * 0.4, 0, alpha(P[0], 0.55), w * 0.08);
    },
    mesh(c, w, h, P, R) {
      c.fillStyle = P[R.int(3, 4)]; c.fillRect(0, 0, w, h);
      for (let i = 0, n = R.int(5, 7); i < n; i++) { const col = P[R.weighted([[0, 1.5], [1, 2], [2, 2], [4, 1], [5, 1.5]])], rr = Math.max(w, h) * R.range(0.2, 0.42); blob(c, R() * w, R() * h, rr, rr * R.range(0.6, 1.1), R() * Math.PI, alpha(col, 0.85), w * 0.09); }
    },
    bands(c, w, h, P, R) {
      c.fillStyle = P[2]; c.fillRect(0, 0, w, h);
      const L = Math.hypot(w, h);
      c.save(); c.translate(w / 2, h / 2); c.rotate((R.range(-65, 65) * Math.PI) / 180); c.filter = `blur(${w * R.range(0.02, 0.04)}px)`;
      for (let x = -L / 2; x < L / 2;) { const bw = L * R.range(0.05, 0.16); c.fillStyle = P[R.int(0, 5)]; c.fillRect(x, -L / 2, bw + 2, L); x += bw; }
      c.restore();
    },
    beam(c, w, h, P, R) {
      c.fillStyle = linGrad(c, w, h, 180, [[0, P[1]], [1, P[3]]]); c.fillRect(0, 0, w, h);
      for (let i = 0, n = R.int(1, 3); i < n; i++) {
        const x0 = R.range(0.1, 0.9) * w, spread = w * R.range(0.3, 0.6), skew = w * R.range(-0.35, 0.35);
        c.save(); c.filter = `blur(${w * R.range(0.04, 0.06)}px)`; c.beginPath(); c.moveTo(x0 - w * 0.03, -h * 0.1); c.lineTo(x0 + w * 0.03, -h * 0.1); c.lineTo(x0 + skew + spread / 2, h * 1.1); c.lineTo(x0 + skew - spread / 2, h * 1.1); c.closePath();
        c.fillStyle = alpha(P[5], R.range(0.45, 0.7)); c.fill(); c.restore();
      }
    },
    dusk(c, w, h, P, R) {
      const flip = R.chance(0.5);
      c.fillStyle = linGrad(c, w, h, (flip ? 110 : 250) + R.range(-15, 15), [[0, P[0]], [0.5, P[2]], [1, P[4]]]); c.fillRect(0, 0, w, h);
      const sx = flip ? w * R.range(0.75, 1.05) : w * R.range(-0.05, 0.25), sy = h * R.range(0.55, 1), rad = Math.min(w, h) * R.range(0.5, 0.8);
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, P[5]); g.addColorStop(0.55, alpha(P[4], 0.6)); g.addColorStop(1, alpha(P[3], 0));
      c.save(); c.filter = `blur(${w * 0.03}px)`; c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
    },
  };

  // Paint a gradient into a rounded rect on the main canvas, with grain and a frosted sheen
  function gradientRect(x, y, w, h, radius, P, R, pattern, opts = {}) {
    const off = document.createElement('canvas'); off.width = Math.max(8, Math.round(w / 4)); off.height = Math.max(8, Math.round(h / 4));
    PAINT[pattern](off.getContext('2d'), off.width, off.height, P, R);
    ctx.save();
    if (opts.shadow) { ctx.shadowColor = alpha(P[0], 0.28); ctx.shadowBlur = w * 0.08; ctx.shadowOffsetY = w * 0.03; ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = P[3]; ctx.fill(); ctx.shadowColor = 'transparent'; }
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.clip();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, x, y, w, h);
    if (st.grain > 0 && grainImg.naturalWidth) {
      ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = (st.grain / 100) * 0.9; ctx.fillStyle = ctx.createPattern(grainImg, 'repeat'); ctx.fillRect(x, y, w, h);
      ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = (st.grain / 100) * 0.4; ctx.fillRect(x, y, w, h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (opts.sheen) { // frosted glass edge: light top-left, soft inner border
      ctx.fillStyle = linGrad(ctx, w, h, 135, [[0, 'rgba(255,255,255,0.28)'], [0.5, 'rgba(255,255,255,0)']]); ctx.translate(x, y); ctx.fillRect(0, 0, w, h); ctx.translate(-x, -y);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(2, w * 0.004); ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, h - 2, radius); ctx.stroke();
    }
    ctx.restore();
  }

  // Dot-matrix chart (columns of dots) in white or ink
  function dotMatrix(x, y, w, h, R, color, opts = {}) {
    const cols = opts.cols || Math.round(w / (h / 5)), step = w / cols, r = Math.min(step * 0.18, h / 22);
    const peak = R.range(0.3, 0.8);
    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      const base = opts.bell ? Math.exp(-Math.pow((t - peak) / 0.12, 2)) * 0.85 + R.range(0.05, 0.25) : R.range(0.15, 1) * (0.55 + 0.45 * Math.sin(t * 9 + R() * 2));
      const dots = Math.max(1, Math.round(Math.min(1, base) * (h / (r * 3.2))));
      for (let j = 0; j < dots; j++) {
        ctx.beginPath(); ctx.arc(x + i * step + step / 2, y + h - r - j * r * 3.2, r, 0, Math.PI * 2);
        ctx.fillStyle = typeof color === 'function' ? color(t, j / dots) : color; ctx.fill();
      }
    }
  }

  // App-style gradient card content: label, big number, dot chart, corner button
  function cardContent(x, y, w, h, R, white = true) {
    const [lab, sub] = R.pick(CARD_LABELS), pad = w * 0.07, tc = white ? '#ffffff' : INK;
    const n = R.int(4, 96) * 1000 + R.int(0, 999);
    ctx.save(); ctx.textAlign = 'left'; ctx.fillStyle = white ? 'rgba(255,255,255,0.85)' : INK2;
    setType(w * 0.042, 500, 0); ctx.fillText(lab, x + pad, y + pad + w * 0.04);
    ctx.fillStyle = tc; setType(w * 0.12, 500, -0.035); const num = `$${n.toLocaleString('en-US')}`; ctx.fillText(num, x + pad, y + pad + w * 0.18);
    const nw = ctx.measureText(num).width; setType(w * 0.036, 400, 0); ctx.fillStyle = white ? 'rgba(255,255,255,0.7)' : INK2; ctx.fillText(sub, x + pad + nw + w * 0.025, y + pad + w * 0.18);
    // corner button
    const b = w * 0.075; ctx.beginPath(); ctx.arc(x + w - pad - b / 2, y + pad + b / 2, b / 2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(2, w * 0.005); ctx.lineCap = 'round';
    const cx = x + w - pad - b / 2, cy = y + pad + b / 2, k = b * 0.18; ctx.beginPath(); ctx.moveTo(cx - k, cy + k); ctx.lineTo(cx + k, cy - k); ctx.moveTo(cx - k * 0.2, cy - k); ctx.lineTo(cx + k, cy - k); ctx.lineTo(cx + k, cy + k * 0.2); ctx.stroke();
    // dots
    const ch = h - pad * 2 - w * 0.22;
    if (ch > h * 0.18) dotMatrix(x + pad, y + pad + w * 0.24, w - pad * 2, Math.min(ch, h * 0.42), R, (t, v) => `rgba(255,255,255,${0.35 + 0.6 * (1 - v) * (0.5 + t / 2)})`, { bell: R.chance(0.4) });
    ctx.restore();
  }

  /* ---------- Resolve seed → choices ---------- */
  function resolve() {
    const [W, H] = size(), portrait = H > W;
    const gR = rng(`g:${st.g}`), lR = rng(`l:${st.l}`), dR = rng(`d:${st.d}`);
    const pattern = st.pattern === 'auto' ? gR.weighted([['canopy', 4], ['horizon', 2], ['bloom', 1.5], ['beam', 1.5], ['dusk', 1], ['mesh', 1], ['bands', 0.6]]) : st.pattern;
    const tone = st.tone === 'auto' ? gR.pick(Object.keys(PAL)) : st.tone;
    const tone2 = gR.pick(Object.keys(PAL).filter((k) => k !== tone));
    const surface = st.surface === 'auto' ? gR.weighted([['full', 5], ['card', 1], ['inset', 0.6]]) : st.surface;
    const visual = st.visual === 'auto' ? lR.weighted([['phone', 3], ['cards', 1], ['none', 0.6]]) : st.visual;
    const pool = portrait ? ['topleft', 'bottomleft', 'center', 'split', 'stack'] : ['topleft', 'bottomleft', 'center', 'split', 'right', 'lower', 'stack'];
    let layout = st.layout === 'auto' ? lR.weighted(pool.map((l) => [l, l === 'topleft' ? 1.4 : 1])) : st.layout;
    const lines = st.lines === 'auto' ? dR.weighted([['margins', 5], ['diagonal', 1], ['matrix', 1], ['cross', 1.5], ['grid', 1], ['frame', 1], ['orbit', 1], ['baseline', 1]]) : st.lines;
    const dash = st.dash === 'auto' ? dR.pick(['dotted', 'dashed']) : st.dash;
    // the brand image composition: a full-bleed phone sits on the right, so text keeps to the left half
    if (surface === 'full' && visual === 'phone' && !portrait) {
      if (st.layout === 'auto') layout = lR.weighted([['topleft', 4], ['bottomleft', 1.5], ['right', 1], ['center', 0.6]]);
      else layout = ({ split: 'topleft', stack: 'bottomleft', lower: 'bottomleft' })[layout] || layout;
    }
    let { label, head, sub } = st;
    if (st.shuffle) [label, head, sub] = PRESETS[rng(`c:${st.l}`).int(0, PRESETS.length - 1)];
    return { W, H, portrait, gR, lR, dR, pattern, tone, tone2, surface, visual, layout, lines, dash, label, head, sub, board: lR.pick(BOARDS) };
  }

  /* ---------- Render ---------- */
  function render() {
    const R = resolve();
    const { W, H, portrait, lR, dR, layout, surface } = R;
    canvas.width = W; canvas.height = H;
    const P = PAL[R.tone], P2 = PAL[R.tone2];
    const m = Math.round((portrait ? 0.07 : 0.045) * W);
    const rad = Math.min(W, H) * 0.035;

    // 1. board
    ctx.fillStyle = R.board; ctx.fillRect(0, 0, W, H);

    // 2. visual region V (card / inset panel) by layout
    let V;
    if (portrait) V = layout === 'stack' ? { x: m, y: m, w: W - 2 * m, h: H * 0.52 } : { x: m, y: H * (layout === 'center' ? 0.5 : 0.46), w: W - 2 * m, h: H * (layout === 'center' ? 0.5 : 0.54) - m };
    else switch (layout) {
      case 'right': V = { x: m, y: m, w: W * 0.5 - m, h: H - 2 * m }; break;
      case 'center': V = { x: W * 0.16, y: H * 0.5, w: W * 0.68, h: H * 0.5 - m }; break;
      case 'split': V = { x: m, y: H * 0.44, w: W * 0.56, h: H * 0.56 - m }; break;
      case 'stack': V = { x: m, y: m, w: W - 2 * m, h: H * 0.5 }; break;
      default: V = { x: W * 0.5, y: m, w: W * 0.5 - m, h: H - 2 * m };
    }
    // keep the tag pills clear of the visual panel
    const tagBand = st.tags && surface !== 'full' ? m * 0.6 + Math.min(W, H) * 0.036 + m * 0.35 : 0;
    if (tagBand && V.y < tagBand && V.x + V.w > W * 0.6) { const d = tagBand - V.y; V.y += d; V.h -= d; }
    if (surface === 'full') {
      gradientRect(0, 0, W, H, 0, P, R.gR, R.pattern);
    }

    // 3. dotted lines (under the visual, over the board)
    let fullLight = true;
    const lw = Math.max(2, W / 1000);
    const dashFor = () => (R.dash === 'dotted' ? [0, lw * 5] : [lw * 6, lw * 5]);
    const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    function strokeStyle() { ctx.strokeStyle = lineCol; ctx.lineWidth = R.dash === 'dotted' ? lw * 1.6 : lw; ctx.lineCap = R.dash === 'dotted' ? 'round' : 'butt'; ctx.setLineDash(dashFor()); }

    // text geometry needs to be known before lines, so measure first
    const T = layoutText(R, V, m);
    if (surface === 'full') {
      const bx = Math.max(0, T.x0 | 0), by = Math.max(0, T.top | 0), bw = Math.max(1, Math.min(W - bx, T.boxW) | 0), bh = Math.max(1, Math.min(H - by, T.bot - T.top) | 0);
      fullLight = lum(ctx.getImageData(bx, by, bw, bh).data) > 0.72;
    }
    const lineCol = fullLight ? 'rgba(17,17,17,0.26)' : 'rgba(255,255,255,0.24)';

    ctx.save(); strokeStyle();
    const vx = T.x0 - m * 0.4;
    switch (R.lines) {
      case 'margins': line(vx, 0, vx, H); line(0, T.top - T.hs * 0.3, W, T.top - T.hs * 0.3); line(0, T.bot + T.ss * 1.6, W, T.bot + T.ss * 1.6); if (dR.chance(0.5)) line(W - m * 0.6, 0, W - m * 0.6, H); break;
      case 'grid': { const cols = dR.pick([4, 6, 8, 12]); for (let i = 0; i <= cols; i++) { const x = m + (i * (W - 2 * m)) / cols; line(x, 0, x, H); } line(0, m * 0.6, W, m * 0.6); line(0, H - m * 0.6, W, H - m * 0.6); break; }
      case 'cross': {
        const cy = T.top - T.hs * 0.3, cx2 = dR.range(0.55, 0.9) * W, cy2 = dR.range(0.55, 0.9) * H;
        line(vx, 0, vx, H); line(0, cy, W, cy); line(cx2, 0, cx2, H); line(0, cy2, W, cy2);
        ctx.setLineDash([]); ctx.lineWidth = lw; const k = lw * 10;
        [[vx, cy], [cx2, cy2], [vx, cy2], [cx2, cy]].forEach(([x, y]) => { line(x - k, y, x + k, y); line(x, y - k, x, y + k); });
        break;
      }
      case 'baseline': T.baselines.forEach((y) => line(0, y + T.hs * 0.04, W, y + T.hs * 0.04)); line(vx, 0, vx, H); break;
      case 'frame': {
        const i = m * 0.45; ctx.strokeRect(i, i, W - 2 * i, H - 2 * i); ctx.setLineDash([]); ctx.lineWidth = lw; const k = m * 0.3;
        [[i, i, -1, -1], [W - i, i, 1, -1], [i, H - i, -1, 1], [W - i, H - i, 1, 1]].forEach(([x, y, dx, dy]) => { line(x, y + dy * 8, x, y + dy * k); line(x + dx * 8, y, x + dx * k, y); });
        break;
      }
      case 'orbit': { const ox = V.x + V.w / 2, oy = V.y + V.h / 2, r0 = Math.min(V.w, V.h) * dR.range(0.35, 0.5); for (let i = 0; i < dR.int(3, 5); i++) { ctx.beginPath(); ctx.arc(ox, oy, r0 * (1 + i * 0.4), 0, Math.PI * 2); ctx.stroke(); } break; }
      case 'diagonal': { // long thin crossing lines, like the reference sticks
        for (let i = 0, n = dR.int(2, 3); i < n; i++) { const x1 = dR.range(-0.1, 1.1) * W, x2 = x1 + dR.range(-0.5, 0.5) * W; line(x1, -10, x2, H + 10); }
        break;
      }
      case 'matrix': { // dot-matrix band along the board
        ctx.restore(); ctx.save();
        const band = { x: T.x0, y: T.bot + T.ss * 2.4, w: Math.min(T.boxW, W - T.x0 - m), h: Math.min(H * 0.16, H - (T.bot + T.ss * 2.4) - m) };
        if (band.h > H * 0.06) dotMatrix(band.x, band.y, band.w, band.h, dR, (t) => (t > 0.45 && t < 0.7 ? alpha(P[1], 0.9) : 'rgba(17,17,17,0.22)'), { bell: true });
        else line(vx, 0, vx, H);
        break;
      }
    }
    ctx.restore();

    // 4. visual
    if (surface === 'card') {
      gradientRect(V.x, V.y, V.w, V.h, rad, P, R.gR, R.pattern, { sheen: false });
      if (R.visual === 'phone') phone(V, R, true);
      else if (R.visual === 'cards') floatingCards(V, R, true);
    } else if (surface === 'inset') {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.04)'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.roundRect(V.x, V.y, V.w, V.h, rad); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
      // small caption in the panel corner
      ctx.save(); ctx.fillStyle = INK2; setType(Math.max(18, W * 0.009), 400, 0); ctx.fillText('App card', V.x + rad * 0.8, V.y + rad * 0.8 + W * 0.008); ctx.fillStyle = INK; ctx.fillText(R.label || 'Novra', V.x + rad * 0.8, V.y + rad * 0.8 + W * 0.02); ctx.restore();
      if (R.visual === 'phone') phone(V, R, false);
      else floatingCards(V, R, false);
    } else if (R.visual === 'phone') { // brand image: large phone on the right, bleeding off the bottom, soft focus below
      const cen = portrait || layout === 'center';
      const pw = Math.min(portrait ? W * 0.62 : layout === 'center' ? W * 0.3 : H * 0.56, W * 0.42), FV = cen ? { x: (W - pw) / 2, y: H * (portrait ? 0.5 : 0.56) } : { x: (layout === 'right' ? m * 0.9 : W - W * 0.065 - pw), y: H * 0.115 };
      phone({ x: 0, y: 0, w: W, h: H, fixed: { px: FV.x, py: FV.y, pw } }, R, true);
      depthBlur(W, H);
    }
    else if (R.visual === 'cards') floatingCards(V, R, true);

    // 5. text
    drawText(R, T, fullLight);

    // 6. tags (pill nav from the references)
    if (st.tags) {
      setType(Math.max(18, Math.min(W, H) * 0.016), 500, 0);
      const ph = Math.min(W, H) * 0.036, padX = ph * 0.55, gap = ph * 0.2;
      const sel = lR.int(0, 3), tags = TAGS.slice(0, 4);
      const widths = tags.map((t) => ctx.measureText(t).width + padX * 2);
      let x = W - m * 0.6 - widths.reduce((a, b) => a + b + gap, -gap), y = m * 0.6;
      if (layout === 'stack' || (portrait && layout !== 'stack' && false)) y = m * 0.6;
      tags.forEach((t, i) => {
        ctx.beginPath(); ctx.roundRect(x, y, widths[i], ph, ph / 2);
        ctx.fillStyle = i === sel ? INK : '#ffffff'; ctx.fill();
        ctx.fillStyle = i === sel ? '#ffffff' : INK; ctx.textAlign = 'center'; ctx.fillText(t, x + widths[i] / 2, y + ph * 0.66);
        x += widths[i] + gap;
      });
    }

    // 7. logo, bottom right corner (out of the way of text)
    if (st.logo) {
      const ls = Math.min(W, H) * 0.028, lx = surface === 'full' ? m * 0.6 : m * 0.6, ly = H - m * 0.6 - ls;
      const onLight = surface === 'full' ? fullLight : true;
      const col = onLight ? INK : '#ffffff';
      const pos = T.logoPos;
      setType(ls * 0.62, 600, 0); const word = 'Novra', ww = ls * 1.3 + ctx.measureText(word).width;
      const X = pos === 'tl' ? m * 0.6 : lx, Y = pos === 'tl' ? m * 0.6 : ly;
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = ls * 0.07; ctx.beginPath(); ctx.arc(X + ls / 2, Y + ls / 2, ls / 2 - ctx.lineWidth, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col; ctx.textAlign = 'center'; setType(ls * 0.5, 700, 0); ctx.fillText('N', X + ls / 2, Y + ls * 0.68);
      ctx.textAlign = 'left'; setType(ls * 0.6, 600, -0.01); ctx.fillText(word, X + ls * 1.3, Y + ls * 0.7);
      ctx.restore();
      void ww;
    }

    meta(R); syncUrl();
  }

  // One or two frosted app cards overlapping, like the reference widgets
  function floatingCards(V, R, onGradient) {
    const P = PAL[R.tone], P2 = PAL[R.tone2];
    const cw = Math.min(V.w * 0.56, V.h * 0.85), ch = cw * 0.62;
    const two = R.gR.chance(0.7);
    const c1 = { x: V.x + V.w / 2 - cw * (two ? 0.62 : 0.5), y: V.y + V.h / 2 - ch * (two ? 0.68 : 0.5) };
    if (onGradient) { // frosted white glass card on a gradient surface
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.12)'; ctx.shadowBlur = cw * 0.1; ctx.shadowOffsetY = cw * 0.03;
      ctx.beginPath(); ctx.roundRect(c1.x, c1.y, cw, ch, cw * 0.08); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(2, cw * 0.004); ctx.beginPath(); ctx.roundRect(c1.x, c1.y, cw, ch, cw * 0.08); ctx.stroke(); ctx.restore();
    } else gradientRect(c1.x, c1.y, cw, ch, cw * 0.08, P, R.gR, R.pattern, { shadow: true, sheen: true });
    cardContent(c1.x, c1.y, cw, ch, R.gR);
    if (two) {
      const c2w = cw * 0.8, c2h = c2w * 0.62, c2 = { x: c1.x + cw * 0.5, y: c1.y + ch * 0.62 };
      gradientRect(c2.x, c2.y, c2w, c2h, c2w * 0.08, P2, R.gR, R.gR.pick(['mesh', 'bloom', 'canopy']), { shadow: true, sheen: true });
      cardContent(c2.x, c2.y, c2w, c2h, R.gR);
    }
  }

  // Soft focus toward the bottom edge, like the brand image
  function depthBlur(W, H) {
    const y0 = H * 0.6, off = document.createElement('canvas'); off.width = W; off.height = H - y0;
    const o = off.getContext('2d'); o.filter = `blur(${W * 0.009}px)`; o.drawImage(canvas, 0, y0, W, H - y0, 0, 0, W, H - y0); o.filter = 'none';
    o.globalCompositeOperation = 'destination-in';
    const g = o.createLinearGradient(0, 0, 0, H - y0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,1)'); o.fillStyle = g; o.fillRect(0, 0, W, H - y0);
    ctx.drawImage(off, 0, y0);
  }

  // Phone placeholder clipped to the visual region (bleeds off the bottom like the references)
  function phone(V, R, onGradient) {
    const fx = V.fixed;
    const pw = fx ? fx.pw : Math.min(V.w * 0.42, V.h * 0.46), ph = pw * 2.05, px = fx ? fx.px : V.x + (V.w - pw) / 2, py = fx ? fx.py : V.y + Math.min(V.h * 0.12, V.h - ph * 0.62);
    const r = pw * 0.17, b = pw * 0.032;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(V.x, V.y, V.w, V.h, fx ? 0 : Math.min(V.w, V.h) * 0.06); ctx.clip();
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = pw * 0.15; ctx.shadowOffsetY = pw * 0.05;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, r); ctx.fillStyle = '#1b1b1d'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.roundRect(px + b, py + b, pw - 2 * b, ph - 2 * b, r - b); ctx.fillStyle = '#f5f5f5'; ctx.fill();
    ctx.save(); ctx.clip();
    // Novra home screen, as in the brand image: market ticker, balance, positions, Novracard
    const sx = px + b, sw = pw - 2 * b, u = sw / 100, gr = R.gR;
    ctx.fillStyle = '#0b0b0c'; ctx.fillRect(sx, py + b, sw, u * 27);
    ctx.fillStyle = '#ffffff'; setType(u * 4.6, 600, 0); ctx.textAlign = 'left'; ctx.fillText('9:41', sx + u * 13, py + b + u * 11.5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + sw - u * 16, py + b + u * 8, u * 7, u * 3.4);
    setType(u * 3.4, 500, 0); ctx.fillStyle = '#dcff34'; ctx.beginPath(); ctx.arc(sx + u * 4, py + b + u * 21.5, u * 0.9, 0, 7); ctx.fill(); ctx.fillText('Markets  .42%', sx + u * 6, py + b + u * 22.7);
    ctx.fillStyle = '#ffffff'; ctx.fillText('SPY  $602.70', sx + u * 36, py + b + u * 22.7); ctx.fillStyle = '#4ade80'; ctx.fillText('▲ 0.46%', sx + u * 62, py + b + u * 22.7);
    let y = py + b + u * 27;
    ctx.fillStyle = '#f4f4f2'; ctx.fillRect(sx, y, sw, u * 15); ctx.fillStyle = '#dcff34'; ctx.beginPath(); ctx.roundRect(sx + u * 4, y + u * 3, u * 9, u * 9, u * 2); ctx.fill();
    ctx.fillStyle = INK; setType(u * 6, 700, 0); ctx.textAlign = 'center'; ctx.fillText('N', sx + u * 8.5, y + u * 9.8); ctx.textAlign = 'left'; setType(u * 5.2, 500, -0.02); ctx.fillText('novra', sx + u * 16, y + u * 9.6);
    ctx.beginPath(); ctx.arc(sx + sw - u * 9, y + u * 7.5, u * 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#dcff34'; setType(u * 3.4, 600, 0); ctx.textAlign = 'center'; ctx.fillText('A', sx + sw - u * 9, y + u * 8.7); ctx.textAlign = 'left';
    y += u * 19;
    const card = (h) => { ctx.beginPath(); ctx.roundRect(sx + u * 4, y, sw - u * 8, h, u * 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#ececec'; ctx.lineWidth = u * 0.3; ctx.stroke(); };
    const bal = gr.int(20, 140) * 1000 + gr.int(0, 999) + gr.int(0, 99) / 100, today = gr.int(80, 1400) + gr.int(0, 99) / 100;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, y - u * 4, sw, ph);
    card(u * 30); ctx.fillStyle = '#6b6b6b'; setType(u * 3.6, 400, 0); ctx.fillText('Total balance', sx + u * 10, y + u * 8);
    ctx.fillStyle = INK; setType(u * 7.4, 500, -0.035); ctx.fillText(`$${bal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, sx + u * 10, y + u * 17);
    setType(u * 3.4, 500, 0); ctx.fillStyle = '#1f9d55'; ctx.fillText(`+$${today.toFixed(2)}`, sx + u * 10, y + u * 24.5); ctx.fillStyle = '#6b6b6b'; ctx.fillText(`today across ${gr.int(3, 9)} assets`, sx + u * 10 + ctx.measureText(`+$${today.toFixed(2)}`).width + u * 2, y + u * 24.5);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(sx + sw - u * 33, y + u * 10, u * 25, u * 9, u * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; setType(u * 3.2, 500, 0); ctx.textAlign = 'center'; ctx.fillText('+ Add funds', sx + sw - u * 20.5, y + u * 15.6); ctx.textAlign = 'left';
    y += u * 33; card(u * 24); ctx.fillStyle = INK; setType(u * 6.6, 500, -0.03); ctx.fillText(`0${gr.int(1, 6)}`, sx + u * 10, y + u * 11); setType(u * 3.6, 400, 0); ctx.fillStyle = '#6b6b6b'; ctx.fillText('open positions', sx + u * 21, y + u * 11);
    ctx.fillText(`$${(gr.int(2, 40) * 1000 + gr.int(0, 999)).toLocaleString('en-US')}.${String(gr.int(10, 99))} available to spend`, sx + u * 10, y + u * 19);
    y += u * 26; ctx.beginPath(); ctx.roundRect(sx + u * 4, y, sw - u * 8, u * 22, u * 4); ctx.fillStyle = '#0b0b0c'; ctx.fill();
    ctx.fillStyle = '#ffffff'; setType(u * 4.4, 500, -0.01); ctx.fillText('Novracard', sx + u * 10, y + u * 9); ctx.fillStyle = '#bdbdbd'; setType(u * 3.4, 400, 0); ctx.fillText('Spend stablecoins anywhere.', sx + u * 10, y + u * 16);
    ctx.fillStyle = '#dcff34'; ctx.beginPath(); ctx.roundRect(sx + sw - u * 32, y + u * 7, u * 23, u * 8.5, u * 2); ctx.fill(); ctx.fillStyle = INK; setType(u * 3.2, 600, 0); ctx.textAlign = 'center'; ctx.fillText('Join waitlist', sx + sw - u * 20.5, y + u * 12.5); ctx.textAlign = 'left';
    y += u * 30; ctx.fillStyle = INK; setType(u * 4.8, 600, -0.02); ctx.fillText('Performance', sx + u * 6, y);
    y += u * 6; card(u * 40); dotMatrix(sx + u * 10, y + u * 12, sw - u * 20, u * 22, gr, (t) => `rgba(31,122,69,${0.35 + t * 0.6})`, { bell: true });
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(px + pw * 0.33, py + b + pw * 0.04, pw * 0.34, pw * 0.085, pw * 0.045); ctx.fillStyle = '#0b0b0c'; ctx.fill();
    ctx.restore();
    void onGradient;
  }

  // Text layout: label (micro caps), two-tone headline, caption
  function layoutText(R, V, m) {
    const { W, H, portrait, lR, layout } = R;
    const parts = R.head.split('|');
    let hs = Math.min(W, H) * (portrait ? 0.085 : 0.07) * lR.range(0.92, 1.1);
    if (layout === 'stack' && !portrait) hs *= 1.1;
    const onImage = R.surface === 'full';
    if (onImage) hs *= 1.2;
    const weight = onImage ? lR.weighted([[400, 4], [500, 1]]) : lR.weighted([[500, 3], [600, 2], [400, 1]]);
    const ss = onImage ? hs * 0.3 : Math.max(22, W * (portrait ? 0.022 : 0.0135)), ls = Math.max(16, W * (portrait ? 0.016 : 0.0092));
    // free text area
    let area;
    if (portrait) area = layout === 'stack' ? { x: m, y: V.y + V.h + m * 0.8, w: W - 2 * m, h: H - V.y - V.h - m * 1.8 } : { x: m, y: m * 1.6, w: W - 2 * m, h: V.y - m * 2.4 };
    else switch (layout) {
      case 'right': area = { x: W * 0.5 + m, y: m * 1.6, w: W * 0.5 - 2 * m, h: H - m * 3 }; break;
      case 'center': area = { x: m, y: m * 1.6, w: W - 2 * m, h: V.y - m * 2.4 }; break;
      case 'split': area = { x: m, y: m * 1.6, w: W - 2 * m, h: H - m * 3 }; break;
      case 'stack': area = { x: m, y: V.y + V.h + m * 0.8, w: W - 2 * m, h: H - V.y - V.h - m * 1.6 }; break;
      default: area = { x: m, y: m * 1.6, w: W * 0.5 - 2 * m, h: H - m * 3 };
    }
    if (R.surface === 'full' && !portrait && ['topleft', 'bottomleft', 'right', 'lower'].includes(layout)) { area.w = W * 0.56 - 2 * m; if (layout === 'right') area.x = W * 0.44 + m; }
    let boxW = Math.min(area.w, layout === 'stack' && !portrait ? W * 0.55 : area.w);
    if (layout === 'center' && !portrait) boxW = W * 0.62;
    const capW = Math.min(area.w, portrait ? area.w * 0.86 : onImage && ['topleft', 'bottomleft', 'right', 'center'].includes(layout) ? area.w : W * 0.24);

    const fit = () => {
      setType(hs, weight);
      const lines = []; parts.forEach((p, i) => wrap(p.trim(), boxW).forEach((t) => lines.push([t, i])));
      return lines;
    };
    let hl = fit();
    for (let k = 0; k < 14 && (hl.length * hs * 0.98 > area.h * 0.62 || hl.length > 5); k++) { hs *= 0.92; hl = fit(); }
    const hLH = hs * 0.98, headH = hl.length * hLH;
    setType(ss, 400, -0.005); const cl = R.sub ? wrap(R.sub, capW) : []; const cLH = ss * 1.28, capH = cl.length * cLH;
    const lab = (R.label || '').toUpperCase();

    // positions; caption block = label + caption, as in the references
    let hx = area.x, hy, cx = area.x, cy, align = 'left', logoPos = 'tl';
    const capBlock = (lab ? ls * 2.2 : 0) + capH;
    switch (portrait ? (layout === 'center' ? 'center' : layout === 'stack' ? 'stack' : layout === 'bottomleft' ? 'bottomleft' : layout === 'split' ? 'split' : 'topleft') : layout) {
      case 'topleft': hy = onImage ? H * 0.15 : area.y; cy = onImage ? hy + headH + hs * 0.55 : area.y + area.h - capBlock; logoPos = 'bl'; break;
      case 'bottomleft': cy = area.y + area.h - capBlock; hy = cy - m * 0.9 - headH; logoPos = 'tl'; break;
      case 'center': align = 'center'; hx = W / 2; cx = W / 2; hy = area.y + Math.max(0, (area.h - headH - capBlock - m * 0.6) / 2); cy = hy + headH + m * 0.6; logoPos = 'tl'; break;
      case 'split': hy = area.y; cx = W - m - capW; cy = H - m * 1.4 - capBlock; logoPos = 'tl'; if (!portrait && cx < V.x + V.w + m * 0.5) cx = V.x + V.w + m * 0.6; break;
      case 'right': hy = area.y + (area.h - headH - capBlock - m) / 2; cy = hy + headH + m; logoPos = 'bl'; break;
      case 'lower': hy = area.y + area.h - headH - capBlock - m * 0.7; cy = hy + headH + m * 0.7; logoPos = 'tl'; break;
      case 'stack': hy = area.y; cx = portrait ? area.x : W - m - capW; cy = portrait ? hy + headH + m * 0.6 : area.y + hs * 0.2; logoPos = 'bl'; break;
    }
    if (portrait && layout === 'split') { cx = m; cy = hy + headH + m * 0.6; }
    if (logoPos === 'bl' && (cy + capBlock > H - m * 1.4) && cx < W * 0.3) logoPos = 'tl';
    if (logoPos === 'tl' && hy < m * 1.8 && hx < W * 0.3 && align === 'left') logoPos = 'bl';
    const baselines = hl.map((_, i) => hy + hs * 0.8 + i * hLH);
    const x0 = align === 'center' ? W / 2 - boxW / 2 : Math.min(hx, cx);
    return { hs, ss, ls, weight, hl, hLH, cl, cLH, lab, hx, hy, cx, cy, align, boxW, top: Math.min(hy, cy), bot: Math.max(hy + headH, cy + capBlock), baselines, x0, logoPos, capBlock };
  }

  function drawText(R, T, light) {
    const onImage = R.surface === 'full' && !light;
    const lightImage = R.surface === 'full' && light; // pale area of a gradient: deep green ink, not grey
    const c1 = lightImage ? '#06261a' : light ? INK : '#ffffff';
    const c2 = lightImage ? 'rgba(6,38,26,0.6)' : light ? INK2 : onImage && !R.lR.chance(0.35) ? '#ffffff' : 'rgba(255,255,255,0.6)';
    const dark = onImage ? true : R.lR.chance(0.5); // which part of the headline is the strong tone
    ctx.save(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = T.align;
    setType(T.hs, T.weight);
    T.hl.forEach(([t, part], i) => { ctx.fillStyle = (part === 0) === dark ? c1 : c2; ctx.fillText(t, T.hx, T.baselines[i]); });
    let y = T.cy;
    if (T.lab) { ctx.fillStyle = c1; setType(T.ls, 700, 0.06); ctx.fillText(T.lab, T.cx, y + T.ls); y += T.ls * 2.2; }
    setType(T.ss, 400, -0.005);
    const strong = Math.ceil(T.cl.length / 2);
    T.cl.forEach((t, i) => { ctx.fillStyle = onImage ? 'rgba(255,255,255,0.92)' : i < strong ? c2 : c1; ctx.fillText(t, T.cx, y + T.ss * 0.95 + i * T.cLH); });
    ctx.restore();
  }

  /* ---------- UI ---------- */
  const seedIn = $('[data-seed]'), toastEl = $('[data-toast]');
  let toastT;
  const toast = (t) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1600); };
  function meta(R) {
    $('[data-meta]').innerHTML = [['Gradient', NAMES[R.pattern]], ['Palette', PAL_NAMES[R.tone]], ['Surface', NAMES[R.surface]], ['Visual', ({ phone: 'Phone', cards: 'Cards', none: 'None' })[R.visual]], ['Text', NAMES[R.layout]], ['Lines', `${NAMES[R.lines]} · ${NAMES[R.dash]}`], ['Size', `${R.W} × ${R.H}`]]
      .map(([k, v]) => `<span class="gen-chip">${k} <b>${v}</b></span>`).join('');
  }
  function syncUrl() {
    const p = new URLSearchParams({ s: seedStr() });
    KEYS.forEach((k) => { if (k === 'ratio' ? st.ratio !== '3:2' : st[k] !== 'auto') p.set(k, st[k]); });
    if (st.grain !== 55) p.set('grain', st.grain);
    if (st.tags) p.set('tags', '1'); if (!st.logo) p.set('logo', '0'); if (st.shuffle) p.set('shuffle', '1');
    if (st.label !== PRESETS[0][0]) p.set('lb', st.label); if (st.head !== PRESETS[0][1]) p.set('h', st.head); if (st.sub !== PRESETS[0][2]) p.set('sub', st.sub);
    history.replaceState(null, '', `${location.pathname}?${p}`);
  }
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const UNLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';
  function syncUI() {
    seedIn.value = seedStr();
    $$('[data-opt]').forEach((g) => $$('button', g).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === st[g.dataset.opt]))));
    $$('[data-lock]').forEach((b) => { const on = st.locks[b.dataset.lock]; b.setAttribute('aria-pressed', String(on)); b.innerHTML = `${on ? LOCK : UNLOCK}${on ? 'Locked' : 'Lock'}`; });
    $$('[data-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(st[b.dataset.toggle])));
    const gr = $('[data-grain]'); gr.value = st.grain; gr.style.setProperty('--v', `${st.grain}%`); $('[data-grain-v]').textContent = st.grain;
    $('[data-label]').value = st.label; $('[data-head]').value = st.head; $('[data-sub]').value = st.sub;
  }

  const hist = []; let hi = -1;
  function pushHistory() {
    const t = document.createElement('canvas'); t.width = 176; t.height = Math.round((176 * canvas.height) / canvas.width);
    t.getContext('2d').drawImage(canvas, 0, 0, t.width, t.height);
    hist.splice(hi + 1); hist.push({ s: JSON.parse(JSON.stringify(st)), img: t.toDataURL('image/jpeg', 0.82) }); if (hist.length > 30) hist.shift(); hi = hist.length - 1;
    drawHistory();
  }
  function drawHistory() {
    const el = $('[data-hist]');
    el.innerHTML = hist.map((h, i) => `<button type="button" data-hi="${i}" class="${i === hi ? 'on' : ''}" title="${h.s.g}-${h.s.l}-${h.s.d}"><img alt="" src="${h.img}"></button>`).join('');
    const on = $('.on', el); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  function goHistory(i) { if (i < 0 || i >= hist.length) return; hi = i; Object.assign(st, JSON.parse(JSON.stringify(hist[i].s))); syncUI(); swapRender(false); drawHistory(); }
  $('[data-hist]').addEventListener('click', (e) => { const b = e.target.closest('[data-hi]'); if (b) goHistory(+b.dataset.hi); });

  function swapRender(record = true) { canvas.classList.add('swap'); setTimeout(() => { render(); canvas.classList.remove('swap'); if (record) pushHistory(); }, 140); }
  function generate() { if (!st.locks.g) st.g = hex4(); if (!st.locks.l) st.l = hex4(); if (!st.locks.d) st.d = hex4(); seedIn.value = seedStr(); swapRender(); }

  $('[data-random]').addEventListener('click', generate);
  seedIn.addEventListener('change', () => { setSeed(seedIn.value); seedIn.value = seedStr(); swapRender(); });
  seedIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') seedIn.blur(); });
  $$('[data-opt]').forEach((g) => g.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st[g.dataset.opt] = b.dataset.v; syncUI(); swapRender(false); }));
  $$('[data-lock]').forEach((b) => b.addEventListener('click', () => { st.locks[b.dataset.lock] = !st.locks[b.dataset.lock]; syncUI(); }));
  $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => { st[b.dataset.toggle] = !st[b.dataset.toggle]; syncUI(); render(); }));
  const gr = $('[data-grain]');
  gr.addEventListener('input', () => { st.grain = +gr.value; gr.style.setProperty('--v', `${st.grain}%`); $('[data-grain-v]').textContent = st.grain; render(); });
  $('[data-label]').addEventListener('input', (e) => { st.label = e.target.value; render(); });
  $('[data-head]').addEventListener('input', (e) => { st.head = e.target.value; render(); });
  $('[data-sub]').addEventListener('input', (e) => { st.sub = e.target.value; render(); });
  const pre = $('[data-preset]');
  PRESETS.forEach(([, h], i) => pre.insertAdjacentHTML('beforeend', `<option value="${i}">${h.replace('|', ' ').replace('\n', ' ')}</option>`));
  pre.addEventListener('change', () => { if (pre.value === '') return; [st.label, st.head, st.sub] = PRESETS[+pre.value]; pre.value = ''; syncUI(); swapRender(false); });

  function save() { canvas.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `novra-${seedStr()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('PNG saved'); }, 'image/png'); }
  $('[data-save]').addEventListener('click', save);
  $('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied'); } catch (e) { toast(seedStr()); } });
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); generate(); }
    else if (e.key === 'ArrowLeft') goHistory(hi - 1);
    else if (e.key === 'ArrowRight') goHistory(hi + 1);
    else if (e.key.toLowerCase() === 's') save();
  });

  syncUI(); render(); pushHistory();
})();
