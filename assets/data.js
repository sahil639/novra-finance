/* Sample data for the prototype. Nothing here is live. `mark` indexes the --mark-* colour tokens. */
window.NovraData = {
  markets: [
    { sym: 'BTC-PERP', base: 'BTC', name: 'Bitcoin', mark: 1, price: 97412.5, chg: 2.34, vol: 4.21e9, oi: 2.84e9, funding: 0.0102, maxLev: 50 },
    { sym: 'ETH-PERP', base: 'ETH', name: 'Ethereum', mark: 2, price: 3628.4, chg: -1.12, vol: 2.03e9, oi: 1.42e9, funding: 0.0084, maxLev: 50 },
    { sym: 'SOL-PERP', base: 'SOL', name: 'Solana', mark: 3, price: 212.37, chg: 5.86, vol: 8.7e8, oi: 4.1e8, funding: 0.0151, maxLev: 20 },
    { sym: 'XRP-PERP', base: 'XRP', name: 'XRP', mark: 5, price: 2.418, chg: -3.07, vol: 5.2e8, oi: 2.6e8, funding: -0.0031, maxLev: 20 },
    { sym: 'DOGE-PERP', base: 'DOGE', name: 'Dogecoin', mark: 12, price: 0.4127, chg: 7.91, vol: 3.1e8, oi: 1.2e8, funding: 0.0213, maxLev: 10 },
    { sym: 'AVAX-PERP', base: 'AVAX', name: 'Avalanche', mark: 6, price: 48.62, chg: 1.45, vol: 1.6e8, oi: 7.4e7, funding: 0.0067, maxLev: 10 },
  ],
  stocks: [
    { sym: 'NVDA', name: 'NVIDIA', type: 'Stock', sector: 'Technology', mark: 7, price: 142.18, chg: 3.42, cap: 3.48e12, vol: 2.41e10 },
    { sym: 'AAPL', name: 'Apple', type: 'Stock', sector: 'Technology', mark: 5, price: 243.01, chg: 0.86, cap: 3.67e12, vol: 1.12e10 },
    { sym: 'MSFT', name: 'Microsoft', type: 'Stock', sector: 'Technology', mark: 9, price: 431.2, chg: -0.42, cap: 3.21e12, vol: 8.4e9 },
    { sym: 'TSLA', name: 'Tesla', type: 'Stock', sector: 'Consumer', mark: 6, price: 357.09, chg: -2.18, cap: 1.15e12, vol: 2.87e10 },
    { sym: 'AMZN', name: 'Amazon', type: 'Stock', sector: 'Consumer', mark: 12, price: 213.44, chg: 1.27, cap: 2.24e12, vol: 7.9e9 },
    { sym: 'GOOGL', name: 'Alphabet', type: 'Stock', sector: 'Technology', mark: 4, price: 174.71, chg: 0.31, cap: 2.15e12, vol: 5.2e9 },
    { sym: 'META', name: 'Meta Platforms', type: 'Stock', sector: 'Technology', mark: 8, price: 613.92, chg: 1.94, cap: 1.55e12, vol: 6.1e9 },
    { sym: 'JPM', name: 'JPMorgan Chase', type: 'Stock', sector: 'Financials', mark: 2, price: 241.37, chg: -0.65, cap: 6.8e11, vol: 2.2e9 },
    { sym: 'COIN', name: 'Coinbase', type: 'Stock', sector: 'Financials', mark: 4, price: 298.5, chg: 6.12, cap: 7.4e10, vol: 3.9e9 },
    { sym: 'SPY', name: 'SPDR S&P 500 ETF', type: 'ETF', sector: 'Index', mark: 11, price: 603.18, chg: 0.54, cap: 5.9e11, vol: 2.6e10 },
    { sym: 'QQQ', name: 'Invesco QQQ Trust', type: 'ETF', sector: 'Index', mark: 3, price: 521.66, chg: 0.98, cap: 3.2e11, vol: 1.8e10 },
    { sym: 'GLD', name: 'SPDR Gold Shares', type: 'ETF', sector: 'Commodities', mark: 12, price: 245.81, chg: -0.21, cap: 7.6e10, vol: 1.7e9 },
  ],
  products: [
    { id: 'northstar', initials: 'NC', name: 'Northstar Credit Fund II', issuer: 'Northstar Capital Partners', cat: 'Fixed income', mark: 4, metricLabel: 'Target yield', metric: '9–11%', min: 2500, type: 'Private credit fund', liquidity: '12-month lock-up, then quarterly', status: 'Closing soon', ret: 10 },
    { id: 'cedar', initials: 'CM', name: 'Cedar Municipal Bond Ladder', issuer: 'Northfield Municipal Advisors', cat: 'Fixed income', mark: 11, metricLabel: 'Yield to maturity', metric: '4.61%', min: 1000, type: 'Municipal bond ladder', liquidity: 'Sell on the secondary market', status: 'Open', ret: 4.61 },
    { id: 'meridian', initials: 'MG', name: 'Meridian Growth Fund (Class I)', issuer: 'Meridian Asset Management', cat: 'Mutual funds', mark: 3, metricLabel: 'Expense ratio', metric: '0.62%', min: 2500, type: 'Mutual fund (Class I)', liquidity: 'Daily redemption', status: 'Open', ret: 8.2 },
    { id: 'atlas', initials: 'TM', name: 'Total US Market Index Fund', issuer: 'Atlas Index Advisors', cat: 'Index funds', mark: 2, metricLabel: 'Expense ratio', metric: '0.03%', min: 100, type: 'Index fund', liquidity: 'Daily redemption', status: 'Open', ret: 9.4 },
    { id: 'global100', initials: 'G1', name: 'Global 100 ETF', issuer: 'Glbx Asset Management', cat: 'ETFs', mark: 9, metricLabel: 'Expense ratio', metric: '0.18%', min: 10, type: 'ETF (fractional units)', liquidity: 'Market hours, settles T+1', status: 'Open', ret: 7.1 },
    { id: 'northwind', initials: 'NL', name: 'Northwind Logistics Pre-IPO', issuer: 'Aperture Growth SPV', cat: 'Pre-IPO', mark: 6, metricLabel: 'Target outcome', metric: '2.0x–3.0x', min: 10000, type: 'Pre-IPO access (SPV)', liquidity: 'Liquidity event only', status: 'Fully subscribed', ret: 25 },
    { id: 'pacific', initials: 'PB', name: 'Pacific Balanced Income Fund', issuer: 'Pacific Crest Funds', cat: 'Mutual funds', mark: 8, metricLabel: 'Expense ratio', metric: '0.48%', min: 1000, type: 'Income mutual fund', liquidity: 'Daily redemption', status: 'Open', ret: 5.8 },
    { id: 'harbor', initials: 'HT', name: 'Harbor 6-Month Treasury Note', issuer: 'Harbor Treasury Partners', cat: 'Fixed income', mark: 5, metricLabel: 'Yield to maturity', metric: '4.82%', min: 500, type: 'Treasury bill fund (6 months)', liquidity: 'Held to maturity, Apr 22, 2027', status: 'Fully subscribed', ret: 4.82 },
    { id: 'equalweight', initials: 'EW', name: 'Equal-Weight S&P 500 Index Fund', issuer: 'Atlas Index Advisors', cat: 'Index funds', mark: 10, metricLabel: 'Expense ratio', metric: '0.20%', min: 100, type: 'Index fund', liquidity: 'Daily redemption', status: 'Open', ret: 8.7 },
  ],
  protocols: [
    { name: 'Morpho', desc: 'USDC vaults', mark: 4, apy: 4.12, tvl: 3.1e9, share: 45 },
    { name: 'Aave v3', desc: 'Lending markets', mark: 3, apy: 3.64, tvl: 1.21e10, share: 35 },
    { name: 'Sky', desc: 'sUSDS savings', mark: 12, apy: 4.5, tvl: 4.4e9, share: 20 },
  ],
  tiers: [
    { id: 'earn', name: 'Earn', apy: 3.5, usable: 100, desc: 'Fixed rate. Your whole balance stays usable for trading.' },
    { id: 'high', name: 'High Yield', apy: 6.2, usable: 50, desc: 'Higher blended rate. Half of the balance stays usable.' },
  ],
  holdings: [
    { sym: 'USDC', name: 'USD Coin', kind: 'Cash', mark: 4, qty: 18240.55, price: 1, chg: 0 },
    { sym: 'NVDA', name: 'NVIDIA', kind: 'Stock', mark: 7, qty: 64, price: 142.18, chg: 3.42 },
    { sym: 'AAPL', name: 'Apple', kind: 'Stock', mark: 5, qty: 40, price: 243.01, chg: 0.86 },
    { sym: 'SPY', name: 'SPDR S&P 500 ETF', kind: 'ETF', mark: 11, qty: 12, price: 603.18, chg: 0.54 },
    { sym: 'BTC', name: 'Bitcoin', kind: 'Crypto', mark: 1, qty: 0.1185, price: 97412.5, chg: 2.34 },
    { sym: 'ETH', name: 'Ethereum', kind: 'Crypto', mark: 2, qty: 2.4, price: 3628.4, chg: -1.12 },
  ],
  positions: [
    { sym: 'BTC-PERP', side: 'Long', size: 0.25, entry: 94210, lev: 5, mark: 1 },
    { sym: 'SOL-PERP', side: 'Short', size: 20, entry: 219.4, lev: 3, mark: 3 },
  ],
  invested: [
    { id: 'atlas', amount: 5000, value: 5412.3 },
    { id: 'cedar', amount: 3000, value: 3086.1 },
  ],
  earnBalance: 12450,
  earnEarned: 438.27,
  activity: [
    { type: 'Bought', what: '10 NVDA', amount: -1398.2, when: 'Today, 10:42' },
    { type: 'Opened long', what: 'BTC-PERP · 0.25 at 5x', amount: -4710.5, when: 'Yesterday, 18:03' },
    { type: 'Earned', what: 'Yield on USDC', amount: 1.21, when: 'Yesterday, 00:00' },
    { type: 'Deposited', what: 'USDC from bank', amount: 5000, when: 'Dec 1, 09:15' },
    { type: 'Invested', what: 'Cedar Municipal Bond Ladder', amount: -3000, when: 'Nov 28, 14:22' },
    { type: 'Sold', what: '5 TSLA', amount: 1801.4, when: 'Nov 26, 11:09' },
  ],
};

