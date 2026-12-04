(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, series } = N;
  const RANGES = { '1D': [96, 1], '1W': [84, 3], '1M': [90, 6], '3M': [90, 10], '1Y': [120, 22], 'All': [140, 40] };

  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

  N.mount('home', main => {
    let range = '1D', assetTab = 'All';

    function render() {
      const u = N.auth.user();
      const cash = D.holdings[0].qty * D.holdings[0].price;
      const trading = D.holdings.slice(1).reduce((a, x) => a + x.qty * x.price, 0) + N.perpValue();
      const inv = D.invested.reduce((a, i) => a + i.value, 0);
      const total = cash + trading + inv + D.earnBalance;
      const parts = [
        { label: 'Trading', value: trading, color: 'var(--chart-brand)' },
        { label: 'Earning', value: D.earnBalance, color: 'var(--neutral1)' },
        { label: 'Invested', value: inv, color: 'var(--neutral3)' },
        { label: 'Available', value: cash, color: 'var(--surface3-solid)' },
      ];

      main.innerHTML = `<div class="page">
        <div class="page-head">
          <div><h1 class="t-h2">${u ? `${greeting()}, ${esc(u.name.split(' ')[0])}` : 'Welcome to Novra'}</h1><p class="t-body n2 mt-8">One account to trade, earn and spend globally.</p></div>
          <div class="row gap-8">${u ? `<button class="btn btn-ink btn-lg" data-add>${icon('plus', 20)}Add funds</button><button class="btn btn-ghost btn-lg" data-send>${icon('send', 18)}Send</button>` : `<button class="btn btn-primary btn-lg" data-login-cta>Log in</button>`}</div>
        </div>

        <div class="home-top">
          <section class="card pad-lg col">
            <div class="row between"><span class="t-small n2">Total balance</span><a class="icon-btn" href="${N.APP}/portfolio" aria-label="Open portfolio">${icon('chevronRight', 20)}</a></div>
            ${u ? `<div class="t-h1 tnum mt-4" data-bal></div><div class="t-small mt-4" data-chg></div><div class="mt-16" data-chart></div>
              <div class="pills mt-12">${Object.keys(RANGES).map(r => `<button class="pill ${r === range ? 'active' : ''}" data-r="${r}">${r}</button>`).join('')}</div>`
              : `<div class="col gap-12 grow center" style="align-items:flex-start"><div class="t-h1 n3">$•••••</div><p class="t-small n2">Log in to see your balance and performance.</p><button class="btn btn-primary" data-login-cta>Log in</button></div>`}
          </section>

          <section class="card pad-lg col gap-16">
            <div class="row between"><span class="t-h6">Account breakdown</span><a class="icon-btn" href="${N.APP}/portfolio" aria-label="Open portfolio">${icon('chevronRight', 20)}</a></div>
            ${u ? `<div class="donut-wrap">${N.donut(parts, `<span class="t-h5 tnum">${fmt.compact(total)}</span><span class="t-caption n2">Total</span>`)}
              <div class="legend">${parts.map(p => `<div class="legend-row"><span class="row gap-8" style="align-items:flex-start"><span class="dot mt-8" style="color:${p.color}"></span><span class="col"><span class="t-small">${p.label}</span><span class="t-caption n2 tnum">${fmt.usd(p.value)}</span></span></span><span class="t-label-sm tnum">${Math.round(p.value / total * 100)}%</span></div>`).join('')}</div></div>
              <a class="well pad row gap-12 mt-4" href="${N.APP}/portfolio"><span class="act-icon" style="background: var(--accent2); color: var(--neutral1)">${icon('wallet', 20)}</span><span class="grow"><span class="t-small n2">Available to spend</span><div class="t-h5 tnum">${fmt.usd(cash)}</div></span>${icon('chevronRight', 20)}</a>`
              : `<p class="t-small n2">See how your money splits across trading, earning and investing once you log in.</p>`}
          </section>

          <section class="ink-card novracard">
            <div class="row gap-8"><span class="t-h3">Novracard</span><span class="badge on-ink">Coming soon</span></div>
            <p class="t-body n2">Spend your stablecoins anywhere in the world.</p>
            <div class="novracard-visual"><span class="t-h6" style="color: var(--on-ink)">Novra</span><span class="novracard-chip"></span></div>
            <button class="btn btn-primary" style="align-self:flex-start" data-waitlist>Join the waitlist ${icon('chevronRight', 16)}</button>
          </section>
        </div>

        <div class="home-products mt-16">
          ${[['trade', 'Trade global markets', 'Crypto perps, US stocks and ETFs with every fee shown up front.', N.APP + '/trade'],
             ['earn', 'Earn on idle capital', 'Put your stablecoins to work with curated on-chain yield.', N.APP + '/earn'],
             ['invest', 'Invest in real-world assets', 'Bonds, funds and pre-IPO deals with clear terms and liquidity.', N.APP + '/invest']].map(([ic, t, d, href]) => `
            <a class="card pad interactive home-product" href="${href}"><span class="home-product-icon">${icon(ic, 24)}</span><span class="col gap-4 grow"><span class="t-h6">${t}</span><span class="t-small n2">${d}</span></span><span class="n2">${icon('chevronRight', 20)}</span></a>`).join('')}
        </div>

        <div class="home-bottom mt-16">
          <section class="card pad-lg">
            <div class="row between"><h2 class="t-h5">Your assets</h2><a class="icon-btn" href="${N.APP}/portfolio" aria-label="Open portfolio">${icon('chevronRight', 20)}</a></div>
            <div class="pills mt-12" data-atabs>${['All', 'Crypto', 'Stock', 'ETF', 'Cash'].map(t => `<button class="pill ${t === assetTab ? 'active' : ''}" data-at="${t}">${t === 'Stock' ? 'Stocks' : t === 'ETF' ? 'ETFs' : t}</button>`).join('')}</div>
            <div class="mt-12" data-assets></div>
          </section>
          <section class="card pad-lg">
            <div class="row between"><h2 class="t-h5">Recent activity</h2><a class="icon-btn" href="${N.APP}/portfolio#activity" aria-label="All activity">${icon('chevronRight', 20)}</a></div>
            <div class="mt-8">${u ? D.activity.slice(0, 4).map(a => `<div class="act-row"><span class="act-icon">${icon(a.amount >= 0 ? 'arrowDown' : 'arrowUpRight', 20)}</span><span class="col grow" style="min-width:0"><span class="t-label">${esc(a.type)}</span><span class="t-small n2 ellipsis">${esc(a.what)}</span></span><span class="col" style="align-items:flex-end"><span class="t-label tnum ${a.amount >= 0 ? 'up' : ''}">${a.amount >= 0 ? '+' : '-'}${fmt.usd(Math.abs(a.amount))}</span><span class="t-caption n2">${esc(a.when)}</span></span></div>`).join('') : '<p class="t-small n2 mt-8">Your trades, deposits and earnings show up here.</p>'}</div>
          </section>
        </div>
      </div>`;

      main.querySelectorAll('[data-login-cta]').forEach(b => b.onclick = () => N.loginModal());
      const add = main.querySelector('[data-add]'); if (add) add.onclick = () => N.toast('Add funds', 'Bank transfer and card deposits are coming soon');
      const send = main.querySelector('[data-send]'); if (send) send.onclick = () => N.toast('Send', 'Sending to other Novra users is coming soon');
      main.querySelector('[data-waitlist]').onclick = () => N.toast('You’re on the list', 'We’ll email you when Novracard launches');
      main.querySelectorAll('[data-at]').forEach(b => b.onclick = () => { assetTab = b.dataset.at; main.querySelectorAll('[data-at]').forEach(x => x.classList.toggle('active', x === b)); renderAssets(); });
      renderAssets();

      if (u) {
        const [n, mult] = RANGES[range];
        const data = series('home' + range, n, total, 2.58 * mult / 4, 0.8);
        const show = i => {
          const v = i === null ? total : data[i], d = v - data[0];
          main.querySelector('[data-bal]').textContent = fmt.usd(v);
          main.querySelector('[data-chg]').innerHTML = `<span class="${d >= 0 ? 'up' : 'down'} tnum">${d >= 0 ? '+' : '-'}${fmt.usd(Math.abs(d))} (${N.fmt.signedPct(d / data[0] * 100)})</span> <span class="n2">${range === '1D' ? 'Today' : range}</span>`;
        };
        N.lineChart(main.querySelector('[data-chart]'), { data, height: 120, color: 'var(--chart-brand)', label: 'Balance', onHover: show });
        show(null);
        main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; render(); });
      }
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
