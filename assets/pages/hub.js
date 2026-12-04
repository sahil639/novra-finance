(function () {
  const N = window.Novra;
  const { icon, esc } = N;
  const REPO = 'https://github.com/sahil639/novra-finance/tree/';

  // Newest first. Only versions built on the current design system are served live.
  const versions = [
    {
      id: 'v4', title: 'Novra layout, Uniswap principles', date: 'Dec 4, 2026', status: 'Current', href: '/v4/', live: true,
      desc: 'Back to the original Novra app layout and neon-lime brand, rebuilt on the token design system with Uniswap’s design principles.',
      notes: ['Original sidebar, top bar and page structure restored', 'Novra lime (#dcff34) and ink brand colours', 'Uniswap principles kept: type scale, 4px spacing grid, radii, soft surfaces, swap-style inputs', 'One-click demo login, light and dark themes, mobile bottom bar'],
      pages: [['Home', '/v4/'], ['Trade', '/v4/trade'], ['Stocks', '/v4/stocks'], ['Invest', '/v4/invest'], ['Earn', '/v4/earn'], ['My Portfolio', '/v4/portfolio'], ['Log in', '/v4/login']],
    },
    {
      id: 'v3', title: 'Uniswap clone', date: 'Dec 4, 2026', status: 'Archived', href: REPO + '3e7f054', live: false,
      desc: 'Rebuild that copied Uniswap’s layout and pink accent too closely. Replaced by v4.',
      notes: ['Introduced the token design system and design system page', 'Top-nav layout and pink accent dropped in v4', 'Opens the source snapshot.'],
    },
    {
      id: 'v2', title: 'Lime and ink redesign', date: 'Dec 3, 2026', status: 'Archived', href: REPO + '0e96195', live: false,
      desc: 'First Uniswap-inspired pass in Novra’s lime and ink colours, on top of the compiled original pages.',
      notes: ['Redesigned Home, Portfolio and Trade; added Stocks', 'Email and password sign-up flow (replaced later)', 'Predates the design system, so it isn’t served live. Opens the source snapshot.'],
    },
    {
      id: 'v1', title: 'Original screens', date: 'Dec 2, 2026', status: 'Archived', href: REPO + '5dd42c0', live: false,
      desc: 'Mirror of the original novra-screens prototype: Home, Trade, Invest, Earn and Portfolio.',
      notes: ['Static copy of the original compiled pages', 'Predates the design system, so it isn’t served live. Opens the source snapshot.'],
    },
  ];


  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 20)); });
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = N.brandMark + '<span class="brand-word">novra</span>'; });

  document.querySelector('[data-versions]').innerHTML = versions.map(v => `
    <article class="card hub-version">
      <a class="hub-version-main" href="${v.href}" ${v.live ? '' : 'target="_blank" rel="noopener"'}>
        <span class="hub-num t-h2">${v.id}</span>
        <span class="col gap-8 grow">
          <span class="row gap-8 wrap"><span class="t-h4">${esc(v.title)}</span><span class="badge ${v.live ? 'success' : ''}">${v.live ? '<span class="dot"></span>' : ''}${v.status}</span></span>
          <span class="t-small n2">${esc(v.date)}</span>
          <span class="t-body n2">${esc(v.desc)}</span>
          <ul class="ds-notes t-small n2">${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
        </span>
        <span class="btn ${v.live ? 'btn-primary' : 'btn-ghost'} btn-pill hub-open">${v.live ? 'Open' : 'View source'}${icon(v.live ? 'chevronRight' : 'arrowUpRight', 16)}</span>
      </a>
      ${v.pages ? `<div class="row gap-8 wrap hub-pages">${v.pages.map(([l, h]) => `<a class="chip" href="${h}">${l}</a>`).join('')}</div>` : ''}
    </article>`).join('');
})();
