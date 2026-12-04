/* Stocks & ETFs — tokenized US stocks and ETFs via Ondo Global Markets.
   List view (/v4/stocks) and asset view (/v4/stocks?s=AAPL) with a buy/sell widget. */
(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, sparkline, series } = N;
  const FEE = D.venues['ondo-gm'].takerFee, NOVRA = D.novraFee, GAS = 0.42;
  const ABOUT = {
    NVDA: 'Designs GPUs and accelerated computing platforms used for AI, data centres, gaming and automotive.',
    AAPL: 'Makes the iPhone, Mac, iPad and wearables, and runs services including the App Store, iCloud and Apple Music.',
    MSFT: 'Builds Windows, Office and Azure cloud, and owns LinkedIn, GitHub and Xbox.',
    TSLA: 'Makes electric vehicles, batteries and solar products, and develops self-driving software.',
    AMZN: 'Runs the largest US online store and Amazon Web Services, the leading cloud platform.',
    GOOGL: 'Parent of Google Search, YouTube, Android and Google Cloud.',
    META: 'Owns Facebook, Instagram, WhatsApp and Threads, and builds VR and AI products.',
    JPM: 'The largest US bank by assets, spanning consumer, commercial and investment banking.',
    COIN: 'Operates Coinbase, a US crypto exchange and custody platform.',
    SPY: 'Tracks the S&P 500 index of 500 large US companies.',
    QQQ: 'Tracks the Nasdaq-100 index of the largest non-financial Nasdaq companies.',
    GLD: 'Tracks the price of gold bullion held in trust.',
  };

  function nyParts() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), mins: (+p.hour % 24) * 60 + +p.minute };
  }
  function session() {
    const { day, mins } = nyParts();
    if (day >= 1 && day <= 5 && mins >= 570 && mins < 960) return { cls: 'success', label: 'Market open', note: 'Trading at live US market prices.', tradable: true };
    const gm = (day >= 1 && day <= 4) || (day === 5 && mins < 1200) || (day === 0 && mins >= 1200);
    return gm ? { cls: 'warning', label: 'Extended hours', note: 'Outside 09:30–16:00 ET. Tokens still trade 24/5 at extended-hours prices.', tradable: true }
      : { cls: '', label: 'Weekend close', note: 'Tokenized stocks trade 24/5 and reopen Sunday 20:00 ET.', tradable: false };
  }
  const held = sym => { const h = D.holdings.find(x => x.sym === sym); return h ? h.qty : 0; };

  N.mount('stocks', main => {
    const qs = new URLSearchParams(location.search);
    const sym = (qs.get('s') || '').toUpperCase();
    const asset = D.stocks.find(s => s.sym === sym);
    if (asset) detail(asset); else list();

    /* ---------- List ---------- */
    function list() {
      let cat = 'All', q = '', sort = { key: 'cap', dir: -1 };
      const cats = ['All', 'Popular', 'Technology', 'Consumer', 'Financials', 'ETFs'];
      const popular = ['NVDA', 'AAPL', 'TSLA', 'SPY', 'QQQ'];
      const s = session();
      const totalCap = D.stocks.reduce((a, x) => a + x.cap, 0);
      main.innerHTML = `<div class="page">
        <div class="page-head">
          <div><h1 class="t-h2">Stocks & ETFs</h1><p class="t-body n2 mt-8">Tokenized US stocks and ETFs you hold in your own wallet. Each token is backed 1:1 by the underlying share. Trade 24/5 from $1.</p></div>
          <span class="row gap-8 t-small n2">${icon('shield', 16)}Powered by <span class="n1 w-medium">Ondo Global Markets</span></span>
        </div>
        <div class="grid-4">
          <div class="stat"><div class="k">Market status</div><div class="v row gap-8"><span class="badge ${s.cls}"><span class="dot"></span>${s.label}</span></div></div>
          <div class="stat"><div class="k">Assets available</div><div class="v">${D.stocks.length}</div></div>
          <div class="stat"><div class="k">Underlying market cap</div><div class="v">${fmt.compact(totalCap)}</div></div>
          <div class="stat"><div class="k">Trading hours</div><div class="v">24/5</div></div>
        </div>
        <div class="row between wrap gap-12 mt-32">
          <div class="row gap-8 wrap">${cats.map(c => `<button class="chip ${c === cat ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}</div>
          <label class="search stocks-search">${icon('search', 18)}<input type="search" placeholder="Search name or ticker" data-q aria-label="Search stocks"></label>
        </div>
        <div class="table mt-16"><div class="table-scroll"><div class="stocks-inner" data-table></div></div></div>
        <p class="t-caption n3 mt-12">Tokens are issued by Ondo Global Markets and aren't available to US persons. Prices follow the underlying share, including extended hours.</p>
      </div>`;
      const cols = [['Name', null], ['Price', 'price'], ['24h', 'chg'], ['Market cap', 'cap'], ['Volume', 'vol'], ['7d', null], ['', null]];
      function render() {
        const rows = D.stocks
          .filter(x => cat === 'All' || (cat === 'Popular' ? popular.includes(x.sym) : cat === 'ETFs' ? x.type === 'ETF' : x.sector === cat && x.type !== 'ETF'))
          .filter(x => !q || x.sym.toLowerCase().includes(q) || x.name.toLowerCase().includes(q))
          .sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir);
        main.querySelector('[data-table]').innerHTML = `<div class="trow thead stocks-cols">${cols.map(([l, k], i) => k ? `<button class="sortable r ${sort.key === k ? 'sorted' : ''}" data-sort="${k}">${sort.key === k ? `<span aria-hidden="true">${sort.dir < 0 ? '↓' : '↑'}</span>` : ''}${l}</button>` : `<span class="${i ? 'r' : ''}">${l}</span>`).join('')}</div>` +
          (rows.map(x => `<a class="trow stocks-cols" href="?s=${x.sym}">
            <span class="cell-name">${logo(x.sym, x.mark, 'md')}<span class="col" style="min-width:0"><span class="ellipsis">${esc(x.name)}</span><span class="t-small n2">${esc(x.sym)}on${x.type === 'ETF' ? ' · ETF' : ''}</span></span></span>
            <span class="r">${fmt.usd(x.price)}</span><span class="r">${delta(x.chg)}</span><span class="r">${fmt.compact(x.cap)}</span><span class="r">${fmt.compact(x.vol)}</span>
            <span class="r row" style="justify-content:flex-end">${sparkline(series(x.sym + '7d', 40, x.price, x.chg * 2, 1.2), 88, 28)}</span>
            <span class="r"><span class="btn btn-primary btn-sm">Buy</span></span></a>`).join('') || `<div class="empty t-body">No assets match “${esc(q)}”.</div>`);
        main.querySelectorAll('[data-sort]').forEach(b => b.onclick = e => { e.preventDefault(); const k = b.dataset.sort; sort = { key: k, dir: sort.key === k ? -sort.dir : -1 }; render(); });
      }
      main.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; main.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('active', x === b)); render(); });
      main.querySelector('[data-q]').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
      render();
    }

    /* ---------- Asset detail ---------- */
    function detail(a) {
      const token = a.sym + 'on';
      let range = '1D', side = 'buy', amount = '';
      const RANGES = { '1D': [96, 1], '1W': [84, 2.5], '1M': [90, 5], '1Y': [120, 18], 'All': [140, 40] };
      document.title = `${a.name} (${token}) · Novra`;
      const s = session();
      const r = N.rng(a.sym + 'stats'), hi = a.price * (1.18 + r() * 0.2), lo = a.price * (0.62 + r() * 0.12);
      main.innerHTML = `<div class="page">
        <nav class="row gap-4 t-small n2" aria-label="Breadcrumb"><a href="${N.APP}/stocks" class="n2">Stocks & ETFs</a>${icon('chevronRight', 14)}<span class="n1">${esc(token)}</span></nav>
        <div class="sd-grid mt-16">
          <div class="col gap-16" style="min-width:0">
            <div class="row gap-12">${logo(a.sym, a.mark, 'lg')}<div><h1 class="t-h3">${esc(a.name)}</h1><div class="t-small n2">${esc(token)} · ${a.type === 'ETF' ? 'ETF' : esc(a.sector)}</div></div></div>
            <div class="row gap-12 wrap" style="align-items: baseline"><span class="t-h1 tnum" data-price></span><span data-chg></span><span class="badge ${s.cls}"><span class="dot"></span>${s.label}</span></div>
            <section class="card pad"><div data-chart></div><div class="pills mt-8">${Object.keys(RANGES).map(k => `<button class="pill ${k === range ? 'active' : ''}" data-r="${k}">${k}</button>`).join('')}</div></section>
            <section class="card pad-lg">
              <h2 class="t-h5">About</h2>
              <p class="t-body n2 mt-8">${esc(ABOUT[a.sym] || a.name)}</p>
              <div class="grid-4 mt-16">
                <div class="stat"><div class="k">Market cap</div><div class="v">${fmt.compact(a.cap)}</div></div>
                <div class="stat"><div class="k">24h volume</div><div class="v">${fmt.compact(a.vol)}</div></div>
                <div class="stat"><div class="k">52w high</div><div class="v">${fmt.usd(hi)}</div></div>
                <div class="stat"><div class="k">52w low</div><div class="v">${fmt.usd(lo)}</div></div>
              </div>
            </section>
            <section class="card pad-lg">
              <h2 class="t-h5">Token details</h2>
              <div class="details" style="padding: var(--space-12) var(--space-0) var(--space-0)">
                <div class="line"><span>Token</span><span>${esc(token)}</span></div>
                <div class="line"><span>Underlying</span><span>1 ${esc(a.sym)} ${a.type === 'ETF' ? 'ETF share' : 'share'} per token</span></div>
                <div class="line"><span>Issuer</span><span>Ondo Global Markets</span></div>
                <div class="line"><span>Network</span><span>Ethereum</span></div>
                <div class="line"><span>Trading hours</span><span>24/5 · Sun 20:00 to Fri 20:00 ET</span></div>
                <div class="line"><span>Dividends</span><span>Reinvested into the token</span></div>
                <div class="line"><span>Contract</span><span class="tnum">0x${(N.rng(a.sym)() * 1e16).toString(16).slice(0, 4)}…${(N.rng(a.sym + 'c')() * 1e16).toString(16).slice(0, 4)}</span></div>
              </div>
            </section>
          </div>
          <aside class="sd-side">
            <section class="card pad" data-widget></section>
            <section class="card pad mt-12" data-holding></section>
            <a class="card pad interactive row gap-12 mt-12" href="${N.APP}/trade?m=${a.sym}-PERP">
              <span class="home-product-icon">${icon('trade', 20)}</span>
              <span class="col grow"><span class="t-label">Trade ${esc(a.sym)} with leverage</span><span class="t-small n2">${esc(a.sym)}-PERP on Ondo Perps · 24/7</span></span>${icon('chevronRight', 18)}
            </a>
          </aside>
        </div>
      </div>`;

      const $ = q => main.querySelector(q);
      function renderChart() {
        const [n, mult] = RANGES[range];
        const data = series(a.sym + range, n, a.price, a.chg * mult, 1.2);
        const show = i => {
          const v = i === null ? a.price : data[i], c = (v - data[0]) / data[0] * 100;
          $('[data-price]').textContent = fmt.usd(v);
          $('[data-chg]').innerHTML = `${delta(c, 't-body')} <span class="t-small n2">${range === '1D' ? 'today' : range}</span>`;
        };
        N.lineChart($('[data-chart]'), { data, height: window.innerWidth < 768 ? 200 : 280, label: token + ' price', onHover: show });
        show(null);
      }
      main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; main.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('active', x === b)); renderChart(); });

      function quote() {
        const v = parseFloat(amount) || 0;
        if (side === 'buy') { const fees = v * (FEE + NOVRA) / 100 + (v ? GAS : 0); return { v, fees, venueFee: v * FEE / 100, novraFee: v * NOVRA / 100, out: Math.max(0, (v - fees) / a.price) }; }
        const usd = v * a.price; const fees = usd * (FEE + NOVRA) / 100 + (v ? GAS : 0); return { v, fees, venueFee: usd * FEE / 100, novraFee: usd * NOVRA / 100, out: Math.max(0, usd - fees) };
      }
      function renderWidget() {
        const el = $('[data-widget]'), payTok = side === 'buy' ? 'USDC' : token, getTok = side === 'buy' ? token : 'USDC';
        const bal = side === 'buy' ? D.holdings[0].qty : held(a.sym);
        el.innerHTML = `<div class="seg full"><button class="pill long ${side === 'buy' ? 'active' : ''}" data-side="buy">Buy</button><button class="pill short ${side === 'sell' ? 'active' : ''}" data-side="sell">Sell</button></div>
          <div class="swap-card mt-12">
            <div class="panel"><div class="panel-label">You pay</div>
              <div class="amount-row"><input class="amount" inputmode="decimal" placeholder="0" value="${esc(amount)}" data-amt aria-label="Amount"><span class="token-pill">${logo(side === 'buy' ? 'USDC' : a.sym, side === 'buy' ? 4 : a.mark, 'sm')}${esc(payTok)}</span></div>
              <div class="panel-foot"><span>${N.auth.user() ? `Balance ${fmt.num(bal, side === 'buy' ? 2 : 4)} ${esc(payTok)}` : 'Log in to see balance'}</span>${N.auth.user() && bal ? '<button class="max-btn" data-max>Max</button>' : ''}</div></div>
            <button class="flip" data-flip aria-label="Switch buy and sell">${icon('arrowDown', 18)}</button>
            <div class="panel"><div class="panel-label">You receive</div>
              <div class="amount-row"><div class="amount tnum" data-out>0</div><span class="token-pill">${logo(side === 'buy' ? a.sym : 'USDC', side === 'buy' ? a.mark : 4, 'sm')}${esc(getTok)}</span></div>
              <div class="panel-foot"><span>1 ${esc(token)} = ${fmt.usd(a.price)}</span></div></div>
          </div>
          <div class="details" data-lines></div>
          <div class="t-caption n2 mt-4">${side === 'buy' ? 'Fee taken from tokens received.' : 'Fee taken from USDC proceeds.'}</div>
          ${s.tradable ? '' : `<div class="callout info mt-12">${icon('clock', 18)}<span>${esc(s.note)}</span></div>`}
          <button class="btn btn-lg btn-full mt-12" data-cta></button>`;
        const amt = el.querySelector('[data-amt]');
        amt.oninput = () => { amt.value = amt.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); amount = amt.value; update(); };
        el.querySelectorAll('[data-side]').forEach(b => b.onclick = () => { side = b.dataset.side; amount = ''; renderWidget(); });
        el.querySelector('[data-flip]').onclick = () => { side = side === 'buy' ? 'sell' : 'buy'; amount = ''; renderWidget(); };
        const mx = el.querySelector('[data-max]'); if (mx) mx.onclick = () => { amount = String(side === 'buy' ? Math.floor(bal * 100) / 100 : bal); renderWidget(); };
        el.querySelector('[data-cta]').onclick = submit;
        update();
      }
      function update() {
        const el = $('[data-widget]'), q = quote(), has = q.v > 0, dash = '–';
        el.querySelector('[data-out]').textContent = has ? (side === 'buy' ? fmt.num(q.out, 4) : fmt.usd(q.out).replace('$', '')) : '0';
        el.querySelector('[data-out]').classList.toggle('n3', !has);
        el.querySelector('[data-lines]').innerHTML = [
          [`Ondo fee (${FEE.toFixed(2)}%)`, has ? fmt.usd(q.venueFee) : dash], [`Novra fee (${NOVRA.toFixed(2)}%)`, has ? fmt.usd(q.novraFee) : dash], ['Network fee (Ethereum)', has ? fmt.usd(GAS) : dash], ['Total fees', has ? `<span class="w-medium">${fmt.usd(q.fees)}</span>` : dash],
        ].map(([k, v]) => `<div class="line"><span>${k}</span><span>${v}</span></div>`).join('');
        const cta = el.querySelector('[data-cta]'); cta.className = 'btn btn-lg btn-full mt-12'; cta.disabled = false;
        const bal = side === 'buy' ? D.holdings[0].qty : held(a.sym);
        if (!N.auth.user()) { cta.classList.add('btn-primary'); cta.textContent = 'Log in to trade'; }
        else if (!s.tradable) { cta.textContent = 'Market closed'; cta.disabled = true; }
        else if (!has) { cta.textContent = 'Enter an amount'; cta.disabled = true; }
        else if (side === 'buy' && q.v < 1) { cta.textContent = 'Minimum is $1'; cta.disabled = true; }
        else if (q.v > bal) { cta.textContent = `Not enough ${side === 'buy' ? 'USDC' : token}`; cta.disabled = true; }
        else { cta.classList.add(side === 'buy' ? 'btn-primary' : 'btn-critical'); cta.textContent = `Review ${side}`; }
      }
      function submit() {
        if (!N.auth.user()) { N.loginModal(() => { renderWidget(); renderHolding(); }); return; }
        const q = quote();
        const sentence = side === 'buy' ? `Swap <b>${fmt.usd(q.v)} USDC</b> for about <b>${fmt.num(q.out, 4)} ${esc(token)}</b> on Ondo Global Markets. Tokens are sent to your wallet on Ethereum.` : `Swap <b>${fmt.num(q.v, 4)} ${esc(token)}</b> for about <b>${fmt.usd(q.out)} USDC</b> on Ondo Global Markets.`;
        const m = N.modal({ title: `Review ${side}`, sheet: true, body: `<div class="col gap-16">
          <div class="well pad col gap-8"><span class="t-caption n2">You're signing</span><span class="t-body">${sentence}</span><span class="t-caption n2">Signed by your wallet. Two prompts: approve ${side === 'buy' ? 'USDC' : esc(token)}, then swap.</span></div>
          <div class="details" style="padding: var(--space-0)">
            <div class="line"><span>Ondo fee</span><span>${fmt.usd(q.venueFee)}</span></div><div class="line"><span>Novra fee</span><span>${fmt.usd(q.novraFee)}</span></div><div class="line"><span>Network fee</span><span>${fmt.usd(GAS)}</span></div><div class="line"><span>Total fees</span><span class="w-medium">${fmt.usd(q.fees)}</span></div>
          </div>
          <button class="btn btn-lg btn-full ${side === 'buy' ? 'btn-primary' : 'btn-critical'}" data-ok>Confirm ${side}</button></div>` });
        m.body.querySelector('[data-ok]').onclick = () => {
          m.close();
          const h = D.holdings.find(x => x.sym === a.sym);
          if (side === 'buy') { D.holdings[0].qty -= q.v; if (h) h.qty += q.out; else D.holdings.push({ sym: a.sym, name: a.name, kind: a.type, mark: a.mark, qty: q.out, price: a.price, chg: a.chg }); }
          else { if (h) h.qty -= q.v; D.holdings[0].qty += q.out; }
          N.toast(side === 'buy' ? 'Purchase complete' : 'Sale complete', side === 'buy' ? `${fmt.num(q.out, 4)} ${token} added to your wallet` : `${fmt.usd(q.out)} USDC received`);
          amount = ''; renderWidget(); renderHolding();
        };
      }
      function renderHolding() {
        const el = $('[data-holding]'), qty = held(a.sym);
        el.innerHTML = `<div class="row between"><span class="t-h6">Your position</span>${qty ? `<button class="btn btn-ghost btn-sm" data-wd>${icon('send', 14)}Withdraw</button>` : ''}</div>
          ${N.auth.user() ? (qty ? `<div class="details" style="padding: var(--space-12) var(--space-0) var(--space-0)"><div class="line"><span>Balance</span><span>${fmt.num(qty, 4)} ${esc(token)}</span></div><div class="line"><span>Value</span><span>${fmt.usd(qty * a.price)}</span></div><div class="line"><span>24h change</span><span>${delta(a.chg)}</span></div></div>` : `<p class="t-small n2 mt-8">You don't hold ${esc(token)} yet.</p>`) : `<p class="t-small n2 mt-8">Log in to see your position.</p>`}`;
        const wd = el.querySelector('[data-wd]');
        if (wd) wd.onclick = () => {
          const m = N.modal({ title: `Withdraw ${token}`, body: `<div class="col gap-12"><p class="t-small n2">Send ${esc(token)} to your own wallet on Ethereum. You can hold it anywhere, but you'll need to bring it back to Novra to sell.</p><div class="field"><label class="field-label" for="wd-to">Destination wallet</label><input id="wd-to" class="input" placeholder="0x…"></div><div class="details" style="padding: var(--space-0)"><div class="line"><span>Amount</span><span>${fmt.num(qty, 4)} ${esc(token)}</span></div><div class="line"><span>Network fee</span><span>${fmt.usd(GAS)}</span></div></div><button class="btn btn-primary btn-lg btn-full" data-ok>Withdraw</button></div>` });
          m.body.querySelector('[data-ok]').onclick = () => { const v = m.body.querySelector('#wd-to').value.trim(); if (!/^0x[0-9a-fA-F]{6,}/.test(v)) { m.body.querySelector('#wd-to').classList.add('is-error'); return; } m.close(); N.toast('Withdrawal sent', `${fmt.num(qty, 4)} ${token} → ${v.slice(0, 6)}…`); };
        };
      }
      document.addEventListener('novra:auth', () => { renderWidget(); renderHolding(); });
      renderChart(); renderWidget(); renderHolding();
    }
  });
})();
