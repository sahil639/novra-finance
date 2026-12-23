# Novra Finance

Static prototype of the Novra product screens. All figures are sample data.

| Route | What it is |
|---|---|
| `/` | Version hub. Lists the current version and links to the design system |
| `/owntra/` | Owntra MVP, a separate project: investor app and admin panel on sample data |
| `/prd` | Product requirements, rendered from `src/prd.md` |
| `/design-system` | Fonts, type scale, colour, spacing, sizes, radius, shadow, breakpoints and every component with states and usage notes |
| `/v2/` | V2: same pages and flows in a new layout (grouped sidebar, summary strips, KPI cards, board view) |
| `/v1/` | V1 (current): Home, `/v1/trade`, `/v1/stocks`, `/v1/invest`, `/v1/earn`, `/v1/portfolio`, `/v1/login`, `/v1/signup` |

Old top-level routes (`/trade`, `/login`, `/signup`, …) redirect to V1 (see `vercel.json`).

## Design system

- **Two fonts only:** Inter Tight (`--font-display`) for headings, display text and large numbers, and Inter (`--font-body`) for everything else.
- **Tokens:** every colour, type style, spacing step, size, radius, shadow and breakpoint is a CSS variable in `assets/novra.css`. Brand is Novra lime (#dcff34) on ink.
- **Rule:** pages and components use tokens only. No one-off values.

## Structure

```
assets/novra.css          tokens + components + page layouts
assets/core.js            theme, demo login, nav, icons, charts, modals, toasts
assets/data.js            sample data
assets/pages/*.js         one script per page
src/hub.html              version hub body
src/design-system.html    design system body
scripts/build.py          writes every index.html with one shared <head>
```

Run `python3 scripts/build.py` (needs `pip install markdown`) after changing a page list or `src/*.html`. Serve locally with `python3 -m http.server 8000`.

Login is a demo: one click signs in with a sample account. Nothing is sent anywhere; state lives in `localStorage`.
