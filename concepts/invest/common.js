/* Invest concepts: shared deal logic and the invest / withdraw panel used by variations A, B and C.
   Needs window.NC (assets/concepts/concepts.js). Sample data only. */
(function () {
  'use strict';
  const { icon, esc, money, deals, myInvestments, balance } = NC;

  const CAT = {
    'Fixed income': { label: 'Fixed income & debt', sub: 'Bonds, T-bills, private credit', color: 'var(--ink)', icon: 'shield', tone: 'ink' },
    'Mutual funds': { label: 'Mutual funds', sub: 'Actively managed portfolios', color: '#7a9a00', icon: 'grid', tone: 'soft' },
    'Index funds': { label: 'Index funds', sub: 'Track the whole market', color: '#b9d82a', icon: 'line', tone: 'lime' },
    'ETFs': { label: 'ETFs', sub: 'Exchange-traded, fractional', color: 'var(--accent1)', icon: 'stocks', tone: 'ink' },
    'Pre-IPO': { label: 'Pre-IPO', sub: 'Private companies before listing', color: '#c9c9c1', icon: 'star', tone: 'lime' },
  };
  const NAV = { northstar: 1.0, cedar: 101.42, meridian: 24.18, atlas: 132.55, global100: 48.9, northwind: 10.0, pacific: 18.73, harbor: 1.0418, equalweight: 76.31 };
  const ABOUT = {
    northstar: 'Senior secured loans to fintech and SME lenders in the US and UK, with monthly interest and a 12-month lock-up.',
    cedar: 'A ladder of investment-grade US municipal bonds maturing every year for ten years. Coupons are paid twice a year.',
    meridian: 'An actively managed growth fund holding 60–80 large US companies, institutional share class.',
    atlas: 'Tracks the entire US stock market at a 0.03% expense ratio. Dividends reinvested quarterly.',
    global100: 'The 100 largest listed companies worldwide in one ETF, bought in fractional units.',
    northwind: 'Access to Northwind Logistics shares through an SPV before its planned listing. Paid out at the liquidity event.',
    pacific: 'A balanced income fund of bonds and dividend stocks that pays a distribution every month.',
    harbor: 'Tokenized 6-month US Treasury bills (mTBILL by Midas). Held to maturity, redeemable early on request.',
    equalweight: 'Holds every S&P 500 company at the same weight, so the largest names do not dominate.',
  };
  const byId = id => deals.find(d => d.id === id);
  const cat = d => CAT[d.cat] || CAT['Fixed income'];
  const kyc = d => d.cat === 'Pre-IPO' || d.id === 'northstar' || d.cat === 'Mutual funds';
  const requestOnly = d => d.cat === 'Pre-IPO' || d.id === 'northstar';
  const closed = d => d.status === 'Fully subscribed';
  const nav = d => NAV[d.id] || 1;
  const token = d => d.token || ('n' + d.initials);
  const about = d => ABOUT[d.id] || '';
  const mark = (d, size) => NC.mark(d.initials, cat(d).tone, size);
  const INSTANT_LEFT = 25000;
  const fmtMin = n => '$' + n.toLocaleString('en-US');
  const ret = d => d.roiLabel || d.metric;
  const retShort = d => ret(d).replace(/ (target|YTM|yield|\d+y avg)$/, '');
  const retLabel = d => d.cat === 'Pre-IPO' ? 'Target multiple' : /target/.test(ret(d)) ? 'Target yield' : /YTM/.test(ret(d)) ? 'Yield to maturity' : /avg/.test(ret(d)) ? 'Avg. yearly return (' + (ret(d).match(/\d+y/) || ['5y'])[0] + ')' : 'Yield';

  function statusPill(d) {
    if (closed(d)) return '<span class="nc-pill">Fully subscribed</span>';
    if (d.status === 'Closing soon') return `<span class="nc-pill warn">${icon('clock', 12)}Closing soon</span>`;
    return '<span class="nc-pill ok">Open</span>';
  }
  const kycPill = d => kyc(d) ? `<span class="nc-pill">${icon('userCheck', 12)}KYC</span>` : '';

  function fees(d, amount, mode) {
    const issuer = amount * (mode === 'instant' ? 0.0007 : 0);
    const novra = amount * 0.0025;
    const gas = d.chain === 'Ethereum' ? 1.84 : 0.38;
    const net = Math.max(0, amount - issuer - novra - gas);
    return { issuer, novra, gas, total: issuer + novra + gas, tokens: net / nav(d) };
  }

  // Distribution schedule from the deal's payout frequency
  function timeline(d) {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const step = { Monthly: 1, Quarterly: 3, 'Semi-annual': 6, Annual: 12 }[d.dist];
    if (!step) return [{ date: d.dist === 'At maturity' ? 'Apr 22, 2027' : 'At liquidity event', label: d.dist === 'At maturity' ? 'Principal + yield paid at maturity' : 'Proceeds paid when the company lists or is sold', state: 'next' }];
    const out = []; let m = 11, y = 2026;
    for (let i = -2; i < 4; i++) {
      const mm = ((m + i * step) % 12 + 12) % 12, yy = y + Math.floor((m + i * step) / 12);
      out.push({ date: `${M[mm]} 15, ${yy}`, label: i < 0 ? 'Distribution paid' : i === 0 ? 'Next distribution' : 'Scheduled', state: i < 0 ? 'paid' : i === 0 ? 'next' : 'later' });
    }
    return out;
  }
  function timelineHtml(d) {
    return `<div class="inv-tl">${timeline(d).map(t => `<div class="inv-tl-i ${t.state}"><i></i><div class="col"><b class="t-label-sm">${t.date}</b><span class="t-caption n2">${t.label}</span></div>${t.state === 'paid' ? `<span class="t-caption up" style="margin-left:auto">${icon('check', 12)} Paid</span>` : t.state === 'next' ? '<span class="nc-pill lime" style="margin-left:auto">Next</span>' : ''}</div>`).join('')}</div>`;
  }
  function docsHtml(d) {
    return (d.docs || []).map(x => `<a class="inv-doc" href="#" data-doc><span class="inv-doc-ic">${icon('book', 16)}</span><span class="col grow"><b class="t-label-sm">${esc(x)}</b><span class="t-caption n3">PDF · ${(0.4 + x.length / 30).toFixed(1)} MB</span></span>${icon('arrowDown', 16)}</a>`).join('');
  }
  function termsRows(d) {
    return [
      ['Minimum ticket', fmtMin(d.min)],
      [retLabel(d), retShort(d)],
      ...(d.metricLabel === 'Expense ratio' ? [['Expense ratio', d.metric]] : []),
      ['Term', d.term],
      ['Liquidation terms', d.liquidity],
      ['Distributions', d.dist],
      ['Issuer', d.issuer],
      ['Token · chain', `${token(d)} · ${d.chain}`],
      ['NAV per token', '$' + nav(d).toFixed(4)],
      ['KYC', kyc(d) ? 'Required' : 'Not required'],
      ['Risk', d.risk],
    ];
  }

  // My investments
  const mine = () => myInvestments.map(m => { const d = byId(m.id); return Object.assign({ d, gain: m.value - m.amount, gainPct: (m.value / m.amount - 1) * 100 }, m); });
  function mineStats() {
    const ms = mine();
    const value = ms.reduce((a, m) => a + m.value, 0), cost = ms.reduce((a, m) => a + m.amount, 0);
    const byCat = {};
    ms.forEach(m => { byCat[m.d.cat] = (byCat[m.d.cat] || 0) + m.value; });
    const parts = Object.keys(byCat).map(k => ({ name: CAT[k].label, value: byCat[k], color: CAT[k].color, pct: byCat[k] / value * 100 }));
    return { ms, value, cost, gain: value - cost, gainPct: (value / cost - 1) * 100, pending: ms.filter(m => m.status === 'Pending'), parts };
  }
  const perf = m => m.status === 'Pending' ? Array(40).fill(m.value) : NC.series(m.id.length * 7 + 3, 60, m.value, m.gainPct, 0.5);
  function requestSteps(m) {
    const steps = [['Submitted', m.since + ', 17:40', 'done'], ['Processing by issuer', 'Usually 1 business day', 'now'], ['Settled · tokens in wallet', 'You will get an email', 'later']];
    return `<div class="inv-steps">${steps.map(([t, s, st]) => `<div class="inv-step ${st}"><i>${st === 'done' ? icon('check', 12) : ''}</i><div class="col"><b class="t-label-sm">${t}</b><span class="t-caption n2">${s}</span></div></div>`).join('')}</div>`;
  }

  /* ---------- Invest / withdraw panel ----------
     panel(d, {tab}) returns HTML; bind(root, d) wires it. Includes readable signing and a progress state (G3, G4, G5). */
  function panel(d, o) {
    const held = myInvestments.find(m => m.id === d.id);
    const tab = (o && o.tab) || 'invest';
    return `<div class="inv-panel" data-panel="${d.id}" data-tab="${tab}">
      ${held ? `<div class="nc-tf inv-ptabs" style="width:100%"><button class="${tab === 'invest' ? 'active' : ''}" data-ptab="invest" style="flex:1">Invest</button><button class="${tab === 'withdraw' ? 'active' : ''}" data-ptab="withdraw" style="flex:1">Withdraw</button></div>` : ''}
      <div class="inv-pbody"></div>
    </div>`;
  }
  function bind(root, d, opts) {
    const p = root.querySelector(`[data-panel="${d.id}"]`); if (!p) return;
    const body = p.querySelector('.inv-pbody');
    const held = myInvestments.find(m => m.id === d.id);
    const st = { amount: Math.max(d.min, Math.min(2500, Math.floor(balance.available / 100) * 100)), mode: requestOnly(d) ? 'request' : 'instant', unverified: false, wAmount: held ? Math.round(held.value) : 0 };
    if (d.min > balance.available) st.amount = d.min;

    function renderInvest() {
      if (closed(d)) {
        body.innerHTML = `<div class="inv-closed"><span class="inv-ic">${icon('clock', 20)}</span><b class="t-h5">Fully subscribed</b><p class="t-small n2">This round is closed. Join the waitlist and we will email you when the next round opens.</p><button class="nc-btn ink full" data-waitlist>Join waitlist</button></div>`;
        return;
      }
      if (kyc(d) && st.unverified) {
        body.innerHTML = `<div class="inv-closed"><span class="inv-ic" style="background:var(--accent1)">${icon('userCheck', 20)}</span><b class="t-h5">Verify your identity to invest</b><p class="t-small n2">${esc(d.cat === 'Pre-IPO' ? 'Pre-IPO deals' : 'This deal')} is only open to verified investors. It takes about 3 minutes with a passport or ID card.</p><button class="nc-btn lime full" data-kyc>Verify identity</button><button class="nc-link" data-unv style="align-self:center">Back to verified preview</button></div>`;
        return;
      }
      const f = fees(d, st.amount, st.mode);
      const instantOk = !requestOnly(d) && st.amount <= INSTANT_LEFT;
      const err = st.amount < d.min ? `Minimum ticket is ${fmtMin(d.min)}` : '';
      const short = !err && st.amount > balance.available;
      body.innerHTML = `
        <label class="nc-label">Amount</label>
        <div class="nc-amount mt-8 ${err ? 'is-err' : ''}"><span class="num" style="font-size:28px;color:var(--neutral3)">$</span><input data-amt value="${st.amount.toLocaleString('en-US')}" inputmode="decimal" aria-label="Amount in USDC"><span class="nc-pill">${NC.coin('usdc', 'sm')}USDC</span></div>
        <div class="row between mt-8"><span class="t-caption ${err ? 'down' : 'n2'}">${err || 'Min ' + fmtMin(d.min) + ' · Available ' + money(balance.available)}</span><span class="row gap-4">${[d.min, Math.max(d.min, 5000), 'max'].filter((x, i, a) => a.indexOf(x) === i).map(x => `<button class="nc-pill" data-q="${x}">${x === 'max' ? 'Max' : '$' + (x >= 1000 ? x / 1000 + 'K' : x)}</button>`).join('')}</span></div>
        <div class="inv-modes mt-16">
          <button class="inv-mode ${st.mode === 'instant' ? 'on' : ''}" data-mode="instant" ${instantOk ? '' : 'disabled'}><b class="t-label-sm">${icon('check', 14)} Instant</b><span class="t-caption n2">${instantOk ? 'Tokens now · 0.07% fee' : requestOnly(d) ? 'Not available for this deal' : 'Above today\'s $25K limit'}</span></button>
          <button class="inv-mode ${st.mode === 'request' ? 'on' : ''}" data-mode="request"><b class="t-label-sm">${icon('clock', 14)} Request</b><span class="t-caption n2">${requestOnly(d) ? 'Subscription · 1–3 days' : 'Settles in ~1 day · no fee'}</span></button>
        </div>
        ${!instantOk && !requestOnly(d) ? `<div class="t-caption n2 mt-8">${icon('info', 12)} Instant is limited to $25,000 a day per deal, so this goes in as a request.</div>` : ''}
        <div class="inv-fees mt-16">
          <div class="nc-kv"><span>You receive (est.)</span><span>${f.tokens.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${esc(token(d))}</span></div>
          <div class="nc-kv"><span>NAV per token</span><span>$${nav(d).toFixed(4)}</span></div>
          <div class="nc-kv"><span>Issuer fee${st.mode === 'instant' ? ' (instant)' : ''}</span><span>${money(f.issuer)}</span></div>
          <div class="nc-kv"><span>Novra fee · 0.25%</span><span>${money(f.novra)}</span></div>
          <div class="nc-kv"><span>Network fee · ${esc(d.chain)}</span><span>${money(f.gas)}</span></div>
          <div class="nc-kv" style="border-top:1px solid var(--surface3);margin-top:4px;padding-top:10px"><span class="n1 w-medium">Total cost</span><span>${money(st.amount)}</span></div>
        </div>
        ${kyc(d) ? `<div class="inv-kyc mt-12">${icon('userCheck', 16)}<span class="grow t-caption">KYC required · <b>you are verified</b></span><button class="nc-link t-caption" data-unv>Preview unverified</button></div>` : ''}
        ${short ? `<div class="inv-warn mt-12">${icon('alert', 16)}<span class="grow t-caption">You need ${money(st.amount - balance.available)} more USDC.</span><button class="nc-btn ink sm" data-deposit>Deposit</button></div>` : ''}
        <button class="nc-btn lime lg full mt-16" data-invest ${err || short ? 'disabled' : ''}>${st.mode === 'request' ? 'Submit request' : 'Invest'} ${err ? '' : money(st.amount)}</button>
        <p class="t-caption n3 mt-8" style="text-align:center">${esc(d.liquidity)}. Read the documents before investing.</p>`;
    }
    function renderWithdraw() {
      const instant = /Daily|Market/.test(d.liquidity);
      const locked = /lock-up|maturity|Liquidity event/i.test(d.liquidity);
      const f = st.wAmount * 0.0025;
      body.innerHTML = `
        <div class="row between"><span class="nc-label">Your position</span><b class="t-label-sm">${money(held.value)}</b></div>
        <div class="nc-amount mt-8"><span class="num" style="font-size:28px;color:var(--neutral3)">$</span><input data-wamt value="${st.wAmount.toLocaleString('en-US')}" inputmode="decimal" aria-label="Withdraw amount"><button class="nc-pill" data-wmax>Max</button></div>
        <div class="inv-fees mt-16">
          <div class="nc-kv"><span>Receive</span><span>${money(Math.max(0, st.wAmount - f))} USDC</span></div>
          <div class="nc-kv"><span>Novra fee · 0.25%</span><span>${money(f)}</span></div>
          <div class="nc-kv"><span>Timing</span><span>${instant ? 'Instant' : locked ? 'Request · 1–3 days' : 'Next business day'}</span></div>
        </div>
        ${locked ? `<div class="inv-warn mt-12">${icon('info', 16)}<span class="grow t-caption">${esc(d.liquidity)}. Early withdrawal goes in as a request.</span></div>` : ''}
        ${held.status === 'Pending' ? `<div class="inv-warn mt-12">${icon('clock', 16)}<span class="grow t-caption">Your investment is still settling. You can withdraw once it settles.</span></div>` : ''}
        <button class="nc-btn ink lg full mt-16" data-wgo ${held.status === 'Pending' ? 'disabled' : ''}>Withdraw ${money(st.wAmount)}</button>`;
    }
    function render() { p.dataset.tab === 'withdraw' ? renderWithdraw() : renderInvest(); }

    // Readable signing + progress (PRD G4/G5)
    function sign(kind) {
      const amt = kind === 'withdraw' ? st.wAmount : st.amount;
      const steps = kind === 'withdraw' ? ['Sign redemption', 'Issuer processes', 'USDC in wallet'] : ['Approve USDC', st.mode === 'request' ? 'Submit request' : 'Invest', 'Confirm on ' + d.chain];
      body.innerHTML = `<div class="inv-sign"><div class="nc-eyebrow">You are signing</div>
        <div class="t-h5 mt-8">${kind === 'withdraw' ? 'Withdraw' : st.mode === 'request' ? 'Request to invest' : 'Invest'} ${money(amt)} ${kind === 'withdraw' ? 'from' : 'in'} ${esc(d.name)}</div>
        <div class="t-small n2 mt-4">Contract ${esc(token(d))} vault · ${esc(d.chain)} · issued by ${esc(d.issuer)}</div>
        <div class="inv-steps mt-16">${steps.map((s, i) => `<div class="inv-step ${i ? 'later' : 'now'}" data-s="${i}"><i></i><div class="col"><b class="t-label-sm">${esc(s)}</b><span class="t-caption n2">${i ? 'Waiting' : 'Confirm in your wallet'}</span></div></div>`).join('')}</div>
        <button class="nc-btn ghost full mt-16" data-cancel>Cancel</button></div>`;
      let i = 0;
      const tick = () => {
        const els = body.querySelectorAll('[data-s]'); if (!els.length) return;
        if (i < els.length) { els[i].className = 'inv-step done'; els[i].querySelector('i').innerHTML = icon('check', 12); els[i].querySelector('.t-caption').textContent = 'Done'; }
        i++;
        if (i < els.length) { els[i].className = 'inv-step now'; els[i].querySelector('.t-caption').textContent = 'In progress…'; setTimeout(tick, 900); }
        else setTimeout(() => {
          const pending = kind === 'withdraw' ? !/Daily|Market/.test(d.liquidity) : st.mode === 'request';
          body.innerHTML = `<div class="inv-closed"><span class="inv-ic" style="background:${pending ? 'var(--warning-secondary)' : 'var(--success-secondary)'};color:${pending ? 'var(--warning)' : 'var(--success)'}">${icon(pending ? 'clock' : 'checkCircle', 22)}</span>
            <b class="t-h5">${pending ? 'Request submitted' : kind === 'withdraw' ? 'Withdrawn' : 'Investment complete'}</b>
            <p class="t-small n2">${pending ? 'It shows as Pending in My investments and on Home until it settles. We will email you.' : kind === 'withdraw' ? money(amt) + ' USDC is back in your wallet.' : 'Your tokens are in your wallet and in My investments.'}</p>
            <a class="nc-btn ink full" href="#mine">View my investments</a><button class="nc-link" data-again style="align-self:center">Done</button></div>`;
        }, 700);
      };
      setTimeout(tick, 1100);
    }

    p.addEventListener('click', e => {
      const t = e.target;
      const pt = t.closest('[data-ptab]'); if (pt) { p.dataset.tab = pt.dataset.ptab; p.querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('active', b === pt)); render(); return; }
      const q = t.closest('[data-q]'); if (q) { st.amount = q.dataset.q === 'max' ? Math.floor(balance.available) : +q.dataset.q; if (st.amount > INSTANT_LEFT && st.mode === 'instant') st.mode = 'request'; render(); return; }
      const m = t.closest('[data-mode]'); if (m && !m.disabled) { st.mode = m.dataset.mode; render(); return; }
      if (t.closest('[data-unv]')) { st.unverified = !st.unverified; render(); return; }
      if (t.closest('[data-kyc]')) { NC.toast('Opens the embedded KYC flow'); return; }
      if (t.closest('[data-waitlist]')) { NC.toast('You are on the waitlist'); return; }
      if (t.closest('[data-invest]')) { sign('invest'); return; }
      if (t.closest('[data-wgo]')) { sign('withdraw'); return; }
      if (t.closest('[data-wmax]')) { st.wAmount = Math.floor(held.value); render(); return; }
      if (t.closest('[data-cancel]') || t.closest('[data-again]')) { render(); return; }
    });
    p.addEventListener('change', e => {
      const num = v => +String(v).replace(/[^0-9.]/g, '') || 0;
      if (e.target.matches('[data-amt]')) { st.amount = num(e.target.value); if (st.amount > INSTANT_LEFT && st.mode === 'instant' && !requestOnly(d)) st.mode = 'request'; render(); }
      if (e.target.matches('[data-wamt]')) { st.wAmount = Math.min(num(e.target.value), held.value); render(); }
    });
    render();
  }

  // Shared panel styles (injected once)
  const css = `
  .inv-panel { display: flex; flex-direction: column; gap: 14px; }
  .nc-amount.is-err { border-color: var(--critical); }
  .inv-modes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .inv-mode { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 12px; border-radius: 14px; border: 1px solid var(--surface3); background: var(--surface1); text-align: left; }
  .inv-mode b { display: inline-flex; align-items: center; gap: 4px; }
  .inv-mode.on { border-color: var(--neutral1); box-shadow: 0 0 0 3px var(--accent2); }
  .inv-mode[disabled] { opacity: .5; cursor: not-allowed; }
  .inv-fees { padding: 8px 14px; border-radius: 14px; background: var(--surface2); }
  .inv-kyc, .inv-warn { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 12px; background: var(--surface2); }
  .inv-warn { background: var(--warning-secondary); color: var(--neutral1); }
  .inv-closed { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; padding: 8px 0; }
  .inv-ic { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: var(--surface2); }
  .inv-steps { display: flex; flex-direction: column; gap: 0; }
  .inv-step { display: flex; gap: 12px; position: relative; padding-bottom: 16px; }
  .inv-step:last-child { padding-bottom: 0; }
  .inv-step:not(:last-child)::before { content: ""; position: absolute; left: 11px; top: 24px; bottom: 0; width: 2px; background: var(--surface3); }
  .inv-step i { width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; border: 2px solid var(--surface3); background: var(--surface1); }
  .inv-step.done i { background: var(--success); border-color: var(--success); color: #fff; }
  .inv-step.done:not(:last-child)::before { background: var(--success); }
  .inv-step.now i { border-color: var(--neutral1); box-shadow: inset 0 0 0 4px var(--accent1); }
  .inv-tl { display: flex; flex-direction: column; }
  .inv-tl-i { display: flex; align-items: center; gap: 12px; padding: 10px 0; position: relative; }
  .inv-tl-i i { width: 12px; height: 12px; border-radius: 50%; background: var(--surface3); flex-shrink: 0; margin: 0 6px; }
  .inv-tl-i.paid i { background: var(--success); }
  .inv-tl-i.next i { background: var(--accent1); box-shadow: 0 0 0 4px var(--accent2); }
  .inv-tl-i + .inv-tl-i { border-top: 1px dashed var(--surface3); }
  .inv-doc { display: flex; align-items: center; gap: 12px; padding: 10px 0; }
  .inv-doc + .inv-doc { border-top: 1px solid var(--surface3); }
  .inv-doc-ic { width: 36px; height: 36px; border-radius: 10px; background: var(--surface2); display: grid; place-items: center; flex-shrink: 0; }
  .inv-terms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; }
  .inv-terms .nc-kv { border-bottom: 1px solid var(--surface3); padding: 10px 0; }
  @media (max-width: 767px) { .inv-terms { grid-template-columns: minmax(0, 1fr); } }
  .w-medium { font-weight: var(--weight-medium); }
  .nc-root .num { line-height: 1.2; }
  /* novra.css .sidebar gives .nc-app.sidebar z-index 1020; keep overlays above it */
  .nc-sheet-scrim { z-index: 1100; } .nc-toast { z-index: 1200; }
  `;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  document.addEventListener('click', e => { if (e.target.closest('[data-doc]')) { e.preventDefault(); NC.toast('Downloads the document (PDF)'); } });

  // Invest panel in a bottom sheet (mobile) or dialog
  function panelSheet(d, tab) {
    NC.sheet(`<div class="row gap-12">${mark(d)}<div class="col grow" style="min-width:0"><b class="t-h5">${esc(d.name)}</b><span class="t-small n2">${esc(retShort(d))} · Min ${fmtMin(d.min)}</span></div><button class="nc-icon-btn" data-close aria-label="Close">${icon('close', 18)}</button></div><div class="mt-16">${panel(d, { tab })}</div>`, (el, close) => { bind(el, d); el.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) close(); }); });
  }
  window.INV = { panelSheet, CAT, byId, cat, kyc, requestOnly, closed, nav, token, about, mark, fmtMin, ret, retShort, retLabel, statusPill, kycPill, fees, timeline, timelineHtml, docsHtml, termsRows, mine, mineStats, perf, requestSteps, panel, bind };
})();
