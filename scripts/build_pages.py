#!/usr/bin/env python3
"""Builds the Home, Portfolio, Stocks and Trade pages around the shared app shell (taken from the mirrored shell markup)."""
import re, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://novra-finance.vercel.app"   # update after deploy: used for absolute social-preview URLs
src = subprocess.run(["git", "show", "5dd42c0:index.html"], cwd=ROOT, capture_output=True, text=True).stdout
b = src[src.index("<body>"):]
SHELL = b[b.index('<div class="app-shell-module__uDo8VW__app'):b.index("<main")]
M = "app-shell-module__uDo8VW__"
HEAD_LINKS = "".join(re.findall(r'<link rel="(?:preload" href="/_next/static/media[^>]*|stylesheet" href="[^"]*"[^>]*)/>', src))

ARROW = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
INFO = lambda t: f'<button type="button" class="nvx-info" aria-label="{t}">i<span class="nvx-tip" role="tooltip">{t}</span></button>'

def shell(active):
    s = SHELL.replace(f'class="{M}navItemActive" aria-current="page"', f'class="{M}navItem"')
    s = s.replace(f'<a href="{active}" class="{M}navItem">', f'<a href="{active}" class="{M}navItemActive" aria-current="page">', 1)
    return s

def page(name, title, desc, path, active, body, extra_css="", extra_js=""):
    url = SITE + path
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title><meta name="description" content="{desc}"><meta name="theme-color" content="#0b0b0a">
<link rel="icon" href="/novra/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/novra/apple-touch-icon.png">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Novra"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/novra/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Novra — trade, earn and spend in one place">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="twitter:image" content="{SITE}/novra/og.png">
{HEAD_LINKS}<link rel="stylesheet" href="/novra/pages.css">{extra_css}</head>
<body data-nv="{name}">{shell(active)}<main class="{M}content">{body}</main></div></div>
<script src="/novra/pages.js"></script>{extra_js}<script src="/auth/entry.js"></script></body></html>'''

# ---------------------------------------------------------------- HOME
RANGES = "".join(f'<button type="button" data-r="{r}" aria-pressed="false">{r}</button>' for r in ["1D","1W","1M","3M","1Y","ALL"])
def stat(label, val, sub, wide=False, href=None, extra=""):
    tag = "a" if href else "div"; h = f' href="{href}"' if href else ""
    return f'<{tag} class="nvx-stat{" wide" if wide else ""}"{h}><span class="nvx-stat-l">{label}{extra}</span><span class="nvx-stat-v nvx-num">{val}</span><span class="nvx-stat-d">{sub}</span></{tag}>'
UP = lambda t: f'<span class="nvx-up nvx-num" style="display:inline-flex;align-items:center;gap:6px"><i class="nvx-tri"></i>{t}</span>'

home_body = f'''<div class="nvx-page">
<header class="nvx-head"><div><h1 class="nvx-title">Good evening, Amit</h1><p class="nvx-lead">One account to trade, earn and spend globally.</p></div>
<div class="nvx-actions"><button type="button" class="nvx-btn accent" data-toast="Funding opens from your wallet in the live app.">Add funds</button><button type="button" class="nvx-btn" data-toast="Sending opens from your wallet in the live app.">Send</button></div></header>

<section class="nvx-stats" style="--n:4" aria-label="Balances">
{stat("Total balance", "$48,642.80", UP("+$1,224.36 (+2.58%) today"), True)}
{stat("Trading", "$25,310.26", "52% of balance", href="/trade")}
{stat("Earning", "$13,620.00", "28% of balance", href="/earn")}
{stat("Available to spend", "$7,289.42", "15% of balance")}
</section>

<section class="nvx-card" aria-label="Total balance chart">
<div class="nvx-chart-top"><div><div class="nvx-stat-l">Total balance</div><div class="nvx-chart-v nvx-num" id="chartValue">$48,642.80</div><div class="nvx-stat-d" style="margin-top:6px"><span id="chartDelta"></span><span id="chartNote"></span></div></div>
<div class="nvx-seg" id="rangeSeg" role="group" aria-label="Chart timeframe">{RANGES}</div></div>
<div class="nvx-chart" id="chart" style="margin-top:12px"></div>
<div style="margin-top:20px"><div style="display:flex;height:10px;border-radius:999px;overflow:hidden;gap:2px" role="img" aria-label="Account breakdown: Trading 52%, Earning 28%, Available 15%, Other 5%"><i style="flex:52;background:#0b0b0a"></i><i style="flex:28;background:#a66cf6"></i><i style="flex:15;background:#b6dc10"></i><i style="flex:5;background:#c9c9c4"></i></div>
<ul class="nvx-legend" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));margin-top:10px"><li><i style="background:#0b0b0a"></i>Trading<em>52%</em></li><li><i style="background:#a66cf6"></i>Earning<em>28%</em></li><li><i style="background:#b6dc10"></i>Available<em>15%</em></li><li><i style="background:#c9c9c4"></i>Other<em>5%</em></li></ul></div>
</section>

