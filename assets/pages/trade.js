(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, series } = N;

  const all = [
    ...D.markets.map(m => ({ ...m, kind: 'perp' })),
    ...D.stocks.map(s => ({ ...s, base: s.sym, kind: 'spot' })),
  ];
  const RANGES = { '1H': [60, 0.25], '1D': [96, 1], '1W': [84, 2.4], '1M': [90, 5], '1Y': [120, 18] };

  // US market session from New York time
  function marketSession() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const mins = (+p.hour % 24) * 60 + +p.minute, wk = !['Sat', 'Sun'].includes(p.weekday);
    if (wk && mins >= 570 && mins < 960) return { open: true, label: 'Market open', note: 'Orders fill now at the market price.' };
    if (wk && mins >= 240 && mins < 570) return { open: false, label: 'Pre-market', note: 'Orders queue and fill when the market opens at 9:30 ET.' };
    return { open: false, label: 'Market closed', note: 'Orders queue and fill at the next open, 9:30 ET.' };
  }

  N.mount('trade', main => {
    document.body.classList.add('trade-page-pad');
    const qs = new URLSearchParams(location.search);
    let mkt = all.find(m => m.sym === qs.get('m')) || all[0];
    let range = '1D', chartType = 'line';
    const st = { side: 'long', type: 'market', margin: '', lev: 5, limit: '' };

    main.innerHTML = `<div class="page">
      <div class="ticker-row" data-tickers></div>
      <div class="market-head mt-16">
        <button class="trade-picker" data-picker aria-haspopup="dialog"></button>
        <div class="row gap-8" style="align-items: baseline"><span class="t-h2 tnum" data-price></span><span data-delta></span></div>
        <div class="market-stats" data-stats></div>
      </div>
      <div class="trade-grid mt-16">
        <section class="card pad chart-card">
          <div class="row between wrap gap-8">
            <div class="pills" data-ranges>${Object.keys(RANGES).map(r => `<button class="pill ${r === range ? 'active' : ''}" data-r="${r}">${r}</button>`).join('')}</div>
            <div class="seg"><button class="pill active" data-ct="line" aria-label="Line chart">${icon('line', 16)}</button><button class="pill" data-ct="candles" aria-label="Candlestick chart">${icon('candles', 16)}</button></div>
          </div>
          <div class="mt-16" data-chart></div>
        </section>
        <section class="card book-card" style="overflow:hidden">
          <div class="pills" style="padding: var(--space-12)" data-btabs><button class="pill active" data-bt="book">Order book</button><button class="pill" data-bt="trades">Trades</button></div>
          <div data-bottom></div>
        </section>
        <aside data-side></aside>
      </div>
      <section class="card pad-lg mt-16">
        <h2 class="t-h5">Your positions</h2>
        <div class="mt-12" data-positions></div>
      </section>
    </div>
    <div class="trade-mobile-bar"><button class="btn btn-primary btn-lg btn-full" data-jump>Trade</button></div>`;

    const $ = s => main.querySelector(s);
    let hoverIdx = null, data = [];

    function renderHeader() {
      $('[data-tickers]').innerHTML = all.slice(0, 9).map(m => `<a class="chip ${m.sym === mkt.sym ? 'active' : ''}" href="?m=${encodeURIComponent(m.sym)}" data-tick="${esc(m.sym)}">${esc(m.base)} <span class="${m.sym === mkt.sym ? '' : m.chg >= 0 ? 'up' : 'down'}">${N.fmt.signedPct(m.chg)}</span></a>`).join('');
      $('[data-picker]').innerHTML = `${logo(mkt.base, mkt.mark, 'md')}<span class="col" style="align-items:flex-start"><span class="t-h5">${esc(mkt.sym)}</span><span class="t-small n2">${mkt.kind === 'perp' ? 'Perpetual' : esc(mkt.type)} · ${esc(mkt.name)}</span></span><span class="n2">${icon('chevronDown', 20)}</span>`;
      document.title = `${mkt.sym} ${fmt.usd(mkt.price)} · Novra`;
    }
    function showPrice(i) {
      const p = i === null ? mkt.price : data[i];
      const chg = ((p - data[0]) / data[0]) * 100;
      $('[data-price]').textContent = fmt.usd(p);
      $('[data-price]').className = 't-h2 tnum ' + (chg >= 0 ? 'up' : 'down');
      $('[data-delta]').innerHTML = `<span class="badge ${chg >= 0 ? 'success' : 'critical'}">${N.fmt.signedPct(chg)}</span>`;
    }
    function renderChart() {
      const [n, mult] = RANGES[range];
      data = series(mkt.sym + range, n, mkt.price, mkt.chg * mult, 1.2);
      const el = $('[data-chart]');
      const H = window.innerWidth < 768 ? 240 : 420;
      if (chartType === 'line') N.lineChart(el, { data, height: H, label: mkt.sym + ' price', onHover: i => showPrice(i) });
      else { const cs = N.toCandles(data, mkt.sym + range); N.candleChart(el, { candles: cs, height: H, label: mkt.sym + ' candles', onHover: i => showPrice(i === null ? null : i + 1) }); }
      showPrice(null);
    }
    function renderStats() {
      const s = mkt.kind === 'perp'
        ? [['24h volume', fmt.compact(mkt.vol)], ['Open interest', fmt.compact(mkt.oi)], ['Funding / 8h', `<span class="${mkt.funding >= 0 ? 'up' : 'down'}">${(mkt.funding >= 0 ? '+' : '') + mkt.funding.toFixed(4)}%</span>`], ['Max leverage', mkt.maxLev + 'x']]
        : [['Market cap', fmt.compact(mkt.cap)], ['24h volume', fmt.compact(mkt.vol)], ['Sector', esc(mkt.sector)], ['Session', `<span class="${marketSession().open ? 'up' : 'n2'}">${marketSession().label}</span>`]];
      const r = N.rng(mkt.sym + 'hl'), hi = mkt.price * (1 + 0.01 + r() * 0.02), lo = mkt.price * (1 - 0.01 - r() * 0.02);
      $('[data-stats]').innerHTML = [['24h high', fmt.usd(hi)], ['24h low', fmt.usd(lo)], ...s].map(([k, v]) => `<div class="market-stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
    }

    let btab = 'book';
    function renderBottom() {
      const el = $('[data-bottom]'), r = N.rng(mkt.sym + 'book'), p = mkt.price, tick = p > 1000 ? 0.5 : p > 10 ? 0.01 : 0.0001, dec = p > 10 ? 2 : 4;
      if (btab === 'book') {
        const asks = Array.from({ length: 10 }, (_, i) => ({ px: p + tick * (i + 1) * (1 + r() * 3), sz: r() * 4 + 0.2 })).reverse();
        const bids = Array.from({ length: 10 }, (_, i) => ({ px: p - tick * (i + 1) * (1 + r() * 3), sz: r() * 4 + 0.2 }));
        const mx = Math.max(...asks.concat(bids).map(x => x.sz));
        const tick2 = tick; const row = (x, side) => `<div class="trow book-row book-cols" style="--depth:${(x.sz / mx * 100).toFixed(0)}%" data-book="${side}"><span class="${side === 'ask' ? 'down' : 'up'}">${fmt.num(x.px, dec)}</span><span class="r">${fmt.num(x.sz, 3)}</span><span class="r n2">${fmt.compact(x.sz * x.px).replace('$', '')}</span></div>`;
        el.innerHTML = `<div class="table"><div class="trow thead book-cols"><span>Price (USD)</span><span class="r">Size</span><span class="r">Total</span></div>
          ${asks.map(a => row(a, 'ask')).join('')}
          <div class="trow book-cols book-mid"><span class="t-label">${fmt.num(p, dec)}</span><span></span><span class="r n2 t-caption">Spread ${fmt.num(tick2 * 2, dec)}</span></div>
          ${bids.map(b => row(b, 'bid')).join('')}</div>`;
      } else if (btab === 'trades') {
        el.innerHTML = `<div class="table"><div class="trow thead book-cols"><span>Price (USD)</span><span class="r">Size</span><span class="r">Time</span></div>${Array.from({ length: 20 }, (_, i) => {
          const up = r() > 0.5; const d = new Date(Date.now() - i * 37000 - r() * 20000);
          return `<div class="trow book-row book-cols"><span class="${up ? 'up' : 'down'}">${fmt.num(p + (r() - 0.5) * tick * 10, dec)}</span><span class="r">${fmt.num(r() * 2 + 0.01, 3)}</span><span class="r n2">${d.toLocaleTimeString('en-US', { hour12: false })}</span></div>`;
        }).join('')}</div>`;
      }
      renderPositions();
    }
    function renderPositions() {
      const el = $('[data-positions]');
      {
        if (!N.auth.user()) { el.innerHTML = `<div class="empty"><div class="t-body n2">Log in to see your positions.</div><button class="btn btn-primary mt-16" data-login-inline>Log in</button></div>`; el.querySelector('[data-login-inline]').onclick = () => N.loginModal(); return; }
        const pos = D.positions;
        el.innerHTML = pos.length ? `<div class="table table-scroll"><div style="min-width: var(--width-table)"><div class="trow thead pos-cols"><span>Market</span><span class="r">Size</span><span class="r">Entry</span><span class="r">Mark</span><span class="r">PnL</span></div>${pos.map(ps => {
          const m = all.find(x => x.sym === ps.sym) || mkt, pnl = (m.price - ps.entry) * ps.size * (ps.side === 'Long' ? 1 : -1);
          return `<a class="trow pos-cols" href="?m=${encodeURIComponent(ps.sym)}"><span class="cell-name">${logo(m.base, ps.mark, 'sm')}<span>${esc(ps.sym)}</span><span class="badge ${ps.side === 'Long' ? 'success' : 'critical'}">${ps.side} ${ps.lev}x</span></span><span class="r">${fmt.num(ps.size, 3)}</span><span class="r">${fmt.usd(ps.entry)}</span><span class="r">${fmt.usd(m.price)}</span><span class="r ${pnl >= 0 ? 'up' : 'down'}">${pnl >= 0 ? '+' : ''}${fmt.usd(pnl)}</span></a>`;
        }).join('')}</div></div>` : `<div class="empty t-body">No open positions yet.</div>`;
      }
    }

    /* ---------- Order panel ---------- */
    function calc() {
      const margin = parseFloat(st.margin) || 0;
      if (mkt.kind === 'spot') {
        const fee = margin ? Math.max(0.01, margin * 0.001) : 0;
        return { margin, fee, qty: margin ? (margin - fee) / mkt.price : 0 };
      }
      const entry = st.type === 'limit' && parseFloat(st.limit) ? parseFloat(st.limit) : mkt.price;
      const notional = margin * st.lev, size = notional / entry;
      const tradeFee = notional * 0.0005, mm = 0.005;
      const liq = st.side === 'long' ? entry * (1 - 1 / st.lev + mm) : entry * (1 + 1 / st.lev - mm);
      const liqDist = Math.abs(entry - liq) / entry * 100;
      return { margin, notional, size, entry, tradeFee, liq, liqDist, fundingHr: notional * mkt.funding / 100 / 8 };
    }

    function renderSide() {
      const side = $('[data-side]');
      const spot = mkt.kind === 'spot', sess = spot ? marketSession() : null;
      side.innerHTML = `<div class="card pad" id="order">
        <div class="seg full">${spot
          ? `<button class="pill long ${st.side === 'long' ? 'active' : ''}" data-s="long">Buy</button><button class="pill short ${st.side === 'short' ? 'active' : ''}" data-s="short">Sell</button>`
          : `<button class="pill long ${st.side === 'long' ? 'active' : ''}" data-s="long">Long</button><button class="pill short ${st.side === 'short' ? 'active' : ''}" data-s="short">Short</button>`}</div>
        ${spot ? `<div class="row gap-8 mt-12"><span class="badge ${sess.open ? 'success' : 'warning'}"><span class="dot"></span>${sess.label}</span><span class="t-caption n2">${sess.note}</span></div>`
               : `<div class="pills mt-12"><button class="pill ${st.type === 'market' ? 'active' : ''}" data-t="market">Market</button><button class="pill ${st.type === 'limit' ? 'active' : ''}" data-t="limit">Limit</button></div>`}
        <div class="swap-card mt-12">
          <div class="panel">
            <div class="panel-label">${spot ? (st.side === 'long' ? 'You pay' : 'You sell') : 'Margin'}</div>
            <div class="amount-row"><input class="amount" data-margin inputmode="decimal" placeholder="0" value="${esc(st.margin)}" aria-label="Amount"><span class="token-pill">${logo('USDC', 4, 'sm')}USDC</span></div>
            <div class="panel-foot"><span>${N.auth.user() ? 'Balance ' + fmt.usd(D.holdings[0].qty) : 'Log in to see balance'}</span>${N.auth.user() ? '<button class="max-btn" data-max>Max</button>' : ''}</div>
          </div>
          ${!spot && st.type === 'limit' ? `<div class="panel"><div class="panel-label">Limit price</div><div class="amount-row"><input class="amount" data-limit inputmode="decimal" placeholder="${fmt.num(mkt.price, mkt.price > 10 ? 2 : 4)}" value="${esc(st.limit)}" aria-label="Limit price"><span class="t-label n2">USD</span></div></div>` : ''}
        </div>
        ${spot ? '' : `<div class="mt-16"><div class="row between"><span class="t-small n2">Leverage</span><span class="badge accent tnum" data-levv>${st.lev}x</span></div>
          <input type="range" class="slider" min="1" max="${mkt.maxLev}" value="${st.lev}" data-lev aria-label="Leverage">
          <div class="row between t-caption n3"><span>1x</span><span>${Math.round(mkt.maxLev / 2)}x</span><span>${mkt.maxLev}x</span></div></div>`}
        <div class="details" data-details></div>
        <div data-warn></div>
        <button class="btn btn-lg btn-full mt-12" data-cta></button>
      </div>`;
      side.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { st.side = b.dataset.s; renderSide(); });
      side.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.type = b.dataset.t; renderSide(); });
      const mi = side.querySelector('[data-margin]');
      mi.oninput = () => { mi.value = mi.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); st.margin = mi.value; updateSide(); };
      const li = side.querySelector('[data-limit]');
      if (li) li.oninput = () => { li.value = li.value.replace(/[^0-9.]/g, ''); st.limit = li.value; updateSide(); };
      const lv = side.querySelector('[data-lev]');
      if (lv) lv.oninput = () => { st.lev = +lv.value; side.querySelector('[data-levv]').textContent = st.lev + 'x'; updateSide(); };
      const mx = side.querySelector('[data-max]');
      if (mx) mx.onclick = () => { st.margin = mi.value = String(Math.floor(D.holdings[0].qty)); updateSide(); };
      side.querySelector('[data-cta]').onclick = onCta;
      updateSide();
    }

    function updateSide() {
      const side = $('[data-side]'), c = calc(), spot = mkt.kind === 'spot', dash = '–';
      const det = side.querySelector('[data-details]');
      if (spot) {
        det.innerHTML = `<div class="line"><span>Price</span><span>${fmt.usd(mkt.price)}</span></div>
          <div class="line"><span>Est. shares</span><span>${c.qty ? fmt.num(c.qty, 4) : dash}</span></div>
          <div class="line"><span>Novra fee (0.10%)</span><span>${c.fee ? fmt.usd(c.fee) : dash}</span></div>
          <div class="line"><span>Settlement</span><span>T+1</span></div>`;
      } else {
        det.innerHTML = `<div class="line"><span>Position size</span><span>${c.margin ? fmt.num(c.size, 4) + ' ' + esc(mkt.base) + ' (' + fmt.usd(c.notional) + ')' : dash}</span></div>
          <div class="line"><span>Entry price</span><span>${fmt.usd(c.entry)}</span></div>
          <div class="line"><span>Liquidation price</span><span class="${c.margin && c.liqDist < 5 ? 'down' : ''}">${c.margin ? fmt.usd(c.liq) : dash}</span></div>
          <div class="line"><span>Trading fee (0.05%)</span><span>${c.margin ? fmt.usd(c.tradeFee) : dash}</span></div>
          <div class="line"><span>Network fee</span><span class="up">Free</span></div>
          <div class="line"><span>Funding (per hour)</span><span>${c.margin ? (st.side === 'long' ? '-' : '+') + fmt.usd(Math.abs(c.fundingHr), 4) : dash}</span></div>`;
      }
      const warn = side.querySelector('[data-warn]');
      warn.innerHTML = !spot && c.margin && c.liqDist < 5
        ? `<div class="callout critical mt-8">${icon('alert', 20)}<span><b>High liquidation risk.</b> A ${c.liqDist.toFixed(1)}% move against you closes this position. Lower your leverage to add room.</span></div>` : '';
      const cta = side.querySelector('[data-cta]');
      cta.className = 'btn btn-lg btn-full mt-12'; cta.disabled = false;
      const bal = D.holdings[0].qty;
      if (!N.auth.user()) { cta.classList.add('btn-soft'); cta.textContent = 'Log in to trade'; }
      else if (!c.margin) { cta.textContent = 'Enter an amount'; cta.disabled = true; }
      else if (c.margin > bal) { cta.textContent = 'Not enough USDC'; cta.disabled = true; }
      else if (spot && c.margin < 1) { cta.textContent = 'Minimum is $1'; cta.disabled = true; }
      else {
        cta.classList.add(st.side === 'long' ? 'btn-primary' : 'btn-critical');
        cta.textContent = spot ? `Review ${st.side === 'long' ? 'buy' : 'sell'}` : `Review ${st.side}`;
      }
      $('[data-jump]').textContent = spot ? `Buy or sell ${mkt.sym}` : `Trade ${mkt.sym}`;
    }

    function onCta() {
      if (!N.auth.user()) { N.loginModal(() => { renderSide(); renderPositions(); }); return; }
      const c = calc(), spot = mkt.kind === 'spot';
      const sentence = spot
        ? `You are ${st.side === 'long' ? 'buying' : 'selling'} about <b>${fmt.num(c.qty, 4)} ${esc(mkt.sym)}</b> for <b>${fmt.usd(c.margin)}</b>.`
        : `You are opening a <b>${st.lev}x ${st.side}</b> on ${esc(mkt.base)} worth <b>${fmt.usd(c.notional)}</b>, using <b>${fmt.usd(c.margin)}</b> of your USDC as margin. If ${esc(mkt.base)} ${st.side === 'long' ? 'falls' : 'rises'} to <b>${fmt.usd(c.liq)}</b>, the position is closed and you lose the margin.`;
      const lines = spot
        ? [['Price', fmt.usd(mkt.price)], ['Novra fee', fmt.usd(c.fee)], ['Total', fmt.usd(c.margin)]]
        : [['Order type', st.type === 'limit' ? 'Limit at ' + fmt.usd(c.entry) : 'Market'], ['Entry price', fmt.usd(c.entry)], ['Liquidation price', fmt.usd(c.liq)], ['Trading fee', fmt.usd(c.tradeFee)], ['Network fee', 'Free'], ['Total cost', fmt.usd(c.margin + c.tradeFee)]];
      const m = N.modal({ title: spot ? 'Review order' : `Review ${st.side}`, sheet: true, body: `
        <div class="col gap-16">
          <div class="row gap-12">${logo(mkt.base, mkt.mark, 'lg')}<div><div class="t-h4">${esc(mkt.name)}</div><div class="t-small n2">${esc(mkt.sym)}</div></div></div>
          <div class="well pad t-body">${sentence}</div>
          <div class="details">${lines.map(([k, v]) => `<div class="line"><span>${k}</span><span>${v}</span></div>`).join('')}</div>
          ${!spot && c.liqDist < 5 ? `<div class="callout critical">${icon('alert', 20)}<span><b>Liquidation is ${c.liqDist.toFixed(1)}% away.</b> Small price moves can close this position.</span></div>` : ''}
          <button class="btn btn-lg btn-full ${st.side === 'long' ? 'btn-primary' : 'btn-critical'}" data-ok>${spot ? 'Confirm' : 'Confirm ' + st.side}</button>
        </div>` });
      m.body.querySelector('[data-ok]').onclick = () => {
        m.close();
        if (!spot) D.positions.unshift({ sym: mkt.sym, side: st.side === 'long' ? 'Long' : 'Short', size: c.size, entry: c.entry, lev: st.lev, mark: mkt.mark });
        N.toast(spot ? 'Order placed' : 'Position opened', spot ? `${st.side === 'long' ? 'Bought' : 'Sold'} ${fmt.num(c.qty, 4)} ${mkt.sym}` : `${st.lev}x ${st.side} ${mkt.base} · ${fmt.usd(c.notional)}`);
        st.margin = ''; renderSide(); if (!spot) { renderPositions(); $('[data-positions]').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      };
    }

    function syncBtabs() { main.querySelectorAll('[data-bt]').forEach(b => b.classList.toggle('active', b.dataset.bt === btab)); }

    function pickMarket() {
      const m = N.modal({ title: 'Select a market', body: `<label class="search" style="width:100%">${icon('search')}<input type="search" placeholder="Search markets" autofocus></label><div class="pills mt-12" data-f><button class="pill active" data-k="">All</button><button class="pill" data-k="perp">Perps</button><button class="pill" data-k="spot">Stocks & ETFs</button></div><div data-list class="mt-8" style="max-height: 60vh; overflow:auto"></div>` });
      const inp = m.body.querySelector('input'), list = m.body.querySelector('[data-list]'); let k = '';
      function render() {
        const q = inp.value.trim().toLowerCase();
        list.innerHTML = all.filter(a => (!k || a.kind === k) && (!q || a.sym.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))).map(a => `
          <button class="menu-item" data-sym="${esc(a.sym)}">${logo(a.base, a.mark, 'md')}<div class="grow"><div class="t-label">${esc(a.sym)}</div><div class="t-small n2">${esc(a.name)}</div></div><div class="r"><div class="t-body tnum">${fmt.usd(a.price)}</div>${delta(a.chg, 't-small')}</div></button>`).join('') || '<div class="empty t-small">No matches</div>';
      }
      m.body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = b.dataset.k; m.body.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('active', x === b)); render(); });
      inp.oninput = render; render();
      list.onclick = e => { const b = e.target.closest('[data-sym]'); if (!b) return; m.close(); select(b.dataset.sym); };
    }
    function select(sym) {
      mkt = all.find(a => a.sym === sym); st.margin = ''; st.limit = ''; st.lev = Math.min(st.lev, mkt.maxLev || 1);
      history.replaceState(null, '', '?m=' + encodeURIComponent(sym));
      renderAll();
    }

    function renderAll() { renderHeader(); renderChart(); renderStats(); renderBottom(); renderSide(); }

    $('[data-picker]').onclick = pickMarket;
    main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; main.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('active', x === b)); renderChart(); });
    main.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { chartType = b.dataset.ct; main.querySelectorAll('[data-ct]').forEach(x => x.classList.toggle('active', x === b)); renderChart(); });
    main.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { btab = b.dataset.bt; syncBtabs(); renderBottom(); });
    $('[data-jump]').onclick = () => { document.getElementById('order').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    document.addEventListener('novra:auth', () => { renderSide(); renderPositions(); });
    main.querySelector('[data-tickers]').addEventListener('click', e => { const t = e.target.closest('[data-tick]'); if (!t) return; e.preventDefault(); select(t.dataset.tick); });
    renderAll();
  });
})();
