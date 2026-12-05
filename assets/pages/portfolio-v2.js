/* V2 My Portfolio: same content as V1, organised as views — Overview, Board (a column per product), List. */
(function () {
  const N = window.Novra, D = window.NovraData, C = window.NovraV2;
  const { icon, logo, fmt, delta, esc, series } = N;
  const VIEWS = [['overview', 'grid', 'Overview'], ['board', 'stocks', 'Board view'], ['list', 'activity', 'List view']];

  N.mount('portfolio', main => {
    let view = location.hash === '#activity' ? 'list' : (N.store.get('novra.v2.pfview', 'overview'));

    function totals() {
      const cash = D.holdings[0].qty;
      const trade = D.holdings.slice(1).reduce((a, h) => a + h.qty * h.price, 0) + N.perpValue();
      const invest = D.invested.reduce((a, i) => a + i.value, 0), invCost = D.invested.reduce((a, i) => a + i.amount, 0);
      const earn = D.earnBalance, total = cash + trade + invest + earn;
      const dayChg = D.holdings.reduce((a, h) => a + h.qty * h.price * h.chg / 100, 0);
      const tradeGain = D.positions.reduce((a, p) => { const m = D.markets.find(x => x.sym === p.sym); return a + (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); }, 0);
      return { cash, trade, invest, invCost, earn, total, dayChg, tradeGain };
    }

    function render() {
      const u = N.auth.user();
      if (!u) {
        main.innerHTML = `<div class="page"><div class="card pad-lg col gap-16 portfolio-empty">
          <span class="kpi-ico">${icon('portfolio', 20)}</span><h1 class="t-h2">My Portfolio</h1>
          <p class="t-body n2">Log in to see your cash, trades, investments and earnings in one place.</p>
          <div class="row gap-8 wrap center"><button class="btn btn-primary btn-lg" data-login-cta>Log in</button><a class="btn btn-ghost btn-lg" href="${N.APP}/signup">Sign up</a></div>
        </div></div>`;
        main.querySelector('[data-login-cta]').onclick = () => N.loginModal();
        return;
      }
      const t = totals();
      main.innerHTML = `<div class="page">
        <div class="v2-head"><div><h1 class="t-h2">My Portfolio</h1><p class="v2-sub">Your full account across cash, Trade, Earn and Invest.</p></div>
          <a class="btn btn-ink" href="${N.APP}/earn">${icon('earn', 16)}Put cash to work</a></div>
        <div class="vtabs" role="tablist">${VIEWS.map(([k, ic, l]) => `<button class="vtab ${k === view ? 'active' : ''}" role="tab" aria-selected="${k === view}" data-view="${k}">${icon(ic, 16)}${l}</button>`).join('')}</div>
        <div class="mt-20" data-body></div>
      </div>`;
      main.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; N.store.set('novra.v2.pfview', view); render(); });
      const body = main.querySelector('[data-body]');
      if (view === 'overview') overview(body, t); else if (view === 'board') board(body, t); else list(body);
    }

    function overview(body, t) {
      const parts = [
        { label: 'Cash', value: t.cash, color: 'var(--cat-1)', note: 'Available now' },
        { label: 'Earn', value: t.earn, color: 'var(--cat-2)', note: `+${fmt.usd(D.earnEarned)} earned` },
        { label: 'Trade', value: t.trade, color: 'var(--cat-3)', note: `${t.tradeGain >= 0 ? '+' : '-'}${fmt.usd(Math.abs(t.tradeGain))} open PnL` },
        { label: 'Invest', value: t.invest, color: 'var(--cat-4)', note: `+${fmt.usd(t.invest - t.invCost)} since invested` },
      ];
      const returns = [['Trade', t.tradeGain], ['Invest', t.invest - t.invCost], ['Earn', D.earnEarned]];
      const data = series('v2pf', 40, t.total, t.dayChg / t.total * 100 * 6, 0.8);
      body.innerHTML = `
        <div class="sum-row">
          <div class="sum-cell"><div><div class="t-small n2">Total portfolio value</div><div class="sum-fig">${fmt.usd(t.total)}</div><div class="sum-note">${N.deltaCircle(t.dayChg, `${t.dayChg >= 0 ? '+' : '-'}${fmt.usd(Math.abs(t.dayChg))} today`)}</div></div></div>
          <div class="sum-cell"><div><div class="sum-fig">${fmt.usd(t.cash)}</div><div class="sum-note">${icon('wallet', 14)}Available to deploy · USDC</div></div></div>
          <div class="sum-cell"><div><div class="sum-fig">${String(D.holdings.length + D.invested.length).padStart(2, '0')}<small>assets</small></div><div class="sum-note">${icon('clock', 14)}${D.positions.length} perp positions open</div></div></div>
        </div>
        <section class="v2-section"><h2 class="t-h4">By product</h2>
          <div class="kpi-row">${parts.map((p, i) => `<a class="kpi" href="${N.APP}/${['earn', 'earn', 'trade', 'invest'][i]}"><div class="kpi-head"><span class="kpi-ico">${icon(['wallet', 'earn', 'trade', 'invest'][i], 18)}</span>${p.label}</div><div class="kpi-body"><div class="kpi-fig">${fmt.usd(p.value)}</div><div class="kpi-foot"><span class="n2">${Math.round(p.value / t.total * 100)}% of portfolio</span><span class="n2">${p.note}</span></div></div></a>`).join('')}</div>
        </section>
        <section class="v2-section v2-charts">
          <div class="card chart-card">
            <div class="chart-card-head"><span class="t-h5">Allocation</span><button class="link-arrow" data-goview="board">Board view ${icon('chevronRight', 14)}</button></div>
            <div class="t-h2 tnum mt-8">${fmt.usd(t.total)}</div>
            <div class="unit-chart mt-16">${C.hexChart(parts, 'pf')}</div>
            <div class="legend-list">${parts.map(p => `<div class="legend-item"><span class="sw" style="background:${p.color}"></span><span class="grow">${p.label}</span><span class="pct">${Math.round(p.value / t.total * 100)}%</span><span class="tnum w-medium">${fmt.usd(p.value)}</span></div>`).join('')}</div>
          </div>
          <div class="col gap-16">
            <div class="card chart-card">
              <div class="chart-card-head"><span class="t-h5">Portfolio value</span><span class="t-small n2">Last 40 days</span></div>
              <div class="dot-chart mt-16">${C.dotChart(data, { label: 'Portfolio value' })}</div>
            </div>
            <div class="card chart-card">
              <div class="chart-card-head"><span class="t-h5">Returns by product</span></div>
              <div class="legend-list">${returns.map(([k, v]) => `<div class="legend-item"><span class="grow">${k}</span>${N.deltaCircle(v, `${v >= 0 ? '+' : '-'}${fmt.usd(Math.abs(v))}`)}</div>`).join('')}</div>
            </div>
          </div>
        </section>`;
      body.querySelectorAll('[data-goview]').forEach(b => b.onclick = () => { view = b.dataset.goview; render(); });
    }

    function board(body, t) {
      const segs = share => `<div class="segs" aria-label="${Math.round(share * 100)}% of portfolio">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(share * 10) || (i === 0 && share > 0) ? 'on' : ''}"></i>`).join('')}</div>`;
      const card = o => `<a class="card bcard interactive" href="${o.href}">
          <div class="row between"><span class="bchip">${icon('clock', 12)}${esc(o.chip)}</span><span class="n3">${icon('chevronRight', 16)}</span></div>
          <div class="row gap-8">${o.logo}<span class="t-h6 ellipsis">${esc(o.title)}</span></div>
          <span class="t-small n2 ellipsis">${esc(o.desc)}</span>
          <div class="row between t-small"><span class="n2">Share of portfolio</span><span class="tnum">${Math.round(o.value / t.total * 100)}%</span></div>
          ${segs(o.value / t.total)}
          <div class="bcard-foot"><span class="flag ${o.flagCls}">${esc(o.flag)}</span><span class="t-label tnum">${fmt.usd(o.value)}</span></div>
        </a>`;
      const h = D.holdings;
      const cols = [
        { id: 'cash', title: 'Cash', icon: 'wallet', tint: 'tint-lime', href: N.APP + '/earn', cards: [{ chip: 'Updated today', title: 'USD Coin', desc: 'USDC · Account cash', logo: logo('USDC', 4, 'sm'), value: h[0].qty, flag: 'Available now', flagCls: 'n', href: N.APP + '/earn' }] },
        { id: 'trade', title: 'Trade', icon: 'trade', tint: 'tint-amber', href: N.APP + '/trade', cards: [
          ...h.slice(1).map(x => ({ chip: x.kind === 'Crypto' ? 'Hyperliquid' : 'Ondo Global Markets', title: x.name, desc: `${fmt.num(x.qty, x.qty < 10 ? 4 : 2)} ${x.kind === 'Crypto' ? x.sym : x.sym + 'on'}`, logo: logo(x.sym, x.mark, 'sm'), value: x.qty * x.price, flag: N.fmt.signedPct(x.chg) + ' today', flagCls: x.chg >= 0 ? 'up' : 'down', href: x.kind === 'Crypto' ? N.APP + '/trade?m=' + x.sym + '-USD' : N.APP + '/stocks?s=' + x.sym })),
          ...D.positions.map(p => { const m = D.markets.find(x => x.sym === p.sym), pnl = (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); return { chip: `${p.side} ${p.lev}x · Hyperliquid`, title: p.sym.replace('-PERP', '-USD') + ' perp', desc: `${fmt.num(p.size, 3)} ${m.sym.split('-')[0]} at ${fmt.usd(p.entry)}`, logo: logo(m.sym, m.mark, 'sm'), value: p.size * p.entry / p.lev + pnl, flag: `${pnl >= 0 ? '+' : '-'}${fmt.usd(Math.abs(pnl))} PnL`, flagCls: pnl >= 0 ? 'up' : 'down', href: N.APP + '/trade?m=' + p.sym.replace('-PERP', '-USD') }; }),
        ] },
        { id: 'earn', title: 'Earn', icon: 'earn', tint: 'tint-green', href: N.APP + '/earn', cards: [{ chip: `${D.tiers[0].apy}% APY`, title: 'USDC in Earn', desc: 'Morpho, Aave and Sky', logo: logo('USDC', 4, 'sm'), value: D.earnBalance, flag: `+${fmt.usd(D.earnEarned)} earned`, flagCls: 'up', href: N.APP + '/earn' }] },
        { id: 'invest', title: 'Invest', icon: 'invest', tint: 'tint-grey', href: N.APP + '/invest', cards: D.invested.map(i => { const p = D.products.find(x => x.id === i.id); return { chip: p.liquidity.split(',')[0], title: p.name, desc: p.type, logo: logo(p.initials, p.mark, 'sm', true), value: i.value, flag: `+${((i.value / i.amount - 1) * 100).toFixed(2)}% return`, flagCls: 'up', href: N.APP + '/invest#' + p.id }; }) },
      ];
      body.innerHTML = `<div class="board">${cols.map(c => `<div class="board-col">
        <div class="board-head ${c.tint}">${icon(c.icon, 18)}<span>${c.title}</span><span class="count tnum">${c.cards.length}</span><a class="icon-btn" href="${c.href}" aria-label="Open ${c.title}">${icon('plus', 16)}</a></div>
        ${c.cards.map(card).join('')}
      </div>`).join('')}</div>`;
    }

    function list(body) {
      body.innerHTML = `<div class="card chart-card"><div class="chart-card-head"><span class="t-h5">Holdings</span><span class="t-small n2">${D.holdings.length} assets</span></div>
        <div class="table mt-12"><div class="trow thead hold-cols"><span>Asset</span><span class="r">Price</span><span class="r hide-sm">Amount</span><span class="r">Value</span></div>
        ${D.holdings.map(h => `<a class="trow hold-cols" href="${h.kind === 'Cash' ? N.APP + '/earn' : (h.kind === 'Crypto' ? N.APP + '/trade?m=' + h.sym + '-USD' : N.APP + '/stocks?s=' + h.sym)}"><span class="cell-name">${logo(h.sym, h.mark, 'md')}<span class="col" style="min-width:0"><span class="ellipsis">${esc(h.name)}</span><span class="t-small n2">${esc(h.sym)} · ${esc(h.kind)}</span></span></span><span class="r col" style="align-items:flex-end"><span>${fmt.usd(h.price)}</span>${h.chg ? delta(h.chg, 't-small') : '<span class="t-small n2">–</span>'}</span><span class="r hide-sm">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span><span class="r">${fmt.usd(h.qty * h.price)}</span></a>`).join('')}</div></div>
        <div class="card chart-card mt-16" id="activity"><div class="chart-card-head"><span class="t-h5">Activity</span></div>
        <div class="mt-8">${D.activity.map(a => `<div class="act-row"><span class="act-icon">${icon(a.amount >= 0 ? 'arrowDown' : 'arrowUpRight', 18)}</span><span class="col grow" style="min-width:0"><span class="t-label">${esc(a.type)}</span><span class="t-small n2 ellipsis">${esc(a.what)}</span></span><span class="col" style="align-items:flex-end"><span class="t-label tnum ${a.amount >= 0 ? 'up' : ''}">${a.amount >= 0 ? '+' : '-'}${fmt.usd(Math.abs(a.amount))}</span><span class="t-caption n2">${esc(a.when)}</span></span></div>`).join('')}</div></div>`;
    }

    document.addEventListener('novra:auth', render);
    render();
  });
})();
