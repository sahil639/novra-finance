# Novra — Product Requirements (v1)


## 1. Goal and scope

Novra is a non-custodial **website** where users trade, invest and earn from a single wallet. There is no native mobile app in v1: the same site serves desktop and mobile browsers.

| Product | What the user does | Venue |
|---|---|---|
| **Stocks** | trade US stocks, ETFs and indices as perps or spot (tokenized) | Ondo |
| **Trade** | trade crypto, commodity and FX perps | Hyperliquid |
| **Invest** | buy tokenized T-bill and yield funds | Midas |
| **Earn** | lock a fixed APY on stablecoins | Pendle PT |
| **Portfolio** | see everything in one place | all |

**Users:** crypto-native retail traders outside the US and other restricted regions.


---

## 2. Global requirements

Every product must meet these.

| # | Requirement |
|---|---|
| G1 | **Wallet:** connect with Privy (embedded or external wallet), then one SIWE signature creates the Novra session. |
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

1. Land → geo check → **Connect wallet** → sign SIWE → session.
2. Sanctions screen runs silently. A blocked wallet sees "This wallet can't use Novra".
3. Accept Novra terms (first time only).
4. **Fund:** the site detects USDC across supported chains. If the user's funds are on the wrong chain, offer a bridge route (LI.FI) as step 1 of the deposit.
5. Product-specific setup happens lazily, the first time a user opens that product:
    - Trade: enable trading
    - Stocks: Ondo login and terms
    - Invest: KYC if required

**Data points:** wallet address, Novra session status, USDC balance per chain, bridge quote (route, ETA, fee, amount received).

**Acceptance**

- A new user can connect and reach a tradable state on Trade in ≤ 4 wallet prompts (SIWE, set referrer, builder approval, agent approval), not counting funding transactions.
- Rejecting any signature returns to the previous step with no broken state.

---

## 4. Stocks (Ondo: US stocks, perps + spot)

### 4.1 Screens and data points

**Stocks list (`/stocks`)**

| Field | Source | Refresh |
|---|---|---|
| Ticker, name, logo, sector, type (stock / ETF / index) | Novra catalog | on load |
| Last price, 24h change % | Ondo WS | live |
| Perp available / spot available | catalog | on load |
| Session badge | Novra sessions | 1 min |

Filters: All · Stocks · ETFs · Indices · sector. Search by ticker or name.

**Stock detail (`/stocks/[symbol]`)** has **Spot | Perp** tabs.

| Block | Fields |
|---|---|
| Header | ticker, name, mark price, 24h change, session badge, risk label |
| Chart | candles (1m–1D) |
| Order book + trades | price, size, cumulative |
| Order form, **Perp** tab | side, order type (market / limit / stop), size (USD or units), leverage (≤ class cap), TP/SL, estimated liquidation price, margin required, fee breakdown, funding rate |
| Order form, **Spot** tab | buy / sell, market / limit, amount (USD or shares), estimated tokens received (after fee), fee breakdown |
| Account | Ondo USDC balance, stock token balances, open orders, positions (perp), withdraw token button (spot) |

### 4.2 Flows

**First use:** open Stocks → Ondo SIWE login → accept Ondo terms → accept equity disclosure (once) → deposit USDC to Ondo (Ethereum or Arbitrum).

**Perp order:** fill form → eligibility + session check → fee breakdown → submit → status → position appears.

**Spot buy:** enter amount → see tokens received after fee → submit → balance updates. **Withdraw** sends stock tokens to the user's Ethereum wallet.

### 4.3 Requirements

- S1: Market closed → apply the class off-hours mode (warn, or limit-only). Show the reason.
- S2: Leverage slider capped at Novra's class cap, and never above the venue cap.
- S3: Show the per-market max position ($1M default) and reject larger orders before submit.
- S4: Show the weekend pricing note on perps when trading outside US market hours.
- S5: Spot fee display: "Fee taken from tokens received" on buys, "from USDC proceeds" on sells.

**Acceptance:** a user places, modifies and cancels a perp limit order, buys and sells a spot stock, and withdraws a stock token. Each action shows the correct fee breakdown.

---

## 5. Trade (Hyperliquid: crypto, commodities, FX)

### 5.1 Screen data points (`/trade/[symbol]`)

