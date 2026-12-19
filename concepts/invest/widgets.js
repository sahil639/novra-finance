/* Shared pieces for Invest C and D (widget style). Needs NC + INV. Sample data only. */
(function () {
  'use strict';
  const { icon, esc, money, fmt } = NC;
  document.documentElement.classList.add('wg-root');

  // Category colours from the reference palette
  const TONE = { 'Fixed income': '#f08a00', 'Mutual funds': '#8a2be2', 'Index funds': '#1cbdf0', 'ETFs': '#14a85b', 'Pre-IPO': '#141414' };
  const tone = d => TONE[d.cat] || '#141414';
  const mark = (d, size) => `<span class="wg-mark" style="background:${tone(d)};color:#fff;${size ? `width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.3)}px` : ''}">${esc(d.initials)}</span>`;
  const dots = `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>`;
  const pager = (n, on) => `<div class="wg-dots">${Array.from({ length: n }, (_, i) => `<i class="${i === on ? 'on' : ''}"></i>`).join('')}</div>`;

  function statusTag(d) {
    if (INV.closed(d)) return '<span class="wg-tag grey">Fully subscribed</span>';
    if (d.status === 'Closing soon') return `<span class="wg-tag orange">${icon('clock', 14)}Closing soon</span>`;
    return '<span class="wg-tag green">Open</span>';
  }

  // Smooth line through points (Catmull-Rom → Bezier)
  function smooth(pts) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)}, ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }
  // Two-line chart: a (purple) above b (orange), highlight one index
  function lines(a, b, labels, hi, legend) {
    const W = 600, H = 190, all = a.concat(b), lo = Math.min(...all), up = Math.max(...all), pad = (up - lo) * 0.18 || 1;
    const x = i => (i / (a.length - 1)) * W, y = v => H - 10 - ((v - lo + pad) / (up - lo + 2 * pad)) * (H - 20);
    const pa = a.map((v, i) => [x(i), y(v)]), pb = b.map((v, i) => [x(i), y(v)]);
    const hx = x(hi * (a.length - 1) / (labels.length - 1));
    const ia = Math.round(hi * (a.length - 1) / (labels.length - 1));
    return `<div class="wg-chart"><div class="wg-legend"><span class="dk"><i style="background:var(--wg-purple)"></i>${legend[0]}</span><span><i style="background:var(--wg-orange)"></i>${legend[1]}</span></div>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${[0.25, 0.5, 0.75].map(t => `<line x1="0" x2="${W}" y1="${H * t}" y2="${H * t}" stroke="#e2e2e2" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"/>`).join('')}
        <line x1="${hx}" x2="${hx}" y1="0" y2="${H}" stroke="#cfcfcf" vector-effect="non-scaling-stroke"/>
        <path d="${smooth(pa)}" fill="none" stroke="var(--wg-purple)" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
        <path d="${smooth(pb)}" fill="none" stroke="var(--wg-orange)" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
      </svg>
      <div style="position:relative;height:0"><i style="position:absolute;left:${(hx / W * 100).toFixed(2)}%;top:${(-190 - 12 + pa[ia][1]).toFixed(1)}px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--wg-purple);box-shadow:0 0 0 5px rgba(138,43,226,.18)"></i><i style="position:absolute;left:${(hx / W * 100).toFixed(2)}%;top:${(-190 - 12 + pb[ia][1]).toFixed(1)}px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--wg-orange);box-shadow:0 0 0 5px rgba(240,138,0,.18)"></i></div>
      <div class="wg-days" style="--n:${labels.length};margin-top:10px">${labels.map((l, i) => `<span class="${i === hi ? 'on' : ''}">${l}</span>`).join('')}</div></div>`;
  }

  // "Voice note" pill reused as a progress pill: filled bars up to pct
  function wave(pct, seed) {
    let s = seed || 7; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return `<span class="wg-wave">${Array.from({ length: 46 }, (_, i) => `<i class="${i / 46 < pct ? '' : 'off'}" style="height:${(20 + Math.abs(Math.sin(i * 0.55)) * 60 + r() * 20).toFixed(0)}%"></i>`).join('')}</span>`;
  }

  // Segmented dark bar chart
  function segBars(vals, max, ticks, under, hiCount) {
    const n = vals.length;
    return `<div class="wg-panel"><div class="wg-cols" style="--n:${n}"><div class="wg-axis">${ticks.slice().reverse().map(t => `<span>${t}</span>`).join('')}</div>
      ${vals.map((v, i) => `<div class="wg-seg ${i < hiCount ? '' : i === n - 1 ? 'grey2' : 'grey'}" style="height:${Math.max(6, v / max * 100).toFixed(1)}%"></div>`).join('')}</div>
      <div class="wg-under" style="--n:${n}"><span></span>${under.map(u => `<span>${u}</span>`).join('')}</div></div>`;
  }

  function dealCard(d) {
    const left = d.raised != null && d.size ? d.size * (1 - d.raised) : null;
    const bars = d.raised != null ? `<div class="wg-split">
        <div style="border-color:var(--wg-green);flex:${Math.max(0.28, d.raised)}"><span class="lbl">Raised</span><span class="val">${Math.round(d.raised * 100)}%${d.size ? ' · ' + fmt.compact(d.size * d.raised) : ''}</span><span class="bar wg-hatch" style="height:44px;margin-top:16px"></span></div>
        ${d.raised < 1 ? `<div style="border-color:var(--wg-orange);flex:${Math.max(0.28, 1 - d.raised)}"><span class="lbl">Left</span><span class="val">${left ? fmt.compact(left) : Math.round((1 - d.raised) * 100) + '%'}</span><span class="bar wg-orange" style="height:44px;margin-top:16px"></span></div>` : ''}
      </div><hr class="wg-dash">` : d.cat !== 'Pre-IPO' ? (() => { const gain = 1000 * d.roi / 100, fee = 2.5; return `<div class="wg-kicker" style="font-size:13px;margin:-4px 0 10px">If you put in $1,000 for a year</div><div class="wg-split">
        <div style="border-color:var(--wg-green);flex:0.78"><span class="lbl">You could earn</span><span class="val">+${money(gain)}</span><span class="bar wg-hatch" style="height:44px;margin-top:16px"></span></div>
        <div style="border-color:var(--wg-orange);flex:0.3"><span class="lbl">Fee</span><span class="val">${money(fee)}</span><span class="bar wg-orange" style="height:44px;margin-top:16px"></span></div>
      </div><hr class="wg-dash">`; })() : '';
    return `<article class="wg wg-deal ${INV.closed(d) ? 'closed' : ''}" data-deal="${d.id}" tabindex="0" role="button" aria-label="${esc(d.name)}">
      <div class="wg-head" style="justify-content:flex-start">${mark(d)}<div class="col grow" style="min-width:0"><span class="nm">${esc(d.name)}</span><span class="wg-kicker" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.issuer)}</span></div><span class="wg-round" aria-hidden="true">${icon('arrowUpRight', 16)}</span></div>
      <div class="row gap-6 wrap mt-16">${statusTag(d)}<span class="wg-tag grey">${esc(INV.cat(d).label)}</span>${INV.kyc(d) ? `<span class="wg-tag">${icon('userCheck', 14)}KYC</span>` : ''}</div>
      <div class="mt-16"><span class="wg-mid">${esc(INV.retShort(d))}</span><div class="wg-mute" style="font-size:14px">${esc(INV.retLabel(d))}</div></div>
      <hr class="wg-dash">${bars}
      <div class="wg-kv" style="padding-top:0"><span>Min. ticket</span><span>${INV.fmtMin(d.min)}</span></div>
      <div class="wg-kv"><span>Payouts</span><span>${esc(d.dist)}</span></div>
      <div class="wg-kv"><span>Liquidity</span><span>${esc(d.liquidity)}</span></div>
      <hr class="wg-dash" style="margin:14px 0 16px">
      <div class="wg-foot" style="font-size:14px"><span>${icon('clock', 16)}${esc(d.term)}</span><span>${icon('book', 16)}${(d.docs || []).length} docs</span><span class="grow"></span><span class="nc-btn ${INV.closed(d) ? 'ghost' : 'ink'} sm">${INV.closed(d) ? 'Waitlist' : 'Invest'}</span></div>
    </article>`;
  }

  // Open the invest sheet from any [data-deal]
  document.addEventListener('click', e => { const c = e.target.closest('[data-deal]'); if (c) INV.panelSheet(INV.byId(c.dataset.deal)); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-deal]')) INV.panelSheet(INV.byId(e.target.dataset.deal)); });

  window.WG = { tone, mark, dots, pager, statusTag, lines, wave, segBars, dealCard };
})();
