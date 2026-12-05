/* V2 Home: same content as V1 Home, rearranged into summary strip → performance cards → unit charts → products → assets and activity. */
(function () {
  const N = window.Novra, D = window.NovraData, C = window.NovraV2;
  const { icon, logo, fmt, delta, esc, series } = N;
  const RANGES = { '1D': [40, 1], '1W': [40, 3], '1M': [40, 6], '1Y': [40, 22] };
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

  N.mount('home', main => {
    let range = '1M', assetTab = 'All';
    function render() {
      const u = N.auth.user();
      const cash = D.holdings[0].qty * D.holdings[0].price;
      const trading = D.holdings.slice(1).reduce((a, x) => a + x.qty * x.price, 0) + N.perpValue();
      const inv = D.invested.reduce((a, i) => a + i.value, 0);
      const invCost = D.invested.reduce((a, i) => a + i.amount, 0);
      const total = cash + trading + inv + D.earnBalance;
      const today = D.holdings.reduce((a, h) => a + h.qty * h.price * h.chg / 100, 0);
      const parts = [
        { label: 'Trading', value: trading, color: 'var(--cat-1)' },
        { label: 'Earning', value: D.earnBalance, color: 'var(--cat-2)' },
        { label: 'Invested', value: inv, color: 'var(--cat-3)' },
        { label: 'Available', value: cash, color: 'var(--cat-4)' },
      ];
      const hidden = '<span class="n3">$•••••</span>';
      main.innerHTML = `<div class="page">
        <div class="v2-head">
          <div><h1 class="t-h2">${u ? `${greeting()}, ${esc(u.name.split(' ')[0])}` : 'Welcome to Novra'}</h1><p class="v2-sub">One account to trade, earn and spend globally.</p></div>
          <div class="row gap-8">${u ? `<button class="btn btn-ghost" data-send>${icon('send', 16)}Send</button>` : `<a class="btn btn-ghost" href="${N.APP}/signup">Sign up</a><button class="btn btn-primary" data-login-cta>Log in</button>`}</div>
        </div>

        <div class="sum-row">
          <div class="sum-cell">
            <div><div class="t-small n2">Total balance</div><div class="sum-fig">${u ? fmt.usd(total) : hidden}</div>
              <div class="sum-note">${u ? `${icon('trade', 14)}<span class="${today >= 0 ? 'up' : 'down'}">${today >= 0 ? '+' : '-'}${fmt.usd(Math.abs(today))}</span> today across ${D.holdings.length} assets` : `${icon('info', 14)}Log in to see your balance`}</div></div>
            ${u ? `<button class="btn btn-ink" data-add>${icon('plus', 16)}Add funds</button>` : ''}
          </div>
          <div class="sum-cell">
            <div><div class="sum-fig">${u ? String(D.positions.length).padStart(2, '0') : '–'}<small>open positions</small></div>
              <div class="sum-note">${icon('wallet', 14)}${u ? `${fmt.usd(cash)} available to spend` : 'Positions appear after you trade'}</div></div>
          </div>
          <div class="sum-cell ink">
            <div><div class="row gap-8"><span class="t-h5">Novracard</span><span class="badge on-ink">Coming soon</span></div><div class="sum-note n2">Spend stablecoins anywhere.</div></div>
            <button class="btn btn-primary btn-sm" data-waitlist>Join waitlist</button>
          </div>
        </div>

        <section class="v2-section">
          <h2 class="t-h4">Performance</h2>
          <div class="kpi-row">
            ${[
              ['wallet', 'Total balance', u ? fmt.usd(total) : hidden, today / (total - today) * 100, `vs ${fmt.usd(total - today)}`],
              ['trade', 'Trading', u ? fmt.usd(trading) : hidden, D.holdings.slice(1).reduce((a, h) => a + h.chg, 0) / (D.holdings.length - 1), `${D.positions.length} positions`],
              ['earn', 'Earning', u ? fmt.usd(D.earnBalance) : hidden, D.earnEarned / D.earnBalance * 100, `+${fmt.usd(D.earnEarned)} earned`],
              ['invest', 'Invested', u ? fmt.usd(inv) : hidden, (inv - invCost) / invCost * 100, `vs ${fmt.usd(invCost)}`],
            ].map(([ic, k, v, d, cmp]) => `<div class="kpi"><div class="kpi-head"><span class="kpi-ico">${icon(ic, 18)}</span>${k}</div><div class="kpi-body"><div class="kpi-fig">${v}</div><div class="kpi-foot">${u ? N.deltaCircle(d, fmt.signedPct(d)) : '<span class="n3">–</span>'}<span class="n2">${u ? cmp : ''}</span></div></div></div>`).join('')}
          </div>
        </section>

        <section class="v2-section v2-charts">
          <div class="card chart-card">
            <div class="chart-card-head"><span class="t-h5">Account breakdown</span><a class="link-arrow" href="${N.APP}/portfolio">View portfolio ${icon('chevronRight', 14)}</a></div>
            <div class="t-h2 tnum mt-8">${u ? fmt.usd(total) : hidden}</div>
            ${u ? `<div class="unit-chart mt-16">${C.hexChart(parts, 'home')}</div>
              <div class="legend-list">${parts.map(p => `<div class="legend-item"><span class="sw" style="background:${p.color}"></span><span class="grow">${p.label}</span><span class="pct">${Math.round(p.value / total * 100)}%</span><span class="tnum w-medium">${fmt.usd(p.value)}</span></div>`).join('')}</div>`
              : `<p class="t-small n2 mt-16">Log in to see how your money splits across trading, earning and investing.</p>`}
          </div>
          <div class="card chart-card">
            <div class="chart-card-head"><span class="t-h5">Balance over time</span><div class="pills">${Object.keys(RANGES).map(r => `<button class="pill ${r === range ? 'active' : ''}" data-r="${r}">${r}</button>`).join('')}</div></div>
            ${u ? (() => { const [n, m] = RANGES[range]; const data = series('v2bal' + range, n, total, 2.58 * m / 4, 0.8); const avg = data.reduce((a, b) => a + b, 0) / data.length;
              return `<div class="row gap-8 mt-8" style="align-items:baseline"><span class="t-h2 tnum">${fmt.usd(total)}</span><span class="t-small n2">${fmt.usd(avg)} avg</span></div><div class="dot-chart mt-16">${C.dotChart(data, { label: 'Balance over time', rows: 30 })}</div>`; })()
              : `<p class="t-small n2 mt-16">Your balance history appears here once you log in.</p>`}
          </div>
        </section>

        <section class="v2-section">
          <h2 class="t-h4">Get started</h2>
          <div class="home-products">${[['trade', 'Trade global markets', 'Crypto perps, US stocks and ETFs with every fee shown up front.', '/trade'], ['earn', 'Earn on idle capital', 'Put your stablecoins to work with curated on-chain yield.', '/earn'], ['invest', 'Invest in real-world assets', 'Bonds, funds and pre-IPO deals with clear terms.', '/invest']].map(([ic, t, d, href]) => `
            <a class="card pad interactive home-product" href="${N.APP}${href}"><span class="kpi-ico">${icon(ic, 18)}</span><span class="col gap-4 grow"><span class="t-h6">${t}</span><span class="t-small n2">${d}</span></span><span class="n2">${icon('chevronRight', 18)}</span></a>`).join('')}</div>
        </section>

        <section class="v2-section home-bottom">
          <div class="card chart-card">
            <div class="chart-card-head"><span class="t-h5">Your assets</span><a class="link-arrow" href="${N.APP}/portfolio">View all ${icon('chevronRight', 14)}</a></div>
            <div class="pills mt-12">${['All', 'Crypto', 'Stock', 'ETF', 'Cash'].map(t => `<button class="pill ${t === assetTab ? 'active' : ''}" data-at="${t}">${t === 'Stock' ? 'Stocks' : t === 'ETF' ? 'ETFs' : t}</button>`).join('')}</div>
            <div class="mt-12" data-assets></div>
          </div>
          <div class="card chart-card">
            <div class="chart-card-head"><span class="t-h5">Recent activity</span><a class="link-arrow" href="${N.APP}/portfolio#activity">View all ${icon('chevronRight', 14)}</a></div>
            <div class="mt-8">${u ? D.activity.slice(0, 4).map(a => `<div class="act-row"><span class="act-icon">${icon(a.amount >= 0 ? 'arrowDown' : 'arrowUpRight', 18)}</span><span class="col grow" style="min-width:0"><span class="t-label">${esc(a.type)}</span><span class="t-small n2 ellipsis">${esc(a.what)}</span></span><span class="col" style="align-items:flex-end"><span class="t-label tnum ${a.amount >= 0 ? 'up' : ''}">${a.amount >= 0 ? '+' : '-'}${fmt.usd(Math.abs(a.amount))}</span><span class="t-caption n2">${esc(a.when)}</span></span></div>`).join('') : '<p class="t-small n2 mt-8">Your trades, deposits and earnings show up here.</p>'}</div>
          </div>
        </section>
      </div>`;

      main.querySelectorAll('[data-login-cta]').forEach(b => b.onclick = () => N.loginModal());
      const add = main.querySelector('[data-add]'); if (add) add.onclick = () => N.toast('Add funds', 'Bank transfer and card deposits are coming soon');
      const send = main.querySelector('[data-send]'); if (send) send.onclick = () => N.toast('Send', 'Sending to other Novra users is coming soon');
      main.querySelector('[data-waitlist]').onclick = () => N.toast('You’re on the list', 'We’ll email you when Novracard launches');
      main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; render(); });
      main.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { assetTab = b.dataset.at; main.querySelectorAll('[data-at]').forEach(x => x.classList.toggle('active', x === b)); renderAssets(); });
      renderAssets();
    }
    function renderAssets() {
      const el = main.querySelector('[data-assets]');
      if (!N.auth.user()) { el.innerHTML = '<p class="t-small n2">Log in to see what you hold.</p>'; return; }
      const list = D.holdings.filter(h => assetTab === 'All' || h.kind === assetTab);
      el.innerHTML = `<div class="table"><div class="trow thead assets-cols"><span>Asset</span><span class="r">Price</span><span class="r">24h</span><span class="r hide-sm">Balance</span><span class="r hide-sm">Value</span></div>
        ${list.map(h => `<a class="trow assets-cols" href="${h.kind === 'Cash' ? N.APP + '/earn' : (h.kind === 'Crypto' ? N.APP + '/trade?m=' + h.sym + '-USD' : N.APP + '/stocks?s=' + h.sym)}">
          <span class="cell-name">${logo(h.sym, h.mark, 'md')}<span class="col" style="min-width:0"><span class="ellipsis">${esc(h.sym)}</span><span class="t-small n2 ellipsis">${esc(h.name)}</span></span></span>
          <span class="r">${fmt.usd(h.price)}</span><span class="r">${h.chg ? delta(h.chg) : '<span class="n2">0.00%</span>'}</span>
          <span class="r hide-sm">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span><span class="r hide-sm">${fmt.usd(h.qty * h.price)}</span></a>`).join('') || '<div class="empty t-small">Nothing here yet.</div>'}</div>`;
    }
    document.addEventListener('novra:auth', render);
    render();
  });
})();