| Block | Fields |
|---|---|
| Market selector | symbol, class chip (Crypto / Commodities / FX), price, 24h change, volume, funding, "low fee" badge (HIP-3 growth mode), deployer (HIP-3) |
| Header | mark price, oracle price, 24h change, 24h volume, open interest, funding rate + countdown |
| Chart, book, trades | as for Stocks |
| Order form | side, type (market / limit / stop / TP-SL), size, leverage + cross/isolated, reduce-only, post-only, est. liquidation price, margin, fee breakdown (user's real HL rate + Novra fee) |
| Account panel | equity, available margin, positions (size, entry, mark, PnL, liq. price, margin), open orders, fills, funding history |

### 5.2 Flows

**Enable trading (once per device):** one step with up to 3 signatures: set referrer (if none), approve builder fee, approve agent key. Then no more wallet prompts for trading.

**Order:** form → checks → submit (agent key signs) → fill/rest status → account updates live.

**Deposit / withdraw:** deposit USDC from Arbitrum (bridge first if needed). Withdraw is signed by the main wallet and shows the withdrawal fee.

### 5.3 Requirements

- T1: Market data and orders go directly to Hyperliquid. Trading must work even if the Novra backend is down.
- T2: The agent key is stored per device. Settings has "Revoke / rotate".
- T3: If the builder approval is missing or revoked, re-prompt with an explanation. Never fail silently.
- T4: Report per-order errors from batch responses individually.
- T5: Show a liquidation-risk warning when the liquidation price is within 5% of mark.

**Acceptance:** after enabling trading, the user places market, limit and TP/SL orders, changes leverage, closes a position and withdraws, all with no backend call in the trading path.

---

## 6. Invest (Midas)

### 6.1 Screen data points

**Product list (`/invest`):** name, token (e.g. mTBILL), class (Treasury / Yield strategy), current APY, NAV, TVL, risk label, KYC required (yes/no), min deposit, chains.

**Product detail (`/invest/[product]`)**

| Block | Fields |
|---|---|
| Overview | description, underlying, issuer, APY history chart, NAV history, fees (deposit fee, instant fee), redemption time (instant vs request) |
| Deposit form | payment token, amount, est. tokens received (NAV − fees), instant vs request option (instant if within daily limit), min amount check |
| Redeem form | amount, output token, est. received, instant vs request |
| My position | balance, current value, cost basis, yield earned, pending requests (status, submitted date, expected settle) |

### 6.2 Flow

Eligibility check → (KYC if required) → approve token → deposit (instant, or request) → instant: balance updates / request: shows as **Pending** until settled (notified).

### 6.3 Requirements

- I1: Read fees, min amount and daily limit on-chain before quoting. Default to "request" when instant isn't possible, and explain why.
- I2: Pending requests are visible in Invest and in Portfolio, with status changes pushed live (SSE).
- I3: KYC flow is embedded (vendor SDK). The status is visible in Settings.

**Acceptance:** a user deposits instantly into one product, submits one request deposit, sees it pending and then settled, and redeems.

---

## 7. Earn (Pendle PT)

### 7.1 Screen data points

**Markets list (`/earn`):** asset (USDC, USDe…), **fixed APY**, maturity date, days left, liquidity, chain, underlying class badge.

**Market detail (`/earn/[market]`)**

| Block | Fields |
|---|---|
| Buy form | token in, amount, PT received, **amount at maturity**, fixed APY locked, price impact, swap fee, gas |
| Position | PT held, value now, value at maturity, maturity countdown |
| Actions | sell before maturity (market price, may differ from locked APY); redeem after maturity (no fee) |

### 7.2 Requirements

- E1: Always show "Fixed APY applies only if held to maturity" on the buy and sell forms.
- E2: Show a warning above 1% price impact. Block above 5% unless the user confirms.
- E3: Send notifications 7 days and 1 day before maturity, and at maturity ("Redeem now").
- E4: Validate the router address in returned calldata against the allowlist.

**Acceptance:** a user buys a PT, sees the amount at maturity, sells part early, and redeems after maturity (tested on a fork).

---

## 8. Portfolio (`/portfolio`)

| Block | Fields |
|---|---|
| Summary | total value, 24h change, available cash (USDC per venue/chain) |
| Allocation | by asset class (crypto, US stocks, commodities, FX, treasury, yield, stable yield) and by product |
| Positions | one table across venues: asset, product, venue, size, value, PnL, status |
| Pending | Midas requests, bridges in progress, PTs near maturity |
| History | fills, deposits, withdrawals, redemptions, PT trades, filters by product, date, CSV export |

**Requirements**

- P1: Live data overrides cached data. A failing source shows "unavailable" for its rows only.
- P2: Totals are labeled as estimates when any source is stale.

---

## 9. Settings

Linked wallets, KYC status + start KYC, Hyperliquid agent (revoke/rotate), builder fee approval (current max, revoke), accepted disclosures, notification channels (email, Telegram, browser notifications) and thresholds, referral code and stats.

---

## 10. Notifications (v1)

| Trigger | Channel |
|---|---|
| Order filled / liquidation risk (< 5% to liq.) / liquidated | in-site toast + browser notification + Telegram/email |
| Midas request approved / rejected | in-site + email |
| PT maturity: 7d, 1d, matured | in-site + email |
| Bridge completed / failed | in-site |
| Market opens (opt-in, per stock) | browser notification or email |

There is no native app, so there are no app push notifications. Browser notifications (Web Push) need the user's permission and on iOS only work after "add to home screen" (G10). Anything critical (liquidation risk, maturity) must also go by **email or Telegram**, not only browser notifications. In-site toasts only reach users who have the site open.

---

## 11. Analytics events (minimum)

`wallet_connected`, `session_created`, `kyc_started` / `kyc_completed`, `trading_enabled` (venue), `deposit_completed` (venue, amount), `order_submitted` / `order_failed` (venue, class, type, error code), `invest_deposit` (product, mode), `earn_buy` (market), `withdraw_completed`, `signature_rejected` (step). No private keys or full addresses go to analytics. Use hashed wallet id.
