(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, esc } = N;
  const YEARS = { '1W': 7 / 365, '1M': 1 / 12, '6M': 0.5, '1Y': 1, '3Y': 3, '5Y': 5 };

  N.mount('earn', main => {
    let deposit = '1000', tier = 'earn', custom = '5', horizon = '1Y';

    main.innerHTML = `<div class="page">
      <h1 class="t-h2">Earn</h1>
      <p class="t-body n2 mt-8">Put idle cash to work in curated on-chain yield while keeping it available to trade.</p>
      <div class="grid-2 mt-24" data-summary></div>
      <div class="earn-grid mt-32">
        <section class="card pad-lg">
          <h2 class="t-h4">Simulate your returns</h2>
          <p class="t-small n2 mt-4">Model a one-time deposit and rate before you add funds.</p>
          <div class="panel mt-16">
            <div class="panel-label">One-time deposit</div>
            <div class="amount-row"><input class="amount" data-dep inputmode="decimal" value="${deposit}" aria-label="Deposit amount"><span class="token-pill">${logo('USDC', 4, 'sm')}USDC</span></div>
          </div>
          <div class="field mt-16"><span class="field-label">Rate</span>
            <div class="seg full" data-tiers>${D.tiers.map(t => `<button class="pill ${t.id === tier ? 'active' : ''}" data-t="${t.id}">${esc(t.name)} · ${t.apy}%</button>`).join('')}<button class="pill ${tier === 'custom' ? 'active' : ''}" data-t="custom">Custom</button></div>
          </div>
          <div class="field mt-12 hide" data-custom-wrap><label class="field-label" for="apy">Custom APY (%)</label><input id="apy" class="input" data-custom inputmode="decimal" value="${custom}"></div>
          <p class="t-small n2 mt-12" data-tier-desc></p>
        </section>
        <section class="card pad-lg col">
          <div class="row between wrap gap-8"><span class="t-small n2">Your money could grow to</span><div class="pills" data-h>${Object.keys(YEARS).map(k => `<button class="pill ${k === horizon ? 'active' : ''}" data-y="${k}">${k}</button>`).join('')}</div></div>
          <div class="t-h1 tnum mt-8" data-total></div>
          <div class="t-body mt-4"><span class="up" data-gain></span> <span class="n2" data-in></span></div>
          <div class="mt-16" data-chart></div>
          <button class="btn btn-primary btn-lg btn-full mt-16" data-start></button>
        </section>
      </div>
      <h2 class="t-h3 mt-64">Yield sources</h2>
      <p class="t-body n2 mt-8">Novra routes USDC across these lending protocols. Rates blend automatically based on your tier.</p>
      <div class="table mt-16">
        <div class="trow thead earn-cols"><span>Protocol</span><span class="r">APY</span><span class="r hide-sm">TVL</span><span class="r">Allocation</span></div>
        ${D.protocols.map(p => `<div class="trow earn-cols"><span class="cell-name">${logo(p.name, p.mark, 'md')}<span class="col"><span>${esc(p.name)}</span><span class="t-small n2">${esc(p.desc)}</span></span></span><span class="r up">${p.apy.toFixed(2)}%</span><span class="r hide-sm">${fmt.compact(p.tvl)}</span><span class="r">${p.share}%</span></div>`).join('')}
      </div>
    </div>`;

    const $ = s => main.querySelector(s);

    function summary() {
      const u = N.auth.user();
      $('[data-summary]').innerHTML = u
        ? `<div class="stat"><div class="k">Currently earning</div><div class="v">${fmt.usd(D.earnBalance)}</div></div><div class="stat"><div class="k">Yield earned, net of fees</div><div class="v up">+${fmt.usd(D.earnEarned)}</div></div>`
        : `<div class="stat"><div class="k">Earn rate</div><div class="v">${D.tiers[0].apy}% APY</div></div><div class="stat"><div class="k">High Yield rate</div><div class="v">${D.tiers[1].apy}% APY</div></div>`;
      $('[data-start]').className = 'btn btn-lg btn-full mt-16 ' + (u ? 'btn-primary' : 'btn-soft');
      $('[data-start]').textContent = u ? 'Start earning' : 'Log in to start earning';
    }
    function rate() { return tier === 'custom' ? (parseFloat(custom) || 0) : D.tiers.find(t => t.id === tier).apy; }
    function update() {
      const dep = parseFloat(deposit) || 0, r = rate() / 100, yrs = YEARS[horizon];
      const total = dep * Math.pow(1 + r, yrs);
      $('[data-total]').textContent = fmt.usd(total);
      $('[data-gain]').textContent = '+' + fmt.usd(total - dep);
      $('[data-in]').textContent = 'in ' + ({ '1W': '1 week', '1M': '1 month', '6M': '6 months', '1Y': '1 year', '3Y': '3 years', '5Y': '5 years' })[horizon];
      const t = D.tiers.find(x => x.id === tier);
      $('[data-tier-desc]').textContent = t ? t.desc : 'Try any rate to compare. Actual rates vary with market demand.';
      $('[data-custom-wrap]').classList.toggle('hide', tier !== 'custom');
      const pts = Array.from({ length: 40 }, (_, i) => dep * Math.pow(1 + r, yrs * i / 39));
      N.lineChart($('[data-chart]'), { data: pts.length > 1 && pts[39] !== pts[0] ? pts : pts.map((v, i) => v + i * 0.0001), height: 160, color: 'var(--chart-brand)', baseline: false, label: 'Projected balance' });
    }

    const dep = $('[data-dep]');
    dep.oninput = () => { dep.value = dep.value.replace(/[^0-9.]/g, ''); deposit = dep.value; update(); };
    main.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tier = b.dataset.t; main.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('active', x === b)); update(); });
    $('[data-custom]').oninput = e => { custom = e.target.value.replace(/[^0-9.]/g, ''); e.target.value = custom; update(); };
    main.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { horizon = b.dataset.y; main.querySelectorAll('[data-y]').forEach(x => x.classList.toggle('active', x === b)); update(); });
    $('[data-start]').onclick = () => {
      if (!N.auth.user()) { N.loginModal(summary); return; }
      N.toast('Deposit scheduled', `${fmt.usd(parseFloat(deposit) || 0)} at ${rate()}% APY`);
    };
    document.addEventListener('novra:auth', summary);
    summary(); update();
  });
})();