<section class="nvx-sec" aria-label="Your assets and activity">
<div class="nvx-tabs" role="tablist"><button type="button" role="tab" class="nvx-tab" data-t="assets" aria-selected="true">Your assets</button><button type="button" role="tab" class="nvx-tab" data-t="activity" aria-selected="false">Recent activity</button></div>
<div id="assetPane"><div class="nvx-chips" id="assetChips" role="group" aria-label="Asset type" style="margin-bottom:12px">{"".join(f'<button type="button" class="nvx-chip" data-f="{f}" aria-pressed="{str(f=="All").lower()}">{f}</button>' for f in ["All","Crypto","Stablecoin","Stocks","ETFs","RWAs"])}</div><div id="assetTable"></div></div>
<div id="activityPane" hidden><div id="activityTable"></div><div id="activityTableHost" hidden></div></div>
</section>

<section class="nvx-sec" aria-label="Trending"><div class="nvx-sec-head"><h2 class="nvx-sec-title">Trending {INFO("Your largest non-cash holdings by 24h move. Sample data.")}</h2><a class="nvx-viewall" href="/trade">View all</a></div><div class="nvx-rail four" id="trending"></div></section>

<section class="nvx-sec" aria-label="Earn"><div class="nvx-earn"><div class="nvx-earn-h"><div class="t">Earn</div><div class="s">Put your stablecoins to work</div></div><div style="display:contents" id="earnCards"></div></div><p class="nvx-note">Sample rates. Fixed APY applies only if held to maturity.</p></section>

<a class="nvx-banner" href="#" id="waitlist" data-on="0" aria-label="Join the Novracard waitlist"><div class="nvx-banner-ico"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0b0b0a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg></div>
<div class="nvx-grow"><div class="nvx-banner-t">Novracard <span class="nvx-pill" style="vertical-align:middle;margin-left:6px">Coming soon</span></div><div class="nvx-banner-s"><span>Join the waitlist</span> — spend your stablecoins anywhere in the world.</div></div><span class="nvx-circle-btn">{ARROW}</span></a>
</div>'''
(ROOT/"index.html").write_text(page("home", "Home · Novra", "Your Novra account at a glance: balances, assets and activity across Trade, Earn and Invest.", "/", "/", home_body, extra_js=""))

# ---------------------------------------------------------------- PORTFOLIO
CHIPS = lambda idn, items, label: f'<div class="nvx-chips" id="{idn}" role="group" aria-label="{label}">' + "".join(f'<button type="button" class="nvx-chip" data-f="{f}" aria-pressed="{str(f==items[0]).lower()}">{f}</button>' for f in items) + "</div>"
SHAPES = '''<svg class="shape" style="left:-18px;top:34px" width="90" height="80" viewBox="0 0 90 80" aria-hidden="true"><path d="M0 8 62 0 40 40 62 78 0 70z" fill="currentColor" opacity=".8"/></svg>
<svg class="shape" style="right:6%;top:-14px" width="90" height="54" viewBox="0 0 90 54" aria-hidden="true"><circle cx="20" cy="22" r="18" fill="currentColor"/><circle cx="52" cy="14" r="16" fill="currentColor"/><circle cx="68" cy="34" r="14" fill="currentColor"/></svg>
<svg class="shape" style="left:20%;bottom:-24px" width="90" height="90" viewBox="0 0 90 90" aria-hidden="true"><g fill="currentColor"><circle cx="45" cy="20" r="18"/><circle cx="70" cy="45" r="18"/><circle cx="45" cy="70" r="18"/><circle cx="20" cy="45" r="18"/><circle cx="45" cy="45" r="14" fill="#f5fcd0"/></g></svg>
<svg class="shape" style="right:3%;bottom:-8px" width="80" height="80" viewBox="0 0 80 80" aria-hidden="true"><path d="M10 70C10 36 36 10 70 10c0 34-26 60-60 60z" fill="currentColor"/></svg>'''
pf_body = f'''<div class="nvx-page">
<header class="nvx-head"><div><h1 class="nvx-title">My Portfolio</h1><p class="nvx-lead">Your full account across cash, Trade, Earn, and Invest.</p></div></header>

