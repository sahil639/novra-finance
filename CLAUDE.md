# Novra Finance – prototype + Figma handoff

Static prototype, deployed by Vercel from `main` → https://novra-finance.vercel.app.
Build: `python3 scripts/build.py` (needs `markdown`). Local preview: `python3 -m http.server 8000`.
Commit/push only when asked. Never commit `.claude/`.

Figma file: `KKyTxicXyVQLqrLrrGYg99`. **Source of truth is now page `2536:38182` ("n")**; page `1:3` is the older copy.

## Status

_Last updated 2026-12-22._

### Done (repo, live on `main`)
- **Spot/Perp switch hidden in Figma only (2027-01-02, ASVA Design comment "only buy and sell"):** "Novra" page, 47 order boxes (Product + both Stocks flows). The layers are hidden, not deleted. Journey F (Perp) is unchanged and tagged "On hold". Yellow client question notes: `2117:29034` (mobile), `2117:29053` (desktop). The website still has the switch. Words "Spot" / "Perp" still appear in review sheets, orders and the stock list.
- **Full-word Halo logo (2027-01-02):** every letter of NOVRA drawn like the Halo N. `assets/brand/options/logos/halo-full.svg`, Figma section `2118:29034` on the "Novra" page. Option, not picked yet.
- **Novra page in Figma (2027-01-02):** file `mK0EcAfZKWQD2WuPccqbEy` (the Owntra file, user's choice), page `2097:29034` "Novra" = only Novra work: section "Product" `2104:29034` (7 V3 screens, desktop + mobile, captured from `/v3`) and section "Branding" `2104:29051` (all 13 brand options side by side). Editable layers, not components. Stand-in fonts in Figma only: Inter Tight for Helvetica Neue, Geist Mono for Commit Mono, Doto for Geist Pixel, Zalando Sans Expanded for wide Hubot Sans; the web pages keep the real fonts. Do not touch the other pages in that file.
- **User flows + logo choices in Figma (2027-01-02):** same "Novra" page. Four new sections to the right: "User flow · Stocks · Mobile" `2113:29034`, "· Stocks · Desktop" `2114:29034`, "· Invest · Mobile" `2115:29034`, "· Invest · Desktop" `2115:29239`. Journeys A–J (Stocks) and K–R (Invest), 87 screens per size, captured from `/v3/stocks` and `/v3/invest`; same numbers on both sizes. Arrows are drawn vectors, not connectors. Branding there is now 11 options: user likes the **Halo** and **Relay** logos (Mosaic is fine). Halo logo in Strata, Roam, Ledger, Protocol, Signal; Relay logo in Upside, Pulse, Current; Fold and Orbit removed; weak mockups removed. The website matches this since 2027-01-02 (see next line).
- **Website brands match Figma (2027-01-02):** `/brand` and `/archive#branding` show 11 brands in the Figma order: Halo, Relay, Mosaic, Strata, Roam, Ledger, Protocol, Upside, Pulse, Current, Signal. Halo logo in Strata, Roam, Ledger, Protocol, Signal; Relay logo in Upside, Pulse, Current. Fold, Orbit and the weak mockups are deleted (still in git history). The two notes below describe the earlier rounds.
- **Brand options, second round (2027-01-02):** ten more brands, each in the style of one Behance project the user sent: `/brand/{relay (Paymok), mosaic (Caixa), strata (Foresm Capital), roam (Nomad), halo (Wealst), upside (Selfwealth), ledger (Leveraged), protocol (Avenia), pulse (PYNEX), orbit (Stargate Finance)}`. Own logos, art and copy; photos are Gemini (small star mark left in, people are AI-made). Files: `brand/<name>/index.html` (generated, self-contained), `assets/brand/options/` (webp, `logos/*.svg`, open-licence `fonts/*.woff2`). All 13 brands sit at the top of `/archive#branding` ("Open brand" buttons, block in `src/archive.html`) and on `/brand`. Green stays the main or accent colour. User has not picked one yet.
- **Brand proposals (2027-01-02):** three directions at `/brand` → `/brand/{fold,signal,current}` (16 pages each, noindex). Files: `brand/`, `assets/brand/proposals/` (images + `logos/*.svg`). PDFs in `exports/brand/` (not committed). Fold = N in three parts (Helvetica Neue Medium), Signal = N from five chart bars (Bold), Current = N from one line (Regular). Green `#2E8151`, font Helvetica Neue stay fixed. Mockups are Gemini photos with our artwork (small Gemini mark left in). User rules: no needless 3D renders, gradients must be expressive, use the website design from the user's PDF. User has not picked one yet.
- **Stocks home (2026-12-28, ASVA Design comment):** no buy/sell on `/v3/stocks`; one horizontal row each for Top gainers / Top losers / Most active, then All stocks with filters. The order panel is only on the stock page (`#/NVDA`). Trending, Collections cards and Latest listed were folded into the list filters. Source: `concepts/stocks/a/index.html`. Figma Stocks home screens not updated yet.
- **Trade card variants** `/landing-v3/trade-variants` (`src/landing-trade-variants.html`, `assets/brand/trade-variants.css`, `assets/pages/trade-variants.js`): current card + 1 stacked market rows, 2 trade screen in iPhone, 3 trade screen in MacBook. Demo trade UI is redrawn HTML (Crypto/Stocks/ETFs). User has not picked one yet; landing page unchanged.
- **Gradient container** `/landing-v3/gradient` (`src/landing-gradient.html`): CSS-only moving green gradient + grain, modelled on papaya.finance. Colours, speed, grain, size = variables at the top of the file; streak shapes = `scripts/make-flow-masks.py` → `assets/brand/flow/`. Not linked from the landing page yet.
- **Hub v3 (2026-12-22):** lime glossy icon tiles (PRD, Design system, Landing · Template, Archive) + Versions V3/V2/V1. **V3** = chosen concepts copied by `build.py` to `/v3/…`: Home=dashboard/a, Stocks=stocks/a, Invest=invest/b, Earn=earn/b, Portfolio=portfolio/a, Profile=profile/b (links stay in V3; Trade tab → /v3/stocks). `/archive` lists /concepts, /landing-v4, onboarding concept, landing v1/v2, generator, screens (URLs still work).
- Hub cleanup (Landing Draft / Landing Animated / Generator cards removed); PDF product-UI update merged into the PRD.
- 3 design concepts each for Dashboard, Invest, Earn, Portfolio, Profile (desktop + mobile), onboarding flow, developer + UX question lists.
- Landing v3 trade-card ticker fix.
- Onboarding restyled to light mode (Profile A style) with floating bottom step nav (`9df3f1d`).

### Done (Figma)
- Full onboarding flow mapped as section `2495:2330` "Flow – Mobile" (39 frames, 390×844) with arrows, labels, notes, legend.
- **Logo:** component `2497:2270` "Logo / NOVRA wordmark" (86×15, #111111) placed in all 78 headers (mobile + desktop).
- **Spacing/centering:** mobile frames padding 24/24, counter-axis centered, pill nav moved to last child (auto layout), header padding 31, body padding 12.
- **Real brand logos:** holder frame `2502:2654` with components MetaMask `2502:2664`, Rabby `2502:2671`, Coinbase `2502:2676`, WalletConnect `2502:2679`, USDC `2502:2685`, Arbitrum `2502:2693`, Base `2502:2696`, Ethereum `2502:2707`, Google `2502:2713`, Apple `2502:2716`. Swapped into: 22 wallet tiles, 6 Google + 4 Apple buttons, 12 USDC coins (with network badge), 4 route icons. SVGs came from Iconify (web3icons token-branded + logos sets).
- **Desktop flow:** section `2498:2459` "Flow – Desktop" (same screens/order, 1440 wide, min-height 900, card 478 wide centred), arrows/labels/notes remapped to the wider grid. Explorations section `2495:5972` moved to x 36410.

### Done (Figma page "n", 2026-12-19)
- Variables: `Novra / Primitives`, `Novra / Color` (Light), `Novra / Dimensions` (space/0–64, radius/*, size/*). 13 text styles, 4 effect styles, 2 grid styles.
- Section "Design system" `2541:660`: foundations sheet + ~30 component sets (Button, Text field, Code cell, Checkbox, Amount field, Segmented control, Chip, Badge, Icon button, List item, Detail row, Callout, Status icon, Header, Step progress, Progress bar, Card (slot), Bottom sheet, Toast, Tab bar, Skeleton, Token logo, Sparkline, Price chart, Trending card, Annotation, 3 illustrations, 38 icons, brand logos). All auto layout bound to space/radius vars.
- "Onboarding v2 – Mobile" (32 screens), "Onboarding v2 – Desktop" (41, visual panel + same card), "Onboarding v2 – Screen cards (components)" (card per screen, shared by mobile + desktop), "Deposit after onboarding – Mobile" (9), "Stocks – Mobile" (16), "Stocks – Desktop" (12: home, loading, empty, spot, perp + order book, closed, holdings, setup/review/rejected/withdraw dialogs, filled toast). Desktop-only components: Top nav, Token row (desktop), Table header / Tokens, Order book.
- "Dashboard (Home) – Mobile" (feature/flow map + H1–H12: home, loading, venue offline, activity, activity detail, transfer flow, send to address, notifications, secure account) and "Dashboard (Home) – Desktop" (HD1–HD7). New components: Allocation bar, Product tile, Feature banner; tokens color/product/*.
- Type: Inter Tight removed everywhere. Geist (Medium) for Display/Heading H1–H2 styles, Inter for everything else. Yellow/blue/red Annotation notes under screens.
- Old v1 sections renamed "Archive v1 – …" and moved 36000 px down. Simulate buttons gone in v2.
- 3 comments on page n resolved. Comment on page 1:3 ("make the fact this instruction will be set more apparent", node deleted) handled as the lime callout on 06 but left open.

- **Flow maps (C/D style)** at x 45000, one section each: Onboarding: Mobile `2588:14820` · Onboarding: Desktop `2589:17564` · Stocks: Mobile `2590:21765` · Stocks: Desktop `2590:22385` · Dashboard: Mobile `2591:24052` · Dashboard: Desktop `2591:24583` · Invest B: Mobile `2599:31772` · Invest B: Desktop `2599:32324`. Rows: main / choices / errors / edge (+ Deposit rows in Onboarding). Screens are clones of the source sections, still linked to Design system components; notes come from their Annotation instances.
- Invest C/D flow maps `2577:14746`, `2577:14747` (screens captured from the web pages; annotations there are plain frames).
- **Components – Flows** `2587:14796`: Flow/Arrow label, Note, End point, Row label, Screen tag, Legend, Title block (desktop flows use instances rescaled 2×). Geist, not Inter Tight.
- **Components – Invest** `2593:28169`: Invest/Deal card (Status × Funding), Category tile, Stat tile, Holding card, Invest panel (9 states), Hero (Desktop/Mobile); built from Design system parts, colour variables, text styles.
- Invest B source screens (B01–B14, component-built): Desktop `2595:28391`, Mobile `2597:30331`.

### Next actions
1. Client answers to the red notes.
2. Optional: swap the C/D flow annotations to Flow/* instances.

## Owntra MVP (separate project, added 2026-12-23)

Clickable prototype at `/owntra/`, linked from the hub under "Other projects". Not a Novra product: own brand, own CSS/JS, no Novra styles.
- Files: `owntra/index.html` + `assets/owntra/` (`tokens.css` all colours/space/radius/shadows, `app.css`, `data.js` sample companies + client notes + risk points, `core.js` state/router/cards/charts, `ui.js` dropdown/sticky notes/tags/illustrations, `kit.js` component sheet, `public.js`, `onboarding.js`, `investor.js`, `invest.js`, `admin.js`). Hand-written; `build.py` only owns the hub card (`src/hub.html`).
- Style follows owntra.org: EB Garamond for headlines and big numbers, Inter for UI, black/white, amber photos. Photos and logo load live from owntra.org, not copied into the repo.
- Investor app and admin share one localStorage state (`owntra.v1`). "Demo" button = jump to any stage. `/owntra/#/demo/{visitor,new,pending,approved,investor,admin}`.
- **Rules:** use tokens only (no one-off px or hex); never a native `<select>`, use `O.dd` / `O.f({opts})`; no pattern textures; client questions go in `D.notes` and show via `O.sticky(id)` (hide in Demo panel).
- **Naming:** investor area = "Opportunities"; buttons say "Explore deals" (exact brief wording); admin keeps "Deals".
- Onboarding risk quiz was replaced by a list + one tick box at the user's request (brief asks for a quiz). Any step: `/owntra/#/demo/step/{1-9}`, selfie states `/demo/step/4/{start,ask,blocked,live,ready,review,check,fail,done}`. All components: `/owntra/#/design-system`.
- **Figma (2026-12-23):** file `mK0EcAfZKWQD2WuPccqbEy`. Page `2023:768` "owntra" = **the latest design source (user, 2026-12-29)**, 223 screens (116 desktop, 107 mobile; admin is desktop only) in 17 journey sections plus "Start here", with numbered labels, explanations, arrows and 6 client questions as yellow notes. Page `2028:768` "owntra · Design system" = variables (`Owntra / Color, Space, Radius, Size`), text and shadow styles, and all component masters grouped by use; screens are instances, so edit the master. Other pages in that file belong to the user: do not touch.
- Arrows in Figma are drawn lines (`Arrow: …`), not live connectors: move them by hand when a screen moves.
- Next: user reviews the Figma file, then client answers to the 6 yellow notes.
- **Brand options (2027-01-02):** two proposals at `/owntra/brand` → `/owntra/brand/{facet,lift}` (noindex, self-contained HTML), linked from the hub card. Facet = calm, O from eight triangles drawn as thin lines with sharp corners and no filled part (user, 2027-01-02), Libre Caslon Display + Instrument Sans (style of Behance "Centora Ventures"). Lift = premium, dark and golden light, O with one part lifting off, Helvetica Neue only (system font, no file). **Both use only brown, yellow ochre, yellow and cream (user, 2027-01-02)**; the first round (teal/amber Facet, colourful Lift) is in git at `b5c8952`. Own logos, art and copy. Files in `assets/owntra/brand/` (webp, `logos/*.svg`, open-licence `fonts/`). Photos and people are Gemini (small star mark left in). Product design unchanged; user has not picked one yet.
- **Client feedback round (2026-12-28, live):** no PnL or performance charts anywhere; three tiles (Account balance, Invested so far, Number of deals); investments show name, sector, stage, investment, valuation; Deal type (Equity / Convertible for CCD and iSAFE) replaces investor counts; no Request a call; no Minimum filter; Discover is public with a Cards/Table switch (`?v=table`), opening a company still asks to sign up; crypto (USDC) is a pay option; step 1 scroll option at `/demo/step/1/scroll` (option, not final).
- **Figma merge (2026-12-29):** the Dec 28 round and the next client feedback are both merged into page `2023:768`. Edit there in place, no duplicate screens. Replaced originals = page `2083:7838` "owntra · Old versions"; `2067:8935` "owntra · Client changes (merged)" is history only (step 1 scroll option still lives there, not final).
  - Company page has four tabs: About (with roadmap), Team & financials, Documents, Investment terms. Invest: network choice (BEP-20 / ERC-20 / Base) → payment address + QR → checking → done, plus address ran out / paid too little. My investments: sector pie, Stage + Country filters, detail with equity terms and roadmap. One Profile page (info, KYC, security, bank, notifications, documents). Discover for visitors, no login. Secondary market removed for now.
  - Masters in section `2067:4193`: Company row, Investment row, View switch, Sector pie, QR code, Address row (QR and address are samples, not real). User photo = AI-made image on the Avatar Small and Large masters; Medium keeps initials for founders.
  - The `/owntra/` prototype matches this (2026-12-29). Crypto payment states: `/owntra/#/demo/pay/{net,send,expired,short,check,done}` (also in the Demo panel). Parts: `O.pie`, `O.qr`, `O.addr`, `O.av` (photo = `assets/owntra/asha.jpg`, AI-made), `O.roadmap`. QR and addresses are fake on purpose; keep them unusable.
- Secondary market is removed from the prototype too; deposits are included. All companies are invented.

## Decisions
- Logo = the NOVRA wordmark SVG the user supplied (not the old Novra mark).
- Brand logos: official marks from Iconify only (downloads approved by user); no LI.FI or dedicated Coinbase Wallet mark was available, so LI.FI stays a generic globe and Coinbase uses the Coinbase mark.
- USDC coins show a network badge (bottom-right) taken from the nearest "on <network>" text.
- Desktop = same screens, content and order as mobile; single centred card (478 px) in a 1440 frame, not a re-layout.
- "Simulate" demo buttons should be removed (user said yes; not done yet – see above).
- Product is web-first (browser wallets + Privy); Dynamic Island / Live Activities are native-only and must be labelled as such if added. 05 (wallet creation) and 02 (region check) do not need one.

## Open / not yet verified
- Dynamic Island / iOS status bar idea dropped for now: v2 is a mobile-web design (PRD: no native app).
- Only spot-checked visually: ~25 of the v2 screens screenshotted; all passed the automated spacing-variable audit.
