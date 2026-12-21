/* Novra design concepts runtime.
   Needs /assets/data.js + /assets/core.js loaded first (uses window.Novra helpers: icon, fmt, series, donut, sparkline).
   Exposes window.NC: sample data, the reference list for every variation, the app shell and small chart helpers.
   All figures are sample data. */
(function () {
  'use strict';
  const N = window.Novra;
  const { icon, fmt, esc } = N;

  // Concepts are light only: undo the system dark theme core.js may apply
  const html = document.documentElement;
  html.classList.add('nc-root');
  const light = () => html.classList.remove('dark');
  light(); document.addEventListener('novra:theme', light);
  // Inside the compare viewer (iframe or ?embed) hide the floating concept tag
  if (window.self !== window.top || /[?&]embed\b/.test(location.search)) html.classList.add('nc-embed');

  /* ---------- Sample data ---------- */
  const COINS = 'aave ada airbnb amd apple atom avax bnb btc cocacola coinbase doge dot eth gold google intel link ltc mastercard matic mcdonalds meta natgas ndx netflix nike nvidia oil palantir paypal robinhood samsung shopify silver sol sony spotify spx starbucks tesla toyota trx uber uni usdc usdt visa xlm xmr xrp microsoft amazon jpmorgan'.split(' ');

  const user = {
    name: 'Alex Morgan', first: 'Alex', initials: 'AM',
    email: 'alex.morgan@mailbox.com', phone: '+44 7700 900 214', country: 'United Kingdom',
    joined: 'March 2026', handle: '@alexm',
    wallet: '0x7a3F2c9E41b8D06a5F1e3B27cD94a8E1f09c9c21', walletShort: '0x7a3F…9c21',
    walletType: 'Privy embedded wallet', login: 'Google · alex.morgan@mailbox.com',
    kyc: 'verified', kycLevel: 'Level 2 · ID + address', kycDate: 'Apr 4, 2026',
    twofa: true, passkey: false, recovery: true, password: true, backup: true,
    linked: [{ name: 'MetaMask', addr: '0x91cE…44Ab', chain: 'Arbitrum' }],
    sessions: [{ device: 'MacBook Pro · Chrome', where: 'London, UK', when: 'Active now', current: true }, { device: 'iPhone 16 · Safari', where: 'London, UK', when: '2 hours ago' }],
  };

  // Product allocation (Home + Portfolio). Colours stay inside the brand family.
  const products = [
    { id: 'trade', name: 'Trade', desc: 'Crypto perps & spot', venue: 'Hyperliquid', value: 14820.4, chg: 3.1, color: '#556a04', icon: 'trade' },
    { id: 'stocks', name: 'Stocks', desc: 'Tokenized US stocks', venue: 'Ondo', value: 9640.75, chg: 1.2, color: '#7a9a00', icon: 'stocks' },
    { id: 'invest', name: 'Invest', desc: 'Real-world assets', venue: 'Midas + partners', value: 11280.12, chg: 0.4, color: '#b9d82a', icon: 'invest' },
    { id: 'earn', name: 'Earn', desc: 'Fixed-APY vaults', venue: 'Pendle + partners', value: 6055.17, chg: 0.6, color: 'var(--accent1)', icon: 'earn' },
    { id: 'cash', name: 'Cash', desc: 'Available to deploy', venue: 'USDC wallet', value: 6419.18, chg: 0, color: '#efffa1', icon: 'wallet' },
  ];
  const total = products.reduce((a, p) => a + p.value, 0);
  products.forEach(p => { p.pct = (p.value / total) * 100; });
  const balance = { total, available: products[4].value, d24: 612.4, d24pct: 1.29, pnl: 5830.12, pnlPct: 13.75, invested: total - 5830.12 };

  const holdings = [
    { id: 'btc', sym: 'BTC', name: 'Bitcoin', product: 'Trade', kind: 'Crypto', qty: 0.0912, price: 97412.5, chg: 2.34 },
    { id: 'eth', sym: 'ETH', name: 'Ethereum', product: 'Trade', kind: 'Crypto', qty: 1.42, price: 3628.4, chg: -1.12 },
    { id: 'sol', sym: 'SOL', name: 'Solana', product: 'Trade', kind: 'Crypto', qty: 9.5, price: 212.37, chg: 5.86 },
    { id: 'nvidia', sym: 'NVDAon', name: 'NVIDIA', product: 'Stocks', kind: 'Tokenized stock', qty: 24, price: 142.18, chg: 3.42 },
    { id: 'apple', sym: 'AAPLon', name: 'Apple', product: 'Stocks', kind: 'Tokenized stock', qty: 14, price: 243.01, chg: 0.86 },
    { id: 'tesla', sym: 'TSLAon', name: 'Tesla', product: 'Stocks', kind: 'Tokenized stock', qty: 6, price: 357.09, chg: -2.18 },
    { id: 'gold', sym: 'XAU', name: 'Gold', product: 'Trade', kind: 'Commodity perp', qty: 0.4, price: 2641.3, chg: 0.42 },
    { id: 'usdc', sym: 'USDC', name: 'USD Coin', product: 'Cash', kind: 'Stablecoin', qty: 6419.18, price: 1, chg: 0 },
  ];
  holdings.forEach(h => { h.value = h.qty * h.price; });

  const activity = [
    { kind: 'deposit', title: 'Deposit', sub: 'USDC from Arbitrum', amount: 2500, when: 'Today, 09:14', status: 'done', product: 'Wallet' },
    { kind: 'trade', title: 'Bought SOL', sub: '9.5 SOL at $210.40 · Hyperliquid', amount: -1998.8, when: 'Today, 08:02', status: 'done', product: 'Trade', coin: 'sol' },
    { kind: 'invest', title: 'Invested', sub: 'Harbor 6-Month Treasury Note', amount: -3000, when: 'Yesterday, 17:40', status: 'pending', product: 'Invest', note: 'Request · settles in ~1 day' },
    { kind: 'earn', title: 'Vault deposit', sub: 'Stable USDC Vault · 7.00% fixed', amount: -2000, when: 'Yesterday, 11:05', status: 'done', product: 'Earn', coin: 'usdc' },
    { kind: 'trade', title: 'Sold TSLAon', sub: '2 TSLAon at $361.20 · Ondo', amount: 722.4, when: 'Dec 13, 15:31', status: 'done', product: 'Stocks', coin: 'tesla' },
    { kind: 'bridge', title: 'Bridge', sub: 'USDC Base → Arbitrum · LI.FI', amount: 1200, when: 'Dec 13, 10:12', status: 'pending', product: 'Wallet', note: 'About 2 min left' },
    { kind: 'yield', title: 'Yield paid', sub: 'Stable USDC Vault', amount: 11.62, when: 'Dec 12, 00:00', status: 'done', product: 'Earn', coin: 'usdc' },
    { kind: 'withdraw', title: 'Withdrawal', sub: 'To 0x91cE…44Ab', amount: -500, when: 'Dec 10, 19:22', status: 'done', product: 'Wallet' },
    { kind: 'transfer', title: 'Transfer', sub: 'Cash → Trade', amount: 1500, when: 'Dec 9, 12:00', status: 'done', product: 'Trade' },
    { kind: 'trade', title: 'Order failed', sub: 'ETH limit buy · insufficient margin', amount: 0, when: 'Dec 8, 21:47', status: 'failed', product: 'Trade', coin: 'eth' },
  ];
  const ACT_ICON = { deposit: 'arrowDown', withdraw: 'arrowUpRight', trade: 'trade', invest: 'invest', earn: 'earn', yield: 'gift', bridge: 'globe', transfer: 'send' };

  // Invest deals: extends NovraData.products with the PDF's deal fields
  const DEAL_EXTRA = {
    northstar: { roi: 10, roiLabel: '9–11% target', term: '36 months', dist: 'Quarterly', docs: ['Term sheet', 'Private placement memo', 'Q3 credit report'], raised: 0.86, size: 25e6, coin: null, chain: 'Ethereum', risk: 'Higher' },
    cedar: { roi: 4.61, roiLabel: '4.61% YTM', term: '1–10 yr ladder', dist: 'Semi-annual', docs: ['Fact sheet', 'Bond schedule'], raised: 0.42, size: 12e6, chain: 'Arbitrum', risk: 'Low' },
    meridian: { roi: 8.2, roiLabel: '8.2% 5y avg', term: 'Open-ended', dist: 'Annual', docs: ['Prospectus', 'KIID'], raised: null, chain: 'Ethereum', risk: 'Medium' },
    atlas: { roi: 9.4, roiLabel: '9.4% 10y avg', term: 'Open-ended', dist: 'Quarterly', docs: ['Prospectus', 'Holdings report'], raised: null, chain: 'Arbitrum', risk: 'Medium' },
    global100: { roi: 7.1, roiLabel: '7.1% 5y avg', term: 'Open-ended', dist: 'Semi-annual', docs: ['Fact sheet', 'Index methodology'], raised: null, chain: 'Ethereum', risk: 'Medium' },
    northwind: { roi: 25, roiLabel: '2.0x–3.0x target', term: 'Until IPO / exit', dist: 'At exit', docs: ['SPV agreement', 'Company deck', 'Cap table summary'], raised: 1, size: 8e6, chain: 'Ethereum', risk: 'High' },
    pacific: { roi: 5.8, roiLabel: '5.8% yield', term: 'Open-ended', dist: 'Monthly', docs: ['Prospectus'], raised: null, chain: 'Arbitrum', risk: 'Low' },
    harbor: { roi: 4.82, roiLabel: '4.82% YTM', term: '6 months', dist: 'At maturity', docs: ['Fact sheet', 'Custody attestation'], raised: 1, size: 40e6, chain: 'Ethereum', risk: 'Low', token: 'mTBILL' },
    equalweight: { roi: 8.7, roiLabel: '8.7% 10y avg', term: 'Open-ended', dist: 'Quarterly', docs: ['Prospectus'], raised: null, chain: 'Arbitrum', risk: 'Medium' },
  };
  const deals = ((window.NovraData && window.NovraData.products) || []).map(p => Object.assign({}, p, DEAL_EXTRA[p.id] || {}));
  const dealCats = ['All', 'Fixed income', 'Mutual funds', 'Index funds', 'ETFs', 'Pre-IPO'];
  const myInvestments = [
    { id: 'harbor', amount: 3000, value: 3000, status: 'Pending', since: 'Dec 15, 2026' },
    { id: 'atlas', amount: 5000, value: 5412.3, status: 'Active', since: 'Jun 2, 2026' },
    { id: 'cedar', amount: 2800, value: 2867.82, status: 'Active', since: 'Aug 19, 2026' },
  ];

  // Earn vaults
  const vaults = [
    { id: 'stable', name: 'Stable USDC Vault', asset: 'USDC', coin: 'usdc', apy: 7.0, type: 'RWA', term: 'Fixed · 90 days', maturity: 'Mar 16, 2027', days: 90, tvl: 48.2e6, chain: 'Arbitrum', risk: 'Low', curator: 'Novra × Midas', strategy: 'Short-dated US T-bills and repo, rolled every quarter.', exposure: [['US T-bills', 72], ['Repo', 20], ['Cash buffer', 8]], featured: true },
    { id: 'pt-usde', name: 'PT-USDe Fixed', asset: 'USDe', coin: 'usdt', apy: 11.42, type: 'DeFi', term: 'Fixed · 104 days', maturity: 'Mar 30, 2027', days: 104, tvl: 212e6, chain: 'Ethereum', risk: 'Medium', curator: 'Pendle', strategy: 'Pendle principal token: buy at a discount, redeem 1:1 at maturity.', exposure: [['Ethena USDe', 100]] },
    { id: 'delta', name: 'Delta-Neutral Yield', asset: 'USDC', coin: 'usdc', apy: 9.1, type: 'DeFi', term: 'Open · 3-day withdraw', maturity: null, days: null, tvl: 31.5e6, chain: 'Arbitrum', risk: 'Medium', curator: 'Novra Strategies', strategy: 'Earns perp funding with spot hedges on Hyperliquid.', exposure: [['BTC basis', 46], ['ETH basis', 38], ['USDC idle', 16]] },
    { id: 'credit', name: 'Private Credit Yield', asset: 'USDC', coin: 'usdc', apy: 10.25, type: 'RWA', term: 'Fixed · 180 days', maturity: 'Jun 14, 2027', days: 180, tvl: 18.9e6, chain: 'Ethereum', risk: 'Higher', curator: 'Northstar Capital', strategy: 'Senior secured loans to fintech lenders, paid monthly.', exposure: [['Senior loans', 85], ['Cash reserve', 15]] },
    { id: 'eth-lrt', name: 'ETH Restaking', asset: 'ETH', coin: 'eth', apy: 4.8, type: 'DeFi', term: 'Open · instant', maturity: null, days: null, tvl: 96e6, chain: 'Ethereum', risk: 'Medium', curator: 'Novra Strategies', strategy: 'Liquid restaking with automatic reward compounding.', exposure: [['Restaked ETH', 90], ['Liquidity buffer', 10]] },
    { id: 'gold', name: 'Gold Carry', asset: 'XAUt', coin: 'gold', apy: 3.2, type: 'RWA', term: 'Open · 1-day withdraw', maturity: null, days: null, tvl: 6.4e6, chain: 'Ethereum', risk: 'Low', curator: 'Novra × Ondo', strategy: 'Lends tokenized gold to market makers.', exposure: [['Tokenized gold', 100]] },
  ];
  const earnPositions = [
    { id: 'stable', deposited: 4000, value: 4062.18, earned: 62.18, atMaturity: 4069.04, left: 61 },
    { id: 'delta', deposited: 1958.47, value: 1992.99, earned: 34.52, atMaturity: null, left: null },
  ];

  // Time series for charts
  const S = (seed, n, end, pct, vol) => N.series(seed, n, end, pct, vol);
  const pnlSeries = { '1D': S(11, 48, total, 1.29, 0.6), '1W': S(12, 56, total, 3.4, 0.9), '1M': S(13, 60, total, 6.8, 1.1), '1Y': S(14, 72, total, 13.75, 1.4), 'All': S(15, 80, total, 18.2, 1.6) };

  /* ---------- Reference list: what each variation borrows ---------- */
  const PAGES = [
    { id: 'dashboard', name: 'Dashboard', sub: 'Home: account overview after login', variations: [
      { id: 'a', name: 'Balance hero', ref: 'Kast', url: 'https://www.kast.xyz/', shell: 'sidebar', points: [
        'One dark balance card at the top with big round Deposit / Transfer / Withdraw buttons, like a Kast card account.',
        'A single activity feed mixing every product, grouped by day with status chips for pending items.',
        'Account health and the campaign banner sit in a right rail so the money stays first.'] },
      { id: 'b', name: 'Widget board', ref: 'Revolut', url: 'https://www.revolut.com/', shell: 'sidebar', points: [
        'A bento board of widgets (balance, allocation, holdings, activity, profile, promo), each one tappable into its product.',
        'Allocation as a donut with product chips, the way Revolut shows spending categories.',
        'On mobile the widgets stack into a scroll of cards with the quick actions pinned under the balance.'] },
      { id: 'c', name: 'Wallet view', ref: 'Phantom', url: 'https://phantom.com/', shell: 'topnav', points: [
        'Centred balance with a 24h change and four quick actions in a row, exactly like the Phantom wallet home.',
        'Tabs switch between Products, Holdings and Activity in one list instead of separate cards.',
        'Top navigation and a narrow single column make desktop and mobile look like the same app.'] },
    ] },
    { id: 'stocks', name: 'Stocks', sub: 'Tokenized US stocks on Ondo: market summary, discovery, token page and buy', variations: [
      { id: 'a', name: 'Market + trade panel', ref: 'Dinari', url: 'https://app.dinari.com/', shell: 'sidebar', points: [
        'Market summary: session badge, index cards, gainers / losers / most active',
        'Discovery: trending, collections, latest listed, all tokens with Dinari-style sort pills',
        'Token page: price / volume / cap cards, chart split at the previous close, Spot | Perp order panel',
        'Full buy flow: first-use Ondo setup, fee breakdown, readable signing, status steps, withdraw'] },
    ] },
    { id: 'invest', name: 'Invest', sub: 'Curated real-world-asset deals', variations: [
      { id: 'a', name: 'Market catalog', ref: 'Ondo Global Markets', url: 'https://app.ondo.finance/', shell: 'sidebar', points: [
        'Promo headline with three key stats, then category chips and a sortable table of every deal, like Ondo\'s asset list.',
        'Each row shows ROI, minimum ticket, liquidity and KYC so deals compare side by side.',
        'Selecting a deal opens a detail drawer with an invest panel instead of leaving the list.'] },
      { id: 'b', name: 'Deal cards', ref: 'Yieldstreet', url: 'https://www.yieldstreet.com/', shell: 'sidebar', points: [
        'Big deal cards with target return, term, minimum and a raise progress bar, like Yieldstreet\'s offerings.',
        'Deal page lays out terms, liquidation, distribution timeline and documents before the Invest button.',
        'My investments shows a pie by category and each deal\'s performance and next payout.'] },
      { id: 'c', name: 'Market catalog, restyled', ref: 'Client widget board', url: '', shell: 'sidebar', points: [
        'Exactly Invest A (same content and layout), restyled in the client reference\'s design language.',
        'Dotted grey page, white cards with hairline borders and big corners, black banner, regular-weight titles.',
        'Dashed dividers, 12px outlined chips, small tinted tags, hatched green progress bars.'] },
      { id: 'd', name: 'Deal cards, restyled', ref: 'Client widget board', url: '', shell: 'sidebar', points: [
        'Exactly Invest B (same content and layout), restyled in the client reference\'s design language.',
        'Black hero card, white deal cards with dashed term dividers and hatched funding bars.',
        'Highlight tiles use the reference\'s yellow note colour; no new sections added.'] },
    ] },
    { id: 'earn', name: 'Earn', sub: 'Vaults paying a fixed APY', variations: [
      { id: 'a', name: 'Yield table', ref: 'Pendle', url: 'https://app.pendle.finance/', shell: 'sidebar', points: [
        'A dense markets table with fixed APY, maturity date, days left and TVL, sorted by APY like Pendle\'s markets.',
        'Filters for DeFi / RWA, asset and term above the table.',
        'The deposit panel shows "amount at maturity" right next to the APY you lock.'] },
      { id: 'b', name: 'Featured vault', ref: 'ether.fi', url: 'https://www.ether.fi/', shell: 'sidebar', points: [
        'A hero for the headline vault ("Earn 7% APY") with one deposit / redeem panel, like ether.fi Liquid.',
        'Other vaults as big cards with APY first and a short strategy line.',
        'Positions after deposit sit on top once the user has any, with earned-to-date and maturity countdown.'] },
      { id: 'c', name: 'Curated vaults', ref: 'Morpho', url: 'https://app.morpho.org/', shell: 'topnav', points: [
        'A clean vault list with curator, exposure and risk, the way Morpho lists curated vaults.',
        'Vault page shows where the money goes (exposure bars) and the curator before the APY.',
        'Your position sits in a sticky side card on desktop that becomes the top card on mobile.'] },
    ] },
    { id: 'portfolio', name: 'Portfolio', sub: 'Balance, PnL and allocation across products', variations: [
      { id: 'a', name: 'Performance first', ref: 'Robinhood', url: 'https://robinhood.com/', shell: 'sidebar', points: [
        'A large total-balance number over a full-width PnL chart with 1D / 1W / 1M / 1Y / All, like Robinhood\'s account page.',
        'Holdings as a simple list with a sparkline each, grouped by product.',
        'Available-to-deploy cash is a separate card with a Deposit button.'] },
      { id: 'b', name: 'Account terminal', ref: 'GRVT', url: 'https://grvt.io/', shell: 'sidebar', points: [
        'A stats strip (equity, available, PnL, margin used) at the top, like a GRVT account panel.',
        'One tabbed table for Positions, Open orders, Investments, Vaults and History with CSV export.',
        'Built for heavy users: compact rows, venue column, and inline close / manage actions.'] },
      { id: 'c', name: 'Net worth by product', ref: 'Zerion', url: 'https://zerion.io/', shell: 'topnav', points: [
        'Net worth chart with a stacked allocation bar right under it, like Zerion\'s wallet overview.',
        'Each product (Trade, Stocks, Invest, Earn, Cash) is its own collapsible group with a subtotal, like Zerion protocol groups.',
        'Pending items (requests, bridges, maturities) get their own strip so nothing is hidden.'] },
    ] },
    { id: 'profile', name: 'Profile', sub: 'Account details, security, KYC and wallet', variations: [
      { id: 'a', name: 'Grouped list', ref: 'Revolut', url: 'https://www.revolut.com/', shell: 'sidebar', points: [
        'Profile header with avatar, name and verified badge, then grouped list rows, like Revolut\'s profile.',
        'Each row opens a sheet to edit one thing (name, email, 2FA, password).',
        'Identical layout on mobile and desktop; desktop just centres it.'] },
      { id: 'b', name: 'Settings tabs', ref: 'Coinbase', url: 'https://www.coinbase.com/', shell: 'sidebar', points: [
        'Left sub-navigation (Profile, Security, Verification, Wallet, Notifications) like Coinbase settings.',
        'Each tab is a form page with clear section titles and one action per row.',
        'On mobile the sub-nav becomes a scrollable chip row at the top.'] },
      { id: 'c', name: 'Security score', ref: 'Binance Security', url: 'https://www.binance.com/', shell: 'topnav', points: [
        'A security level meter with a checklist (2FA, passkey, backup, KYC) like Binance\'s security centre.',
        'Wallet card with address, QR and copy, plus linked wallets and active devices.',
        'Unfinished items are lime call-to-action cards so the user knows what to do next.'] },
    ] },
  ];
  const ONBOARDING = { id: 'onboarding', name: 'Onboarding', style: 'dashboard/a', ref: 'Kast + Privy', url: 'https://www.privy.io/' };

  /* ---------- Small helpers ---------- */
  function coin(id, size, sq) {
    const cls = `nc-coin ${size || ''} ${sq ? 'sq' : ''}`;
    if (id && COINS.indexOf(id) > -1) return `<span class="${cls}"><img src="/assets/brand/marks/${id}.svg" alt=""></span>`;
    const label = (id || '?').slice(0, 2).toUpperCase();
    return `<span class="${cls}" style="background: var(--ink); color: var(--accent1)">${esc(label)}</span>`;
  }
  // Deal / product mark: initials on a brand tile
  function mark(initials, tone, size) {
    const bg = tone === 'lime' ? 'var(--accent1)' : tone === 'soft' ? 'var(--accent2-solid)' : 'var(--ink)';
    const fg = tone === 'lime' || tone === 'soft' ? 'var(--on-accent)' : 'var(--accent1)';
    return `<span class="nc-coin sq ${size || ''}" style="background:${bg};color:${fg}">${esc(initials)}</span>`;
  }
  function money(n, opts) {
    const o = opts || {};
    const s = fmt.usd(Math.abs(n));
    const sign = o.sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : (n < 0 ? '−' : '');
    if (o.split) { const [a, b] = s.split('.'); return `${sign}${a}<span class="c">.${b}</span>`; }
    return sign + s;
  }
  const pct = (n, d) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d === undefined ? 2 : d) + '%';
  const cls = n => (n > 0 ? 'up' : n < 0 ? 'down' : 'muted');

  // Area/line chart as a static responsive SVG (viewBox scaled). opts: color, fill, height, line width
  function area(data, opts) {
    const o = opts || {}, W = 600, H = o.height || 200, n = data.length;
    const min = Math.min(...data), max = Math.max(...data), pad = (max - min) * 0.1 || 1;
    const x = i => (i / (n - 1)) * W, y = v => H - 4 - ((v - min + pad) / (max - min + 2 * pad)) * (H - 8);
    let d = ''; data.forEach((v, i) => { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
    const c = o.color || 'var(--neutral1)', id = 'a' + Math.random().toString(36).slice(2, 7);
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="display:block;width:100%;height:${H}px" role="img" aria-label="${esc(o.label || 'Chart')}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.fill || c}" stop-opacity="${o.fillOpacity === undefined ? 0.35 : o.fillOpacity}"/><stop offset="1" stop-color="${o.fill || c}" stop-opacity="0"/></linearGradient></defs>
      ${o.noFill ? '' : `<path d="${d} L${W} ${H} L0 ${H} Z" fill="url(#${id})"/>`}
      <path d="${d}" fill="none" stroke="${c}" stroke-width="${o.width || 2}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${o.dot ? `<circle cx="${x(n - 1)}" cy="${y(data[n - 1])}" r="4" fill="${c}" vector-effect="non-scaling-stroke"/>` : ''}
    </svg>`;
  }
  function spark(data, w, h, color) {
    const W = w || 80, H = h || 28, n = data.length, min = Math.min(...data), max = Math.max(...data) || 1;
    const pts = data.map((v, i) => `${((i / (n - 1)) * W).toFixed(1)},${(H - 2 - ((v - min) / ((max - min) || 1)) * (H - 4)).toFixed(1)}`).join(' ');
    const c = color || (data[n - 1] >= data[0] ? 'var(--success)' : 'var(--critical)');
    return `<svg class="nc-spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function bars(data, opts) {
    const o = opts || {}, max = Math.max(...data);
    return `<div style="display:flex;align-items:flex-end;gap:${o.gap || 6}px;height:${o.height || 120}px">${data.map((v, i) =>
      `<i style="flex:1;height:${Math.max(4, (v / max) * 100)}%;border-radius:6px;background:${i === data.length - 1 ? (o.hi || 'var(--accent1)') : (o.color || 'var(--surface3)')}"></i>`).join('')}</div>`;
  }
  function donut(parts, size, thick, center) {
    const s = size || 140, t = thick || 16, r = (s - t) / 2, c = 2 * Math.PI * r, tot = parts.reduce((a, p) => a + p.value, 0);
    let off = 0;
    const segs = parts.map(p => { const len = (p.value / tot) * c; const g = `<circle r="${r}" cx="${s / 2}" cy="${s / 2}" fill="none" stroke="${p.color}" stroke-width="${t}" stroke-dasharray="${Math.max(0, len - 2)} ${c}" stroke-dashoffset="${-off}"/>`; off += len; return g; }).join('');
    return `<div style="position:relative;width:${s}px;height:${s}px;flex-shrink:0"><svg width="${s}" height="${s}" style="transform:rotate(-90deg)" aria-hidden="true">${segs}</svg><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center">${center || ''}</div></div>`;
  }
  function allocBar(parts) {
    return `<div class="nc-bar">${parts.map(p => `<i style="width:${p.pct}%;background:${p.color}" title="${esc(p.name)}"></i>`).join('')}</div>`;
  }

  function sheet(html, onOpen) {
    const s = document.createElement('div');
    s.className = 'nc-sheet-scrim open';
    s.innerHTML = `<div class="nc-sheet" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { s.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(s);
    onOpen && onOpen(s.firstElementChild, close);
    return close;
  }
  let toastT;
  function toast(msg) {
    document.querySelectorAll('.nc-toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'nc-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `${icon('checkCircle', 18)}<span>${esc(msg)}</span>`;
    document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600);
  }

  /* ---------- Shell ---------- */
  const brand = `<a class="nc-brand" href="${/^\/v3(\/|$)/.test(location.pathname) ? '/v3/' : '#'}">${N.wordmark}</a>`;
  const NAV = [
    { id: 'dashboard', label: 'Home', icon: 'home' },
    { id: 'trade', label: 'Trade', icon: 'trade' },
    { id: 'stocks', label: 'Stocks', icon: 'stocks' },
    { id: 'invest', label: 'Invest', icon: 'invest' },
    { id: 'earn', label: 'Earn', icon: 'earn' },
    { id: 'portfolio', label: 'Portfolio', icon: 'portfolio' },
  ];
  const TABBAR = ['dashboard', 'trade', 'invest', 'earn', 'portfolio'];
  // Links stay inside the same concept variation letter so the client can click around one style
  // V3 = the chosen concept per page, served under /v3/. Inside V3 every link stays in V3.
  const V3 = { dashboard: '/v3/', trade: '/v3/stocks', stocks: '/v3/stocks', invest: '/v3/invest', earn: '/v3/earn', portfolio: '/v3/portfolio', profile: '/v3/profile' };
  const inV3 = /^\/v3(\/|$)/.test(location.pathname);
  function href(id, v) {
    if (inV3) return V3[id] || '#';
    const page = PAGES.find(p => p.id === id);
    if (!page) return '#';
    return `/concepts/${id}/${page.variations.some(x => x.id === v) ? v : page.variations[0].id}/`;
  }
  function tickerHtml() {
    const it = [['spx', 'S&P 500', '6,042.10', 0.54], ['btc', 'BTC', '97,412', 2.34], ['nvidia', 'NVDA', '142.18', 3.42], ['eth', 'ETH', '3,628', -1.12], ['gold', 'Gold', '2,641', 0.42], ['tesla', 'TSLA', '357.09', -2.18], ['sol', 'SOL', '212.37', 5.86], ['apple', 'AAPL', '243.01', 0.86]];
    const one = it.map(([c, s, p, d]) => `<span class="tk"><img src="/assets/brand/marks/${c}.svg" alt=""><b>${s}</b>${p}<span class="${d >= 0 ? 'u' : 'd'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(2)}%</span></span>`).join('');
    return `<div class="nc-ticker" aria-label="Markets"><div class="tk-track"><span class="tk tk-live">● Markets +0.86%</span>${one}<span class="tk tk-live">● Markets +0.86%</span>${one}</div></div>`;
  }

  /* NC.shell({ page, v, title, content, actions, shell: 'sidebar'|'topnav', ticker, wide, mobileTitle })
     Renders the app frame into <body> and returns the content element. */
  function shell(o) {
    const v = o.v || 'a';
    const kind = o.shell || 'sidebar';
    const navHtml = cls => NAV.map(n => `<a class="${cls} ${n.id === o.page ? 'active' : ''}" href="${href(n.id, v)}" title="${n.label}">${icon(n.icon, 20)}<span>${n.label}</span></a>`).join('');
    const actions = o.actions !== undefined ? o.actions : `<button class="nc-btn lime sm" data-deposit>${icon('plus', 16)}Deposit</button>`;
    const me = `<a class="nc-avatar ${o.page === 'profile' ? 'on' : ''}" href="${href('profile', v)}" aria-label="Profile">${user.initials}</a>`;
    const bell = `<button class="nc-icon-btn" aria-label="Notifications">${icon('bell', 18)}<span class="dot"></span></button>`;
    const mtop = `<div class="nc-mtop">${o.mobileTitle ? `<span class="nc-mtitle">${esc(o.mobileTitle)}</span>` : brand}<span class="grow"></span><button class="nc-icon-btn" aria-label="Search">${icon('search', 20)}</button>${bell}${me}</div>`;
    const tabbar = `<nav class="nc-tabbar" aria-label="Primary">${TABBAR.map(id => { const n = NAV.find(x => x.id === id); return `<a class="${id === o.page ? 'active' : ''}" href="${href(id, v)}">${icon(n.icon, 22)}${n.label}</a>`; }).join('')}</nav>`;
    let frame;
    if (kind === 'topnav') {
      frame = `<div class="nc-app topnav">
        ${o.ticker ? tickerHtml() : ''}
        <header class="nc-head"><div class="nc-head-in">${brand}<nav class="nc-head-nav">${NAV.map(n => `<a class="${n.id === o.page ? 'active' : ''}" href="${href(n.id, v)}">${n.label}</a>`).join('')}</nav><span class="grow"></span>
          <div class="nc-search hide-m" style="min-width:220px">${icon('search', 16)}Search assets, deals, vaults</div>${actions}${bell}${me}</div></header>
        ${mtop}
        <main class="nc-content ${o.wide ? 'wide' : ''}" id="nc-content"></main>${tabbar}</div>`;
    } else {
      frame = `<div class="nc-app nc-side-app">
        <aside class="nc-side"><div class="nc-side-head">${brand}<button class="nc-collapse" data-collapse aria-label="Collapse menu" title="Collapse menu">${icon('chevronLeft', 18)}</button></div>${navHtml('nc-nav-item')}
          <div class="nc-nav-sep"></div>
          <a class="nc-nav-item" href="#">${icon('spend', 20)}<span>Spend</span><em class="soon">Soon</em></a>
          <div class="nc-side-foot">
            <a class="nc-me ${o.page === 'profile' ? 'active' : ''}" href="${href('profile', v)}"><span class="nc-avatar">${user.initials}</span><span class="col"><b class="t-label-sm">${user.name}</b><span class="t-caption n2">${user.walletShort}</span></span></a>
          </div>
        </aside>
        <div class="nc-main">
          ${o.ticker ? tickerHtml() : ''}
          <header class="nc-top"><h1>${esc(o.title || '')}</h1><span class="grow"></span>
            <div class="nc-search hide-m">${icon('search', 16)}Search assets, deals, vaults<span class="grow"></span><span class="kbd">⌘K</span></div>${actions}${bell}</header>
          ${mtop}
          <main class="nc-content ${o.wide ? 'wide' : ''}" id="nc-content"></main>
        </div>${tabbar}</div>`;
    }
    document.body.insertAdjacentHTML('afterbegin', frame);
    // Collapsible side menu, remembered across pages
    try { if (localStorage.getItem('nc.side.collapsed') === '1') html.classList.add('nc-collapsed'); } catch (e) { }
    const cb = document.querySelector('[data-collapse]');
    const sync = () => { const c = html.classList.contains('nc-collapsed'); if (cb) { cb.setAttribute('aria-label', c ? 'Expand menu' : 'Collapse menu'); cb.title = c ? 'Expand menu' : 'Collapse menu'; cb.setAttribute('aria-expanded', String(!c)); } };
    sync();
    if (cb) cb.addEventListener('click', () => { html.classList.toggle('nc-collapsed'); try { localStorage.setItem('nc.side.collapsed', html.classList.contains('nc-collapsed') ? '1' : '0'); } catch (e) { } sync(); });
    const meta = PAGES.find(p => p.id === o.page);
    const vm = meta && meta.variations.find(x => x.id === v);
    if (vm && !inV3) document.body.insertAdjacentHTML('beforeend', `<div class="nc-tag">${meta.name} · ${v.toUpperCase()} · ref. ${esc(vm.ref)}<a href="/concepts/view/?page=${meta.id}&v=${v}">Compare</a><button class="x" aria-label="Hide label" onclick="this.parentNode.remove()">${icon('close', 14)}</button></div>`);
    document.addEventListener('click', e => {
      const d = e.target.closest('[data-deposit]');
      if (d) { e.preventDefault(); depositSheet(); }
    });
    const el = document.getElementById('nc-content');
    if (o.content) el.innerHTML = o.content;
    return el;
  }

  function depositSheet() {
    sheet(`<div class="row between"><div class="nc-h2">Deposit</div><button class="nc-icon-btn" data-close aria-label="Close">${icon('close', 18)}</button></div>
      <p class="t-small n2 mt-4">Send USDC to your Novra wallet. Funds on another chain are bridged for you.</p>
      <div class="col gap-8 mt-16">
        ${[['wallet', 'From a connected wallet', 'MetaMask · 1,240.00 USDC on Arbitrum'], ['qr', 'Show my deposit address', user.walletShort + ' · Arbitrum, Base, Ethereum'], ['globe', 'Bridge from another chain', 'Via LI.FI · route and fee shown first'], ['spend', 'Buy with card', 'Soon']].map(([ic, t, s]) =>
          `<button class="nc-card pad row gap-12" style="text-align:left;border-radius:16px">${icon(ic, 22)}<span class="col grow"><b class="t-label">${t}</b><span class="t-small n2">${s}</span></span>${icon('chevronRight', 16)}</button>`).join('')}
      </div>`);
  }

  window.NC = { inV3, N, icon, fmt, esc, user, products, balance, holdings, activity, ACT_ICON, deals, dealCats, myInvestments, vaults, earnPositions, pnlSeries, PAGES, ONBOARDING, coin, mark, money, pct, cls, area, spark, bars, donut, allocBar, sheet, toast, shell, href, tickerHtml, brand, depositSheet, series: S };
})();
