#!/usr/bin/env python3
"""Generate every HTML page from one shared <head>, so all pages load the same
two fonts, the same stylesheet and the same runtime.

    python3 scripts/build.py
"""
from pathlib import Path
from html import escape
import re

import markdown  # pip install markdown (only needed to build the PRD page)

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://novra-finance.vercel.app"
FONTS = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400..600&family=Inter:wght@400..600&display=swap"

# Applied before first paint so dark mode never flashes light.
THEME_BOOT = (
    "<script>(function(){try{var p=JSON.parse(localStorage.getItem('novra.theme')||'\"system\"');"
    "if(p==='dark'||(p==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))"
    "document.documentElement.classList.add('dark')}catch(e){}})()</script>"
)


def head(title, desc, path, css=()):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="theme-color" content="#f6f6f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b0b0a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/novra/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/novra/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{SITE}{path}">
<meta property="og:image" content="{SITE}/novra/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="/assets/novra.css">
{"".join(f'<link rel="stylesheet" href="{c}">' for c in css)}
{THEME_BOOT}
</head>"""


def page(out, title, desc, path, body, scripts, css=()):
    tags = "\n".join(f'<script src="{s}"></script>' for s in scripts)
    html = f"{head(title, desc, path, css)}\n<body>\n{body}\n{tags}\n</body>\n</html>\n"
    target = ROOT / out
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html)
    print("wrote", out)


CORE = ["/assets/data.js", "/assets/core.js"]

APP_PAGES = [
    ("", "home", "Novra · Trade stocks, crypto and funds", "Buy US stocks from $1, trade perps with clear fees, and earn on idle cash."),
    ("trade", "trade", "Trade · Novra", "Trade crypto perpetuals and US stocks with every fee shown before you sign."),
    ("stocks", "stocks", "Stocks · Novra", "Browse US stocks and ETFs with prices, market cap and market hours."),
    ("invest", "invest", "Invest · Novra", "Compare curated bonds, funds, ETFs and pre-IPO deals by terms and liquidity."),
    ("earn", "earn", "Earn · Novra", "Earn yield on idle USDC while it stays available to trade."),
    ("portfolio", "portfolio", "Portfolio · Novra", "Your stocks, positions, investments and earnings in one place."),
    ("login", "login", "Log in · Novra", "Log in to the Novra demo with one click."),
    ("signup", "signup", "Create your account · Novra", "Create a Novra account: verify your email, set a password, verify your identity and secure your account."),
]

# V2 keeps every page's content and flows; Home and Portfolio get their own layouts,
# the rest share V1's page scripts and pick up the V2 shell and styles from the URL.
V2_SCRIPTS = {
    "home": ["/assets/pages/v2-charts.js", "/assets/pages/home-v2.js"],
    "portfolio": ["/assets/pages/v2-charts.js", "/assets/pages/portfolio-v2.js"],
}

for version in ("v1", "v2"):
    for slug, script, title, desc in APP_PAGES:
        out = f"{version}/{slug}/index.html" if slug else f"{version}/index.html"
        path = f"/{version}/{slug}" if slug else f"/{version}/"
        scripts = V2_SCRIPTS.get(script) if version == "v2" else None
        tag = " · V2" if version == "v2" else ""
        page(out, title + tag, desc, path, "<main></main>", CORE + (scripts or [f"/assets/pages/{script}.js"]))

page("index.html", "Novra · All versions", "Every version of the Novra prototype, plus its design system.", "/",
     (ROOT / "src/hub.html").read_text(), CORE + ["/assets/pages/hub.js"])
# Archive: older drafts that still work but are no longer current
page("archive/index.html", "Archive · Novra", "Older Novra drafts and explorations.", "/archive",
     (ROOT / "src/archive.html").read_text(), CORE + ["/assets/pages/hub.js"])

# V3 = the chosen concept for each page, copied to /v3/<page> so it works as one product
V3 = [("", "dashboard/a", "Home"), ("stocks", "stocks/a", "Stocks"), ("invest", "invest/b", "Invest"),
      ("earn", "earn/b", "Earn"), ("portfolio", "portfolio/a", "Portfolio"), ("profile", "profile/b", "Profile")]
for slug, src, name in V3:
    html = (ROOT / "concepts" / src / "index.html").read_text()
    for s2, src2, _ in V3:
        html = html.replace(f"/concepts/{src2}/", f"/v3/{s2}" if s2 else "/v3/")
    html = re.sub(r"<title>.*?</title>", f"<title>{name} · Novra V3</title>", html, count=1)
    out = ROOT / "v3" / slug / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html)
    print("wrote", out.relative_to(ROOT))
# PRD page: src/prd.md rendered with a table of contents
md = markdown.Markdown(extensions=["tables", "toc", "sane_lists"], extension_configs={"toc": {"toc_depth": "2"}})
prd_html = md.convert((ROOT / "src/prd.md").read_text())
prd_toc = "".join(
    f'<a class="toc-link" href="#{t["id"]}">{escape(t["name"])}</a>'
    for top in md.toc_tokens for t in (top["children"] or [top])
)
prd_body = (ROOT / "src/prd.html").read_text().replace("{{toc}}", prd_toc).replace("{{content}}", prd_html)
page("prd/index.html", "Product requirements · Novra", "Novra product requirements (v1): scope, global requirements and each product.", "/prd",
     prd_body, CORE + ["/assets/pages/doc.js"])

page("landing/index.html", "Novra · The on-chain account for your entire financial life", "Trade spot and perp global markets, earn yield on idle balances, and spend crypto anywhere, all under one account.", "/landing",
     (ROOT / "src/landing.html").read_text(), CORE + ["/assets/pages/landing.js"])
page("landing-v2/index.html", "Novra · The on-chain account for your entire financial life", "Trade spot and perp global markets, earn yield on idle balances, and spend crypto anywhere, all under one account.", "/landing-v2",
     (ROOT / "src/landing2.html").read_text(), CORE + ["/assets/pages/landing.js", "/assets/pages/landing2.js"])
page("design-system/index.html", "Design system · Novra", "Fonts, tokens and components behind every Novra page.", "/design-system",
     (ROOT / "src/design-system.html").read_text(), CORE + ["/assets/pages/design-system.js"])
page("generator/index.html", "Design generator · Novra", "Generate seeded design layouts: gradient cards with grain, two-tone type placement and dotted lines.", "/generator",
     (ROOT / "src/generator.html").read_text(), ["/assets/pages/generator.js"], css=["/assets/brand/brand.css"])
page("landing-v3/index.html", "Novra · One account for global finance", "A self-custodial on-chain finance account: trade global markets, invest in real-world assets and manage your money in one platform.", "/landing-v3",
     (ROOT / "src/landing3.html").read_text(), ["/assets/pages/landing3.js", "/assets/pages/hero-gradient.js", "/assets/pages/globe.js"], css=["/assets/brand/brand.css", "/assets/brand/landing.css"])
# Animated green gradient container (CSS only), a section of the landing template
wordmark = re.search(r'<svg class="wm".*?</svg>', (ROOT / "src/landing3.html").read_text(), re.S).group(0)
page("landing-v3/gradient/index.html", "Gradient container · Novra", "Animated green gradient container with film grain.", "/landing-v3/gradient",
     (ROOT / "src/landing-gradient.html").read_text().replace("{{wordmark}}", wordmark), [], css=["/assets/brand/brand.css", "/assets/brand/landing.css"])
# Variants of the landing "Trade every global market" card, next to the current one
def trade_variants():
    land, core = (ROOT / "src/landing3.html").read_text(), (ROOT / "assets/core.js").read_text()
    html = (ROOT / "src/landing-trade-variants.html").read_text()
    current = re.search(r'<article class="bt-card bt-big rv" id="trade">.*?</article>', land, re.S).group(0).replace(' rv" id="trade"', '"')
    text = re.search(r'<div class="bt-copy">(.*?)</div>', current, re.S).group(1)
    tabs = '<div class="mt" role="group" aria-label="Market">' + "".join(f'<button type="button" aria-pressed="false">{m}</button>' for m in ("Crypto", "Stocks", "ETFs")) + "</div>"
    used = sorted(set(re.findall(r"\{\{i:(\w+):", html)))
    symbols = "".join(f'<symbol id="i-{n}" viewBox="0 0 24 24" fill="none">' + re.search(rf"^    {n}: '(.*?)'", core, re.M).group(1) + "</symbol>" for n in used)
    logos = lambda m: "".join(f'<img src="/assets/brand/{f}.svg" alt="{n}" title="{n}" width="64" height="64" style="--i:{i}">' for i, (f, n) in enumerate(x.split("|") for x in m[1].split(",")))
    html = re.sub(r"\{\{logos:(.*?)\}\}", logos, html)
    html = re.sub(r"\{\{i:(\w+):(\d+)\}\}", r'<svg class="ic" width="\2" height="\2"><use href="#i-\1"/></svg>', html)
    for k, v in {"symbols": symbols, "wordmark": wordmark, "current": current, "copy": f'<div class="bt-copy">{text}</div>', "copy+tabs": f'<div class="bt-copy">{text}{tabs}</div>'}.items():
        html = html.replace("{{" + k + "}}", v)
    return html
page("landing-v3/trade-variants/index.html", "Trade section variants · Novra", "Three alternatives for the landing page trade section.", "/landing-v3/trade-variants",
     trade_variants(), ["/assets/pages/trade-variants.js"], css=["/assets/brand/brand.css", "/assets/brand/landing.css", "/assets/brand/trade-variants.css"])
page("landing-v4/index.html", "Novra · The account that runs your whole financial life", "Novra keeps an eye on your money and the markets, so it can take care of things before you even have to ask.", "/landing-v4",
     (ROOT / "src/landing4.html").read_text(), ["/assets/landing4/liquid-glass.js", "/assets/landing4/phone-deck.js", "/assets/landing4/landing4.js"],
     css=["https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400&family=Caveat:wght@500;600&display=swap", "/assets/landing4/liquid-glass.css", "/assets/landing4/landing4.css"])
page("screens/investments/index.html", "Investments screen · Novra", "Mobile investments screen: account, portfolio value, P&L timeline and holdings by category.", "/screens/investments",
     (ROOT / "src/screen-investments.html").read_text(), [], css=["/assets/brand/screens.css"])
page("screens/earn/index.html", "Earn screen · Novra", "Mobile earn screen: earning balance, monthly earnings and DeFi & RWA strategies.", "/screens/earn",
     (ROOT / "src/screen-earn.html").read_text(), [], css=["/assets/brand/screens.css"])
