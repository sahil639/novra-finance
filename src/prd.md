# Novra — Product Requirements (v1)

*Updated 16 Dec 2026 with the product UI requirements: new Home, Markets bar and Account screens; Stocks modelled on Ondo; Invest as curated real-world-asset deals; Earn as vaults; Trade.xyz added as a venue. Open questions raised by the update are in [section 15](#15-open-questions).*


## 1. Goal and scope

Novra is a non-custodial **website** where users trade, invest and earn from a single wallet. There is no native mobile app in v1: the same site serves desktop and mobile browsers.

| Product | What the user does | Venue |
|---|---|---|
| **Home** | see the account at a glance, deposit, transfer, recent activity | all |
| **Stocks** | trade tokenized US stocks, ETFs and other real-world assets (spot and perps) | Ondo |
| **Trade** | trade crypto perps and spot | Hyperliquid |
| | trade TradFi markets (commodities, FX, indices) | Trade.xyz |
| **Invest** | invest in curated real-world-asset deals (bonds and T-bills, private credit, funds, ETFs, pre-IPOs) | Midas and deal partners |
| **Earn** | deposit idle balance into vaults that pay a fixed APY from DeFi and RWA strategies | Pendle PT and vault partners |
| **Portfolio** | see everything in one place | all |
| **Account** | profile, security, KYC, wallet | Novra, Privy |

**Users:** crypto-native retail traders outside the US and other restricted regions.

**Design rule:** each product follows the patterns of the venue it integrates (e.g. Stocks follows Ondo, Trade follows Hyperliquid), inside the shared Novra design system.


---

## 2. Global requirements

Every product must meet these.

| # | Requirement |
|---|---|
| G1 | **Wallet:** sign up / log in with Privy (embedded or external wallet), then one SIWE signature creates the Novra session. |
| G2 | **Geo gate:** users in blocked regions see a restricted page before connecting. Per-product blocks show a reason inside the product. |
| G3 | **Fee breakdown before every signature:** venue fee (at the user's real rate), Novra fee, gas or network cost, total. The Novra fee is never merged into "fees". |
| G4 | **Readable signing:** before each wallet prompt, show in plain words what the user is signing (action, amount, contract or venue). |
| G5 | **Transaction status:** one shared progress component with the steps (approve → action → confirm), the current step, an explorer link and a retry on failure. Never auto-retry orders or transactions. |
| G6 | **States:** every data block supports `loading`, `empty`, `error (retry)`, `venue degraded` and `stale`. One failing venue never blanks the page. |
| G7 | **Numbers:** USD to 2 decimals, prices to market tick size, sizes to venue size decimals, APY to 2 decimals. Show data age when it is older than 60 s. |
| G8 | **Market session badge** on every non-crypto market: `Open`, `Closed · opens in Xh`, `Holiday`. |
| G9 | **Website, responsive:** desktop first, fully usable in mobile browsers at 375 px width. On mobile, trade screens use tabs (Chart · Book · Order) instead of side-by-side panels. |
| G10 | **PWA (optional, nice-to-have):** web manifest + icons so users can "add to home screen". Required on iOS for browser push notifications to work. |

---

## 3. Onboarding and funding

**Flow**

1. **Welcome screen** → geo check.
2. **Sign up / log in through Privy** → sign SIWE → session.
3. **Account creation** (first time only): sanctions screen runs silently (a blocked wallet sees "This wallet can't use Novra"), then accept Novra terms.
4. **KYC (optional)** at sign-up. The user can skip it and start it later from Account. Products that need it ask for it when first opened.
5. **Log in lands on Home** (the default page), with access to every product from there.
6. **Fund:** the site detects USDC across supported chains. If the user's funds are on the wrong chain, offer a bridge route (LI.FI) as step 1 of the deposit.
7. Product-specific setup happens lazily, the first time a user opens that product:
    - Trade: enable trading
    - Stocks: Ondo login and terms
    - Invest: KYC if the deal requires it

**Data points:** wallet address, Novra session status, KYC status, USDC balance per chain, bridge quote (route, ETA, fee, amount received).

**Acceptance**

- A new user can connect and reach a tradable state on Trade in ≤ 4 wallet prompts (SIWE, set referrer, builder approval, agent approval), not counting funding transactions.
- Rejecting any signature returns to the previous step with no broken state.
- Skipping KYC never blocks Home, Trade or Portfolio.

---

## 4. Home (account overview)

The default page after login.

| Block | Fields |
|---|---|
| Account overview | **total balance**, **allocation %** across products (Trade, Stocks, Invest, Earn, idle cash) |
| Quick actions | **Deposit**, **Transfer** (between the wallet and products, and out to another address) |
| Recent activity | transactions across all products and the wallet: deposits, withdrawals, trades, investments, vault deposits and redemptions, with status and a link to the detail |
| Holdings summary | the user's top portfolio holdings (asset, product, value, change) with "View portfolio" |
| Profile | name, contact info, KYC status, personal security (password / 2FA set), wallet security (wallet type, backup), each with a link to fix it in Account |
| Feature banner | image card for an upcoming product launch or campaign, managed by Novra, dismissible |

**Requirements**

- H1: Totals and allocation use the same sources and rules as Portfolio (P1, P2).
- H2: Recent activity shows pending items (bridges, invest requests) with their live status.

---

## 5. Markets bar (top bar)

A bar at the top of the trading products listing the markets the user can trade.

- **Market type:** Perps · Spot.
- **Asset categories:** Crypto · Tokenized stocks · Commodities · Pre-IPOs · Forex · ETFs.
- **Venue by category:**

| Venue | Markets |
|---|---|
| Hyperliquid | crypto perps and spot |
| Ondo | US stocks and RWA assets |
| Trade.xyz | TradFi markets (commodities, FX, indices) |

- The user chooses the markets and assets they want to trade; the bar opens the matching product screen (Stocks or Trade) and design.

---

## 6. Stocks (Ondo: tokenized stocks and RWA, spot + perps)

Reference: [app.ondo.finance](https://app.ondo.finance/).

### 6.1 Screens and data points

**Stocks home (`/stocks`)**

| Block | Fields |
|---|---|
| Product headline | short promo headline and intro |
| Trending tokens | most traded / biggest movers |
| Latest listed tokens | newest listings with listing date |
| All tokens | full list (below) |

**Token list**

| Field | Source | Refresh |
|---|---|---|
| Ticker, name, logo, sector, type (stock / ETF / index) | Novra catalog | on load |
| Last price, 24h change % | Ondo WS | live |
| Perp available / spot available | catalog | on load |
| Session badge | Novra sessions | 1 min |

Filters: All · Stocks · ETFs · Indices · sector. Search by ticker or name. Users can **follow** a token.

**Token page (`/stocks/[symbol]`)**: info about the token, charts and a buy / sell panel, with **Spot | Perp** tabs.

| Block | Fields |
|---|---|
| Header | ticker, name, mark price, 24h change, session badge, risk label, follow button |
| Token info | description, issuer, underlying, key stats |
| Chart | candles (1m–1D) |
| Order book + trades | price, size, cumulative |
| Order form, **Perp** tab | side, order type (market / limit / stop), size (USD or units), leverage (≤ class cap), TP/SL, estimated liquidation price, margin required, fee breakdown, funding rate |
| Order form, **Spot** tab | buy / sell, market / limit, amount (USD or shares), estimated tokens received (after fee), fee breakdown |
| Account | Ondo USDC balance, stock token balances, open orders, positions (perp), withdraw token button (spot) |

### 6.2 Flows

**First use:** open Stocks → Ondo SIWE login → accept Ondo terms → accept equity disclosure (once) → deposit USDC to Ondo (Ethereum or Arbitrum).

**Perp order:** fill form → eligibility + session check → fee breakdown → submit → status → position appears.

**Spot buy:** enter amount → see tokens received after fee → submit → balance updates. **Withdraw** sends stock tokens to the user's Ethereum wallet.

### 6.3 Requirements

- S1: Market closed → apply the class off-hours mode (warn, or limit-only). Show the reason.
- S2: Leverage slider capped at Novra's class cap, and never above the venue cap.
- S3: Show the per-market max position ($1M default) and reject larger orders before submit.
- S4: Show the weekend pricing note on perps when trading outside US market hours.
- S5: Spot fee display: "Fee taken from tokens received" on buys, "from USDC proceeds" on sells.

**Acceptance:** a user places, modifies and cancels a perp limit order, buys and sells a spot stock, and withdraws a stock token. Each action shows the correct fee breakdown.

---

## 7. Trade (Hyperliquid: crypto; Trade.xyz: TradFi)

### 7.1 Screen data points (`/trade/[symbol]`)

| Block | Fields |
|---|---|
| Market selector | symbol, class chip (Crypto / Commodities / FX / Indices), venue, price, 24h change, volume, funding, "low fee" badge (HIP-3 growth mode), deployer (HIP-3) |
| Header | mark price, oracle price, 24h change, 24h volume, open interest, funding rate + countdown |
| Chart, book, trades | as for Stocks |
| Order form | side, type (market / limit / stop / TP-SL), size, leverage + cross/isolated, reduce-only, post-only, est. liquidation price, margin, fee breakdown (user's real venue rate + Novra fee) |
| Account panel | equity, available margin, positions (size, entry, mark, PnL, liq. price, margin), open orders, fills, funding history |

### 7.2 Flows

**Enable trading (once per device):** one step with up to 3 signatures: set referrer (if none), approve builder fee, approve agent key. Then no more wallet prompts for trading.

**Order:** form → checks → submit (agent key signs) → fill/rest status → account updates live.

**Deposit / withdraw:** deposit USDC from Arbitrum (bridge first if needed). Withdraw is signed by the main wallet and shows the withdrawal fee.

### 7.3 Requirements

- T1: Market data and orders go directly to the venue. Trading must work even if the Novra backend is down.
- T2: The agent key is stored per device. Account has "Revoke / rotate".
- T3: If the builder approval is missing or revoked, re-prompt with an explanation. Never fail silently.
- T4: Report per-order errors from batch responses individually.
- T5: Show a liquidation-risk warning when the liquidation price is within 5% of mark.

**Acceptance:** after enabling trading, the user places market, limit and TP/SL orders, changes leverage, closes a position and withdraws, all with no backend call in the trading path.

---

## 8. Invest (curated real-world assets)

**Promo headline:** "Explore and invest in curated real-world assets". Sub-line: "Start growing wealth by investing in real assets."

### 8.1 Categories

| Category | Examples |
|---|---|
| Fixed income and debt | bonds and T-bills (e.g. Midas mTBILL), private credit |
| Mutual funds | |
| Index funds | |
| ETFs | |
| Pre-IPOs | |

### 8.2 Screen data points

**Deal list (`/invest`):** deal name, category, issuer, ROI / current APY, minimum ticket, risk label, KYC required (yes/no), chains. Filter by category.

**Deal page (`/invest/[deal]`)**

| Block | Fields |
|---|---|
| Deal details | name of deal, issuer, description, underlying, **minimum investment ticket**, **ROI** (with APY / NAV history chart), **liquidation terms**, **distribution timelines**, fees (deposit fee, instant fee), redemption time (instant vs request) |
| Deal docs | downloadable documents (term sheet, prospectus, audits) |
| Invest form | payment token, amount, est. tokens received (NAV − fees), instant vs request option (instant if within daily limit), minimum ticket check, **Invest** button |
| Withdraw form | amount, output token, est. received, instant vs request, any lock-up from the liquidation terms |

**My investments (`/invest/mine`)**

| Block | Fields |
|---|---|
| List | deal name, category, value, cost basis, ROI earned, status; category filter |
| Allocation | portfolio pie chart by category and by deal |
| Deal view | per-investment page with **performance** chart, distributions received and upcoming, pending requests (status, submitted date, expected settle), withdraw |

### 8.3 Flow

Eligibility check → (KYC if the deal requires it) → approve token → invest (instant, or request) → instant: balance updates / request: shows as **Pending** until settled (notified).

### 8.4 Requirements

- I1: Read fees, min amount and daily limit on-chain before quoting. Default to "request" when instant isn't possible, and explain why.
- I2: Pending requests are visible in Invest, Home and Portfolio, with status changes pushed live (SSE).
- I3: KYC flow is embedded (vendor SDK). The status is visible in Account.
- I4: Liquidation terms and lock-ups are shown before the Invest button, not only in the docs.

**Acceptance:** a user invests instantly in one deal, submits one request, sees it pending and then settled, sees it in My investments with performance, and withdraws.

---

## 9. Earn (vaults)

**Headline:** "Earn stable yield on idle balance". Users **explore vaults** that pay a **fixed APY** from DeFi and RWA strategies (e.g. "Vault · earn 7% APY").

### 9.1 Screen data points

**Vault list (`/earn`):** vault name, asset (USDC, USDe…), **fixed APY**, strategy type (DeFi / RWA), term or maturity date and days left, TVL / liquidity, chain, risk badge.

**Vault page (`/earn/[vault]`)**

| Block | Fields |
|---|---|
| Overview | strategy description, APY, term, underlying, risks |
| Deposit form | token in, amount, **amount at maturity / projected yield**, fixed APY locked, price impact, fees, gas |
| Redeem form | amount, est. received; early redemption at market price (may differ from locked APY); redeem after maturity (no fee) |
| My position | deposited, value now, value at maturity, maturity countdown, yield earned |

Fixed-term vaults are built on **Pendle PT** (buy PT = deposit, sell PT early or redeem at maturity).

### 9.2 Requirements

- E1: Always show "Fixed APY applies only if held to maturity" on the deposit and redeem forms.
- E2: Show a warning above 1% price impact. Block above 5% unless the user confirms.
- E3: Send notifications 7 days and 1 day before maturity, and at maturity ("Redeem now").
- E4: Validate the router address in returned calldata against the allowlist.

**Acceptance:** a user deposits into a vault, sees the amount at maturity, redeems part early, and redeems after maturity (tested on a fork). Positions show in Earn, Home and Portfolio.

---

## 10. Portfolio (`/portfolio`)

| Block | Fields |
|---|---|
| Account summary | **total balance**, **available balance to deploy** (idle USDC per venue/chain), 24h change |
| PnL | total PnL with a **timeline chart** (1D, 1W, 1M, 1Y, All) |
| Allocation | assets allocated across products (Trade, Stocks, Invest, Earn, idle), and by asset class (crypto, US stocks, commodities, FX, fixed income, funds, pre-IPO, stable yield) |
| Positions | one table across venues: asset, product, venue, size, value, PnL, status |
| Pending | invest requests, bridges in progress, vaults near maturity |
| History | fills, deposits, withdrawals, transfers, investments, redemptions, vault deposits; filters by product, date, CSV export |

**Requirements**

- P1: Live data overrides cached data. A failing source shows "unavailable" for its rows only.
- P2: Totals are labeled as estimates when any source is stale.

---

## 11. Account (`/account`)

Replaces the separate Settings page.

| Block | Fields |
|---|---|
| Account details | full name, contact info (email, phone) |
| Security | password, 2FA, reset / recovery |
| KYC | status, start or resume KYC |
| Wallet | wallet address (copy, explorer link), linked wallets, wallet type and backup |
| Trading permissions | Hyperliquid agent (revoke/rotate), builder fee approval (current max, revoke), accepted disclosures |
| Notifications | channels (email, Telegram, browser notifications) and thresholds |
| Referral | referral code and stats |

---

## 12. Notifications (v1)

| Trigger | Channel |
|---|---|
| Order filled / liquidation risk (< 5% to liq.) / liquidated | in-site toast + browser notification + Telegram/email |
| Invest request approved / rejected, distribution paid | in-site + email |
| Vault maturity: 7d, 1d, matured | in-site + email |
| Bridge completed / failed | in-site |
| Market opens (opt-in, per followed stock) | browser notification or email |

There is no native app, so there are no app push notifications. Browser notifications (Web Push) need the user's permission and on iOS only work after "add to home screen" (G10). Anything critical (liquidation risk, maturity) must also go by **email or Telegram**, not only browser notifications. In-site toasts only reach users who have the site open.

---

## 13. Analytics events (minimum)

`wallet_connected`, `session_created`, `kyc_started` / `kyc_completed` / `kyc_skipped`, `trading_enabled` (venue), `deposit_completed` (venue, amount), `transfer_completed`, `order_submitted` / `order_failed` (venue, class, type, error code), `invest_deposit` (deal, category, mode), `earn_deposit` (vault), `withdraw_completed`, `token_followed`, `banner_clicked` (campaign), `signature_rejected` (step). No private keys or full addresses go to analytics. Use hashed wallet id.

---

## 14. References

| Site | Look at |
|---|---|
| [app.ondo.finance](https://app.ondo.finance/) | Stocks: token lists, token page |
| [ether.fi](https://www.ether.fi/) | vaults, account overview |
| [grvt.io](https://grvt.io/) | trading UI |
| [tria.so](https://www.tria.so/) | self-custodial account, home |
| [phantom.com](https://phantom.com/) | wallet, activity, onboarding |
| [kast.xyz](https://www.kast.xyz/) | account, deposit and transfer |

---

## 15. Open questions

1. **Invest venues:** Midas covers T-bills. Which partners supply private credit, mutual funds, index funds, ETFs and pre-IPO deals?
2. **Earn vaults:** are all vaults Pendle PT fixed-term, or are there open-ended vaults (e.g. a 7% APY vault with no maturity)? Who runs the RWA strategies?
3. **Pre-IPOs and ETFs** appear in both the Markets bar (trading) and Invest (deals). Which product owns them?
4. **Password and 2FA:** Privy logins are email / social / wallet. Is there a Novra password, or does "password" mean the Privy login method?
5. **Transfer:** between products only, or also out to external addresses?
