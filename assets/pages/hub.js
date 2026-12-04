(function () {
  const N = window.Novra;
  const { icon, esc } = N;
  const versions = [
    {
      id: 'v4', title: 'Novra app', date: 'Dec 4, 2026', href: '/v4/',
      pages: [['Home', '/v4/'], ['Trade', '/v4/trade'], ['Stocks', '/v4/stocks'], ['Invest', '/v4/invest'], ['Earn', '/v4/earn'], ['My Portfolio', '/v4/portfolio'], ['Log in', '/v4/login'], ['Sign up', '/v4/signup']],
    },
  ];

  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 20)); });
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = N.brandMark + '<span class="brand-word">novra</span>'; });

  document.querySelector('[data-versions]').innerHTML = versions.map(v => `
    <article class="card hub-version">
      <a class="hub-version-main" href="${v.href}">
        <span class="hub-num t-h2">${v.id}</span>
        <span class="col gap-4 grow">
          <span class="row gap-8 wrap"><span class="t-h4">${esc(v.title)}</span><span class="badge success"><span class="dot"></span>Current</span></span>
          <span class="t-small n2">${esc(v.date)}</span>
        </span>
        <span class="btn btn-primary btn-pill hub-open">Open${icon('chevronRight', 16)}</span>
      </a>
      <div class="row gap-8 wrap hub-pages">${v.pages.map(([l, h]) => `<a class="chip" href="${h}">${l}</a>`).join('')}</div>
    </article>`).join('');
})();
