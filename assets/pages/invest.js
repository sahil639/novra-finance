(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, esc } = N;

  const statusBadge = s => s === 'Open' ? 'success' : s === 'Closing soon' ? 'warning' : '';

  N.mount('invest', main => {
    let cat = '', q = '', sort = 'featured';
    const cats = [...new Set(D.products.map(p => p.cat))];

    main.innerHTML = `<div class="page">
      <h1 class="t-h2">Invest</h1>
      <p class="t-body n2 mt-8 invest-lede">Explore curated real-world assets: bonds, funds, ETFs and private companies. Each has its own terms, risks and liquidity, so compare them before you invest.</p>
      <div class="row between wrap gap-12 mt-32">
        <div class="row gap-8 wrap" data-cats>${['', ...cats].map(c => `<button class="chip ${c === cat ? 'active' : ''}" data-c="${esc(c)}">${c || 'All'}</button>`).join('')}</div>
        <div class="row gap-8 invest-tools">
          <label class="search invest-search">${icon('search', 18)}<input type="search" placeholder="Search funds" data-q aria-label="Search funds"></label>
          <select class="input select invest-sort" data-sort aria-label="Sort by"><option value="featured">Featured</option><option value="min">Lowest minimum</option><option value="ret">Highest target return</option></select>
        </div>
      </div>
      <div class="grid-3 mt-24" data-grid></div>
    </div>`;

    function render() {
      let list = D.products.filter(p => (!cat || p.cat === cat) && (!q || (p.name + p.issuer).toLowerCase().includes(q)));
      if (sort === 'min') list = [...list].sort((a, b) => a.min - b.min);
      if (sort === 'ret') list = [...list].sort((a, b) => b.ret - a.ret);
      main.querySelector('[data-grid]').innerHTML = list.length ? list.map(p => `
        <button class="card pad interactive col gap-16 invest-card" data-id="${p.id}" id="${p.id}">
          <div class="row gap-12">${logo(p.initials, p.mark, 'lg', true)}<div class="grow"><div class="t-h6 ellipsis">${esc(p.name)}</div><div class="t-small n2 ellipsis">${esc(p.issuer)}</div></div></div>
          <div class="row between"><div class="col gap-4"><span class="t-caption n2">${esc(p.metricLabel)}</span><span class="t-h3 tnum">${esc(p.metric)}</span></div><span class="badge ${statusBadge(p.status)}">${esc(p.status)}</span></div>
          <div class="divider"></div>
          <div class="details" style="padding: var(--space-0)">
            <div class="line"><span>Minimum</span><span>${fmt.usd(p.min, 0)}</span></div>
            <div class="line"><span>Type</span><span>${esc(p.type)}</span></div>
            <div class="line"><span>Liquidity</span><span class="ellipsis">${esc(p.liquidity)}</span></div>
          </div>
        </button>`).join('') : '<div class="empty t-body">No funds match your filters.</div>';
    }

    function open(id) {
      const p = D.products.find(x => x.id === id); if (!p) return;
      const closed = p.status === 'Fully subscribed';
      const m = N.modal({ title: '', sheet: true, body: `
        <div class="col gap-16">
          <div class="row gap-12">${logo(p.initials, p.mark, 'lg', true)}<div class="grow"><div class="t-h4">${esc(p.name)}</div><div class="t-small n2">${esc(p.issuer)}</div></div></div>
          <div class="grid-2" style="gap: var(--space-8)">
            <div class="stat"><div class="k">${esc(p.metricLabel)}</div><div class="v">${esc(p.metric)}</div></div>
            <div class="stat"><div class="k">Minimum</div><div class="v">${fmt.usd(p.min, 0)}</div></div>
          </div>
          <div class="details" style="padding: var(--space-0)"><div class="line"><span>Type</span><span>${esc(p.type)}</span></div><div class="line"><span>Liquidity</span><span>${esc(p.liquidity)}</span></div><div class="line"><span>Status</span><span><span class="badge ${statusBadge(p.status)}">${esc(p.status)}</span></span></div></div>
          ${closed ? `<div class="callout info">${icon('info', 20)}<span>This offering is fully subscribed. Join the waitlist to hear about the next round.</span></div>`
            : `<div class="panel"><div class="panel-label">Amount</div><div class="amount-row"><input class="amount" data-amt inputmode="decimal" placeholder="${p.min}"><span class="token-pill">${logo('USDC', 4, 'sm')}USDC</span></div><div class="panel-foot"><span data-hint>Minimum ${fmt.usd(p.min, 0)}</span></div></div>
               <div class="callout warning">${icon('alert', 20)}<span><b>Read the terms.</b> ${esc(p.liquidity)}. Returns are targets, not guarantees.</span></div>`}
          <button class="btn btn-lg btn-full" data-go></button>
        </div>` });
      const go = m.body.querySelector('[data-go]'), amt = m.body.querySelector('[data-amt]');
      function upd() {
        go.className = 'btn btn-lg btn-full'; go.disabled = false;
        if (closed) { go.classList.add('btn-secondary'); go.textContent = 'Join waitlist'; return; }
        const v = parseFloat(amt.value) || 0;
        if (!N.auth.user()) { go.classList.add('btn-soft'); go.textContent = 'Log in to invest'; }
        else if (!v) { go.textContent = 'Enter an amount'; go.disabled = true; }
        else if (v < p.min) { go.textContent = `Minimum is ${fmt.usd(p.min, 0)}`; go.disabled = true; }
        else { go.classList.add('btn-primary'); go.textContent = `Invest ${fmt.usd(v, 0)}`; }
      }
      if (amt) amt.oninput = () => { amt.value = amt.value.replace(/[^0-9.]/g, ''); upd(); };
      go.onclick = () => {
        if (closed) { m.close(); N.toast('Added to waitlist', p.name); return; }
        if (!N.auth.user()) { N.loginModal(upd); return; }
        m.close(); N.toast('Investment submitted', `${fmt.usd(parseFloat(amt.value), 0)} into ${p.name}`);
      };
      upd();
    }

    main.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; main.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('active', x === b)); render(); });
    main.querySelector('[data-q]').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
    main.querySelector('[data-sort]').onchange = e => { sort = e.target.value; render(); };
    main.querySelector('[data-grid]').onclick = e => { const c = e.target.closest('[data-id]'); if (c) open(c.dataset.id); };
    render();
    if (location.hash) open(location.hash.slice(1));
  });
})();
