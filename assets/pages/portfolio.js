(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, series } = N;
  const RANGES = { '1D': [96, 1], '1W': [84, 3], '1M': [90, 6], '1Y': [120, 22], 'All': [140, 40] };

  N.mount('portfolio', main => {
    let tab = 'overview', range = '1D';

    function totals() {
      const tokens = D.holdings.reduce((a, h) => a + h.qty * h.price, 0);
      const perps = D.positions.reduce((a, p) => { const m = D.markets.find(x => x.sym === p.sym); return a + (p.size * p.entry) / p.lev + (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); }, 0);
      const inv = D.invested.reduce((a, i) => a + i.value, 0);
      const total = tokens + perps + inv + D.earnBalance;
      const dayChg = D.holdings.reduce((a, h) => a + h.qty * h.price * h.chg / 100, 0);
      return { tokens, perps, inv, earn: D.earnBalance, total, dayPct: dayChg / (total - dayChg) * 100 };
    }

    function render() {
      const u = N.auth.user();
      if (!u) {
        main.innerHTML = `<div class="page"><div class="card pad-lg col gap-16 portfolio-empty">
          <span class="home-product-icon">${icon('portfolio', 24)}</span>
          <h1 class="t-h2">Your portfolio</h1>
          <p class="t-body n2">Log in to see your stocks, perp positions, investments and earnings in one place.</p>
          <div class="row gap-8 wrap center"><button class="btn btn-primary btn-lg" data-login-cta>Log in</button><a class="btn btn-ghost btn-lg" href="${N.APP}/stocks">Explore stocks</a></div>
        </div></div>`;
        main.querySelector('[data-login-cta]').onclick = () => N.loginModal();
        return;
      }
      const t = totals();
      main.innerHTML = `<div class="page">
        <div class="row gap-12"><span class="logo lg" style="background: var(--mark-10)">${esc(u.initials)}</span><div><div class="t-h4">${esc(u.name)}</div><div class="t-small n2">${esc(u.handle)}</div></div></div>
        <div class="htabs mt-32" role="tablist">${[['overview', 'Overview'], ['tokens', 'Holdings'], ['positions', 'Positions'], ['activity', 'Activity']].map(([k, l]) => `<button class="htab ${k === tab ? 'active' : ''}" data-tab="${k}" role="tab" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
        <div class="mt-24" data-body></div>
      </div>`;
      main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
      const body = main.querySelector('[data-body]');
      if (tab === 'overview') overview(body, t);
      if (tab === 'tokens') body.innerHTML = holdingsTable(D.holdings);
      if (tab === 'positions') body.innerHTML = positionsHtml();
      if (tab === 'activity') body.innerHTML = activityHtml(D.activity);
    }

    function overview(body, t) {
      const parts = [['Stocks & crypto', t.tokens, 'var(--accent1)'], ['Earn', t.earn, 'var(--success)'], ['Invest', t.inv, 'var(--mark-4)'], ['Perp margin', t.perps, 'var(--mark-3)']];
      body.innerHTML = `<div class="portfolio-grid">
        <div class="col gap-8">
          <div class="t-small n2">Total balance</div>
          <div class="t-h1 tnum" data-val></div>
          <div class="t-body" data-chg></div>
          <div class="mt-16" data-chart></div>
          <div class="pills mt-12">${Object.keys(RANGES).map(r => `<button class="pill ${r === range ? 'active' : ''}" data-r="${r}">${r}</button>`).join('')}</div>
        </div>
        <div class="col gap-12">
          <div class="card pad">
            <div class="t-h6">Allocation</div>
            <div class="alloc-bar mt-12">${parts.map(([, v, c]) => `<span style="flex:${v}; background:${c}"></span>`).join('')}</div>
            <div class="col gap-8 mt-16">${parts.map(([l, v, c]) => `<div class="line"><span class="row gap-8"><span class="dot" style="color:${c}"></span>${l}</span><span>${fmt.usd(v)} <span class="n2">${(v / t.total * 100).toFixed(0)}%</span></span></div>`).join('')}</div>
          </div>
          <div class="grid-2" style="gap: var(--space-12)">
            <a class="btn btn-soft btn-lg" href="${N.APP}/stocks">${icon('plus', 20)}Buy</a>
            <a class="btn btn-secondary btn-lg" href="${N.APP}/earn">${icon('earn', 20)}Earn</a>
          </div>
        </div>
      </div>
      <div class="row between mt-48"><h2 class="t-h3">Holdings</h2><button class="btn btn-ghost btn-sm btn-pill" data-go="tokens">View all ${icon('chevronRight', 16)}</button></div>
      <div class="mt-16">${holdingsTable(D.holdings.slice(0, 4))}</div>
      <div class="row between mt-48"><h2 class="t-h3">Recent activity</h2><button class="btn btn-ghost btn-sm btn-pill" data-go="activity">View all ${icon('chevronRight', 16)}</button></div>
      <div class="mt-16">${activityHtml(D.activity.slice(0, 3))}</div>`;

      const [n, mult] = RANGES[range];
      const data = series('pf' + range, n, t.total, t.dayPct * mult, 0.8);
      const show = i => {
        const v = i === null ? t.total : data[i], chg = (v - data[0]) / data[0] * 100;
        body.querySelector('[data-val]').textContent = fmt.usd(v);
        body.querySelector('[data-chg]').innerHTML = `${delta(chg)} <span class="${v - data[0] >= 0 ? 'up' : 'down'}">(${v - data[0] >= 0 ? '+' : '-'}${fmt.usd(Math.abs(v - data[0]))})</span>`;
      };
      N.lineChart(body.querySelector('[data-chart]'), { data, height: window.innerWidth < 768 ? 180 : 240, label: 'Portfolio value', onHover: show });
      show(null);
      body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; render(); });
      body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; render(); window.scrollTo({ top: 0 }); });
    }

    function holdingsTable(list) {
      return `<div class="table"><div class="trow thead hold-cols"><span>Asset</span><span class="r">Price</span><span class="r hide-sm">Amount</span><span class="r">Value</span></div>
        ${list.map(h => `<a class="trow hold-cols" href="${h.kind === 'Cash' ? N.APP + '/earn' : N.APP + '/trade?m=' + encodeURIComponent(h.kind === 'Crypto' ? h.sym + '-PERP' : h.sym)}">
          <span class="cell-name">${logo(h.sym, h.mark, 'md')}<span class="col" style="min-width:0"><span class="ellipsis">${esc(h.name)}</span><span class="t-small n2">${esc(h.sym)} · ${esc(h.kind)}</span></span></span>
          <span class="r col" style="align-items:flex-end"><span>${fmt.usd(h.price)}</span>${h.chg ? delta(h.chg, 't-small') : '<span class="t-small n2">–</span>'}</span>
          <span class="r hide-sm">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span>
          <span class="r">${fmt.usd(h.qty * h.price)}</span></a>`).join('')}</div>`;
    }
    function positionsHtml() {
      const perps = D.positions.map(p => {
        const m = D.markets.find(x => x.sym === p.sym), pnl = (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1);
        return `<a class="trow pos-cols" href="${N.APP}/trade?m=${encodeURIComponent(p.sym)}"><span class="cell-name">${logo(m.base, p.mark, 'md')}<span class="col"><span>${esc(p.sym)}</span><span class="badge ${p.side === 'Long' ? 'success' : 'critical'}">${p.side} ${p.lev}x</span></span></span><span class="r">${fmt.num(p.size, 3)}</span><span class="r">${fmt.usd(p.entry)}</span><span class="r">${fmt.usd(m.price)}</span><span class="r ${pnl >= 0 ? 'up' : 'down'}">${pnl >= 0 ? '+' : ''}${fmt.usd(pnl)}</span></a>`;
      }).join('');
      const inv = D.invested.map(i => { const p = D.products.find(x => x.id === i.id); return `<a class="trow inv-cols" href="${N.APP}/invest#${p.id}"><span class="cell-name">${logo(p.initials, p.mark, 'md', true)}<span class="col" style="min-width:0"><span class="ellipsis">${esc(p.name)}</span><span class="t-small n2">${esc(p.type)}</span></span></span><span class="r">${fmt.usd(i.amount)}</span><span class="r">${fmt.usd(i.value)}</span><span class="r up">+${((i.value / i.amount - 1) * 100).toFixed(2)}%</span></a>`; }).join('');
      return `<h2 class="t-h4">Perpetuals</h2><div class="table table-scroll mt-12"><div class="trow thead pos-cols"><span>Market</span><span class="r">Size</span><span class="r">Entry</span><span class="r">Mark</span><span class="r">PnL</span></div>${perps}</div>
        <h2 class="t-h4 mt-32">Investments</h2><div class="table table-scroll mt-12"><div class="trow thead inv-cols"><span>Fund</span><span class="r">Invested</span><span class="r">Value</span><span class="r">Return</span></div>${inv}</div>
        <h2 class="t-h4 mt-32">Earn</h2><div class="card pad row between mt-12"><span class="cell-name">${logo('USDC', 4, 'md')}<span class="col"><span>USDC in Earn</span><span class="t-small n2">${D.tiers[0].apy}% APY</span></span></span><span class="col" style="align-items:flex-end"><span class="tnum">${fmt.usd(D.earnBalance)}</span><span class="t-small up">+${fmt.usd(D.earnEarned)} earned</span></span></div>`;
    }
    function activityHtml(list) {
      return `<div class="table">${list.map(a => `<div class="trow act-cols"><span class="cell-name"><span class="act-icon">${icon(a.amount >= 0 ? 'arrowDown' : 'arrowUpRight', 20)}</span><span class="col" style="min-width:0"><span>${esc(a.type)}</span><span class="t-small n2 ellipsis">${esc(a.what)}</span></span></span><span class="r col" style="align-items:flex-end"><span class="${a.amount >= 0 ? 'up' : ''}">${a.amount >= 0 ? '+' : '-'}${fmt.usd(Math.abs(a.amount))}</span><span class="t-small n2">${esc(a.when)}</span></span></div>`).join('')}</div>`;
    }

    document.addEventListener('novra:auth', render);
    render();
  });
})();
