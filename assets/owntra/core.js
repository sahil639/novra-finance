/* State, router, helpers and shared components. Everything lives in this browser's localStorage. */
window.O = (function () {
  const D = window.OD, KEY = 'owntra.v1', DAY = 864e5;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const O = { A: {}, F: {}, R: [], D, $, $$, esc, view: 'normal' };

  /* ---------- state ---------- */
  const blank = () => ({ user: null, auth: false, status: 'visitor', ob: { step: 0, q: 0, d: {} }, saved: [], nda: false, commits: [], bal: 0, tx: [], notifs: [], dealStatus: {}, custom: [], inv: {}, audit: {}, notes: {}, ac: {}, faqs: null, updates: {}, qs: {}, info: '', prefs: { 'KYC result': 1, 'New opportunities': 1, 'Closing soon': 1, 'Payment confirmed': 1, 'Company updates': 1 }, thr: { income: 120000, worth: 600000, exp: 3, fee: 2 } });
  let S; try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
  Object.defineProperty(O, 'S', { get: () => S });
  O.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  O.reset = () => { S = blank(); O.save(); };
  const ago = n => Date.now() - n * DAY; O.ago = ago;
  const kyc = { firstName: 'Asha', type: 'Individual', dob: '1988-04-12', city: 'Bengaluru', state: 'Karnataka', country: 'India', occ: 'Salaried', company: 'Northlight Systems', pan: 'ABC•••••4F', panName: 'Asha Raman', addrDoc: 'DigiLocker', bankName: 'Asha Raman', acct: '•••• 4821', ifsc: 'HDFC0001234', route: 'Accredited investor', sign: 'Asha Raman' };
  O.preset = kind => {
    S = blank(); S.auth = true; S.user = { name: 'Asha Raman', email: 'asha@example.com', mobile: '+91 98000 00000', since: ago(300), photo: 1 };
    if (kind === 'new') { S.status = 'signed'; S.user.since = Date.now(); note('Welcome to Owntra', 'Verify your identity to unlock opportunities.', '/onboarding'); }
    else { S.ob = { step: 8, q: 5, d: { ...kyc } }; S.status = kind === 'pending' ? 'submitted' : 'approved'; }
    if (kind === 'investor') {
      const c = (id, deal, amount, a, status, method = 'Bank transfer') => { const o = ['Committed', 'Signed', 'Payment submitted', 'Payment confirmed', 'Allotted']; return { id, deal, amount, fee: amount * .02, status, ts: ago(a), utr: method === 'Bank transfer' ? 'HDFC26' + id.slice(-4) + '88' : '', method, hist: o.slice(0, o.indexOf(status) + 1).map((x, i) => [x, Math.min(Date.now(), ago(a - [0, 0, 1, 3, 9][i]))]) }; };
      S.commits = [c('OWN-2210', 'saltpan', 10000, 282, 'Allotted'), c('OWN-2467', 'monsoon', 7500, 190, 'Allotted'), c('OWN-2891', 'copperline', 12000, 96, 'Allotted'), c('OWN-3066', 'halden', 5000, 14, 'Payment confirmed'), c('OWN-3112', 'varuna', 10000, 2, 'Payment submitted')];
      S.bal = 14250; S.saved = ['paylark', 'loomwork']; S.nda = true;
      S.tx = [['Deposit', 'Bank transfer', 14000, 21], ['Payout', 'Saltpan Foods dividend', 340, 12], ['Payout', 'Monsoon Energy interest', 187.5, 60], ['Payout', 'Saltpan Foods dividend', 320, 95]].map(([k, l, a, d]) => ({ k, l, a, ts: ago(d), st: 'Completed' }));
      note('Payment confirmed for Halden Grid', 'Your $5,000 has been received.', '/investments/OWN-3066', 11); note('Tamarind Health closes in 3 days', '95% of the round is committed.', '/deal/tamarind', 1); note('Update from Copperline Logistics', 'A new cold storage site opened in Muscat.', '/investments/OWN-2891', 5);
    }
    O.save();
  };
  const note = (t, b, h, d = 0) => S.notifs.unshift({ t, b, h, ts: ago(d), read: false }); O.note = note;
  O.access = () => ({ visitor: 0, signed: 1, info: 1, rejected: 1, submitted: 2, approved: 3 }[S.status] || 0);

  /* ---------- deals and money ---------- */
  O.m = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  O.k = n => n >= 1e9 ? '$' + +(n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + +(n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + +(n / 1e3).toFixed(1) + 'K' : '$' + n;
  O.date = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const LIVE = ['Committed', 'Signed', 'Payment submitted', 'Payment confirmed', 'Allotted'], HELD = ['Payment confirmed', 'Allotted'];
  O.deals = () => [...S.custom, ...D.deals].map(d => ({ ...d, status: S.dealStatus[d.id] || d.status, done: d.done + S.commits.filter(c => c.deal === d.id && LIVE.includes(c.status) && c.isNew).reduce((a, c) => a + c.amount, 0) }));
  O.deal = id => O.deals().find(d => d.id === id);
  /* What the investor gets, in one plain word or two. */
  O.kind = d => /CCD|SAFE/i.test(d.ins) ? 'Convertible' : 'Equity';
  O.port = () => {
    const held = S.commits.filter(c => HELD.includes(c.status)), sum = (a, f) => a.reduce((t, c) => t + f(c), 0);
    return { held, inv: sum(held, c => c.amount), pend: sum(S.commits.filter(c => ['Committed', 'Signed', 'Payment submitted'].includes(c.status)), c => c.amount), total: sum(S.commits.filter(c => LIVE.includes(c.status)), c => c.amount), dist: sum(S.tx.filter(t => t.k === 'Payout'), t => t.a) };
  };
  O.setCommit = (c, st) => {
    const old = c.status; c.status = st; c.hist.push([st, Date.now()]); const d = O.deal(c.deal);
    if ((st === 'Cancelled' || st === 'Refunded') && c.method === 'Owntra balance' && !c.back) { c.back = 1; S.bal += c.amount + c.fee; S.tx.unshift({ k: 'Refund', l: d.name, a: c.amount + c.fee, ts: Date.now(), st: 'Completed' }); }
    if (old !== st) note({ 'Payment confirmed': 'Payment confirmed for ', Allotted: 'Shares allotted in ', Cancelled: 'Commitment cancelled for ', Refunded: 'Refund sent for ' }[st] + d.name, O.m(c.amount) + ' · ' + c.id, '/investments/' + c.id);
  };

  /* ---------- icons ---------- */
  const P = { caret: '<path d="m6 9.500 6 6 6-6"/>', trend: '<path d="M3.500 17.500 10 11l4 4 6.500-7.500M15.500 7.500h5v5"/>', drop: '<path d="M3.500 6.500 10 13l4-4 6.500 7.500M15.500 16.500h5v-5"/>', pin: '<path d="M12 21c4.500-4.700 7-8.200 7-11.300A7 7 0 0 0 5 9.700C5 12.800 7.500 16.300 12 21z"/><circle cx="12" cy="9.700" r="2.500"/>', camera: '<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20V19H4z"/><circle cx="12" cy="13" r="3.500"/>', idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="11" r="2"/><path d="M5.500 16c.4-1.700 1.500-2.500 3-2.500s2.600.8 3 2.500M14.500 10H18M14.500 13.500H18"/>', layers: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500zM3.500 12.500 12 17l8.500-4.500M3.500 16 12 20.500 20.500 16"/>', pen: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11zM13.500 7l3.500 3.500"/>', film: '<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><path d="M8 5v14M16 5v14M3.500 9.700H8M3.500 14.300H8M16 9.700h4.500M16 14.300h4.500"/>', server: '<rect x="4" y="4" width="16" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="16" height="6.500" rx="1.500"/><path d="M7.500 7.300h.01M7.500 16.800h.01M12 7.300h4.500M12 16.800h4.500"/>', rocket: '<path d="M12 3.500c3 2.500 4.500 5.500 4.500 9l-2 3.500h-5l-2-3.500c0-3.500 1.500-6.500 4.500-9zM7.500 12.500 5 15.500V19l3.500-2M16.500 12.500l2.500 3V19l-3.500-2M12 18.500v2.500"/><circle cx="12" cy="10" r="1.500"/>', card: '<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="M3 10h18M6.500 15H10"/>', heart: '<path d="M12 20C6 15.800 3.500 12.700 3.500 9.300A4.500 4.500 0 0 1 12 7.200a4.500 4.500 0 0 1 8.500 2.100c0 3.400-2.500 6.500-8.500 10.700z"/>', bot: '<rect x="4.500" y="8" width="15" height="11" rx="2.500"/><path d="M12 8V4.500M9 12.500v1.500M15 12.500v1.500M2.500 12v3.500M21.500 12v3.500"/>', spark: '<path d="M11 4c.8 4.800 2.700 6.700 7.500 7.500-4.800.8-6.700 2.700-7.500 7.500-.8-4.800-2.700-6.700-7.500-7.500C8.300 10.700 10.200 8.800 11 4zM19 3v4M17 5h4"/>', bag: '<path d="M5 8.500h14l1 11.500H4zM8.500 8.500V7a3.500 3.500 0 0 1 7 0v1.500"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>', truck: '<path d="M2.500 6h11.500v10.500H2.500zM14 10h4l3.500 3.500v3H14z"/><circle cx="7" cy="17.500" r="2"/><circle cx="17.500" cy="17.500" r="2"/>', glasses: '<circle cx="7" cy="14" r="3.500"/><circle cx="17" cy="14" r="3.500"/><path d="M10.500 13.500c1-.8 2-.8 3 0M3.500 13 5.500 7M20.500 13l-2-6"/>', face: '<path d="M4 8.500V4h4.500M20 8.500V4h-4.500M4 15.500V20h4.500M20 15.500V20h-4.500"/><path d="M9 10v1M15 10v1M9 14.500c1.800 1.700 4.200 1.700 6 0"/>', pie: '<path d="M11 4.500A8 8 0 1 0 19.500 13H11z"/><path d="M14.500 3.500A7 7 0 0 1 20.500 9.500h-6z"/>', noguar: '<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>', hour: '<path d="M6.500 3.500h11M6.500 20.500h11M8 3.500c0 5 2.500 6 4 8.500 1.500-2.500 4-3.500 4-8.500M8 20.500c0-5 2.500-6 4-8.500 1.500 2.500 4 3.500 4 8.500"/>', home: '<path d="M3.5 10.5 12 4l8.5 6.5V20h-6v-5.5h-5V20h-6z"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', brief: '<rect x="3.5" y="7.5" width="17" height="12" rx="1.5"/><path d="M8.5 7.5V5h7v2.5M3.5 12.5h17"/>', save: '<path d="M6.5 4h11v16L12 16l-5.5 4z"/>', act: '<path d="M3 12h4l3-7.5 4 15 3-7.5h4"/>', swap: '<path d="M4 8.5h15l-4-4M20 15.5H5l4 4"/>', user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>', bell: '<path d="M6 17V10.500a6 6 0 0 1 12 0V17l1.500 1.500h-15zM10 21h4"/>', help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.600c.200-1.400 1.100-2.100 2.400-2.100 1.400 0 2.400.8 2.400 2.100 0 1.700-2.400 1.900-2.400 3.700M12.100 16.200v.300"/>', out: '<path d="M10 4H4.500v16H10M9.500 12H20l-4-4M20 12l-4 4"/>', arrow: '<path d="M4.500 12h15l-5.500-5.500M19.500 12 14 17.500"/>', back: '<path d="M19.500 12h-15L10 6.500M4.500 12l5.500 5.500"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', lock: '<rect x="5" y="10.500" width="14" height="9.500" rx="1.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>', up: '<path d="M12 16V4.500L7 9.500M12 4.500l5 5M4.500 19.500h15"/>', file: '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', play: '<path d="M8.500 5.500v13l10-6.500z" fill="currentColor"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.500l3.500 2"/>', alert: '<path d="M12 4 2.800 19.800h18.400zM12 10v4.500M12 17v.300"/>', shield: '<path d="M12 3.500 5 6v5.500c0 4.500 2.800 7.500 7 9 4.200-1.500 7-4.500 7-9V6z"/><path d="m9 12 2.200 2.200L15.200 10"/>', bank: '<path d="M3.500 9.500 12 4l8.500 5.500zM5.500 9.500V17M10 9.500V17M14 9.500V17M18.500 9.500V17M3.500 20h17"/>', coin: '<circle cx="12" cy="12" r="8.500"/><path d="M14.700 9.300c-.5-1-1.500-1.500-2.700-1.500-1.600 0-2.700.8-2.700 2 0 2.900 5.600 1.400 5.600 4.300 0 1.300-1.200 2.100-2.900 2.100-1.400 0-2.500-.6-2.900-1.700M12 6v12"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', grid: '<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>', users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.500 3-5.500 6.500-5.500s5.900 2 6.500 5.500M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.500 3.500 5"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', list: '<path d="M4 6h16M4 12h16M4 18h16"/>', plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="M12 4.500V16l5-5M12 16l-5-5M4.500 20h15"/>', chat: '<path d="M4 5h16v11.500h-9L6.500 20v-3.500H4z"/>' };
  O.i = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- pictures. Plain colour sits behind every photo, with no pattern. ---------- */
  /* Photos load from the client's own site. A plain colour sits behind in case one fails. */
  const big = ['building', 'city', 'thirdse'];
  O.photo = (n, pos = '') => `<img class="ph${n === 'building' ? ' hl' : ''}" alt="" src="https://www.owntra.org/${big.includes(n) ? `_next/image?url=%2F${n}.png&w=1920&q=75` : n + '.png'}" ${pos ? `style="object-position:${pos}"` : ''} data-ph>`;
  document.addEventListener('error', e => { if (e.target.matches && e.target.matches('[data-ph]')) e.target.remove(); }, true);
  O.logo = (w, href = '/') => `<a href="#${href}" aria-label="Owntra home"><img class="logo" alt="Owntra" src="https://www.owntra.org/logo_${w ? 'white' : 'dark'}.svg"></a>`;
  O.cover = d => `<span class="gl" style="--c:${d.c}"></span>` + (d.cover ? O.photo(d.cover) : '');
  O.mono = (d, s = '') => `<span class="mono ${s}" style="background:${d.c}" aria-hidden="true">${d.name[0]}</span>`;

  /* ---------- small components ---------- */
  const tone = { Live: 'ok', Approved: 'ok', Allotted: 'ok', 'Payment confirmed': 'ok', Verified: 'ok', Completed: 'ok', 'Coming soon': 'info', Signed: 'info', Committed: 'info', Submitted: 'warn', 'Under review': 'warn', 'Payment submitted': 'warn', 'Needs information': 'warn', Paused: 'warn', Pending: 'warn', Rejected: 'bad', Cancelled: 'bad', Withdrawn: 'bad', Interested: 'info' };
  O.badge = s => `<span class="badge ${tone[s] || ''}">${s}</span>`;
  O.note_ = (k, ic, h) => `<div class="note ${k}">${O.i(ic)}<div>${h}</div></div>`;
  O.riskLine = '<p class="risk">Your capital is at risk. You could lose all of it, and you may not be able to sell for years. <a class="link" href="#/risk">Read the risks</a></p>';
  O.prog = d => { const p = Math.min(100, Math.round(d.done / d.raise * 100)), s = O.state(d); return `<div class="pr ${s}"><div class="row sb"><b class="b num">${s === 'soon' ? 'Not open yet' : p + '% raised'}</b><span class="sm t2 num">${s === 'soon' ? O.k(d.raise) + ' goal' : O.k(d.done) + ' of ' + O.k(d.raise)}</span></div><div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Share of the round raised"><i style="width:${p}%"></i></div></div>`; };
  O.left = d => d.status === 'Live' ? d.days + (d.days === 1 ? ' day' : ' days') + ' left' : d.status === 'Coming soon' ? 'Opens in ' + d.days + ' days' : d.status;
  /* Company card. Six rows (banner, name, tags, line, figures, progress) that line up across a .cards grid. o.public = no save button. Visitors who are not logged in go to sign up. */
  O.card = (d, o = {}) => `<article class="deal ${O.state(d)}"><div class="cv tx">${O.cover(d)}${O.status(d)}${O.mono(d)}</div><h3><a href="#/${S.auth ? 'deal/' + d.id : 'signup'}">${d.name}</a></h3>${O.tags(d)}<p class="ln">${d.line}</p><dl class="mini"><div><dt>Minimum</dt><dd>${O.m(d.min)}</dd></div><div><dt>Valuation</dt><dd>${O.k(d.val)}</dd></div><div><dt>Deal type</dt><dd>${O.kind(d)}</dd></div></dl>${O.prog(d)}${o.public ? '' : `<button class="icb sv" data-act="saveDeal" data-id="${d.id}" aria-pressed="${S.saved.includes(d.id)}" aria-label="Save ${d.name}">${O.i('save')}</button>`}</article>`;
  /* The same companies as rows. */
  O.dealTable = a => O.table(['Company', 'Sector', 'Stage', 'Deal type', 'Minimum', 'Valuation', 'Raised', 'Status'], a.map(d => { const p = Math.min(100, Math.round(d.done / d.raise * 100)), s = O.state(d); return [`<a class="row" href="#/${S.auth ? 'deal/' + d.id : 'signup'}">${O.mono(d, 's')}<span class="link b">${d.name}</span></a>`, d.sector, d.stage, O.kind(d), O.m(d.min), O.k(d.val), s === 'soon' ? 'Not open yet' : `<div class="pr ${s} tb"><span class="num">${p}%</span><div class="bar" aria-hidden="true"><i style="width:${p}%"></i></div></div>`, `<span class="st ${s}">${s === 'live' ? '<i class="st-dot"></i>' : O.i(s === 'soon' ? 'clock' : 'lock', 14)}${O.left(d)}</span>`]; }), [4, 5], 'rows');
  O.lg = rows => `<div class="seg" aria-hidden="true">${rows.map(([, v], i) => `<i style="flex:${v};background:${O.C[i % 4]}"></i>`).join('')}</div><div class="lg">${rows.map(([l, v, t], i) => `<div><i style="background:${O.C[i % 4]}"></i>${l}<b>${t || v + '%'}</b></div>`).join('')}</div>`;
  /* Pie with its legend. rows = [[label, value]]. */
  O.pie = rows => { const t = rows.reduce((a, r) => a + r[1], 0), P = a => [100 + 98 * Math.sin(a), 100 - 98 * Math.cos(a)].map(n => n.toFixed(2)).join(' '), pc = v => Math.round(v / t * 100) + '%'; let a = 0; return `<div class="pie"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(rows.map(([l, v]) => l + ' ' + pc(v)).join(', '))}">${rows.map(([, v], i) => { const b = a + v / t * 2 * Math.PI, d = rows.length === 1 ? 'M100 2a98 98 0 1 1-.01 0z' : `M100 100L${P(a)}A98 98 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(b)}z`; a = b; return `<path d="${d}" fill="${O.C[i % 4]}"/>`; }).join('')}</svg><div class="lg grow">${rows.map(([l, v], i) => `<div><i style="background:${O.C[i % 4]}"></i>${l}<b>${O.m(v)} · ${pc(v)}</b></div>`).join('')}</div></div>`; };
  O.C = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
  O.table = (h, rows, r = [], cls = '') => `<div class="card tw ${cls}"><table><thead><tr>${h.map((x, i) => `<th scope="col" class="${r.includes(i) ? 'r' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(c => `<tr>${c.map((x, i) => `<td class="${r.includes(i) ? 'r' : ''}" data-l="${esc(h[i])}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  O.empty = (t, b, a = '') => `<div class="card empty"><span class="stat-ic">${O.i('search', 26)}</span><h3>${t}</h3><p class="t2" style="max-width:42ch">${b}</p>${a}</div>`;
  O.dl = rows => `<dl class="dl">${rows.filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;

  /* ---------- fields ---------- */
  O.f = o => {
    const id = 'f-' + o.n, v = o.v ?? S.ob.d[o.n] ?? '', at = `id="${id}" name="${o.n}" data-s="${esc(o.s ?? '')}" ${o.req === 0 ? '' : 'data-req'} ${o.pat ? `data-pat="${esc(o.pat)}"` : ''} ${o.same ? `data-same="${o.same}"` : ''} aria-describedby="${id}-e"`;
    let c; if (o.opts) c = O.dd({ id, n: o.n, v, ph: o.ph, off: o.off, opts: o.req === 0 ? [['', 'No answer'], ...o.opts] : o.opts, by: `aria-describedby="${id}-e"`, at: `data-s="${esc(o.s ?? '')}" ${o.req === 0 ? '' : 'data-req'} ${o.at || ''}` });
    else if (o.t === 'area') c = `<textarea class="in" ${at} placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
    else { c = `<input class="in" type="${o.t || 'text'}" ${at} value="${esc(v)}" placeholder="${esc(o.ph || '')}" ${o.auto ? `autocomplete="${o.auto}"` : 'autocomplete="off"'} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.x || ''}>`; if (o.t === 'password') c = `<div class="pw">${c}<button type="button" data-act="eye" aria-label="Show password">${O.i('eye')}</button></div>`; }
    return `<div class="f ${o.full ? 'full' : ''}"><label for="${id}" id="${id}-lb">${o.l}${o.req === 0 ? ' <span class="opt">(optional)</span>' : ''}</label>${c}${o.hint ? `<span class="hint">${o.hint}</span>` : ''}<span class="em" id="${id}-e">${o.em || 'Please fill this in.'}</span></div>`;
  };
  O.upload = (n, l, o = {}) => { const v = S.ob.d[n] || ''; return `<div class="f full"><span class="lb">${l}${o.req === 0 ? ' <span class="opt">(optional)</span>' : ''}</span><label class="upl ${v ? 'done' : ''}"><span data-ui>${O.i(v ? 'check' : 'up')}</span><span class="grow"><span data-un class="b">${esc(v) || 'Choose a file'}</span><br><span class="hint">${o.hint || 'PDF, JPG or PNG, up to 10 MB'}</span></span><input type="file" class="sr" data-upl="${n}" accept=".pdf,.jpg,.jpeg,.png"></label><input type="hidden" name="${n}" value="${esc(v)}" ${o.req === 0 ? '' : 'data-req'} data-file="${o.s || 'sample.pdf'}"><span class="em">Please add this file.</span></div>`; };
  O.ck = (n, l, o = {}) => `<label class="ck ${o.box ? 'box' : ''} ${o.off ? 'off' : ''}"><input type="${o.t || 'checkbox'}" name="${n}" value="${esc(o.val ?? 'yes')}" ${o.on ? 'checked' : ''} ${o.off ? 'disabled' : ''} ${o.req ? 'data-req' : ''} ${o.d || ''}><span class="grow">${l}</span></label>`;
  O.check = form => {
    let first; const vis = e => e.type === 'hidden' ? e.closest('.f').offsetParent : e.offsetParent;
    $$('[data-req],[data-pat],[data-same]', form).forEach(e => {
      if (!vis(e)) return; const v = (e.value || '').trim(), req = 'req' in e.dataset; let ok = e.type === 'checkbox' ? e.checked : req ? !!v : true;
      if (ok && v && e.dataset.pat && !v.includes('•')) ok = new RegExp('^(?:' + e.dataset.pat + ')$', 'i').test(v); if (ok && e.dataset.same) ok = v === form.elements[e.dataset.same].value.trim();
      if (ok && e.type === 'date' && 'adult' in e.dataset) ok = new Date(v) <= new Date(Date.now() - 18 * 365.25 * DAY);
      (e.closest('.f') || e.closest('.ck')).classList.toggle('err', !ok); (e.type === 'hidden' && e.closest('.dd') ? $('.dd-b', e.closest('.dd')) : e).setAttribute('aria-invalid', !ok); if (!ok && !first) first = e;
    });
    if (first) { const t = first.type === 'hidden' ? first.closest('.f') : first; t.scrollIntoView({ block: 'center' }); const fo = first.closest('.dd') ? $('.dd-b', first.closest('.dd')) : first; if (fo.type !== 'hidden') fo.focus({ preventScroll: true }); O.toast('Please check the marked fields.'); } return !first;
  };
  O.vals = f => { const o = {}; new FormData(f).forEach((v, k) => { if (typeof v === 'string') o[k] = v.trim(); }); return o; };
  O.busy = (b, t) => { b.classList.add('busy'); b.setAttribute('aria-busy', 'true'); b.innerHTML = `<span class="spin"></span>${t}`; };
  O.wait = ms => new Promise(r => setTimeout(r, ms));
  O.fillForm = () => {
    $$('form [data-s]').forEach(e => { const dd = e.closest('.dd'); if (dd) { if (e.dataset.s && dd.offsetParent) O.ddSet(dd, e.dataset.s); return; } if (e.dataset.s && e.offsetParent) { e.value = e.dataset.s; e.dispatchEvent(new Event('input', { bubbles: true })); } });
    $$('form [data-file]').forEach(e => { if (e.closest('.f').offsetParent) O.setFile(e, e.dataset.file); });
    $$('form input[type=checkbox][data-req]').forEach(e => { if (e.offsetParent) { e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); } }); $$('.err').forEach(e => e.classList.remove('err'));
  };
  O.setFile = (h, name) => { h.value = name; const f = h.closest('.f'); f.classList.remove('err'); $('.upl', f).classList.add('done'); $('[data-ui]', f).innerHTML = O.i('check'); $('[data-un]', f).textContent = name; };

  /* ---------- modal and toast ---------- */
  const dlg = () => $('#modal');
  O.modal = (h, wide) => { const d = dlg(); d.className = wide ? 'wide' : ''; d.innerHTML = `<div class="md"><button class="icb x" data-act="close" aria-label="Close">${O.i('x')}</button>${h}</div>`; const t = $('h2', d); if (t) { t.id = 'mt'; d.setAttribute('aria-labelledby', 'mt'); } if (!d.open) d.showModal(); };
  O.close = () => dlg().open && dlg().close();
  O.toast = t => { const e = document.createElement('div'); e.textContent = t; $('#toast').replaceChildren(e); clearTimeout(O._t); O._t = setTimeout(() => e.remove(), 3800); };

  /* ---------- charts ---------- */
  O.chart = o => `<div class="chart" data-chart="${esc(JSON.stringify(o))}"></div>`;
  const draw = el => {
    const o = JSON.parse(el.dataset.chart), W = el.clientWidth, H = 230, L = 52, B = 26, T = 10, n = o.labels.length; if (!W) return;
    const all = o.series.flatMap(s => s.v), raw = Math.max(...all, 1) * 1.08, mag = 10 ** Math.floor(Math.log10(raw / 4)), st = [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].map(x => x * mag).find(x => x * 4 >= raw), mx = st * 4;
    const x = i => o.bar ? L + (i + .5) * (W - L) / n : L + 4 + i * (W - L - 18) / (n - 1), y = v => T + (H - B - T) * (1 - v / mx), F = v => (o.unit === 'M' ? '$' + +v.toFixed(1) + 'M' : O.k(+v.toFixed(2)));
    let g = ''; for (let i = 0; i <= 4; i++) g += `<line x1="${L}" x2="${W}" y1="${y(st * i)}" y2="${y(st * i)}" stroke="var(--chart-grid)"/><text x="0" y="${y(st * i) + 4}">${F(st * i)}</text>`;
    const ev = Math.ceil(n / Math.max(2, Math.floor((W - L) / 66))); o.labels.forEach((l, i) => { if (i % ev === 0) g += `<text x="${x(i)}" y="${H - 4}" text-anchor="${o.bar || i ? 'middle' : 'start'}">${esc(l)}</text>`; });
    if (o.bar) o.series[0].v.forEach((v, i) => { const w = Math.min(56, (W - L) / n * .5), h = y(0) - y(v), r = Math.min(4, h); g += `<path d="M${x(i) - w / 2} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${o.proj && i >= o.proj ? 'var(--chart-soft)' : O.C[0]}"/><text x="${x(i)}" y="${y(v) - 7}" text-anchor="middle" style="fill:var(--text)">${F(v)}</text>`; });
    else o.series.forEach((s, j) => { const p = s.v.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(''); if (!j) g += `<path d="${p}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}z" fill="${s.c}" opacity=".09"/>`; g += `<path d="${p}" fill="none" stroke="${s.c}" stroke-width="2" ${s.dash ? 'stroke-dasharray="4 4"' : ''}/>`; });
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(o.alt)}">${g}<line data-x y1="${T}" y2="${H - B}" stroke="var(--line3)" hidden visibility="hidden"/></svg>`;
    const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; el.append(tip); const ln = $('[data-x]', el);
    const show = i => { tip.replaceChildren(); o.series.forEach(s => { const b = document.createElement('b'); b.textContent = o.unit === 'M' ? F(s.v[i]) : O.m(Math.round(s.v[i])); const q = document.createElement('span'); q.textContent = s.n; tip.append(b, q); }); const l = document.createElement('div'); l.textContent = (o.full || o.labels)[i]; l.style.color = 'var(--on-dark)'; tip.append(l); tip.hidden = false; tip.style.left = Math.max(70, Math.min(W - 70, x(i))) + 'px'; tip.style.top = Math.max(86, y(Math.max(...o.series.map(s => s.v[i]))) - 10) + 'px'; if (!o.bar) { ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i)); ln.setAttribute('visibility', 'visible'); ln.removeAttribute('hidden'); } };
    const hide = () => { tip.hidden = true; ln.setAttribute('visibility', 'hidden'); }; let cur = n - 1;
    el.onpointermove = e => { const px = e.clientX - el.getBoundingClientRect().left; cur = 0; for (let i = 0; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(cur) - px)) cur = i; show(cur); }; el.onpointerleave = hide; el.tabIndex = 0; el.onfocus = () => show(cur); el.onblur = hide; el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); cur = Math.max(0, Math.min(n - 1, cur + d)); show(cur); } };
  };
  O.draw = () => $$('[data-chart]').forEach(draw); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(O.draw, 120); });

  /* ---------- router ---------- */
  O.route = (re, fn) => O.R.push([new RegExp('^' + re + '$'), fn]);
  O.path = () => (location.hash.slice(1) || '/').split('?')[0]; O.query = () => new URLSearchParams(location.hash.split('?')[1] || '');
  O.go = h => { if (location.hash === '#' + h) O.render(); else location.hash = h; };
  let last = null;
  O.render = () => {
    const p = O.path(), app = $('#app'); let out, title;
    for (const [re, fn] of O.R) { const m = p.match(re); if (m) { out = fn(...m.slice(1)); if (out === null) return; break; } }
    if (!out) out = O.pub('<div class="w sec" style="padding-top:var(--space-160)"><h1>Page not found</h1><p class="t2" style="margin:var(--space-16) 0 var(--space-24)">This page does not exist.</p><a class="btn" href="#/">Go home</a></div>', 1);
    const same = last === p, y = scrollY; app.innerHTML = out; O.save(); O.draw(); O.demoBar();
    document.body.classList.toggle('has-sbar', !!$('.sbar')); document.body.classList.toggle('no-tab', !$('.tabbar'));
    const h = $('h1', app); document.title = (h ? h.textContent.trim() + ' · ' : '') + 'Owntra';
    if (same) scrollTo(0, y); else { O.close(); const k = last && last.split('/')[1] === 'deal' && p.split('/')[2] === last.split('/')[2] && p.split('/')[1] === 'deal'; if (!k) { scrollTo(0, 0); if (h && last !== null) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } else { const t = $('.tabs', app); if (t && t.getBoundingClientRect().top + y < y) scrollTo(0, y); } }
    const ct = $('.tabs [aria-current]', app); if (ct) ct.parentNode.scrollLeft = ct.offsetLeft - ct.parentNode.offsetLeft - 20;
    last = p;
  };

  /* ---------- demo controls (not part of the product) ---------- */
  O.demoBar = () => { $('#demo').innerHTML = `${$('form [data-s]:not([data-s=""]),form [data-file],form input[data-req]') ? '<button data-act="demoFill">Fill sample data</button>' : ''}<button class="k" data-act="demo">Demo</button>`; };
  O.A.demoFill = () => O.fillForm();
  O.A.demo = () => O.modal(`<h2>Demo controls</h2><p class="t2 sm">These help you present the prototype. They are not part of the product.</p>
    <div class="stack" style="--g:var(--space-12)"><h4>Jump to a person</h4><div class="chips">${[['new', 'New sign-up'], ['pending', 'Waiting for approval'], ['approved', 'Just approved'], ['investor', 'Active investor'], ['admin', 'Owntra admin'], ['visitor', 'Visitor']].map(([k, l]) => `<a class="chip" href="#/demo/${k}">${l}</a>`).join('')}</div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>Set identity check result</h4><div class="chips">${[['submitted', 'Under review'], ['approved', 'Approved'], ['info', 'Needs information'], ['rejected', 'Rejected']].map(([k, l]) => `<button class="chip" data-act="setKyc" data-v="${k}" aria-pressed="${S.status === k}">${l}</button>`).join('')}</div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>Dashboard and Discover state</h4><div class="chips">${['normal', 'loading', 'empty', 'error'].map(v => `<button class="chip" data-act="setView" data-v="${v}" aria-pressed="${O.view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>Design options</h4><div class="chips"><a class="chip" href="#/demo/step/1">Investor type: boxes</a><a class="chip" href="#/demo/step/1/scroll">Investor type: scroll</a><a class="chip" href="#/discover?v=cards">Discover: cards</a><a class="chip" href="#/discover?v=table">Discover: table</a></div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>Crypto payment states</h4><div class="chips">${[['net', 'Pick network'], ['send', 'Send payment'], ['expired', 'Address ran out'], ['short', 'Paid too little'], ['check', 'Checking'], ['done', 'Done']].map(([k, l]) => `<a class="chip" href="#/demo/pay/${k}">${l}</a>`).join('')}</div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>Selfie step states</h4><div class="chips">${[['start', 'Start'], ['ask', 'Permission'], ['blocked', 'Camera off'], ['live', 'Line up'], ['ready', 'Ready'], ['review', 'Check photo'], ['check', 'Checking'], ['fail', 'Failed'], ['done', 'Confirmed']].map(([k, l]) => `<a class="chip" href="#/demo/step/4/${k}">${l}</a>`).join('')}</div></div>
    <div class="stack" style="--g:var(--space-12)"><h4>For the design team</h4><div class="chips"><button class="chip" data-act="notes">${O.notesOn() ? 'Hide' : 'Show'} client notes</button><a class="chip" href="#/design-system">Components and states</a></div></div>
    <div class="note"><div><b>See the error screens</b><br>Log in with password “wrong”. Five tries locks the form.<br>Sign up with taken@owntra.org.<br>PAN starting ZZZZZ gives a name mismatch.<br>IFSC starting FAIL fails the bank check.<br>Sign code 000000 is rejected.<br>On DigiLocker, press “Don’t allow” to see it fail.</div></div>
    <a class="link sm" href="/">Back to all projects</a>`);
  O.A.setKyc = el => { if (!S.auth) O.preset('new'); O.setKyc(el.dataset.v); O.close(); O.go('/status'); };
  O.setKyc = (v, info) => { if (S.status === v) return; S.status = v; if (info) S.info = info; const t = { approved: ['You are approved', 'You can now open data rooms and invest.', '/discover'], info: ['We need more information', 'Open your application to see what is missing.', '/status'], rejected: ['Your application was not approved', 'See the reason and your options.', '/status'] }[v]; if (t) note(...t); O.save(); };
  O.A.setView = el => { O.view = el.dataset.v; O.close(); O.render(); };
  O.route('/demo/(\\w+)', k => { if (k === 'admin') { if (!S.auth) O.preset('pending'); O.go('/admin'); } else if (k === 'visitor') { O.reset(); O.go('/'); } else { O.preset(k); O.go(k === 'new' ? '/onboarding' : k === 'pending' ? '/status' : '/dashboard'); } return null; });

  O.route('/demo/step/(\\d)(?:/(\\w+))?', (n, s = '') => { O.preset('new'); const d = S.ob.d; S.ob.step = Math.max(0, Math.min(8, n - 1)); if (n > 1) Object.assign(d, { type: 'Individual', country: 'India', state: 'Karnataka', city: 'Bengaluru' }); if (n > 2) Object.assign(d, { pan: 'ABC•••••4F', panName: 'Asha Raman', panOk: 1 }); O.obState(s); O.save(); O.go('/onboarding'); return null; });

  O.A.close = O.close;
  O.A.eye = el => { const i = el.parentNode.querySelector('input'), s = i.type === 'password'; i.type = s ? 'text' : 'password'; el.setAttribute('aria-label', s ? 'Hide password' : 'Show password'); };
  O.A.saveDeal = el => { const id = el.dataset.id, on = S.saved.includes(id); if (!S.auth) return O.go('/signup'); S.saved = on ? S.saved.filter(x => x !== id) : [...S.saved, id]; O.toast(on ? 'Removed from watchlist' : 'Saved to watchlist'); O.render(); };
  O.A.soon = el => O.toast(el.dataset.t || 'This is not part of the prototype.');

  O.start = () => {
    document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && O.A[a.dataset.act] && !a.disabled) { if (a.tagName === 'A') e.preventDefault(); O.A[a.dataset.act](a, e); } else if (e.target === dlg()) O.close(); else if (e.target.closest('dialog a')) O.close(); });
    document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); if (!$('.btn.busy', f) && ('free' in f.dataset || O.check(f))) O.F[f.dataset.form](f, O.vals(f), e.submitter || $('button[type=submit],.btn', f)); } });
    document.addEventListener('input', e => { const f = e.target.closest('.err'); if (f) f.classList.remove('err'); const t = e.target.closest('[data-in]'); if (t) O.A[t.dataset.in](t, e); });
    document.addEventListener('change', async e => { const t = e.target; if (t.dataset.upl && t.files[0]) { const f = t.closest('.f'); $('[data-ui]', f).innerHTML = '<span class="spin"></span>'; $('[data-un]', f).textContent = 'Uploading'; const n = t.files[0]; await O.wait(700); if (n.size > 10e6) { $('[data-ui]', f).innerHTML = O.i('alert'); $('[data-un]', f).textContent = 'File is over 10 MB. Choose a smaller one.'; } else O.setFile(f.querySelector('input[type=hidden]'), n.name); } const c = t.closest('[data-ch]'); if (c) O.A[c.dataset.ch](t, e); });
    addEventListener('hashchange', O.render); O.render();
  };
  return O;
})();
