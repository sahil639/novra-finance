(function () {
  const N = window.Novra, D = window.NovraData;
  const { icon, logo, fmt, delta, esc, sparkline, series } = N;

  N.mount('stocks', main => {
    let tab = 'all', sector = '', q = '', sort = { key: 'cap', dir: -1 };
    const sectors = [...new Set(D.stocks.map(s => s.sector))];
    const totalCap = D.stocks.reduce((a, s) => a + s.cap, 0), totalVol = D.stocks.reduce((a, s) => a + s.vol, 0);
    const best = [...D.stocks].sort((a, b) => b.chg - a.chg)[0], worst = [...D.stocks].sort((a, b) => a.chg - b.chg)[0];

    main.innerHTML = `<div class="page">
      <h1 class="t-h2">Stocks and ETFs</h1>
      <p class="t-body n2 mt-8">Buy US stocks and ETFs from $1. Prices update during market hours, 9:30–16:00 ET.</p>
      <div class="grid-4 mt-24">
        <div class="stat"><div class="k">Listed market cap</div><div class="v">${fmt.compact(totalCap)}</div></div>
        <div class="stat"><div class="k">24h volume</div><div class="v">${fmt.compact(totalVol)}</div></div>
        <div class="stat"><div class="k">Top gainer</div><div class="v row gap-8">${esc(best.sym)} ${delta(best.chg, 't-body')}</div></div>
        <div class="stat"><div class="k">Top loser</div><div class="v row gap-8">${esc(worst.sym)} ${delta(worst.chg, 't-body')}</div></div>
      </div>
      <div class="row between wrap gap-16 mt-48">
        <div class="htabs" role="tablist">${[['all', 'All'], ['Stock', 'Stocks'], ['ETF', 'ETFs']].map(([k, l]) => `<button class="htab ${k === tab ? 'active' : ''}" data-tab="${k}" role="tab" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
        <div class="row gap-8 stocks-tools">
          <div style="position:relative"><button class="chip" data-sector>${icon('filter', 16)}<span data-sector-label>All sectors</span>${icon('chevronDown', 16)}</button></div>
          <label class="search stocks-search">${icon('search', 18)}<input type="search" placeholder="Filter by name or ticker" data-q aria-label="Filter stocks"></label>
        </div>
      </div>
      <div class="table mt-16"><div class="table-scroll"><div class="stocks-inner" data-table></div></div></div>
    </div>`;

    const cols = [['#', null], ['Name', null], ['Price', 'price'], ['1D', 'chg'], ['Market cap', 'cap'], ['Volume', 'vol'], ['1D chart', null]];

    function render() {
      const rows = D.stocks
        .filter(s => tab === 'all' || s.type === tab)
        .filter(s => !sector || s.sector === sector)
        .filter(s => !q || s.sym.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
        .sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir);
      main.querySelector('[data-table]').innerHTML =
        `<div class="trow thead stocks-cols">${cols.map(([l, k], i) => k
          ? `<button class="sortable r ${sort.key === k ? 'sorted' : ''}" data-sort="${k}">${sort.key === k ? `<span aria-hidden="true">${sort.dir < 0 ? '↓' : '↑'}</span>` : ''}${l}</button>`
          : `<span class="${i > 1 ? 'r' : ''}">${l}</span>`).join('')}</div>` +
        (rows.length ? rows.map((s, i) => `
          <a class="trow stocks-cols" href="${N.APP}/trade?m=${encodeURIComponent(s.sym)}">
            <span class="n2">${i + 1}</span>
            <span class="cell-name">${logo(s.sym, s.mark, 'md')}<span class="ellipsis">${esc(s.name)}</span><span class="n2">${esc(s.sym)}</span>${s.type === 'ETF' ? '<span class="badge">ETF</span>' : ''}</span>
            <span class="r">${fmt.usd(s.price)}</span>
            <span class="r">${delta(s.chg)}</span>
            <span class="r">${fmt.compact(s.cap)}</span>
            <span class="r">${fmt.compact(s.vol)}</span>
            <span class="r row" style="justify-content:flex-end">${sparkline(series(s.sym + '1D', 48, s.price, s.chg, 1.2), 96, 28)}</span>
          </a>`).join('') : `<div class="empty t-body">No stocks match “${esc(q)}”.</div>`);
      main.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; sort = { key: k, dir: sort.key === k ? -sort.dir : -1 }; render(); });
    }

    main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; main.querySelectorAll('[data-tab]').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); }); render(); });
    main.querySelector('[data-q]').oninput = e => { q = e.target.value.trim().toLowerCase(); render(); };
    const sb = main.querySelector('[data-sector]');
    sb.onclick = e => {
      e.stopPropagation();
      const ex = sb.parentElement.querySelector('.menu'); if (ex) { ex.remove(); return; }
      const menu = N.h(`<div class="menu" style="left: 0; top: calc(100% + var(--space-8)); min-width: var(--col-xl)">${['', ...sectors].map(s => `<button class="menu-item" data-s="${esc(s)}">${s || 'All sectors'}${s === sector ? `<span class="grow"></span><span class="accent">${icon('check', 18)}</span>` : ''}</button>`).join('')}</div>`);
      sb.parentElement.appendChild(menu);
      menu.onclick = ev => { const b = ev.target.closest('[data-s]'); if (!b) return; sector = b.dataset.s; main.querySelector('[data-sector-label]').textContent = sector || 'All sectors'; sb.classList.toggle('active', !!sector); menu.remove(); render(); };
      setTimeout(() => document.addEventListener('click', function off(ev) { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('click', off); } }), 0);
    };
    render();
  });
})();