/* ---------- Multi-venue markets ----------
   cls: crypto | stocks | commodities | fx      kind: perp | spot
   venue: hyperliquid | ondo-perps | ondo-gm   sector: crypto sectors / stock sectors */
(function (D) {
  const crypto = [
    ['BTC', 'Bitcoin', 'Layer 1', 1, 97412.5, 2.34, 4.21e9, 2.84e9, 0.0102, 40],
    ['ETH', 'Ethereum', 'Layer 1', 2, 3628.4, -1.12, 2.03e9, 1.42e9, 0.0084, 25],
    ['SOL', 'Solana', 'Layer 1', 3, 212.37, 5.86, 8.7e8, 4.1e8, 0.0151, 20],
    ['HYPE', 'Hyperliquid', 'Layer 1', 11, 27.84, 8.42, 6.4e8, 5.2e8, 0.0213, 10],
    ['AVAX', 'Avalanche', 'Layer 1', 6, 48.62, 1.45, 1.6e8, 7.4e7, 0.0067, 10],
    ['ARB', 'Arbitrum', 'Layer 2', 4, 1.0821, -2.71, 9.8e7, 6.1e7, 0.0041, 10],
    ['OP', 'Optimism', 'Layer 2', 6, 2.341, -0.84, 7.2e7, 4.8e7, 0.0052, 10],
    ['AAVE', 'Aave', 'DeFi', 3, 341.2, 3.18, 1.2e8, 8.1e7, 0.0077, 10],
    ['UNI', 'Uniswap', 'DeFi', 10, 14.62, -1.95, 8.4e7, 5.5e7, 0.0045, 10],
    ['LINK', 'Chainlink', 'DeFi', 4, 23.41, 0.92, 1.1e8, 7.7e7, 0.0061, 10],
    ['TAO', 'Bittensor', 'AI', 5, 486.3, 6.77, 1.4e8, 9.2e7, 0.0188, 5],
    ['FET', 'Artificial Superintelligence', 'AI', 3, 1.482, 4.11, 6.6e7, 3.9e7, 0.0103, 5],
    ['DOGE', 'Dogecoin', 'Meme', 12, 0.4127, 7.91, 3.1e8, 1.2e8, 0.0213, 10],
    ['PEPE', 'Pepe', 'Meme', 11, 0.00002184, 11.3, 1.9e8, 8.8e7, 0.0298, 5],
    ['WIF', 'dogwifhat', 'Meme', 12, 2.914, -4.62, 1.1e8, 6.2e7, 0.0176, 5],
  ];
  const cryptoSpot = [['BTC', 'Bitcoin', 1, 97398.1, 2.31, 1.8e8], ['ETH', 'Ethereum', 2, 3627.2, -1.1, 9.1e7], ['HYPE', 'Hyperliquid', 11, 27.86, 8.4, 2.4e8], ['SOL', 'Solana', 3, 212.2, 5.8, 4.4e7], ['PURR', 'Purr', 12, 0.2214, 3.2, 1.2e7]];
  const commodities = [
    ['GOLD', 'Gold', 'Metals', 12, 2648.3, 0.42, 3.1e8, 1.6e8, 0.0031, 20],
    ['SILVER', 'Silver', 'Metals', 5, 31.24, 1.08, 9.4e7, 4.2e7, 0.0042, 20],
    ['COPPER', 'Copper', 'Metals', 6, 4.182, -0.36, 2.8e7, 1.1e7, 0.0028, 10],
    ['WTI', 'Crude oil (WTI)', 'Energy', 5, 69.84, -1.24, 1.4e8, 6.6e7, -0.0018, 20],
    ['NATGAS', 'Natural gas', 'Energy', 9, 3.214, 2.86, 3.6e7, 1.4e7, 0.0064, 10],
  ];
  const fx = [
    ['EUR', 'Euro / US dollar', 4, 1.05412, 0.18, 2.4e8, 1.1e8, 0.0012],
    ['GBP', 'British pound / US dollar', 8, 1.27183, -0.22, 1.2e8, 5.4e7, 0.0009],
    ['JPY', 'US dollar / Japanese yen', 6, 150.214, 0.31, 1.6e8, 7.1e7, -0.0021, true],
    ['AUD', 'Australian dollar / US dollar', 3, 0.63814, -0.41, 6.1e7, 2.4e7, 0.0014],
    ['CHF', 'US dollar / Swiss franc', 6, 0.88512, 0.07, 4.3e7, 1.8e7, -0.0011, true],
  ];
  const m = [];
  crypto.forEach(([b, n, sec, mark, price, chg, vol, oi, funding, maxLev]) => m.push({ sym: b + '-USD', base: b, quote: 'USD', name: n, cls: 'crypto', kind: 'perp', venue: 'hyperliquid', sector: sec, mark, price, chg, vol, oi, funding, maxLev }));
  cryptoSpot.forEach(([b, n, mark, price, chg, vol]) => m.push({ sym: b + '/USDC', base: b, quote: 'USDC', name: n, cls: 'crypto', kind: 'spot', venue: 'hyperliquid', sector: 'Spot', mark, price, chg, vol }));
  commodities.forEach(([b, n, sec, mark, price, chg, vol, oi, funding, maxLev]) => m.push({ sym: b + '-USD', base: b, quote: 'USD', name: n, cls: 'commodities', kind: 'perp', venue: 'hyperliquid', sector: sec, mark, price, chg, vol, oi, funding, maxLev, hip3: true, lowFee: b === 'GOLD' || b === 'WTI', deployer: 'xyz' }));
  fx.forEach(([b, n, mark, price, chg, vol, oi, funding, inv]) => m.push({ sym: inv ? 'USD/' + b : b + '/USD', base: inv ? 'USD' : b, quote: inv ? b : 'USD', name: n, cls: 'fx', kind: 'perp', venue: 'hyperliquid', sector: 'Majors', mark, price, chg, vol, oi, funding, maxLev: 20, hip3: true, deployer: 'fxlabs', session: 'fx' }));
  D.stocks.forEach(s => {
    m.push({ sym: s.sym + '-PERP', base: s.sym, quote: 'USD', name: s.name, cls: 'stocks', kind: 'perp', venue: 'ondo-perps', sector: s.type === 'ETF' ? 'ETFs' : s.sector, mark: s.mark, price: s.price, chg: s.chg, vol: s.vol * 0.04, oi: s.vol * 0.02, funding: 0.0035, maxLev: s.type === 'ETF' ? 10 : 5, session: 'us', type: s.type });
    m.push({ sym: s.sym + 'on', base: s.sym, quote: 'USDC', name: s.name, cls: 'stocks', kind: 'spot', venue: 'ondo-gm', sector: s.type === 'ETF' ? 'ETFs' : s.sector, mark: s.mark, price: s.price, chg: s.chg, vol: s.vol * 0.01, session: 'us', type: s.type, cap: s.cap });
  });
  D.allMarkets = m;
  D.venues = {
    'hyperliquid': { name: 'Hyperliquid', takerFee: 0.045, makerFee: 0.015, spotTaker: 0.07, chain: 'Hyperliquid L1' },
    'ondo-perps': { name: 'Ondo Perps', takerFee: 0.05, makerFee: 0.02, chain: 'Ondo Chain' },
    'ondo-gm': { name: 'Ondo Global Markets', takerFee: 0.1, chain: 'Ethereum' },
  };
  D.novraFee = 0.02; // % on top of the venue fee, always shown separately (PRD G3)
  D.maxPosition = 1e6; // per-market cap for stock perps (PRD S3)
})(window.NovraData);
