(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, sparkline, series } = N;
  const assets = [...D.stocks, ...D.markets.map(m => ({ ...m, sym: m.base, type: 'Crypto', tradeSym: m.sym }))];

  N.mount('home', main => {
    let target = D.stocks[0], usd = '';

    main.innerHTML = `
      <section class="home-hero">
        <h1 class="t-display text-center">Trade stocks, crypto<br>and funds in one place</h1>
        <p class="t-body-lg n2 text-center mt-16">Buy US stocks from $1, trade perps with clear fees, and earn on idle cash.</p>
        <div class="home-swap mt-32">
          <div class="row between" style="margin-bottom: var(--space-8)">
            <div class="pills"><button class="pill active">Buy</button><a class="pill" href="${N.APP}/trade">Trade</a><a class="pill" href="${N.APP}/earn">Earn</a></div>
          </div>
          <div class="swap-card">
            <div class="panel">
              <div class="panel-label">You pay</div>
              <div class="amount-row">
                <input class="amount" data-usd inputmode="decimal" placeholder="0" aria-label="Amount in US dollars">
                <span class="token-pill" aria-hidden="true">${logo('USD', 4, 'sm')}USD</span>
              </div>
              <div class="panel-foot"><span data-usd-sub>Minimum $1</span><span class="row gap-4">${[50, 100, 500].map(v => `<button class="max-btn" data-preset="${v}">$${v}</button>`).join('')}</span></div>
            </div>
            <button class="flip" aria-label="Pick asset" data-pick>${icon('arrowDown', 20)}</button>
            <div class="panel">
              <div class="panel-label">You receive</div>
              <div class="amount-row">
                <div class="amount n3 tnum" data-qty>0</div>
                <button class="token-pill" data-pick data-target-pill></button>
              </div>
              <div class="panel-foot"><span data-price></span><span data-chg></span></div>
            </div>
          </div>
          <button class="btn btn-lg btn-full mt-8" data-cta></button>
        </div>
      </section>

      <section class="page" style="padding-top: var(--space-0)">
        <div class="grid-4 home-stats">
          <div class="stat"><div class="k">Markets</div><div class="v">${D.stocks.length + D.markets.length + D.products.length}</div></div>
          <div class="stat"><div class="k">24h volume</div><div class="v">${fmt.compact([...D.markets].reduce((a, m) => a + m.vol, 0))}</div></div>
          <div class="stat"><div class="k">Earn APY up to</div><div class="v">${D.tiers[1].apy}%</div></div>
          <div class="stat"><div class="k">Min. stock order</div><div class="v">$1</div></div>
        </div>

        <div class="row between mt-64">
          <h2 class="t-h3">Top movers</h2>
          <a class="btn btn-ghost btn-sm btn-pill" href="${N.APP}/stocks">View all ${icon('chevronRight', 16)}</a>
        </div>
        <div class="table mt-16">
          <div class="trow thead home-cols"><span>Name</span><span class="r">Price</span><span class="r">1D</span><span class="r hide-sm">Last 7 days</span></div>
          ${[...assets].sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg)).slice(0, 6).map(a => `
            <a class="trow home-cols" href="${N.APP}/trade?m=${encodeURIComponent(a.tradeSym || a.sym)}">
              <span class="cell-name">${logo(a.sym, a.mark, 'md')}<span class="ellipsis">${esc(a.name)}</span><span class="n2">${esc(a.sym)}</span></span>
              <span class="r">${fmt.usd(a.price)}</span>
              <span class="r">${delta(a.chg)}</span>
              <span class="r hide-sm row" style="justify-content:flex-end">${sparkline(series(a.sym + '7d', 40, a.price, a.chg * 2, 1.4), 120, 32)}</span>
            </a>`).join('')}
        </div>

        <h2 class="t-h3 mt-64">Everything in one account</h2>
        <div class="grid-4 mt-16">
          ${[
            ['trade', 'Trade', 'Perpetuals on crypto with up to 50x leverage and fees shown before you sign.', '/trade'],
            ['stocks', 'Stocks', 'US stocks and ETFs. Fractional shares from $1, with market hours shown clearly.', '/stocks'],
            ['invest', 'Invest', 'Curated bonds, funds and pre-IPO deals. Compare terms and liquidity side by side.', '/invest'],
            ['earn', 'Earn', 'Put idle USDC to work across Morpho, Aave and Sky while it stays tradable.', '/earn'],
          ].map(([ic, t, d, href]) => `
            <a class="card pad-lg col gap-12 home-product" href="${N.APP}${href}">
              <span class="home-product-icon">${icon(ic, 24)}</span>
              <span class="t-h4">${t}</span>
              <span class="t-small n2 grow">${d}</span>
              <span class="t-label-sm accent row gap-4">Open ${t} ${icon('arrowUpRight', 16)}</span>
            </a>`).join('')}
        </div>
      </section>`;

    const $ = s => main.querySelector(s);
    const usdIn = $('[data-usd]');

    function update() {
      const v = parseFloat(usd) || 0;
      const qty = v / target.price;
      $('[data-target-pill]').innerHTML = `${logo(target.sym, target.mark, 'sm')}${esc(target.sym)}${icon('chevronDown', 16)}`;
      $('[data-qty]').textContent = v ? fmt.num(qty, qty < 1 ? 6 : 4) : '0';
      $('[data-qty]').classList.toggle('n3', !v);
      $('[data-price]').textContent = `1 ${target.sym} = ${fmt.usd(target.price)}`;
      $('[data-chg]').innerHTML = delta(target.chg);
      const cta = $('[data-cta]');
      const user = N.auth.user();
      cta.className = 'btn btn-lg btn-full mt-8';
      if (!user) { cta.classList.add('btn-soft'); cta.textContent = 'Log in to buy'; cta.disabled = false; }
      else if (!v) { cta.textContent = 'Enter an amount'; cta.disabled = true; }
      else if (v < 1) { cta.textContent = 'Minimum is $1'; cta.disabled = true; }
      else { cta.classList.add('btn-primary'); cta.textContent = `Review buy`; cta.disabled = false; }
    }

    usdIn.addEventListener('input', () => { usdIn.value = usdIn.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); usd = usdIn.value; update(); });
    main.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { usd = usdIn.value = b.dataset.preset; update(); }));
    main.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', pickAsset));
    $('[data-cta]').addEventListener('click', () => {
      if (!N.auth.user()) { N.loginModal(update); return; }
      review();
    });
    document.addEventListener('novra:auth', update);

    function pickAsset() {
      const m = N.modal({ title: 'Select an asset', body: `<label class="search" style="width:100%">${icon('search')}<input type="search" placeholder="Search name or ticker" autofocus></label><div data-list class="mt-8" style="max-height: 60vh; overflow:auto"></div>` });
      const inp = m.body.querySelector('input'), list = m.body.querySelector('[data-list]');
      function render() {
        const q = inp.value.trim().toLowerCase();
        list.innerHTML = assets.filter(a => !q || a.sym.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)).map(a => `
          <button class="menu-item" data-sym="${esc(a.sym)}">${logo(a.sym, a.mark, 'md')}<div class="grow"><div class="t-label">${esc(a.name)}</div><div class="t-small n2">${esc(a.sym)} · ${esc(a.type)}</div></div><div class="r"><div class="t-body tnum">${fmt.usd(a.price)}</div>${delta(a.chg, 't-small')}</div></button>`).join('') || '<div class="empty t-small">No matches</div>';
      }
      inp.addEventListener('input', render); render();
      list.addEventListener('click', e => { const b = e.target.closest('[data-sym]'); if (!b) return; target = assets.find(a => a.sym === b.dataset.sym); m.close(); update(); });
    }

    function review() {
      const v = parseFloat(usd), fee = Math.max(0.01, v * 0.001), qty = (v - fee) / target.price;
      const m = N.modal({ title: 'Review buy', body: `
        <div class="col gap-16">
          <div class="well pad col gap-4"><span class="t-small n2">You pay</span><span class="t-h2 tnum">${fmt.usd(v)}</span></div>
          <div class="well pad row between"><div class="col gap-4"><span class="t-small n2">You receive</span><span class="t-h2 tnum">${fmt.num(qty, qty < 1 ? 6 : 4)} ${esc(target.sym)}</span></div>${logo(target.sym, target.mark, 'lg')}</div>
          <div class="details">
            <div class="line"><span>Price</span><span>${fmt.usd(target.price)}</span></div>
            <div class="line"><span>Novra fee (0.10%)</span><span>${fmt.usd(fee)}</span></div>
            <div class="line"><span>Settles</span><span>${target.type === 'Crypto' ? 'Instantly' : 'T+1'}</span></div>
          </div>
          <button class="btn btn-primary btn-lg btn-full" data-confirm>Confirm buy</button>
        </div>` });
      m.body.querySelector('[data-confirm]').addEventListener('click', () => { m.close(); N.toast('Order placed', `Bought ${fmt.num(qty, 4)} ${target.sym}`); usd = usdIn.value = ''; update(); });
    }

    update();
  });
})();
