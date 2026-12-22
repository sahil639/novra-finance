/* Trade card variants: fits the devices, draws the demo trade screen, switches markets. */
(function () {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = (n) => `/assets/brand/logos/${n}.svg`;

  // Demo numbers. rows = the other assets listed on the phone.
  const M = {
    Crypto: { logo: 'btc', pair: 'BTC-USD', sym: 'BTC', name: 'Bitcoin', badge: '40x', price: 97412.5, chg: 2.34, vol: '$4.2B', xk: 'Open interest', xv: '$2.8B', fee: 0.00065, seed: 8, rows: [['eth', 'ETH-USD', '3,628.40', -1.12], ['sol', 'SOL-USD', '212.37', 5.86]] },
    Stocks: { logo: 'nvda', pair: 'NVDA', sym: 'NVDA', name: 'NVIDIA', badge: 'Spot', price: 142.18, chg: 3.42, vol: '$24.1B', xk: 'Market cap', xv: '$3.5T', fee: 0.0025, seed: 23, rows: [['aapl', 'AAPL', '243.01', 0.86], ['tsla', 'TSLA', '357.09', -2.18]] },
    ETFs: { logo: 'spy', pair: 'SPY', sym: 'SPY', name: 'SPDR S&P 500 ETF', badge: 'Spot', price: 603.18, chg: 0.54, vol: '$26.0B', xk: 'Fund size', xv: '$630B', fee: 0.0025, seed: 41, rows: [['qqq', 'QQQ', '521.66', 0.98], ['gld', 'GLD', '243.90', 0.42]] },
  };
  const NAMES = Object.keys(M);
  const num = (n, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n) => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2) + '%';
  const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // Candles walk backwards from the live price, so the last one always matches it
  function chart(svg, m) {
    const [w, h, n] = svg.dataset.chart.split(',').map(Number);
    const r = rng(m.seed * 7919), vol = m.price * 0.006, c = [];
    let close = m.price;
    for (let i = 0; i < n; i++) {
      const open = close - (r() - 0.46 + 0.22 * Math.sin(i / 5 + m.seed)) * vol * 2;
      c.unshift({ o: open, c: close, h: Math.max(open, close) + r() * vol, l: Math.min(open, close) - r() * vol });
      close = open;
    }
    const hi = Math.max(...c.map((k) => k.h)), lo = Math.min(...c.map((k) => k.l));
    const pw = w - 58, y = (v) => 8 + (hi - v) / (hi - lo) * (h - 20), step = pw / n;
    const dec = m.price > 1000 ? 0 : 1;
    let s = '';
    for (let i = 0; i < 5; i++) { const v = hi - (hi - lo) * i / 4; s += `<path d="M0 ${y(v)}H${pw}" stroke="rgba(11,11,10,.06)"/>` + (Math.abs(y(v) - y(m.price)) > 14 ? `<text x="${pw + 8}" y="${y(v) + 4}">${num(v, dec)}</text>` : ''); }
    c.forEach((k, i) => {
      const x = i * step + step / 2, col = k.c >= k.o ? '#2e7417' : '#c43f4b', t = y(Math.max(k.o, k.c));
      s += `<path d="M${x.toFixed(1)} ${y(k.h).toFixed(1)}V${y(k.l).toFixed(1)}" stroke="${col}"/><rect x="${(x - step * 0.3).toFixed(1)}" y="${t.toFixed(1)}" width="${(step * 0.6).toFixed(1)}" height="${Math.max(1, Math.abs(y(k.o) - y(k.c))).toFixed(1)}" rx=".5" fill="${col}"/>`;
    });
    const py = y(m.price);
    s += `<path d="M0 ${py}H${pw}" stroke="#0b0b0a" stroke-dasharray="2 3" opacity=".5"/><rect x="${pw + 2}" y="${py - 9}" width="52" height="18" rx="5" fill="#0b0b0a"/><text x="${pw + 28}" y="${py + 4}" text-anchor="middle" style="fill:#fff">${num(m.price, dec)}</text>`;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.innerHTML = s;
  }

  function book(el, m) {
    const r = rng(m.seed * 101), tick = m.price > 1000 ? 0.5 : 0.01;
    const line = (k, i) => `<div class="bk ${k}" style="--w:${Math.round(18 + r() * 62)}%"><span>${num(m.price + (k === 'a' ? 1 : -1) * tick * i)}</span><span>${num(r() * 5 + 0.2, 3)}</span></div>`;
    const seven = [1, 2, 3, 4, 5, 6, 7];
    el.innerHTML = seven.slice().reverse().map((i) => line('a', i)).join('') + `<div class="bk m"><span>${num(m.price)}</span><span>Spread ${num(tick * 2)}</span></div>` + seven.map((i) => line('b', i)).join('');
  }

  function paint(ui, name) {
    const m = M[name], f = {
      pair: m.pair, badge: m.badge, name: m.name, price: '$' + num(m.price), chg: pct(m.chg), vol: m.vol, xk: m.xk, xv: m.xv,
      buy: 'Buy ' + m.sym, sell: 'Sell ' + m.sym, get: `${num(500 / m.price, m.price > 1000 ? 5 : 3)} ${m.sym}`, fee: '$' + num(500 * m.fee),
    };
    $$('[data-f]', ui).forEach((el) => { if (el.dataset.f === 'logo') el.src = L(m.logo); else el.textContent = f[el.dataset.f]; });
    $$('[data-chart]', ui).forEach((el) => chart(el, m));
    $$('[data-book]', ui).forEach((el) => book(el, m));
    $$('[data-rows]', ui).forEach((el) => { el.innerHTML = m.rows.map(([l, p, v, c]) => `<div><img src="${L(l)}" alt="">${p}<span class="grow"></span>$${v}<span style="width:62px;text-align:right;color:var(--${c < 0 ? 'down' : 'up'})">${pct(c)}</span></div>`).join(''); });
    $$('[data-ui-tabs]', ui).forEach((el) => { el.innerHTML = NAMES.map((n) => `<span class="${n === name ? 'on' : ''}" data-go="${n}">${n}</span>`).join(''); });
  }

  $$('[data-device]').forEach((card) => {
    const ui = card.querySelector('.ui'), btns = $$('.mt button', card), dv = card.querySelector('[data-fit]');
    const fit = () => dv.style.setProperty('--s', dv.clientWidth / +dv.dataset.fit);
    new ResizeObserver(fit).observe(dv); fit();

    let now = 'Crypto', touched = false, timer = 0, swap = 0;
    function go(name, instant) {
      now = name;
      btns.forEach((b) => b.setAttribute('aria-pressed', b.textContent === name));
      clearTimeout(swap);
      if (instant || reduce) { ui.classList.remove('swap'); return paint(ui, name); }
      ui.classList.add('swap');
      swap = setTimeout(() => { paint(ui, name); ui.classList.remove('swap'); }, 180);
    }
    const stop = () => { touched = true; clearInterval(timer); };
    btns.forEach((b) => b.addEventListener('click', () => { stop(); go(b.textContent); }));
    ui.addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) { stop(); go(t.dataset.go); } });
    go(now, true);

    // Walk through the three markets while on screen, until someone picks one
    if (!reduce) new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting && !touched) timer = setInterval(() => go(NAMES[(NAMES.indexOf(now) + 1) % 3]), 4500);
    }, { threshold: 0.4 }).observe(card);
  });

  // Entrances
  $$('[data-tv], .bt-big').forEach((el) => {
    if (!reduce) el.classList.add('tv-anim');
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); el.classList.add('in'); setTimeout(() => el.classList.add('set'), 1200); }, { threshold: 0.2 }).observe(el);
  });
})();
