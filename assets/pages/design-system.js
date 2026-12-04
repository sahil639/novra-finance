(function () {
  const N = window.Novra;
  const { icon, esc } = N;
  const root = document.documentElement;
  const v = name => getComputedStyle(root).getPropertyValue(name).trim();

  // Icons + brand placeholders
  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 20)); });
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = N.brandMark + '<span class="brand-word">novra</span>'; });

  // Theme switch
  const seg = document.querySelector('[data-theme-seg]');
  function renderSeg() {
    const p = N.themePref();
    seg.innerHTML = [['system', 'monitor', 'System'], ['light', 'sun', 'Light'], ['dark', 'moon', 'Dark']].map(([k, i, l]) => `<button class="pill ${p === k ? 'active' : ''}" data-t="${k}" aria-pressed="${p === k}" title="${l}">${icon(i, 16)}<span class="sr-only">${l}</span></button>`).join('');
  }
  seg.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; N.store.set('novra.theme', b.dataset.t); N.applyTheme(); renderSeg(); });
  renderSeg();

  // Type scale
  const scale = [
    ['t-display', 'Display', 'display', 'Display', 'Landing hero only'],
    ['t-h1', 'Heading 1', 'h1', 'Display', 'Page balances, key prices'],
    ['t-h2', 'Heading 2', 'h2', 'Display', 'Page titles, amounts'],
    ['t-h3', 'Heading 3', 'h3', 'Display', 'Section titles, tabs'],
    ['t-h4', 'Heading 4', 'h4', 'Display', 'Card titles'],
    ['t-h5', 'Heading 5', 'h5', 'Display', 'Modal titles, list titles'],
    ['t-h6', 'Heading 6', 'h6', 'Display', 'Small card titles'],
    ['t-body-lg', 'Body large', 'body-lg', 'Body', 'Lead paragraphs, nav tabs'],
    ['t-body', 'Body', 'body', 'Body', 'Default text, table cells'],
    ['t-small', 'Small', 'small', 'Body', 'Secondary text, detail lines'],
    ['t-caption', 'Caption', 'caption', 'Body', 'Hints, badges, axis labels'],
    ['t-label-lg', 'Label large', 'label-lg', 'Body', 'Large buttons, token pills'],
    ['t-label', 'Label', 'label', 'Body', 'Buttons, menu items'],
    ['t-label-sm', 'Label small', 'label-sm', 'Body', 'Pills, chips, small buttons'],
  ];
  function renderType() {
    document.querySelector('[data-type-scale]').innerHTML =
      `<div class="trow thead ds-type-cols"><span>Class / token</span><span>Example</span><span class="r">Size / line</span><span class="r">Weight</span><span class="r">Tracking</span></div>` +
      scale.map(([cls, name, tok, font, use]) => {
        const probe = document.createElement('span'); probe.className = cls; probe.textContent = 'x'; probe.style.position = 'absolute'; probe.style.visibility = 'hidden'; document.body.appendChild(probe);
        const cs = getComputedStyle(probe); const out = { size: cs.fontSize, lh: cs.lineHeight, w: cs.fontWeight, ls: v('--text-' + tok + '-ls') || '0em' }; probe.remove();
        return `<div class="trow ds-type-cols"><span class="col"><code class="ds-code">.${cls}</code><span class="t-caption n2 mt-4">${font} · ${esc(use)}</span></span><span class="${cls} ellipsis">${name}</span><span class="r t-small tnum">${out.size} / ${out.lh}</span><span class="r t-small tnum">${out.w}</span><span class="r t-small tnum">${out.ls}</span></div>`;
      }).join('');
  }

  // Swatches
  const groups = [
    ['Surfaces', 'Backgrounds and fills', ['bg-page', 'surface1', 'surface1-hovered', 'surface2', 'surface2-hovered', 'surface3', 'surface3-hovered', 'surface3-solid']],
    ['Neutrals', 'Text and icons', ['neutral1', 'neutral1-hovered', 'neutral2', 'neutral3']],
    ['Brand', 'Novra lime, ink and their supporting tones', ['accent1', 'accent1-hovered', 'accent2', 'accent2-hovered', 'accent2-solid', 'accent-text', 'on-accent', 'chart-brand', 'ink', 'ink-raised', 'on-ink', 'on-ink-muted']],
    ['Status', 'Gains, warnings, losses and errors', ['success', 'success-secondary', 'warning', 'warning-secondary', 'critical', 'critical-hovered', 'critical-secondary', 'scrim']],
    ['Asset marks', 'Logo and avatar fills', Array.from({ length: 12 }, (_, i) => 'mark-' + (i + 1))],
  ];
  function toHex(c) {
    const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c;
    const [r, g, b, a] = m[1].split(',').map(s => parseFloat(s));
    const hex = '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();
    return a !== undefined && a < 1 ? `${hex} · ${Math.round(a * 100)}%` : hex;
  }
  function resolved(tok) { const p = document.createElement('i'); p.style.color = `var(--${tok})`; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }
  function renderSwatches() {
    document.querySelector('[data-swatches]').innerHTML = groups.map(([g, d, toks]) => `
      <h3 class="t-h4 mt-32">${g}</h3><p class="t-small n2 mt-4">${d}</p>
      <div class="ds-swatches mt-16">${toks.map(t => `<div class="ds-swatch"><div class="ds-chip" style="background: var(--${t})"></div><div class="ds-swatch-meta"><div class="t-label-sm">${t.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</div><code class="ds-code">--${t}</code><div class="t-caption n2 tnum">${toHex(resolved(t))}</div></div></div>`).join('')}</div>`).join('');
  }

  // Spacing, radius, shadow, breakpoints
  const spaces = [2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96];
  document.querySelector('[data-spacing]').innerHTML = spaces.map(s => `<div class="row gap-16"><code class="ds-code ds-key">--space-${s}</code><span class="ds-bar" style="width: var(--space-${s})"></span><span class="t-small n2 tnum">${s}px</span></div>`).join('');
  const sizes = [
    ['size-icon-sm', 'Small icons in pills and deltas'], ['size-icon', 'Default icons'], ['size-icon-lg', 'Bottom bar and large icons'],
    ['size-control-sm', 'Small buttons, pills, chips'], ['size-control', 'Default buttons, search, icon buttons'], ['size-control-lg', 'Large CTAs, inputs'],
    ['size-avatar-sm', 'Logo in token pill'], ['size-avatar-md', 'Logo in lists'], ['size-avatar', 'Default logo'], ['size-avatar-lg', 'Header logo, flip button'],
    ['size-row', 'Table row height'], ['size-nav-item', 'Sidebar row'], ['size-topbar', 'Top bar height'], ['width-sidebar', 'Sidebar width'], ['width-book', 'Order book column'], ['width-order', 'Order form column'], ['width-app', 'App content max width'], ['size-donut', 'Donut charts'], ['size-switch', 'Switch width'], ['size-tile-sm', 'Small tiles'], ['size-tile', 'Product tiles'], ['size-specimen', 'Specimen blocks'],
    ['col-xs', 'Narrow numeric column'], ['col-sm', 'Numeric column'], ['col-md', 'Price or chart column'], ['col-lg', 'Wide numeric column'], ['col-xl', 'Name column minimum'],
    ['width-field', 'Inline search and filters'], ['width-menu', 'Dropdown menus'], ['width-search', 'Nav search'], ['width-modal', 'Modals, order panel'], ['width-panel', 'Buy card'],
    ['width-text', 'Readable paragraph width'], ['width-table', 'Minimum width of scrolling tables'], ['width-content', 'Page content'], ['width-wide', 'Wide pages (Trade)'],
    ['border-width', 'Hairlines and outlines'], ['border-width-strong', 'Focus outline'], ['focus-ring', 'Input focus halo'],
  ];
  document.querySelector('[data-sizes]').innerHTML = `<div class="trow thead ds-bp-cols"><span>Token</span><span class="r">Value</span><span>Use</span></div>` +
    sizes.map(([t, u]) => `<div class="trow ds-bp-cols"><code class="ds-code">--${t}</code><span class="r tnum t-small">${v('--' + t)}</span><span class="t-small n2">${u}</span></div>`).join('');
  const radii = [['4', 'Badges, kbd'], ['8', 'Buttons, inputs, menu rows'], ['12', 'Amount panels, large buttons'], ['16', 'Cards, wells, tables, menus'], ['20', 'Modals'], ['full', 'Pills, avatars']];
  document.querySelector('[data-radius]').innerHTML = radii.map(([r, u]) => `<div class="col gap-8"><div class="ds-radius" style="border-radius: var(--radius-${r})"></div><code class="ds-code">--radius-${r}</code><span class="t-caption n2">${u}</span></div>`).join('');
  document.querySelector('[data-shadow]').innerHTML = [['short', 'Raised controls'], ['medium', 'Hover, focus'], ['large', 'Menus, modals, toasts']].map(([s, u]) => `<div class="ds-shadow" style="box-shadow: var(--shadow-${s})"><code class="ds-code">--shadow-${s}</code><span class="t-small n2">${u}</span></div>`).join('');
  document.querySelector('[data-bps]').innerHTML = `<div class="trow thead ds-bp-cols"><span>Token</span><span class="r">Width</span><span>What changes</span></div>` + [
    ['xs', 'Amount input shrinks, 4-column grids become 2'],
    ['sm', 'Reserved for dense tables'],
    ['md', 'Nav tabs become the bottom bar, modals become sheets, H1–H3 step down, 2- and 3-column grids stack'],
    ['lg', 'Search moves into an icon, trade and portfolio sidebars stack under the content'],
    ['xl', 'Search narrows to 280px'],
  ].map(([k, d]) => `<div class="trow ds-bp-cols"><code class="ds-code">--bp-${k}</code><span class="r tnum">${v('--bp-' + k)}</span><span class="t-small n2">${d}</span></div>`).join('');

  // Icons
  document.querySelector('[data-icons]').innerHTML = N.iconNames.map(n => `<div class="ds-icon">${icon(n, 24)}<span class="t-caption n2">${n}</span></div>`).join('');

  // Buttons matrix
  const kinds = [['btn-primary', 'Primary'], ['btn-ink', 'Ink'], ['btn-soft', 'Soft'], ['btn-secondary', 'Secondary'], ['btn-ghost', 'Ghost'], ['btn-success', 'Success'], ['btn-critical', 'Critical']];
  document.querySelector('[data-buttons]').innerHTML = `<div class="ds-state-row t-caption n2"><span></span><span>Default</span><span>Hover (forced)</span><span>Active (forced)</span><span>Disabled</span></div>` +
    kinds.map(([k, l]) => `<div class="ds-state-row"><span class="t-label-sm">${l}</span><button class="btn ${k}">${l}</button><button class="btn ${k} is-hover">${l}</button><button class="btn ${k} is-active">${l}</button><button class="btn ${k}" disabled>${l}</button></div>`).join('');

  // Deltas, logos, table deltas
  document.querySelector('[data-deltas]').innerHTML = N.delta(3.42, 't-body') + N.delta(-2.18, 't-body') + `<span class="t-h3 row gap-8">$142.18 ${N.delta(3.42, 't-body-lg')}</span>`;
  document.querySelector('[data-logos]').innerHTML = N.logo('BTC', 1, 'sm') + N.logo('ETH', 2, 'md') + N.logo('NVDA', 7) + N.logo('AAPL', 5, 'lg') + N.logo('NC', 4, 'lg', true);
  document.querySelectorAll('[data-delta]').forEach(el => { el.innerHTML = N.delta(+el.dataset.delta); });

  // Interactions
  document.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'));
  document.querySelector('[data-demo-modal]').onclick = () => {
    const m = N.modal({ title: 'Example modal', body: '<div class="col gap-16"><p class="t-body n2">Modals hold one focused task. Press Escape or tap outside to close.</p><button class="btn btn-primary btn-lg btn-full" data-close>Got it</button></div>' });
    return m;
  };
  document.querySelector('[data-demo-toast]').onclick = () => N.toast('Order placed', 'Bought 0.7026 NVDA');
  const d = N.series('ds', 80, 142.18, 3.42, 1.2);
  N.lineChart(document.querySelector('[data-demo-line]'), { data: d, height: 180, label: 'Line chart demo' });
  N.candleChart(document.querySelector('[data-demo-candles]'), { candles: N.toCandles(N.series('dsc', 48, 142.18, -2, 1.4), 'dsc'), height: 180 });

  function renderLive() { renderType(); renderSwatches(); }
  renderLive();
  document.addEventListener('novra:theme', renderSwatches);
  window.addEventListener('resize', () => { clearTimeout(window._dsT); window._dsT = setTimeout(renderType, 200); });
})();
