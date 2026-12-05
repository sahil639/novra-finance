/* Multi-venue trading terminal.
   Crypto, Commodities, Forex → Hyperliquid (perps + spot, HIP-3 markets)
   US Stocks → Ondo Perps (perps) and Ondo Global Markets (tokenized spot)
   One layout for every venue: market header → chart · book · order form → account. */
(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, esc, series } = N;

  const CLASSES = [
    { id: 'crypto', label: 'Crypto', subs: ['perp', 'spot'], sectors: ['All', 'Layer 1', 'Layer 2', 'DeFi', 'AI', 'Meme'] },
    { id: 'stocks', label: 'US Stocks', subs: ['perp', 'spot'], sectors: ['All', 'Technology', 'Consumer', 'Financials', 'ETFs'] },
    { id: 'commodities', label: 'Commodities', subs: ['perp'], sectors: ['All', 'Metals', 'Energy'] },
    { id: 'fx', label: 'Forex', subs: ['perp'], sectors: ['All'] },
  ];
  const SUB_LABEL = { perp: 'Perps', spot: 'Spot' };
  const TF = { '5m': [96, 0.15], '15m': [96, 0.3], '1h': [96, 0.6], '4h': [90, 1], '1D': [90, 3], '1W': [80, 8] };
  const all = D.allMarkets;
  const V = D.venues;

  /* ---------- Market sessions (PRD G8, S1, S4) ---------- */
  // ?session=open|closed|weekend pins the clock so screen links always show the same state
  const SESSION_PIN = { open: { day: 3, mins: 660 }, closed: { day: 3, mins: 1320 }, weekend: { day: 6, mins: 720 } }[new URLSearchParams(location.search).get('session')];
  function nyParts(d) {
    if (SESSION_PIN && !d) return SESSION_PIN;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d || new Date()).map(x => [x.type, x.value]));
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), mins: (+p.hour % 24) * 60 + +p.minute };
  }
  function hoursUntil(openMin, openDays) {
    const { day, mins } = nyParts();
    for (let k = 0; k < 8; k++) {
      const d = (day + k) % 7;
      if (!openDays.includes(d)) continue;
      const diff = k * 1440 + openMin - mins;
      if (diff > 0) return diff / 60;
    }
    return 0;
  }
  function session(m) {
    if (!m.session) return null;
    const { day, mins } = nyParts();
    const wk = day >= 1 && day <= 5;
    if (m.session === 'fx') {
      const open = (day >= 1 && day <= 4) || (day === 5 && mins < 1020) || (day === 0 && mins >= 1020);
      return open ? { open: true, label: 'Open', note: 'FX trades 24/5.' } : { open: false, label: `Closed · opens in ${Math.ceil(hoursUntil(1020, [0]))}h`, note: 'FX markets reopen Sunday 17:00 ET. Orders are limit-only until then.' };
    }
    const regular = wk && mins >= 570 && mins < 960;
    if (regular) return { open: true, label: 'Open', note: 'US market open, 09:30–16:00 ET.' };
    const opensIn = Math.ceil(hoursUntil(570, [1, 2, 3, 4, 5]));
    if (m.kind === 'perp') {
      // Ondo Perps trade 24/7; outside US hours the mark follows off-hours and weekend pricing (S4)
      return { open: false, perpOpen: true, label: `Closed · opens in ${opensIn}h`, note: 'The US market is closed. This perp keeps trading, priced from off-hours and weekend quotes, so spreads can be wider.' };
    }
    // Ondo Global Markets trade 24/5: Sun 20:00 → Fri 20:00 ET
    const gm = (day >= 1 && day <= 4) || (day === 5 && mins < 1200) || (day === 0 && mins >= 1200);
    return gm
      ? { open: false, extended: true, label: `Extended hours · opens in ${opensIn}h`, note: 'Outside US market hours. Tokenized stocks still trade 24/5 at extended-hours prices.' }
      : { open: false, label: `Closed · opens in ${Math.ceil(hoursUntil(1200, [0]))}h`, note: 'Tokenized stocks trade 24/5 and reopen Sunday 20:00 ET. Orders are limit-only until then.' };
  }
  function sessionBadge(m) {
    const s = session(m); if (!s) return '';
    return `<span class="badge ${s.open ? 'success' : s.extended || s.perpOpen ? 'warning' : ''}"><span class="dot"></span>${esc(s.label)}</span>`;
  }

  /* ---------- Formatting ---------- */
  function dec(m) { const p = m.price; return m.cls === 'fx' ? (p > 20 ? 3 : 5) : p >= 10000 ? 1 : p >= 100 ? 2 : p >= 1 ? 3 : p >= 0.01 ? 4 : 8; }
  const px = (m, v) => fmt.num(v === undefined ? m.price : v, dec(m));
  const venueName = m => V[m.venue].name;
  const logoSym = m => m.base === 'USD' ? m.quote : m.base;

  N.mount('trade', main => {
    const qs = new URLSearchParams(location.search);
    const q = qs.get('m') || '';
    let mkt = all.find(m => m.sym === q) || all.find(m => m.sym === q + '-PERP') || all.find(m => m.sym === q.replace('-PERP', '-USD')) || all[0];
    let tf = '1h', chartType = 'candles', btab = 'book', atab = 'positions', mtab = 'chart';
    const st = { side: 'buy', type: 'market', size: '', unit: 'usd', pct: 0, lev: Math.min(10, mkt.maxLev || 1), margin: 'cross', limit: '', reduce: false, tpsl: false, tp: '', sl: '' };
    const openOrders = [], fills = [];
    const positions = D.positions.map(p => ({ ...p, sym: p.sym.replace('-PERP', '-USD') }));
    const fav = new Set(N.store.get('novra.fav', ['BTC-USD', 'ETH-USD', 'NVDA-PERP', 'GOLD-USD']));

    main.innerHTML = `<div class="page tt">
      <div class="tt-classbar">
        <div class="seg tt-classes" role="tablist" aria-label="Asset class">${CLASSES.map(c => `<button class="pill" role="tab" data-cls="${c.id}">${c.label}</button>`).join('')}</div>
        <span class="t-small n2 row gap-8" data-venue></span>
      </div>

      <section class="card tt-header">
        <div class="tt-picker-wrap"><button class="tt-picker" data-picker aria-haspopup="dialog" aria-expanded="false"></button></div>
        <div class="tt-stats" data-stats></div>
      </section>
      <div data-banner></div>

      <div class="seg full tt-mtabs mt-12" role="tablist" aria-label="Panels">${[['chart', 'Chart'], ['book', 'Book'], ['order', 'Order']].map(([k, l]) => `<button class="pill ${k === mtab ? 'active' : ''}" data-mt="${k}">${l}</button>`).join('')}</div>

      <div class="tt-grid mt-12" data-mtab="${mtab}">
        <section class="card tt-chart" data-panel="chart">
          <div class="row between wrap gap-8">
            <div class="pills">${Object.keys(TF).map(k => `<button class="pill ${k === tf ? 'active' : ''}" data-tf="${k}">${k}</button>`).join('')}</div>
            <div class="row gap-8"><div class="seg"><button class="pill" data-ct="line" aria-label="Line chart">${icon('line', 16)}</button><button class="pill active" data-ct="candles" aria-label="Candlestick chart">${icon('candles', 16)}</button></div></div>
          </div>
          <div data-chart class="mt-8"></div>
        </section>
        <section class="card tt-book" data-panel="book">
          <div class="pills tt-panel-tabs"><button class="pill active" data-bt="book">Order book</button><button class="pill" data-bt="trades">Trades</button></div>
          <div data-book></div>
        </section>
        <section class="card tt-order" data-panel="order" id="order"></section>
      </div>

      <div class="tt-account mt-12">
        <section class="card tt-acct-tabs">
          <div class="pills tt-panel-tabs" data-atabs></div>
          <div data-acct></div>
        </section>
        <section class="card pad tt-equity" data-equity></section>
      </div>
    </div>`;

    const $ = s => main.querySelector(s);

    /* ---------- Class bar + header ---------- */
    function renderClassBar() {
      main.querySelectorAll('[data-cls]').forEach(b => { const on = b.dataset.cls === mkt.cls; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
      $('[data-venue]').innerHTML = `${icon('shield', 16)}Powered by <span class="n1 w-medium">${venueName(mkt)}</span>${mkt.hip3 ? '<span class="badge">HIP-3</span>' : ''}`;
    }
    function renderHeader() {
      $('[data-picker]').innerHTML = `${logo(logoSym(mkt), mkt.mark, 'md')}
        <span class="col" style="align-items:flex-start"><span class="row gap-6"><span class="t-h5">${esc(mkt.sym)}</span>${mkt.kind === 'perp' ? `<span class="badge accent">${mkt.maxLev}x</span>` : '<span class="badge">Spot</span>'}</span><span class="t-caption n2">${esc(mkt.name)}</span></span>
        <span class="n2">${icon('chevronDown', 18)}</span>`;
      const s = mkt.kind === 'perp'
        ? [['Mark', px(mkt)], ['Oracle', px(mkt, mkt.price * 1.00012)], ['24h change', `<span class="${mkt.chg >= 0 ? 'up' : 'down'}">${fmt.signedPct(mkt.chg)}</span>`], ['24h volume', fmt.compact(mkt.vol)], ['Open interest', fmt.compact(mkt.oi)], ['Funding / Countdown', `<span class="${mkt.funding >= 0 ? 'up' : 'down'}">${(mkt.funding >= 0 ? '' : '-') + Math.abs(mkt.funding).toFixed(4)}%</span> <span class="n2 tnum" data-countdown></span>`]]
        : [['Price', px(mkt)], ['24h change', `<span class="${mkt.chg >= 0 ? 'up' : 'down'}">${fmt.signedPct(mkt.chg)}</span>`], ['24h volume', fmt.compact(mkt.vol)], mkt.cap ? ['Market cap', fmt.compact(mkt.cap)] : ['Quote', esc(mkt.quote)]];
      if (mkt.session) s.push(['Session', sessionBadge(mkt)]);
      if (mkt.lowFee) s.push(['Fees', '<span class="badge accent">Low fee</span>']);
      if (mkt.deployer) s.push(['Deployer', esc(mkt.deployer)]);
      $('[data-stats]').innerHTML = s.map(([k, v]) => `<div class="tt-stat"><span class="t-caption n2">${k}</span><span class="t-small tnum">${v}</span></div>`).join('');
      document.title = `${mkt.sym} ${px(mkt)} · Novra`;
      tickCountdown();
    }
    function tickCountdown() {
      const el = $('[data-countdown]'); if (!el) return;
      const now = new Date(), left = 3600 - (now.getMinutes() * 60 + now.getSeconds());
      el.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    }
    setInterval(tickCountdown, 1000);

    function renderBanner() {
      const s = session(mkt), el = $('[data-banner]');
      if (!s || s.open) { el.innerHTML = ''; return; }
      el.innerHTML = `<div class="callout ${s.perpOpen || s.extended ? 'warning' : 'info'} mt-12">${icon(s.perpOpen ? 'clock' : 'info', 18)}<span><b>${esc(s.label)}.</b> ${esc(s.note)}</span></div>`;
    }

    /* ---------- Market selector ---------- */
    let pick = null;
    function openPicker(opts) {
      if (pick) { closePicker(); return; }
      const o = opts && opts.cls !== undefined ? opts : {};
      let cls = mkt.cls, sub = o.sub || mkt.kind, sector = o.sector || 'All', qy = o.q || '';
      const el = N.h(`<div class="tt-pop" role="dialog" aria-label="Select market">
        <label class="search" style="width:100%">${icon('search', 18)}<input type="search" placeholder="Search all markets" aria-label="Search markets"></label>
        <div class="row between wrap gap-8 mt-12"><div class="seg">${CLASSES.map(c => `<button class="pill" data-c="${c.id}">${c.label}</button>`).join('')}</div><div class="pills" data-psub></div></div>
        <div class="row gap-6 wrap mt-8" data-psec></div>
        <div class="tt-pop-list mt-8" data-plist></div>
      </div>`);
      $('.tt-picker-wrap').appendChild(el); pick = el;
      $('[data-picker]').setAttribute('aria-expanded', 'true');
      const inp = el.querySelector('input');
      function render() {
        const C = CLASSES.find(c => c.id === cls);
        el.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('active', b.dataset.c === cls));
        el.querySelector('[data-psub]').innerHTML = `<button class="pill ${sub === 'fav' ? 'active' : ''}" data-s="fav" aria-label="Favourites">${icon('star', 14)}</button>` + C.subs.map(s => `<button class="pill ${s === sub ? 'active' : ''}" data-s="${s}">${SUB_LABEL[s]}</button>`).join('');
        const sectors = sub === 'perp' || (cls === 'stocks' && sub === 'spot') ? C.sectors : [];
        el.querySelector('[data-psec]').innerHTML = sectors.length > 1 ? sectors.map(s => `<button class="chip ${s === sector ? 'active' : ''}" data-sec="${s}">${s}</button>`).join('') : '';
        const ql = qy.trim().toLowerCase();
        const list = all.filter(m => ql
          ? (m.sym.toLowerCase().includes(ql) || m.name.toLowerCase().includes(ql))
          : m.cls === cls && (sub === 'fav' ? fav.has(m.sym) : m.kind === sub) && (sector === 'All' || m.sector === sector));
        const perp = sub !== 'spot';
        el.querySelector('[data-plist]').innerHTML = `<div class="trow thead tt-pop-cols"><span>Symbol</span><span class="r">Last price</span><span class="r">24h change</span><span class="r hide-sm">${perp ? '8h funding' : 'Venue'}</span><span class="r hide-sm">Volume</span><span class="r hide-sm">${perp ? 'Open interest' : 'Market cap'}</span></div>` +
          (list.map(m => `<div class="trow tt-pop-cols click ${m.sym === mkt.sym ? 'is-current' : ''}" data-sym="${esc(m.sym)}" role="button" tabindex="0">
            <span class="cell-name"><button class="tt-star ${fav.has(m.sym) ? 'on' : ''}" data-fav="${esc(m.sym)}" aria-label="Favourite ${esc(m.sym)}">${icon('star', 14)}</button>${logo(logoSym(m), m.mark, 'sm')}<span class="t-label">${esc(m.sym)}</span>${m.kind === 'perp' ? `<span class="badge accent">${m.maxLev}x</span>` : '<span class="badge">Spot</span>'}${m.lowFee ? '<span class="badge success hide-sm">Low fee</span>' : ''}</span>
            <span class="r">${px(m)}</span><span class="r ${m.chg >= 0 ? 'up' : 'down'}">${fmt.signedPct(m.chg)}</span>
            <span class="r hide-sm ${m.funding < 0 ? 'down' : ''}">${m.kind === 'perp' ? (m.funding >= 0 ? '' : '-') + Math.abs(m.funding * 8).toFixed(4) + '%' : esc(venueName(m))}</span>
            <span class="r hide-sm">${fmt.compact(m.vol)}</span><span class="r hide-sm">${m.oi ? fmt.compact(m.oi) : m.cap ? fmt.compact(m.cap) : '–'}</span></div>`).join('') || '<div class="empty t-small">No markets match.</div>');
      }
      el.addEventListener('click', e => {
        const f = e.target.closest('[data-fav]');
        if (f) { e.stopPropagation(); const s = f.dataset.fav; fav.has(s) ? fav.delete(s) : fav.add(s); N.store.set('novra.fav', [...fav]); render(); return; }
        const c = e.target.closest('[data-c]'); if (c) { cls = c.dataset.c; sub = CLASSES.find(x => x.id === cls).subs[0]; sector = 'All'; render(); return; }
        const s = e.target.closest('[data-s]'); if (s) { sub = s.dataset.s; sector = 'All'; render(); return; }
        const sc = e.target.closest('[data-sec]'); if (sc) { sector = sc.dataset.sec; render(); return; }
        const r = e.target.closest('[data-sym]'); if (r) { closePicker(); select(r.dataset.sym); }
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = e.target.closest('[data-sym]'); if (r) { closePicker(); select(r.dataset.sym); } } });
      inp.addEventListener('input', () => { qy = inp.value; render(); });
      inp.value = qy; render(); inp.focus();
      setTimeout(() => document.addEventListener('click', outside), 0);
    }
    function outside(e) { if (pick && !e.composedPath().includes(pick) && !e.target.closest('[data-picker]')) closePicker(); }
    function closePicker() { if (!pick) return; pick.remove(); pick = null; document.removeEventListener('click', outside); $('[data-picker]').setAttribute('aria-expanded', 'false'); }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

    /* ---------- Chart ---------- */
    function renderChart() {
      const [n, mult] = TF[tf];
      const data = series(mkt.sym + tf, n, mkt.price, mkt.chg * mult, 1.2);
      const H = window.innerWidth < 768 ? 260 : 560, el = $('[data-chart]');
      if (chartType === 'line') N.lineChart(el, { data, height: H, label: mkt.sym + ' price' });
      else N.candleChart(el, { candles: N.toCandles(data, mkt.sym + tf), height: H, label: mkt.sym + ' candles' });
    }

    /* ---------- Book / trades ---------- */
    function renderBook() {
      const el = $('[data-book]'), r = N.rng(mkt.sym + 'book'), p = mkt.price, d = dec(mkt), tick = Math.pow(10, -d) * (d > 2 ? 5 : 1);
      if (btab === 'book') {
        let cum = 0;
        const asks = Array.from({ length: 11 }, (_, i) => ({ px: p + tick * (i + 1) * (1 + r() * 2), sz: r() * 4 + 0.2 }));
        const bids = Array.from({ length: 11 }, (_, i) => ({ px: p - tick * (i + 1) * (1 + r() * 2), sz: r() * 4 + 0.2 }));
        const askRows = asks.map(a => ({ ...a, cum: (cum += a.sz) })).reverse(); cum = 0;
        const bidRows = bids.map(b => ({ ...b, cum: (cum += b.sz) }));
        const mx = Math.max(askRows[0].cum, bidRows[bidRows.length - 1].cum);
        const row = (x, side) => `<div class="trow book-row book-cols" style="--depth:${(x.cum / mx * 100).toFixed(0)}%" data-book="${side}"><span class="${side === 'ask' ? 'down' : 'up'}">${fmt.num(x.px, d)}</span><span class="r">${fmt.num(x.sz, 3)}</span><span class="r n2">${fmt.num(x.cum, 3)}</span></div>`;
        el.innerHTML = `<div class="trow thead book-cols"><span>Price</span><span class="r">Size (${esc(mkt.base)})</span><span class="r">Total</span></div>
          ${askRows.map(a => row(a, 'ask')).join('')}
          <div class="trow book-cols book-mid"><span class="t-label ${mkt.chg >= 0 ? 'up' : 'down'}">${px(mkt)}</span><span></span><span class="r n2 t-caption">Spread ${fmt.num(tick * 2, d)}</span></div>
          ${bidRows.map(b => row(b, 'bid')).join('')}`;
      } else {
        el.innerHTML = `<div class="trow thead book-cols"><span>Price</span><span class="r">Size</span><span class="r">Time</span></div>` + Array.from({ length: 23 }, (_, i) => {
          const up = r() > 0.5, t = new Date(Date.now() - i * 37000 - r() * 20000);
          return `<div class="trow book-row book-cols"><span class="${up ? 'up' : 'down'}">${fmt.num(p + (r() - 0.5) * tick * 12, d)}</span><span class="r">${fmt.num(r() * 2 + 0.01, 3)}</span><span class="r n2">${t.toLocaleTimeString('en-US', { hour12: false })}</span></div>`;
        }).join('');
      }
    }

    /* ---------- Order form ---------- */
    const available = () => D.holdings[0].qty;
    function calc() {
      const s = session(mkt);
      const price = st.type !== 'market' && parseFloat(st.limit) ? parseFloat(st.limit) : mkt.price * (st.side === 'buy' ? 1.0005 : 0.9995);
      const sizeIn = parseFloat(st.size) || 0;
      const notional = st.unit === 'usd' ? sizeIn : sizeIn * price;
      const qty = notional / price;
      const lev = mkt.kind === 'perp' ? st.lev : 1;
      const margin = notional / lev;
      const venue = V[mkt.venue];
      const venueRate = mkt.kind === 'spot' && venue.spotTaker ? venue.spotTaker : st.type === 'limit' && venue.makerFee ? venue.makerFee : venue.takerFee;
      const venueFee = notional * venueRate / 100, novraFee = notional * D.novraFee / 100;
      const network = mkt.venue === 'ondo-gm' && notional ? 0.42 : 0;
      const mm = 0.005;
      const liq = mkt.kind === 'perp' && notional ? (st.side === 'buy' ? price * (1 - 1 / lev + mm) : price * (1 + 1 / lev - mm)) : null;
      const liqDist = liq ? Math.abs(price - liq) / price * 100 : null;
      return { price, notional, qty, lev, margin, venueRate, venueFee, novraFee, network, total: venueFee + novraFee + network, liq, liqDist, s };
    }

    function renderOrder() {
      const el = $('[data-panel=order]'), perp = mkt.kind === 'perp', s = session(mkt);
      const limitOnly = s && !s.open && !s.extended && !s.perpOpen;
      if (limitOnly && st.type === 'market') st.type = 'limit';
      const types = ['market', 'limit'].concat(mkt.venue !== 'ondo-gm' ? ['stop'] : []);
      el.innerHTML = `
        ${perp ? `<div class="tt-order-top">
          <button class="btn btn-secondary btn-sm" data-margin-mode>${st.margin === 'cross' ? 'Cross' : 'Isolated'}</button>
          <button class="btn btn-secondary btn-sm" data-lev-btn>${st.lev}x</button>
          <button class="btn btn-secondary btn-sm" data-unit-btn>${st.unit === 'usd' ? 'USD' : esc(mkt.base)}</button>
        </div>` : ''}
        <div class="pills mt-8">${types.map(t => `<button class="pill ${t === st.type ? 'active' : ''}" data-t="${t}" ${t === 'market' && limitOnly ? 'disabled title="Market closed: limit orders only"' : ''}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
        <div class="seg full mt-8"><button class="pill long ${st.side === 'buy' ? 'active' : ''}" data-s="buy">${perp ? 'Buy / Long' : 'Buy'}</button><button class="pill short ${st.side === 'sell' ? 'active' : ''}" data-s="sell">${perp ? 'Sell / Short' : 'Sell'}</button></div>
        <div class="line mt-12"><span>Available to trade</span><span>${N.auth.user() ? fmt.usd(available()) + ' USDC' : '–'}</span></div>
        ${st.type !== 'market' ? `<div class="tt-field mt-8"><span class="t-caption n2">${st.type === 'stop' ? 'Trigger price' : 'Price'}</span><input inputmode="decimal" data-limit value="${esc(st.limit)}" placeholder="${px(mkt)}" aria-label="Price"><button class="max-btn" data-mid>Mid</button></div>` : ''}
        <div class="tt-field mt-8"><span class="t-caption n2">Size</span><input inputmode="decimal" data-size value="${esc(st.size)}" placeholder="0.00" aria-label="Size"><button class="max-btn" data-unit>${st.unit === 'usd' ? 'USD' : esc(mkt.venue === 'ondo-gm' ? mkt.sym : mkt.base)}</button></div>
        <input type="range" class="slider" min="0" max="100" step="1" value="${st.pct}" data-pct aria-label="Percent of available">
        <div class="row between t-caption n3"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
        ${perp ? `<div class="row gap-16 wrap mt-8">
          <label class="auth-check"><input type="checkbox" data-reduce ${st.reduce ? 'checked' : ''}><span class="t-small">Reduce only</span></label>
          <label class="auth-check"><input type="checkbox" data-tpsl ${st.tpsl ? 'checked' : ''}><span class="t-small">Take profit / Stop loss</span></label>
        </div>
        ${st.tpsl ? `<div class="grid-2 mt-8" style="gap: var(--space-8)"><div class="tt-field"><span class="t-caption n2">TP price</span><input inputmode="decimal" data-tp value="${esc(st.tp)}" aria-label="Take profit price"></div><div class="tt-field"><span class="t-caption n2">SL price</span><input inputmode="decimal" data-sl value="${esc(st.sl)}" aria-label="Stop loss price"></div></div>` : ''}` : ''}
        <div data-warn></div>
        <button class="btn btn-lg btn-full mt-12" data-cta></button>
        <div class="details" data-details></div>`;
      const on = (sel, ev, fn) => { const x = el.querySelector(sel); if (x) x[ev] = fn; };
      el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.type = b.dataset.t; renderOrder(); });
      el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.side = b.dataset.s; renderOrder(); });
      on('[data-margin-mode]', 'onclick', () => { st.margin = st.margin === 'cross' ? 'isolated' : 'cross'; renderOrder(); });
      on('[data-lev-btn]', 'onclick', levModal);
      const unit = () => { st.unit = st.unit === 'usd' ? 'base' : 'usd'; st.size = ''; st.pct = 0; renderOrder(); };
      on('[data-unit-btn]', 'onclick', unit); on('[data-unit]', 'onclick', unit);
      const num = v => v.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
      on('[data-size]', 'oninput', e => { e.target.value = num(e.target.value); st.size = e.target.value; st.pct = 0; el.querySelector('[data-pct]').value = 0; updateOrder(); });
      on('[data-limit]', 'oninput', e => { e.target.value = num(e.target.value); st.limit = e.target.value; updateOrder(); });
      on('[data-mid]', 'onclick', () => { st.limit = String(+mkt.price.toFixed(dec(mkt))); renderOrder(); });
      on('[data-pct]', 'oninput', e => {
        st.pct = +e.target.value; const maxN = available() * (perp ? st.lev : 1) * 0.98;
        const usd = maxN * st.pct / 100; st.size = st.pct ? (st.unit === 'usd' ? usd.toFixed(2) : (usd / mkt.price).toFixed(4)) : '';
        el.querySelector('[data-size]').value = st.size; updateOrder();
      });
      on('[data-reduce]', 'onchange', e => { st.reduce = e.target.checked; });
      on('[data-tpsl]', 'onchange', e => { st.tpsl = e.target.checked; renderOrder(); });
      on('[data-tp]', 'oninput', e => { st.tp = num(e.target.value); e.target.value = st.tp; });
      on('[data-sl]', 'oninput', e => { st.sl = num(e.target.value); e.target.value = st.sl; });
      el.querySelector('[data-cta]').onclick = onCta;
      updateOrder();
    }

    function updateOrder() {
      const el = $('[data-panel=order]'), c = calc(), perp = mkt.kind === 'perp', dash = '–', has = c.notional > 0;
      const lines = [];
      if (perp) lines.push(['Liquidation price', has && c.liq ? `<span class="${c.liqDist < 5 ? 'down' : ''}">${px(mkt, c.liq)}</span>` : dash], ['Order value', has ? fmt.usd(c.notional) : dash], ['Margin required', has ? fmt.usd(c.margin) : dash]);
      else lines.push(['Order value', has ? fmt.usd(c.notional) : dash], [st.side === 'buy' ? 'You receive (est.)' : 'You sell', has ? `${fmt.num(st.side === 'buy' ? (c.notional - c.total) / c.price : c.qty, 4)} ${esc(mkt.venue === 'ondo-gm' ? mkt.sym : mkt.base)}` : dash]);
      if (st.type === 'market') lines.push(['Slippage', 'Est 0.01% / Max 8.00%']);
      lines.push([`${venueName(mkt)} fee (${c.venueRate.toFixed(3)}%)`, has ? fmt.usd(c.venueFee) : dash], [`Novra fee (${D.novraFee.toFixed(2)}%)`, has ? fmt.usd(c.novraFee) : dash], ['Network fee', mkt.venue === 'ondo-gm' ? (has ? fmt.usd(c.network) + ' gas' : dash) : '<span class="up">Free</span>'], ['Total fees', has ? `<span class="w-medium">${fmt.usd(c.total)}</span>` : dash]);
      el.querySelector('[data-details]').innerHTML = lines.map(([k, v]) => `<div class="line"><span>${k}</span><span>${v}</span></div>`).join('') +
        (mkt.venue === 'ondo-gm' ? `<div class="t-caption n2">${st.side === 'buy' ? 'Fee taken from tokens received.' : 'Fee taken from USDC proceeds.'}</div>` : '');
      const warn = [];
      if (perp && has && c.liqDist !== null && c.liqDist < 5) warn.push(`<div class="callout critical mt-12">${icon('alert', 18)}<span><b>High liquidation risk.</b> A ${c.liqDist.toFixed(1)}% move against you closes this position.</span></div>`);
      if (mkt.cls === 'stocks' && perp) warn.push(`<div class="t-caption n2 mt-8">Max position ${fmt.compact(D.maxPosition)} per market · leverage capped at ${mkt.maxLev}x for ${mkt.type === 'ETF' ? 'ETFs' : 'single stocks'}.</div>`);
      el.querySelector('[data-warn]').innerHTML = warn.join('');
      const cta = el.querySelector('[data-cta]'); cta.className = 'btn btn-lg btn-full mt-12'; cta.disabled = false;
      const need = perp ? c.margin + c.total : c.notional;
      if (!N.auth.user()) { cta.classList.add('btn-primary'); cta.textContent = 'Log in to trade'; }
      else if (!has) { cta.textContent = 'Enter a size'; cta.disabled = true; }
      else if (mkt.cls === 'stocks' && perp && c.notional > D.maxPosition) { cta.textContent = `Max position is ${fmt.compact(D.maxPosition)}`; cta.disabled = true; }
      else if (st.side === 'buy' && need > available()) { cta.textContent = 'Not enough USDC'; cta.disabled = true; }
      else if (st.type !== 'market' && !parseFloat(st.limit)) { cta.textContent = 'Enter a price'; cta.disabled = true; }
      else { cta.classList.add(st.side === 'buy' ? 'btn-primary' : 'btn-critical'); cta.textContent = `${st.side === 'buy' ? (perp ? 'Buy / Long' : 'Buy') : (perp ? 'Sell / Short' : 'Sell')} ${mkt.sym}`; }
    }

    function levModal() {
      const m = N.modal({ title: 'Adjust leverage', body: `<div class="col gap-12">
        <p class="t-small n2">Max leverage for ${esc(mkt.sym)} is ${mkt.maxLev}x${mkt.cls === 'stocks' ? ' (Novra class cap)' : ''}. Higher leverage moves your liquidation price closer.</p>
        <div class="row between"><span class="t-h2 tnum" data-v>${st.lev}x</span><span class="badge">${st.margin === 'cross' ? 'Cross' : 'Isolated'}</span></div>
        <input type="range" class="slider" min="1" max="${mkt.maxLev}" value="${st.lev}" data-r aria-label="Leverage">
        <div class="row between t-caption n3"><span>1x</span><span>${mkt.maxLev}x</span></div>
        <button class="btn btn-primary btn-lg btn-full" data-ok>Confirm</button></div>` });
      const r = m.body.querySelector('[data-r]'), v = m.body.querySelector('[data-v]');
      r.oninput = () => { v.textContent = r.value + 'x'; };
      m.body.querySelector('[data-ok]').onclick = () => { st.lev = +r.value; m.close(); N.toast('Leverage updated', `${mkt.sym} · ${st.lev}x ${st.margin}`); renderOrder(); };
    }

    /* ---------- Review → sign → status (PRD G3, G4, G5) ---------- */
    function onCta() {
      if (!N.auth.user()) { N.loginModal(() => { renderOrder(); renderAccount(); }); return; }
      const c = calc(), perp = mkt.kind === 'perp', side = st.side === 'buy' ? (perp ? 'long' : 'buy') : (perp ? 'short' : 'sell');
      const signer = mkt.venue === 'hyperliquid' ? 'your Novra trading key on Hyperliquid (no wallet pop-up)' : mkt.venue === 'ondo-perps' ? 'your Novra trading key on Ondo Perps' : 'your wallet on Ethereum';
      const at = st.type === 'market' ? 'market price' : `${st.type} ${px(mkt, c.price)}`;
      const sentence = perp
        ? `Open a <b>${c.lev}x ${side}</b> on <b>${esc(mkt.sym)}</b> worth <b>${fmt.usd(c.notional)}</b> (${fmt.num(c.qty, 4)} ${esc(mkt.base)}) at ${at}, using <b>${fmt.usd(c.margin)}</b> ${st.margin} margin. Liquidation at <b>${px(mkt, c.liq)}</b>.`
        : `${side === 'buy' ? 'Buy' : 'Sell'} about <b>${fmt.num(c.qty, 4)} ${esc(mkt.venue === 'ondo-gm' ? mkt.sym : mkt.base)}</b> for <b>${fmt.usd(c.notional)}</b> at ${at} on ${esc(venueName(mkt))}.`;
      const m = N.modal({ title: 'Review order', sheet: true, body: `<div class="col gap-16">
        <div class="row gap-12">${logo(logoSym(mkt), mkt.mark, 'lg')}<div class="grow"><div class="t-h4">${esc(mkt.sym)}</div><div class="t-small n2">${esc(mkt.name)} · ${esc(venueName(mkt))}</div></div>${sessionBadge(mkt)}</div>
        <div class="well pad col gap-8"><span class="t-caption n2">You're signing</span><span class="t-body">${sentence}</span><span class="t-caption n2">Signed by ${signer}.</span></div>
        <div class="details" style="padding: var(--space-0)">
          <div class="line"><span>${esc(venueName(mkt))} fee (${c.venueRate.toFixed(3)}%)</span><span>${fmt.usd(c.venueFee)}</span></div>
          <div class="line"><span>Novra fee (${D.novraFee.toFixed(2)}%)</span><span>${fmt.usd(c.novraFee)}</span></div>
          <div class="line"><span>Network fee</span><span>${c.network ? fmt.usd(c.network) : 'Free'}</span></div>
          <div class="line"><span>Total fees</span><span class="w-medium">${fmt.usd(c.total)}</span></div>
          ${st.tpsl && (st.tp || st.sl) ? `<div class="line"><span>TP / SL</span><span>${st.tp || '–'} / ${st.sl || '–'}</span></div>` : ''}
        </div>
        ${perp && c.liqDist < 5 ? `<div class="callout critical">${icon('alert', 18)}<span><b>Liquidation is ${c.liqDist.toFixed(1)}% away.</b> Small moves can close this position.</span></div>` : ''}
        ${c.s && !c.s.open ? `<div class="callout warning">${icon('clock', 18)}<span>${esc(c.s.note)}</span></div>` : ''}
        <button class="btn btn-lg btn-full ${st.side === 'buy' ? 'btn-primary' : 'btn-critical'}" data-ok>Confirm ${side}</button></div>` });
      m.body.querySelector('[data-ok]').onclick = () => { m.close(); runStatus(c, side); };
    }
    function runStatus(c, side, instant) {
      const steps = mkt.venue === 'ondo-gm' ? ['Approve USDC', 'Swap on Ondo Global Markets', 'Confirm on Ethereum'] : ['Sign with trading key', `Submit to ${venueName(mkt)}`, st.type === 'market' ? 'Filled' : 'Order resting'];
      const type = st.type;
      const m = N.modal({ title: 'Order status', body: `<div class="col gap-12"><ol class="tt-steps" data-steps>${steps.map(s => `<li><span class="tt-step-dot"></span><span class="t-body grow">${s}</span><span class="t-caption n2" data-st></span></li>`).join('')}</ol>
        <a class="t-small row gap-4 hide" data-explorer href="#" target="_blank" rel="noopener">View on explorer ${icon('arrowUpRight', 14)}</a>
        <button class="btn btn-secondary btn-lg btn-full" data-close disabled>Working…</button></div>` });
      const lis = m.body.querySelectorAll('[data-steps] li');
      let i = 0;
      (function step() {
        lis.forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'active' : ''; li.querySelector('[data-st]').textContent = k < i ? 'Done' : k === i ? 'In progress' : ''; });
        if (i < steps.length) { i++; if (instant) step(); else setTimeout(step, 650); return; }
        m.body.querySelector('[data-explorer]').classList.remove('hide');
        const btn = m.body.querySelector('[data-close]'); btn.disabled = false; btn.textContent = 'Done';
        const rec = { sym: mkt.sym, side, type, px: c.price, qty: c.qty, notional: c.notional, fee: c.total, time: new Date() };
        if (type === 'market') {
          fills.unshift(rec);
          if (mkt.kind === 'perp') positions.unshift({ sym: mkt.sym, side: side === 'long' ? 'Long' : 'Short', size: c.qty, entry: c.price, lev: c.lev, mark: mkt.mark });
        } else openOrders.unshift(rec);
        N.toast(type === 'market' ? 'Order filled' : 'Order placed', `${side} ${fmt.num(c.qty, 4)} ${mkt.sym} · fees ${fmt.usd(c.total)}`);
        st.size = ''; st.pct = 0; renderOrder(); atab = type === 'market' ? (mkt.kind === 'perp' ? 'positions' : 'fills') : 'open'; renderAccount();
      })();
    }

    /* ---------- Account (bottom) ---------- */
    const findM = sym => all.find(m => m.sym === sym) || all.find(m => m.base === sym.split('-')[0] && m.cls === 'crypto' && m.kind === 'perp');
    function renderAccount() {
      const tabs = [['balances', 'Balances'], ['positions', `Positions (${positions.length})`], ['open', `Open orders (${openOrders.length})`], ['fills', 'Trade history'], ['funding', 'Funding history']];
      $('[data-atabs]').innerHTML = tabs.map(([k, l]) => `<button class="pill ${k === atab ? 'active' : ''}" data-at="${k}">${l}</button>`).join('');
      main.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { atab = b.dataset.at; renderAccount(); });
      const el = $('[data-acct]');
      if (!N.auth.user()) { el.innerHTML = `<div class="empty"><div class="t-body n2">Log in to see your balances, positions and orders.</div><button class="btn btn-primary mt-16" data-li>Log in</button></div>`; el.querySelector('[data-li]').onclick = () => N.loginModal(); renderEquity(); return; }
      const wrap = (cols, head, rows, empty) => `<div class="table-scroll"><div class="tt-acct-inner"><div class="trow thead ${cols}">${head}</div>${rows || `<div class="empty t-small">${empty}</div>`}</div></div>`;
      if (atab === 'balances') {
        el.innerHTML = wrap('tt-bal-cols', '<span>Coin</span><span class="r">Total balance</span><span class="r">Available</span><span class="r">USD value</span><span class="r">Venue</span>',
          D.holdings.map(h => `<div class="trow tt-bal-cols"><span class="cell-name">${logo(h.sym, h.mark, 'sm')}${esc(h.kind === 'Stock' || h.kind === 'ETF' ? h.sym + 'on' : h.sym)}</span><span class="r">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span><span class="r">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span><span class="r">${fmt.usd(h.qty * h.price)}</span><span class="r n2">${h.kind === 'Stock' || h.kind === 'ETF' ? 'Ondo Global Markets' : h.kind === 'Cash' ? 'Novra wallet' : 'Hyperliquid'}</span></div>`).join(''), '');
      } else if (atab === 'positions') {
        el.innerHTML = wrap('tt-pos-cols', '<span>Market</span><span class="r">Size</span><span class="r">Value</span><span class="r">Entry</span><span class="r">Mark</span><span class="r">PnL (ROE)</span><span class="r">Liq. price</span><span class="r">Close</span>',
          positions.map((p, i) => {
            const m = findM(p.sym), dir = p.side === 'Long' ? 1 : -1, pnl = (m.price - p.entry) * p.size * dir, roe = pnl / (p.size * p.entry / p.lev) * 100, liq = p.entry * (1 - dir / p.lev + dir * 0.005);
            return `<div class="trow tt-pos-cols"><span class="cell-name">${logo(logoSym(m), m.mark, 'sm')}<span>${esc(m.sym)}</span><span class="badge ${p.side === 'Long' ? 'success' : 'critical'}">${p.side} ${p.lev}x</span></span><span class="r">${fmt.num(p.size, 4)}</span><span class="r">${fmt.usd(p.size * m.price)}</span><span class="r">${px(m, p.entry)}</span><span class="r">${px(m)}</span><span class="r ${pnl >= 0 ? 'up' : 'down'}">${pnl >= 0 ? '+' : '-'}${fmt.usd(Math.abs(pnl))} (${fmt.signedPct(roe)})</span><span class="r">${px(m, liq)}</span><span class="r"><button class="btn btn-ghost btn-sm" data-close-pos="${i}">Market</button></span></div>`;
          }).join(''), 'No open positions.');
        el.querySelectorAll('[data-close-pos]').forEach(b => b.onclick = () => { const p = positions.splice(+b.dataset.closePos, 1)[0]; N.toast('Position closed', `${p.side} ${p.sym}`); renderAccount(); });
      } else if (atab === 'open') {
        el.innerHTML = wrap('tt-ord-cols', '<span>Market</span><span>Type</span><span>Side</span><span class="r">Price</span><span class="r">Size</span><span class="r">Value</span><span class="r">Cancel</span>',
          openOrders.map((o, i) => { const m = findM(o.sym); return `<div class="trow tt-ord-cols"><span>${esc(o.sym)}</span><span>${o.type}</span><span class="${/buy|long/.test(o.side) ? 'up' : 'down'}">${o.side}</span><span class="r">${px(m, o.px)}</span><span class="r">${fmt.num(o.qty, 4)}</span><span class="r">${fmt.usd(o.notional)}</span><span class="r"><button class="btn btn-ghost btn-sm" data-cancel="${i}">Cancel</button></span></div>`; }).join(''), 'No open orders.');
        el.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { const o = openOrders.splice(+b.dataset.cancel, 1)[0]; N.toast('Order cancelled', `${o.side} ${o.sym}`); renderAccount(); });
      } else if (atab === 'fills') {
        el.innerHTML = wrap('tt-ord-cols', '<span>Time</span><span>Market</span><span>Side</span><span class="r">Price</span><span class="r">Size</span><span class="r">Value</span><span class="r">Fee</span>',
          fills.map(f => { const m = findM(f.sym); return `<div class="trow tt-ord-cols"><span class="n2">${f.time.toLocaleTimeString('en-US', { hour12: false })}</span><span>${esc(f.sym)}</span><span class="${/buy|long/.test(f.side) ? 'up' : 'down'}">${f.side}</span><span class="r">${px(m, f.px)}</span><span class="r">${fmt.num(f.qty, 4)}</span><span class="r">${fmt.usd(f.notional)}</span><span class="r">${fmt.usd(f.fee)}</span></div>`; }).join(''), 'No trades yet this session.');
      } else {
        const r = N.rng('funding');
        el.innerHTML = wrap('tt-ord-cols', '<span>Time</span><span>Market</span><span>Side</span><span class="r">Size</span><span class="r">Rate</span><span class="r">Payment</span><span></span>',
          positions.length ? Array.from({ length: 6 }, (_, i) => { const p = positions[i % positions.length]; const rate = r() * 0.002 + 0.0005; const pay = -(r() * 2 + 0.2) * (p.side === 'Long' ? 1 : -1); return `<div class="trow tt-ord-cols"><span class="n2">${String((23 - i + 24) % 24).padStart(2, '0')}:00</span><span>${esc(p.sym)}</span><span>${p.side}</span><span class="r">${fmt.num(p.size, 4)}</span><span class="r">${rate.toFixed(4)}%</span><span class="r ${pay >= 0 ? 'up' : 'down'}">${pay >= 0 ? '+' : '-'}${fmt.usd(Math.abs(pay))}</span><span></span></div>`; }).join('') : '', 'No funding payments yet.');
      }
      renderEquity();
    }
    function renderEquity() {
      const el = $('[data-equity]'), u = N.auth.user();
      const upnl = positions.reduce((a, p) => { const m = findM(p.sym); return a + (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); }, 0);
      const used = positions.reduce((a, p) => a + p.size * p.entry / p.lev, 0);
      const perpEq = available() + used + upnl;
      el.innerHTML = `<div class="row between"><span class="t-h6">Account equity</span><span class="badge">${esc(venueName(mkt))}</span></div>
        ${u ? `<div class="grid-2 mt-12" style="gap: var(--space-8)"><button class="btn btn-primary" data-dep>Deposit</button><button class="btn btn-secondary" data-wd>Withdraw</button></div>
        <div class="details" style="padding: var(--space-12) var(--space-0) var(--space-0)">
          <div class="line"><span>Spot</span><span>${fmt.usd(D.holdings.slice(1).reduce((a, h) => a + h.qty * h.price, 0))}</span></div>
          <div class="line"><span>Perps</span><span>${fmt.usd(perpEq)}</span></div>
          <div class="line"><span>Unrealized PnL</span><span class="${upnl >= 0 ? 'up' : 'down'}">${upnl >= 0 ? '+' : '-'}${fmt.usd(Math.abs(upnl))}</span></div>
          <div class="line"><span>Cross margin ratio</span><span>${(used * 0.05 / perpEq * 100).toFixed(2)}%</span></div>
          <div class="line"><span>Maintenance margin</span><span>${fmt.usd(used * 0.05)}</span></div>
          <div class="line"><span>Cross account leverage</span><span>${(used * 5 / perpEq).toFixed(2)}x</span></div>
        </div>` : `<p class="t-small n2 mt-12">Log in to see equity, margin and PnL.</p>`}`;
      const dep = el.querySelector('[data-dep]'); if (dep) dep.onclick = () => transferModal('Deposit');
      const wd = el.querySelector('[data-wd]'); if (wd) wd.onclick = () => transferModal('Withdraw');
    }
    function transferModal(kind) {
      const from = mkt.venue === 'hyperliquid' ? 'Arbitrum' : mkt.venue === 'ondo-perps' ? 'Ethereum or Arbitrum' : 'Ethereum';
      const m = N.modal({ title: `${kind} USDC`, body: `<div class="col gap-12">
        <p class="t-small n2">${kind === 'Deposit' ? `Deposit USDC to ${esc(venueName(mkt))} from ${from}. If your USDC is on another chain, Novra routes a bridge first.` : `Withdraw USDC from ${esc(venueName(mkt))} to your wallet. Signed by your main wallet.`}</p>
        <div class="panel"><div class="panel-label">Amount</div><div class="amount-row"><input class="amount" inputmode="decimal" placeholder="0" data-a aria-label="Amount"><span class="token-pill">${logo('USDC', 4, 'sm')}USDC</span></div></div>
        <div class="details" style="padding: var(--space-0)"><div class="line"><span>${kind === 'Deposit' ? 'From' : 'Withdrawal fee'}</span><span>${kind === 'Deposit' ? from : '$1.00'}</span></div><div class="line"><span>Novra fee</span><span>Free</span></div></div>
        <button class="btn btn-primary btn-lg btn-full" data-ok>${kind}</button></div>` });
      m.body.querySelector('[data-ok]').onclick = () => { const a = parseFloat(m.body.querySelector('[data-a]').value) || 0; if (!a) return; m.close(); N.toast(`${kind} submitted`, `${fmt.usd(a)} USDC · ${venueName(mkt)}`); };
    }

    /* ---------- Wiring ---------- */
    function select(sym) {
      mkt = all.find(m => m.sym === sym) || mkt;
      st.size = ''; st.pct = 0; st.limit = ''; st.lev = Math.min(st.lev, mkt.maxLev || 1);
      const s = session(mkt); st.type = s && !s.open && !s.extended && !s.perpOpen ? 'limit' : 'market';
      history.replaceState(null, '', '?m=' + encodeURIComponent(sym));
      renderAll();
    }
    function renderAll() { renderClassBar(); renderHeader(); renderBanner(); renderChart(); renderBook(); renderOrder(); renderAccount(); }

    main.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => {
      if (b.dataset.cls === mkt.cls) return;
      select((all.find(m => m.cls === b.dataset.cls && m.kind === 'perp') || all.find(m => m.cls === b.dataset.cls)).sym);
    });
    $('[data-picker]').onclick = openPicker;
    main.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { tf = b.dataset.tf; main.querySelectorAll('[data-tf]').forEach(x => x.classList.toggle('active', x === b)); renderChart(); });
    main.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { chartType = b.dataset.ct; main.querySelectorAll('[data-ct]').forEach(x => x.classList.toggle('active', x === b)); renderChart(); });
    main.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { btab = b.dataset.bt; main.querySelectorAll('[data-bt]').forEach(x => x.classList.toggle('active', x === b)); renderBook(); });
    main.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { mtab = b.dataset.mt; main.querySelectorAll('[data-mt]').forEach(x => x.classList.toggle('active', x === b)); $('.tt-grid').dataset.mtab = mtab; if (mtab === 'chart') renderChart(); });
    document.addEventListener('novra:auth', () => { renderOrder(); renderAccount(); });
    renderAll();

    /* ---------- Screen links: open any step of the flow straight from the URL ----------
       side=sell  type=limit|stop  size=2500  lev=20  limit=96500  tpsl=1&tp=..&sl=..
       view=picker|leverage|review|status|login|deposit|withdraw|positions|open|fills|funding|balances|closed
       sector=Layer%202  sub=spot|fav  q=search  panel=chart|book|order (phone tabs)
       session=open|closed|weekend (fixed market hours)  as=demo|guest (logged in or out) */
    (function applyLink() {
      const p = new URLSearchParams(location.search);
      if (![...p.keys()].some(k => k !== 'm')) return;
      if (p.get('side') === 'sell') st.side = 'sell';
      if (['limit', 'stop', 'market'].includes(p.get('type'))) st.type = p.get('type');
      if (p.get('lev')) st.lev = Math.max(1, Math.min(mkt.maxLev || 1, +p.get('lev')));
      if (p.get('limit')) st.limit = p.get('limit');
      if (p.get('size')) st.size = p.get('size');
      if (p.get('tpsl') === '1') { st.tpsl = true; st.tp = p.get('tp') || ''; st.sl = p.get('sl') || ''; }
      if (p.get('margin') === 'isolated') st.margin = 'isolated';
      const view = p.get('view') || '';
      const seed = () => { const c = calc(); return { sym: mkt.sym, side: st.side === 'buy' ? (mkt.kind === 'perp' ? 'long' : 'buy') : (mkt.kind === 'perp' ? 'short' : 'sell'), type: st.type === 'market' ? 'limit' : st.type, px: parseFloat(st.limit) || mkt.price * 0.99, qty: c.qty || 0.0256, notional: c.notional || 2500, fee: c.total || 1.63, time: new Date() }; };
      if (view === 'open') { openOrders.unshift(seed()); atab = 'open'; }
      if (view === 'fills') { const f = seed(); f.type = 'market'; f.px = mkt.price; fills.unshift(f); atab = 'fills'; }
      if (['positions', 'funding', 'balances'].includes(view)) atab = view;
      if (view === 'closed') { const c = positions.shift(); atab = 'positions'; N.toast('Position closed', `${c.side} ${c.sym} at market`); }
      renderOrder(); renderAccount();
      const panel = p.get('panel');
      if (panel) { mtab = panel; main.querySelectorAll('[data-mt]').forEach(x => x.classList.toggle('active', x.dataset.mt === mtab)); $('.tt-grid').dataset.mtab = mtab; if (panel === 'chart') renderChart(); }
      if (['positions', 'open', 'fills', 'funding', 'balances', 'closed'].includes(view)) setTimeout(() => $('.tt-account').scrollIntoView({ block: 'center' }), 50);
      if (view === 'picker') openPicker({ cls: mkt.cls, sub: p.get('sub') || undefined, sector: p.get('sector') || undefined, q: p.get('q') || '' });
      if (view === 'leverage') levModal();
      if (view === 'login') N.loginModal(() => { renderOrder(); renderAccount(); });
      if (view === 'deposit') transferModal('Deposit');
      if (view === 'withdraw') transferModal('Withdraw');
      if (view === 'review' && N.auth.user()) onCta();
      if (view === 'status' && N.auth.user()) { const c = calc(); runStatus(c, st.side === 'buy' ? (mkt.kind === 'perp' ? 'long' : 'buy') : (mkt.kind === 'perp' ? 'short' : 'sell'), true); }
    })();
  });
})();