<section class="nvx-stats" style="--n:5" aria-label="Portfolio summary">
{stat("Total portfolio value", "$67,343.97", UP("+$1,737.47 (+2.58%) today"), True, extra=INFO("Sum of cash and positions across Trade, Earn and Invest. Estimated from sample data."))}
{stat("Cash", "$17,480.22", "26% · Available now", href="/portfolio")}
{stat("Earn", "$13,728.14", "20% · "+UP("+$32.84 today"), href="/earn")}
{stat("Trade", "$11,632.44", "17% · "+UP("+$1,043.82 all time"), href="/trade")}
{stat("Invest", "$24,503.17", "36% · "+UP("+$412.50 since invested"), href="/invest")}
</section>

<section class="nvx-soft" aria-label="Available to deploy">{SHAPES}<h3>Available to deploy</h3><div class="big nvx-num">$17,480.22</div><p>USDC · Account cash</p><a class="nvx-btn primary" href="/earn" style="margin-top:8px">Put it to work</a></section>

<section class="nvx-chartcard" aria-label="Portfolio value">
<div class="nvx-card left"><div class="nvx-chart-top"><div><div class="nvx-stat-l">Portfolio value</div><div class="nvx-chart-v nvx-num" id="chartValue">$67,343.97</div><div class="nvx-stat-d" style="margin-top:6px"><span id="chartDelta"></span><span id="chartNote"></span></div></div>
<div class="nvx-seg" id="rangeSeg" role="group" aria-label="Chart timeframe">{RANGES}</div></div><div class="nvx-chart" id="chart"></div></div>
<div class="nvx-side"><div class="nvx-card"><h2 class="nvx-sec-title" style="margin-bottom:14px">Allocation</h2><div class="nvx-donut-wrap"><div class="nvx-donut" id="donut"></div><ul class="nvx-legend" id="legend"></ul></div></div>
<div class="nvx-card"><h2 class="nvx-sec-title" style="margin-bottom:6px">Returns by product</h2><div class="nvx-returns"><div><span>Trade<small>All time</small></span><b class="nvx-up nvx-num">+$1,043.82</b></div><div><span>Invest<small>Since invested</small></span><b class="nvx-up nvx-num">+$412.50</b></div><div><span>Earn<small>Today</small></span><b class="nvx-up nvx-num">+$32.84</b></div></div></div></div>
</section>

<section class="nvx-sec" aria-label="Positions"><div class="nvx-toolbar"><h2 class="nvx-tab" style="cursor:default;color:#0b0b0a;margin:0">Positions</h2><div class="nvx-tools"><div id="posSearch"></div></div></div>
{CHIPS("posChips", ["All","Trade","Invest","Earn"], "Product")}<div id="posTable"></div><p class="nvx-note">Sample figures for layout; not actual performance.</p></section>
</div>'''
(ROOT/"portfolio"/"index.html").write_text(page("portfolio", "My Portfolio · Novra", "See your whole Novra account in one place: cash, Trade, Earn and Invest positions, allocation and returns.", "/portfolio", "/portfolio", pf_body))

# ---------------------------------------------------------------- STOCKS
st_body = f'''<div class="nvx-page">
<header class="nvx-head"><div><h1 class="nvx-title">Stocks</h1><p class="nvx-lead">Trade US stocks, ETFs and indices as perps or tokenized spot.</p></div></header>

<div class="nvx-banner" style="cursor:default"><div class="nvx-banner-ico"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0b0b0a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div>
<div class="nvx-grow"><div class="nvx-banner-t" id="sessionTitle">US market</div><div class="nvx-banner-s">Regular session 9:30 AM – 4:00 PM ET. Outside these hours perps use weekend pricing and some orders may be limit-only.</div></div><span id="sessionBadge"></span></div>

<section class="nvx-sec" aria-label="Top movers"><div class="nvx-sec-head"><h2 class="nvx-sec-title">Top movers {INFO("The four largest 1D price moves in the list below. Sample data.")}</h2></div><div class="nvx-rail four" id="movers"></div></section>

