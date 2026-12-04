/* Novra core runtime: theme, demo auth, navigation, icons, charts, overlays.
   Every visual comes from classes in /assets/novra.css. */
(function () {
  'use strict';

  const APP = '/v3';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } },
  };

  /* ---------- Theme ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function themePref() { return store.get('novra.theme', 'system'); }
  function applyTheme() {
    const p = themePref();
    const dark = p === 'dark' || (p === 'system' && mq.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.dispatchEvent(new CustomEvent('novra:theme'));
  }
  mq.addEventListener && mq.addEventListener('change', applyTheme);
  applyTheme();

  /* ---------- Demo auth (one click, nothing sent anywhere) ---------- */
  const DEMO_USER = { name: 'Alex Morgan', handle: 'alex.novra', initials: 'AM' };
  const auth = {
    user() { return store.get('novra.user', null); },
    login() { store.set('novra.user', DEMO_USER); document.dispatchEvent(new CustomEvent('novra:auth')); },
    logout() { store.del('novra.user'); document.dispatchEvent(new CustomEvent('novra:auth')); },
  };

  /* ---------- Helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const fmt = {
    usd(n, d) {
      const dec = d !== undefined ? d : (Math.abs(n) >= 1 ? 2 : 4);
      return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    },
    compact(n) {
      const a = Math.abs(n);
      if (a >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
      if (a >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
      if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
      if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
      return fmt.usd(n);
    },
    num(n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); },
    pct(n, d) { return Math.abs(n).toFixed(d === undefined ? 2 : d) + '%'; },
    signedPct(n) { return (n >= 0 ? '+' : '-') + Math.abs(n).toFixed(2) + '%'; },
  };

  // Deterministic random so charts look the same on every load
  function rng(seed) {
    let s = 0;
    for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Random walk that ends exactly at `end` and moves `changePct` over the series
  function series(seed, n, end, changePct, vol) {
    const r = rng(seed);
    const start = end / (1 + changePct / 100);
    const raw = [0];
    for (let i = 1; i < n; i++) raw.push(raw[i - 1] + (r() - 0.5) * (vol || 1));
    const drift = raw[n - 1];
    return raw.map((v, i) => {
      const t = i / (n - 1);
      return start + (end - start) * t + (v - drift * t) * end * 0.012;
    });
  }

  /* ---------- Icons (24px grid, 1.75 stroke) ---------- */
  const P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    arrowDown: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1Z"/>',
    trade: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    stocks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
    invest: '<path d="M12 2 3 7v2h18V7Z"/><path d="M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 21h18"/>',
    earn: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
    portfolio: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/>',
    wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M21 11h-5a2 2 0 0 0 0 4h5Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
    candles: '<path d="M7 4v16M17 4v16"/><rect x="5" y="8" width="4" height="7" rx="1"/><rect x="15" y="6" width="4" height="9" rx="1"/>',
    line: '<path d="M3 17l5-5 4 3 9-9"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5"/>',
  };
  function icon(name, size, cls) {
    const s = size || 20;
    return `<svg class="${cls || ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
  }
  function deltaArrow(v) {
    return v >= 0
      ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 7l6 9H6z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 17l-6-9h12z"/></svg>';
  }
  function delta(v, cls) {
    return `<span class="delta ${v >= 0 ? 'up' : 'down'} ${cls || ''}">${deltaArrow(v)}${fmt.pct(v)}</span>`;
  }
  const brandMark = '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9.5 23V9h2.6l7.4 9.6V9h2.6v14h-2.6l-7.4-9.6V23z" fill="var(--on-accent)"/></svg>';

  // Logo chip for an asset: colour comes from the --mark-* palette
  function logo(sym, mark, size, square) {
    const base = sym.replace(/-.*$/, '');
    const label = base.slice(0, size === 'sm' ? 1 : size === 'lg' ? 4 : 3);
    return `<span class="logo ${size || ''} ${square ? 'sq' : ''}" style="background: var(--mark-${mark || 5})" aria-hidden="true">${esc(label)}</span>`;
  }

  /* ---------- Overlays ---------- */
  function modal(opts) {
    const scrim = h(`<div class="scrim ${opts.sheet ? 'sheet' : ''}" role="presentation"></div>`);
    const box = h(`<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Dialog')}" ${opts.width ? `style="max-width:${opts.width}"` : ''}>
      ${opts.title !== undefined ? `<div class="modal-head"><div class="t-h5">${esc(opts.title)}</div><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>` : ''}
      <div class="modal-body"></div></div>`);
    const body = box.querySelector('.modal-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    scrim.appendChild(box);
    const prev = document.activeElement;
    function close() { scrim.remove(); document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); opts.onClose && opts.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    scrim.addEventListener('click', e => { if (e.target === scrim || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(scrim);
    const f = box.querySelector('[autofocus], input, button:not([data-close])');
    f && f.focus();
    return { el: box, body, close };
  }
  let toastTimer;
  function toast(title, sub, kind) {
    $$('.toast').forEach(t => t.remove());
    const t = h(`<div class="toast" role="status"><span class="${kind === 'error' ? 'down' : 'up'}">${icon(kind === 'error' ? 'alert' : 'check', 24)}</span><div><div class="t-label">${esc(title)}</div>${sub ? `<div class="t-small n2">${esc(sub)}</div>` : ''}</div></div>`);
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 4000);
  }

  function loginModal(onDone) {
    const m = modal({
      title: 'Log in',
      body: `<div class="col gap-16">
          <div class="col gap-8 text-center" style="padding: var(--space-16) 0 var(--space-8)">
            <div class="row center accent">${brandMark}</div>
            <div class="t-h3 mt-8">Welcome to Novra</div>
            <div class="t-small n2">This is a demo. One click logs you in with a sample account. No email or password needed.</div>
          </div>
          <button class="btn btn-primary btn-lg btn-full" data-login autofocus>Log in</button>
          <div class="t-caption n3 text-center">Nothing is sent or stored outside this browser.</div>
        </div>`,
    });
    m.body.querySelector('[data-login]').addEventListener('click', () => {
      auth.login(); m.close(); toast('Logged in', 'Welcome back, ' + DEMO_USER.name.split(' ')[0]);
      onDone && onDone();
    });
    return m;
  }

  /* ---------- Navigation ---------- */
  const TABS = [
    { id: 'home', label: 'Home', href: APP + '/', icon: 'home' },
    { id: 'trade', label: 'Trade', href: APP + '/trade', icon: 'trade' },
    { id: 'stocks', label: 'Stocks', href: APP + '/stocks', icon: 'stocks' },
    { id: 'invest', label: 'Invest', href: APP + '/invest', icon: 'invest' },
    { id: 'earn', label: 'Earn', href: APP + '/earn', icon: 'earn' },
    { id: 'portfolio', label: 'Portfolio', href: APP + '/portfolio', icon: 'portfolio' },
  ];

  function renderNav(active) {
    const nav = h(`<nav class="nav" aria-label="Main">
      <div class="nav-left">
        <a class="brand" href="${APP}/" aria-label="Novra home">${brandMark}<span class="brand-word">novra</span></a>
        <div class="nav-tabs">${TABS.filter(t => t.id !== 'home').map(t => `<a class="nav-tab ${t.id === active ? 'active' : ''}" href="${t.href}" ${t.id === active ? 'aria-current="page"' : ''}>${t.label}</a>`).join('')}</div>
      </div>
      <div class="nav-center">
        <label class="search" data-search>
          ${icon('search', 20)}
          <input type="search" placeholder="Search stocks, markets and funds" aria-label="Search" autocomplete="off">
          <span class="kbd">/</span>
        </label>
      </div>
      <div class="nav-right">
        <button class="icon-btn nav-search-icon" data-open-search aria-label="Search">${icon('search', 24)}</button>
        <div style="position:relative"><button class="icon-btn" data-settings aria-label="Preferences" aria-haspopup="menu">${icon('settings', 22)}</button></div>
        <div data-acct></div>
      </div>
    </nav>`);
    document.body.prepend(nav);

    const bar = h(`<nav class="bottom-bar" aria-label="Main">${TABS.filter(t => t.id !== 'invest').map(t => `<a href="${t.href}" class="${t.id === active ? 'active' : ''}">${icon(t.icon, 24)}<span>${t.label}</span></a>`).join('')}</nav>`);
    document.body.appendChild(bar);
    document.body.classList.add('has-bottom-bar');

    window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 0), { passive: true });

    function renderAcct() {
      const slot = nav.querySelector('[data-acct]');
      const u = auth.user();
      slot.innerHTML = u
        ? `<div style="position:relative"><button class="account" data-acct-btn aria-haspopup="menu">
             <span class="logo md" style="background: var(--mark-10)">${esc(u.initials)}</span>
             <span class="acct-name t-label">${esc(u.handle)}</span></button></div>`
        : `<button class="btn btn-soft btn-pill" data-login>Log in</button>`;
    }
    renderAcct();
    document.addEventListener('novra:auth', renderAcct);

    nav.addEventListener('click', e => {
      if (e.target.closest('[data-login]')) loginModal();
      const ab = e.target.closest('[data-acct-btn]');
      if (ab) openMenu(ab, acctMenu());
      const sb = e.target.closest('[data-settings]');
      if (sb) openMenu(sb, settingsMenu());
      if (e.target.closest('[data-open-search]')) openSearchModal();
    });

    // Search
    const input = nav.querySelector('[data-search] input');
    wireSearch(nav.querySelector('[data-search]'), input);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        if (getComputedStyle(nav.querySelector('.nav-center')).display === 'none') openSearchModal(); else input.focus();
      }
    });
  }

  let openMenuEl = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
  function openMenu(anchor, el) {
    if (openMenuEl && openMenuEl._anchor === anchor) { closeMenu(); return; }
    closeMenu();
    el._anchor = anchor;
    el.style.right = '0'; el.style.top = 'calc(100% + var(--space-8))';
    anchor.parentElement.appendChild(el);
    openMenuEl = el;
    setTimeout(() => document.addEventListener('click', function off(ev) {
      if (!el.contains(ev.target) || ev.target.closest('[data-menu-close]')) { closeMenu(); document.removeEventListener('click', off); }
    }), 0);
  }
  function acctMenu() {
    const u = auth.user();
    const el = h(`<div class="menu" role="menu">
      <div class="row gap-12" style="padding: var(--space-8) var(--space-12) var(--space-12)">
        <span class="logo" style="background: var(--mark-10)">${esc(u.initials)}</span>
        <div><div class="t-label">${esc(u.name)}</div><div class="t-small n2">${esc(u.handle)}</div></div>
      </div>
      <a class="menu-item" href="${APP}/portfolio" role="menuitem">${icon('portfolio')}Portfolio</a>
      <a class="menu-item" href="/design-system" role="menuitem">${icon('grid')}Design system</a>
      <a class="menu-item" href="/" role="menuitem">${icon('book')}All versions</a>
      <div class="menu-sep"></div>
      <button class="menu-item" data-logout data-menu-close role="menuitem">${icon('logout')}Log out</button>
    </div>`);
    el.querySelector('[data-logout]').addEventListener('click', () => { auth.logout(); toast('Logged out'); });
    return el;
  }
  function settingsMenu() {
    const p = themePref();
    const opt = (v, i, l) => `<button class="pill ${p === v ? 'active' : ''}" data-theme="${v}" aria-pressed="${p === v}">${icon(i, 16)}<span class="sr-only">${l}</span></button>`;
    const el = h(`<div class="menu" role="menu">
      <div class="t-label-sm n2" style="padding: var(--space-8) var(--space-12)">Preferences</div>
      <div class="row between" style="padding: var(--space-8) var(--space-12)">
        <span class="t-body">Theme</span>
        <div class="seg">${opt('system', 'monitor', 'System')}${opt('light', 'sun', 'Light')}${opt('dark', 'moon', 'Dark')}</div>
      </div>
      <div class="menu-sep"></div>
      <a class="menu-item" href="/design-system">${icon('grid')}Design system</a>
      <a class="menu-item" href="/">${icon('book')}All versions</a>
    </div>`);
    $$('[data-theme]', el).forEach(b => b.addEventListener('click', () => {
      store.set('novra.theme', b.dataset.theme); applyTheme();
      $$('[data-theme]', el).forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
    }));
    return el;
  }

  /* ---------- Search ---------- */
  function searchIndex() {
    const D = window.NovraData;
    if (!D) return [];
    return [
      ...D.markets.map(m => ({ sym: m.sym, name: m.name, mark: m.mark, price: m.price, chg: m.chg, href: APP + '/trade?m=' + encodeURIComponent(m.sym), kind: 'Perp' })),
      ...D.stocks.map(s => ({ sym: s.sym, name: s.name, mark: s.mark, price: s.price, chg: s.chg, href: APP + '/trade?m=' + encodeURIComponent(s.sym), kind: s.type })),
      ...D.products.map(p => ({ sym: p.initials, name: p.name, mark: p.mark, href: APP + '/invest#' + p.id, kind: 'Fund' })),
    ];
  }
  function resultsHtml(q) {
    const all = searchIndex();
    const ql = q.trim().toLowerCase();
    const list = (ql ? all.filter(x => x.sym.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql)) : all.filter(x => x.chg !== undefined).slice(0, 6)).slice(0, 8);
    if (!list.length) return `<div class="empty t-small">No results for “${esc(q)}”</div>`;
    return `<div class="t-label-sm n2" style="padding: var(--space-8)">${ql ? 'Results' : 'Popular'}</div>` + list.map(x => `
      <a class="menu-item" href="${x.href}">
        ${logo(x.sym, x.mark, 'md', x.kind === 'Fund')}
        <div class="grow"><div class="t-label ellipsis">${esc(x.name)}</div><div class="t-small n2">${esc(x.sym)} · ${esc(x.kind)}</div></div>
        ${x.price !== undefined ? `<div class="r"><div class="t-body tnum">${fmt.usd(x.price)}</div>${delta(x.chg, 't-small')}</div>` : ''}
      </a>`).join('');
  }
  function wireSearch(wrap, input) {
    let box;
    function show() {
      if (!box) { box = h('<div class="search-results"></div>'); wrap.appendChild(box); }
      box.innerHTML = resultsHtml(input.value);
    }
    input.addEventListener('focus', show);
    input.addEventListener('input', show);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const a = box && box.querySelector('a'); if (a) location.href = a.href; }
      if (e.key === 'Escape') input.blur();
    });
    input.addEventListener('blur', () => setTimeout(() => { if (box) { box.remove(); box = null; } }, 150));
  }
  function openSearchModal() {
    const m = modal({ title: 'Search', sheet: true, body: `<label class="search" style="width:100%">${icon('search')}<input type="search" placeholder="Search stocks, markets and funds" autofocus></label><div data-res class="mt-8"></div>` });
    const input = m.body.querySelector('input'), res = m.body.querySelector('[data-res]');
    const upd = () => { res.innerHTML = resultsHtml(input.value); };
    input.addEventListener('input', upd); upd(); input.focus();
  }

  /* ---------- Charts ---------- */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  // Area/line chart with crosshair. opts: { data, height, color, labels(i)->string, onHover(i|null) }
  function lineChart(el, opts) {
    const data = opts.data, n = data.length;
    const H = opts.height || 300;
    el.classList.add('chart'); el.style.height = H + 'px';
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    function draw() {
      const W = el.clientWidth || 600;
      const min = Math.min(...data), max = Math.max(...data), pad = (max - min) * 0.12 || 1;
      const y = v => H - 8 - ((v - (min - pad)) / ((max + pad) - (min - pad))) * (H - 16);
      const x = i => (i / (n - 1)) * W;
      const color = opts.color || (data[n - 1] >= data[0] ? 'var(--success)' : 'var(--critical)');
      let d = '';
      data.forEach((v, i) => { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(opts.label || 'Price chart')}">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.16"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
        ${opts.baseline !== false ? `<line x1="0" x2="${W}" y1="${y(data[0])}" y2="${y(data[0])}" stroke="var(--surface3)" stroke-dasharray="2 4"/>` : ''}
        <path d="${d} L${W} ${H} L0 ${H} Z" fill="url(#${id})"/>
        <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <g data-x style="display:none"><line y1="0" y2="${H}" stroke="var(--neutral3)" stroke-dasharray="3 3"/><circle r="5" fill="${color}" stroke="var(--surface1)" stroke-width="2"/></g>
      </svg>`;
      const g = el.querySelector('[data-x]'), ln = g.querySelector('line'), c = g.querySelector('circle');
      function move(clientX) {
        const r = el.getBoundingClientRect();
        const i = Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1))));
        g.style.display = ''; ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i)); c.setAttribute('cx', x(i)); c.setAttribute('cy', y(data[i]));
        opts.onHover && opts.onHover(i);
      }
      function leave() { g.style.display = 'none'; opts.onHover && opts.onHover(null); }
      el.onpointermove = e => move(e.clientX);
      el.onpointerdown = e => move(e.clientX);
      el.onpointerleave = leave;
    }
    draw();
    if (el._ro) el._ro.disconnect();
    el._ro = new ResizeObserver(() => { if (el._w !== el.clientWidth) { el._w = el.clientWidth; draw(); } });
    el._ro.observe(el);
    return { redraw: draw };
  }

  // Candlestick chart. candles: [{o,h,l,c}]
  function candleChart(el, opts) {
    const cs = opts.candles, H = opts.height || 300;
    el.classList.add('chart'); el.style.height = H + 'px';
    function draw() {
      const W = el.clientWidth || 600;
      const lo = Math.min(...cs.map(c => c.l)), hi = Math.max(...cs.map(c => c.h)), pad = (hi - lo) * 0.08;
      const y = v => H - 8 - ((v - (lo - pad)) / ((hi + pad) - (lo - pad))) * (H - 16);
      const step = W / cs.length, bw = Math.max(1, step * 0.62);
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(opts.label || 'Candlestick chart')}">${cs.map((c, i) => {
        const up = c.c >= c.o, col = up ? 'var(--success)' : 'var(--critical)', cx = i * step + step / 2;
        const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
        return `<line x1="${cx}" x2="${cx}" y1="${y(c.h)}" y2="${y(c.l)}" stroke="${col}" stroke-width="1"/><rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${Math.max(1, bot - top)}" fill="${col}" rx="1"/>`;
      }).join('')}</svg>`;
      el.onpointermove = e => { const r = el.getBoundingClientRect(); const i = Math.max(0, Math.min(cs.length - 1, Math.floor(((e.clientX - r.left) / r.width) * cs.length))); opts.onHover && opts.onHover(i); };
      el.onpointerleave = () => opts.onHover && opts.onHover(null);
    }
    draw();
    if (el._ro) el._ro.disconnect();
    el._ro = new ResizeObserver(() => { if (el._w !== el.clientWidth) { el._w = el.clientWidth; draw(); } });
    el._ro.observe(el);
    return { redraw: draw };
  }
  function toCandles(seriesData, seed) {
    const r = rng(seed + 'c'), out = [];
    for (let i = 1; i < seriesData.length; i++) {
      const o = seriesData[i - 1], c = seriesData[i], w = Math.abs(c - o) + c * 0.002;
      out.push({ o, c, h: Math.max(o, c) + r() * w * 0.8, l: Math.min(o, c) - r() * w * 0.8 });
    }
    return out;
  }
  function sparkline(data, w, hgt) {
    const W = w || 120, H = hgt || 32, n = data.length;
    const min = Math.min(...data), max = Math.max(...data);
    const pts = data.map((v, i) => `${((i / (n - 1)) * W).toFixed(1)},${(H - 2 - ((v - min) / (max - min || 1)) * (H - 4)).toFixed(1)}`).join(' ');
    const col = data[n - 1] >= data[0] ? 'var(--success)' : 'var(--critical)';
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  }

  function footer() {
    document.body.appendChild(h(`<footer class="footer">
      <div class="row gap-8 accent">${brandMark}<span class="n2">© 2026 Novra · Prototype. All figures are sample data.</span></div>
      <div class="row gap-24 wrap"><a href="/">All versions</a><a href="/design-system">Design system</a><a href="${APP}/login">Log in</a></div>
    </footer>`));
  }

  function mount(active, render) {
    renderNav(active);
    const main = $('main') || document.body.appendChild(h('<main></main>'));
    render(main);
    footer();
  }

  window.Novra = { APP, store, auth, $, $$, h, esc, fmt, rng, series, icon, delta, logo, brandMark, modal, toast, loginModal, lineChart, candleChart, toCandles, sparkline, mount, cssVar, applyTheme, themePref };
})();
