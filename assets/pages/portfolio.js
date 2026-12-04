(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, series } = N;
  const RANGES = { '1D': [96, 1], '1W': [84, 3], '1M': [90, 6], '3M': [90, 10], '1Y': [120, 22], 'All': [140, 40] };

  N.mount('portfolio', main => {
    let range = '1D';

    function totals() {
      const cash = D.holdings[0].qty;
      const trade = D.holdings.slice(1).reduce((a, h) => a + h.qty * h.price, 0) + N.perpValue();
      const invest = D.invested.reduce((a, i) => a + i.value, 0);
      const earn = D.earnBalance;
      const total = cash + trade + invest + earn;
      const dayChg = D.holdings.reduce((a, h) => a + h.qty * h.price * h.chg / 100, 0);
      return { cash, trade, invest, earn, total, dayChg, dayPct: dayChg / (total - dayChg) * 100 };
    }

    function render() {
      const u = N.auth.user();
      if (!u) {
        main.innerHTML = `<div class="page"><div class="card pad-lg col gap-16 portfolio-empty">
          <span class="home-product-icon">${icon('portfolio', 24)}</span>
          <h1 class="t-h2">My Portfolio</h1>
          <p class="t-body n2">Log in to see your cash, trades, investments and earnings in one place.</p>
          <div class="row gap-8 wrap center"><button class="btn btn-primary btn-lg" data-login-cta>Log in</button><a class="btn btn-ghost btn-lg" href="${N.APP}/stocks">Explore stocks</a></div>
        </div></div>`;
        main.querySelector('[data-login-cta]').onclick = () => N.loginModal();
        return;
      }
      const t = totals();
      const parts = [
        { label: 'Cash', value: t.cash, color: 'var(--accent1)' },
        { label: 'Earn', value: t.earn, color: 'var(--on-ink)' },
        { label: 'Trade', value: t.trade, color: 'var(--on-ink-muted)' },
        { label: 'Invest', value: t.invest, color: 'var(--ink-line)' },
      ];
      const pct = v => Math.round(v / t.total * 100);
      const investGain = D.invested.reduce((a, i) => a + i.value - i.amount, 0);
      const tradeGain = D.positions.reduce((a, p) => { const m = D.markets.find(x => x.sym === p.sym); return a + (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); }, 0);
      const tiles = [
        { k: 'Cash', v: t.cash, tag: 'Available now', lime: true, href: N.APP + '/earn' },
        { k: 'Earn', v: t.earn, tag: `+${fmt.usd(D.earnEarned)} earned`, href: N.APP + '/earn' },
        { k: 'Trade', v: t.trade, tag: `${tradeGain >= 0 ? '+' : '-'}${fmt.usd(Math.abs(tradeGain))} open PnL`, href: N.APP + '/trade' },
        { k: 'Invest', v: t.invest, tag: `+${fmt.usd(investGain)} since invested`, href: N.APP + '/invest' },
      ];
      const returns = [['Trade', tradeGain, 'Open positions'], ['Invest', investGain, 'Since invested'], ['Earn', D.earnEarned, 'Lifetime, net of fees']];
      const maxRet = Math.max(...returns.map(r => Math.abs(r[1])));

      main.innerHTML = `<div class="page">
        <div class="page-head"><div><h1 class="t-h2">My Portfolio</h1><p class="t-body n2 mt-8">Your full account across cash, Trade, Earn and Invest.</p></div></div>

        <section class="ink-card pf-hero">
          <div class="col gap-8">
            <span class="t-small n2">Total portfolio value</span>
            <span class="t-h1 tnum">${fmt.usd(t.total)}</span>
            <span class="t-body"><span style="color: var(--accent1)" class="tnum">${t.dayChg >= 0 ? '+' : '-'}${fmt.usd(Math.abs(t.dayChg))} ${N.fmt.signedPct(t.dayPct)}</span> <span class="n2">Today</span></span>
          </div>
          <div class="donut-wrap">
            ${N.donut(parts, `<span class="t-h5 tnum">${fmt.compact(t.total)}</span><span class="t-caption n2">Total</span>`, 'var(--ink-raised)')}
            <div class="legend">${parts.map(p => `<div class="legend-row"><span class="row gap-8"><span class="dot" style="color:${p.color}"></span><span class="t-small">${p.label}</span></span><span class="t-label-sm tnum">${pct(p.value)}%</span></div>`).join('')}</div>
          </div>
          <div class="ink-well col gap-8">
            <span class="t-small n2">Available to deploy</span>
            <span class="t-h3 tnum">${fmt.usd(t.cash)}</span>
            <span class="t-small n2">USDC · Account cash</span>
            <a class="t-label-sm row gap-4 mt-8" style="color: var(--accent1)" href="${N.APP}/earn">Put it to work ${icon('arrowUpRight', 16)}</a>
          </div>
        </section>

        <div class="pf-tiles mt-16">${tiles.map((x, i) => `
          <a class="card pad pf-tile ${x.lime ? 'lime-card' : 'interactive'}" href="${x.href}">
            <div class="row between gap-8 wrap"><span class="t-caption n2">${pct(x.v)}% of portfolio</span><span class="badge ${x.lime ? 'on-ink' : ''}" ${x.lime ? 'style="background: var(--ink); color: var(--accent1)"' : ''}>${esc(x.tag)}</span></div>
            <span class="t-label">${x.k}</span>
            <span class="t-h3 tnum">${fmt.usd(x.v)}</span>
            <span class="spark" data-spark="${i}"></span>
          </a>`).join('')}</div>

        <div class="pf-bottom mt-16">
          <section class="card pad-lg">
            <div class="row between wrap gap-8"><h2 class="t-h5">Portfolio value</h2><div class="pills">${Object.keys(RANGES).map(r => `<button class="pill ${r === range ? 'active' : ''}" data-r="${r}">${r}</button>`).join('')}</div></div>
            <div class="t-small mt-8" data-chg></div>
            <div class="mt-16" data-chart></div>
          </section>
          <section class="card pad-lg col gap-16">
            <h2 class="t-h5">Returns by product</h2>
            ${returns.map(([k, v, note]) => `<div class="col gap-8"><div class="row between"><span class="t-label">${k}</span><span class="t-label tnum ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '+' : '-'}${fmt.usd(Math.abs(v))}</span></div><div class="progress"><span style="width:${(Math.abs(v) / maxRet * 100).toFixed(0)}%"></span></div><span class="t-caption n2">${note}</span></div>`).join('')}
          </section>
        </div>

        <section class="card pad-lg mt-16">
          <h2 class="t-h5">Holdings</h2>
          <div class="table mt-12">${holdingsRows()}</div>
        </section>

        <section class="card pad-lg mt-16" id="activity">
          <h2 class="t-h5">Activity</h2>
          <div class="mt-8">${D.activity.map(a => `<div class="act-row"><span class="act-icon">${icon(a.amount >= 0 ? 'arrowDown' : 'arrowUpRight', 20)}</span><span class="col grow" style="min-width:0"><span class="t-label">${esc(a.type)}</span><span class="t-small n2 ellipsis">${esc(a.what)}</span></span><span class="col" style="align-items:flex-end"><span class="t-label tnum ${a.amount >= 0 ? 'up' : ''}">${a.amount >= 0 ? '+' : '-'}${fmt.usd(Math.abs(a.amount))}</span><span class="t-caption n2">${esc(a.when)}</span></span></div>`).join('')}</div>
        </section>
      </div>`;

      main.querySelectorAll('[data-spark]').forEach(el => {
        const x = tiles[+el.dataset.spark];
        N.lineChart(el, { data: series('tile' + x.k, 24, x.v, 4 + +el.dataset.spark, 0.6), height: 56, color: x.lime ? 'var(--on-accent)' : 'var(--chart-brand)', baseline: false, label: x.k + ' trend' });
      });
      const [n, mult] = RANGES[range];
      const data = series('pf' + range, n, t.total, t.dayPct * mult, 0.8);
      const show = i => {
        const v = i === null ? t.total : data[i], d = v - data[0];
        main.querySelector('[data-chg]').innerHTML = `<span class="${d >= 0 ? 'up' : 'down'} tnum">${d >= 0 ? '+' : '-'}${fmt.usd(Math.abs(d))} (${N.fmt.signedPct(d / data[0] * 100)})</span> <span class="n2">over ${range}${i === null ? '' : ' · ' + fmt.usd(v)}</span>`;
      };
      N.lineChart(main.querySelector('[data-chart]'), { data, height: 200, color: 'var(--chart-brand)', label: 'Portfolio value', onHover: show });
      show(null);
      main.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; render(); });
      if (location.hash === '#activity') setTimeout(() => document.getElementById('activity').scrollIntoView(), 0);
    }

    function holdingsRows() {
      return `<div class="trow thead hold-cols"><span>Asset</span><span class="r">Price</span><span class="r hide-sm">Amount</span><span class="r">Value</span></div>` +
        D.holdings.map(h => `<a class="trow hold-cols" href="${h.kind === 'Cash' ? N.APP + '/earn' : (h.kind === 'Crypto' ? N.APP + '/trade?m=' + h.sym + '-USD' : N.APP + '/stocks?s=' + h.sym)}">
          <span class="cell-name">${logo(h.sym, h.mark, 'md')}<span class="col" style="min-width:0"><span class="ellipsis">${esc(h.name)}</span><span class="t-small n2">${esc(h.sym)} · ${esc(h.kind)}</span></span></span>
          <span class="r col" style="align-items:flex-end"><span>${fmt.usd(h.price)}</span>${h.chg ? delta(h.chg, 't-small') : '<span class="t-small n2">–</span>'}</span>
          <span class="r hide-sm">${fmt.num(h.qty, h.qty < 10 ? 4 : 2)}</span>
          <span class="r">${fmt.usd(h.qty * h.price)}</span></a>`).join('');
    }

    document.addEventListener('novra:auth', render);
    render();
  });
})();
