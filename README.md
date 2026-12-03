# Novra Finance

Static prototype of the Novra product screens.

| Route | Notes |
|---|---|
| `/` | Home — balances, chart, assets, trending, earn |
| `/trade` | Perp trading: chart, order book, order form with fee breakdown and readable signing |
| `/stocks` | US stocks, ETFs and indices list with market-session badges |
| `/portfolio` | Cross-product portfolio: allocation, returns, positions |
| `/invest`, `/earn` | Mirrored originals |
| `/signup`, `/login` | Demo account flows (nothing is stored or sent) |

All figures are sample data. Serve locally with `python3 -m http.server 8000`.

`scripts/build_pages.py` regenerates Home, Portfolio, Stocks and Trade around the shared app shell.
Set `SITE` in that script to your production URL so social-preview image URLs are absolute.