<section class="nvx-sec" aria-label="All stocks"><h2 class="nvx-tab" style="cursor:default;color:#0b0b0a;margin:0">All markets</h2>
<p class="nvx-note" style="max-width:760px">Prices are indicative sample data. Perps and tokenized spot carry risk, including loss of capital. Availability depends on your region and market hours.</p>
<div class="nvx-toolbar">{CHIPS("typeChips", ["All","Stock","ETF","Index"], "Type").replace(">Stock<",">Stocks<").replace(">ETF<",">ETFs<").replace(">Index<",">Indices<")}<div class="nvx-tools"><div id="sectorDrop"></div><div id="stockSearch"></div></div></div>
<div id="stockTable"></div></section>
</div>'''
(ROOT/"stocks").mkdir(exist_ok=True)
(ROOT/"stocks"/"index.html").write_text(page("stocks", "Stocks · Novra", "Trade US stocks, ETFs and indices as perps or tokenized spot from one non-custodial wallet.", "/stocks", "/trade", st_body))
print("built home, portfolio, stocks")

# ---------------------------------------------------------------- TRADE
def chip_btn(cls, *a): return ""
trade_body = '''<div class="nvt" id="trade" data-view="chart">
<div class="nvt-quick"><div class="nvx-chips" id="quick" role="group" aria-label="Quick markets"></div><div class="nvx-chips" id="cats" role="group" aria-label="Market categories"></div></div>

<section class="nvx-card nvt-bar" aria-label="Market overview">
 <div class="nvx-drop" id="mktDrop" style="flex:none"></div>
 <div class="nvt-last"><b class="nvx-num" id="last">—</b><span id="chg24"></span></div>
 <div class="nvt-stats" id="stats"></div>
</section>

<div class="nvt-mtabs" role="tablist" aria-label="Trade view"><button type="button" role="tab" data-v="chart" aria-selected="true">Chart</button><button type="button" role="tab" data-v="book" aria-selected="false">Book</button><button type="button" role="tab" data-v="order" aria-selected="false">Order</button></div>

