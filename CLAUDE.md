# Novra Finance – prototype + Figma handoff

Static prototype, deployed by Vercel from `main` → https://novra-finance.vercel.app.
Build: `python3 scripts/build.py` (needs `markdown`). Local preview: `python3 -m http.server 8000`.
Commit/push only when asked. Never commit `.claude/`.

Figma file: `KKyTxicXyVQLqrLrrGYg99`, page `1:3` ("W --> Performance marketing").

## Status

_Last updated 2026-12-18._

### Done (repo, live on `main`)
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

### In progress – exact stopping point
The user approved removing the "Simulate…" demo buttons, then interrupted to ask whether Dynamic Island states are shown. Answer given: **no** – no iOS status bar / safe area exists (wordmark at 24 px would sit under the island), and Live Activities only apply to a native app. A 3-part proposal was put to the user and **is awaiting their yes/no**:
1. iOS status bar + Dynamic Island cut-out + safe area (content starts ~59 px) on all 39 mobile frames.
2. A "Dynamic Island" row (compact / expanded / Lock Screen, tagged "native app only") for A4 waiting for wallet, 15 review pending, A8 bridging, 17/18 deposit arriving, E10 bridge failed.
3. Remove all "Simulate…" buttons (07, A4, others) from mobile + desktop sections.

Nothing from that proposal has been built yet.

## Decisions
- Logo = the NOVRA wordmark SVG the user supplied (not the old Novra mark).
- Brand logos: official marks from Iconify only (downloads approved by user); no LI.FI or dedicated Coinbase Wallet mark was available, so LI.FI stays a generic globe and Coinbase uses the Coinbase mark.
- USDC coins show a network badge (bottom-right) taken from the nearest "on <network>" text.
- Desktop = same screens, content and order as mobile; single centred card (478 px) in a 1440 frame, not a re-layout.
- "Simulate" demo buttons should be removed (user said yes; not done yet – see above).
- Product is web-first (browser wallets + Privy); Dynamic Island / Live Activities are native-only and must be labelled as such if added. 05 (wallet creation) and 02 (region check) do not need one.

## Open / not yet verified
- Awaiting user confirmation on the 3-part Dynamic Island / status bar / Simulate proposal.
- A7: Base logo is clipped to a circle by its round frame; Base network badge renders square.
- LI.FI still a generic globe icon.
- Full list of screens containing "Simulate…" buttons not yet audited (known: 07, A4).
- Desktop section only spot-checked (03, 09, 12, 17, A3, A7 + overview); not every frame screenshotted.
- Uncommitted repo change: `concepts/onboarding/a/index.html` (adds `?shot` and `?mode=returning` params) – not pushed.

### Next actions
1. Get the user's answer on the 3-part proposal.
2. Remove "Simulate…" buttons from both sections (search text nodes starting "Simulate"), re-check affected frames.
3. If approved: add status bar + island + safe area to the 39 mobile frames (paddingTop ~59, keep 844 height), then screenshot-check.
4. If approved: build Dynamic Island rows for A4, 15, A8, 17/18, E10 beside the mobile flow.
5. Fix A7 Base clipping / square badge; decide what to do about the LI.FI icon; decide whether to commit the onboarding `?shot` change.
