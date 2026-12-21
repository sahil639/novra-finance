(function () {
  const N = window.Novra;
  const { icon, esc } = N;
  const versions = [
    { id: 'V3', title: 'Novra app · chosen concepts', date: 'Dec 22, 2026', href: '/v3/', badge: 'New', pages: [['Home', '/v3/'], ['Stocks', '/v3/stocks'], ['Invest', '/v3/invest'], ['Earn', '/v3/earn'], ['Portfolio', '/v3/portfolio'], ['Profile', '/v3/profile']] },
    { id: 'V2', title: 'Novra app · grouped layout', date: 'Dec 5, 2026', href: '/v2/', badge: 'New', pages: [['Home', '/v2/'], ['Trade', '/v2/trade'], ['Stocks', '/v2/stocks'], ['Invest', '/v2/invest'], ['Earn', '/v2/earn'], ['My Portfolio', '/v2/portfolio'], ['Log in', '/v2/login'], ['Sign up', '/v2/signup']] },
    { id: 'V1', title: 'Novra app', date: 'Dec 4, 2026', href: '/v1/', badge: 'Current', pages: [['Home', '/v1/'], ['Trade', '/v1/trade'], ['Stocks', '/v1/stocks'], ['Invest', '/v1/invest'], ['Earn', '/v1/earn'], ['My Portfolio', '/v1/portfolio'], ['Log in', '/v1/login'], ['Sign up', '/v1/signup']] },
  ];


  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 20)); });
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = N.wordmark; });

  const list = document.querySelector('[data-versions]');
  if (list) list.innerHTML = versions.map(v => `
    <article class="card hub-version">
      <a class="hub-version-main" href="${v.href}">
        <span class="hub-num t-h2">${v.id}</span>
        <span class="col gap-4 grow">
          <span class="row gap-8 wrap"><span class="t-h4">${esc(v.title)}</span><span class="badge ${v.badge === 'New' ? 'accent' : 'success'}">${v.badge === 'New' ? '' : '<span class="dot"></span>'}${v.badge}</span></span>
          <span class="t-small n2">${esc(v.date)}</span>
        </span>
        <span class="btn btn-primary btn-pill hub-open">Open${icon('chevronRight', 16)}</span>
      </a>
      <div class="row gap-8 wrap hub-pages">${v.pages.map(([l, h]) => `<a class="chip" href="${h}">${l}</a>`).join('')}</div>
    </article>`).join('');
})();