<div class="nvt-grid">
 <section class="nvx-card nvt-chart" aria-label="Price chart">
  <div class="nvt-ctop"><div class="nvx-seg" id="tf" role="group" aria-label="Timeframe">'''+"".join(f'<button type="button" data-r="{r}" aria-pressed="false">{r}</button>' for r in ["1m","5m","30m","1h","6h","1d"])+'''</div><div class="nvt-ro"><span id="roSym"></span><span>Last <b class="nvx-num" id="roLast"></b></span><span>Index <b class="nvx-num" id="roIdx"></b></span></div></div>
  <div class="nvt-ohlc nvx-num" id="ohlc" aria-live="off"></div>
  <div class="nvt-chartbox" id="cbox"></div>
 </section>

 <section class="nvx-card nvt-book" aria-label="Order book and trades">
  <div class="nvx-tabs" role="tablist" style="gap:18px"><button type="button" role="tab" class="nvt-tab" data-t="book" aria-selected="true">Order book</button><button type="button" role="tab" class="nvt-tab" data-t="trades" aria-selected="false">Trades</button></div>
  <div id="bookPane"><div class="nvt-bh"><span id="bpH">Price (USDT)</span><span class="r" id="bqH">Quantity</span><span class="r nvx-hide-m" id="btH">Total</span></div><div class="nvt-bb"><div id="asks"></div><div class="nvt-spread" id="spread"></div><div id="bids"></div></div>
   <div class="nvt-ratio" id="ratio" aria-label="Buy and sell share"><i class="b"></i><i class="s"></i><span id="rb">Buy 42%</span><span id="rs">58% Sell</span></div></div>
  <div id="tradesPane" hidden><div class="nvt-bh"><span>Price (USDT)</span><span class="r" id="tqH">Quantity</span><span class="r">Time</span></div><div id="tradeList"></div></div>
 </section>

 <div class="nvt-side">
  <section class="nvx-card nvt-form" aria-label="Order form">
   <div class="nvt-sides" role="group" aria-label="Side"><button type="button" class="long" data-s="long" aria-pressed="true">Buy / Long</button><button type="button" class="short" data-s="short" aria-pressed="false">Sell / Short</button></div>
   <div class="nvt-row2"><div class="nvx-seg nvt-ot" id="ot" role="group" aria-label="Order type"><button type="button" data-o="Limit" aria-pressed="true">Limit</button><button type="button" data-o="Market" aria-pressed="false">Market</button></div></div>
   <div class="nvt-row2 lev-row"><div class="nvx-drop" id="marginDrop"></div><button type="button" class="nvt-levbtn" id="levBtn" aria-haspopup="dialog">10x</button></div>
   <div class="nvt-kv"><span>Available to trade</span><b class="nvx-num" id="avail">—</b></div>
   <div class="nvt-kv"><span>Current position</span><b class="nvx-num" id="curpos">0</b></div>
   <label class="nvt-field" id="pxField"><span>Order price</span><input id="px" inputmode="decimal" autocomplete="off"><em>USDT</em><button type="button" class="nvt-mini" id="mid">MID</button></label>
   <label class="nvt-field"><span>Quantity</span><input id="qty" inputmode="decimal" placeholder="0" autocomplete="off"><em id="qUnit">ETH</em></label>
   <div class="nvt-slider"><input type="range" id="pctR" min="0" max="100" step="1" value="0" aria-label="Percent of available margin"><output id="pctO">0%</output></div>
   <div class="nvt-opts"><label><input type="checkbox" id="tpsl"> Take profit / Stop loss</label><label><input type="checkbox" id="post"> Post-only</label><label><input type="checkbox" id="ro"> Reduce-only</label></div>
   <div id="tpslBox" hidden><label class="nvt-field"><span>Take profit</span><input id="tp" inputmode="decimal" placeholder="Price"><em>USDT</em></label><label class="nvt-field"><span>Stop loss</span><input id="sl" inputmode="decimal" placeholder="Price"><em>USDT</em></label></div>
   <div class="nvt-warn" id="liqWarn" hidden role="alert"></div>
   <div class="nvt-err" id="formErr" hidden role="alert"></div>
   <button type="button" class="nvx-btn primary nvt-cta" id="cta">Buy / Long</button>
   <dl class="nvt-sum"><div><dt>Order qty</dt><dd id="sQty">—</dd></div><div><dt>Order value</dt><dd id="sVal">—</dd></div><div><dt>Cost (margin)</dt><dd id="sCost">—</dd></div><div class="lq"><dt>Est. liq. price</dt><dd id="sLiq">—</dd></div><div><dt>Venue fee <small>taker / maker</small></dt><dd id="sFee">0.0450% / 0.0150%</dd></div><div><dt>Novra fee</dt><dd id="sNfee">0.0100%</dd></div></dl>
   <p class="nvx-note">Orders are signed by your trading key, directly to the venue. <span id="age"></span></p>
  </section>
  <section class="nvx-card nvt-acct" aria-label="Trading account"><div class="nvt-kv"><span>Trading account</span><button type="button" class="nvx-btn sm" id="topup">Top up</button></div><div class="nvt-eq"><span>Account equity</span><b class="nvx-num" id="equity">$17,480.22</b></div></section>
 </div>

 <section class="nvx-card nvt-tabsC" aria-label="Account activity">
  <div class="nvx-tabs" id="btabs" role="tablist" style="gap:6px;overflow-x:auto">'''+"".join(f'<button type="button" role="tab" class="nvt-btab" data-t="{k}" aria-selected="{str(k=="bal").lower()}">{l}</button>' for k,l in [("bal","Balance"),("pos","Positions (0)"),("oo","Open Orders (0)"),("oh","Order History"),("th","Trade History"),("ph","Position History"),("fh","Fee History")])+'''</div>
  <div class="nvx-chips" id="balF" role="group" aria-label="Balance filter" style="margin:8px 0">'''+"".join(f'<button type="button" class="nvx-chip" data-f="{f}" aria-pressed="{str(f=="Perpetual").lower()}">{f}</button>' for f in ["Perpetual","Spot","Funding","All assets"])+'''</div>
  <div id="bpane" class="nvt-pane"></div>
 </section>
</div>

<dialog class="nvt-dlg" id="levDlg"><form method="dialog"><h2>Adjust leverage</h2><p class="nvx-note">Higher leverage puts your liquidation price closer to the mark price.</p><div class="nvt-levval"><output id="levO">10x</output></div><input type="range" id="levR" min="1" max="40" step="1" value="10" aria-label="Leverage"><div class="nvt-btns"><button class="nvx-btn" value="cancel">Cancel</button><button class="nvx-btn primary" value="ok" id="levOk">Confirm</button></div></form></dialog>

<dialog class="nvt-dlg" id="review" aria-labelledby="rvT"><div id="rvBody"></div></dialog>
</div>'''
trade_css = '<link rel="stylesheet" href="/novra/trade.css">'
trade_js = '<script src="/novra/trade.js"></script>'
(ROOT/"trade").mkdir(exist_ok=True)
(ROOT/"trade"/"index.html").write_text(page("trade", "Trade · Novra", "Trade crypto perps from your own wallet with a clear fee breakdown, readable signing and live order book.", "/trade", "/trade", trade_body, extra_css=trade_css, extra_js=trade_js))
print("built trade")
