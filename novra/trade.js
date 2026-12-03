/* Novra — Trade page behaviour. Sample market data; no orders are sent anywhere. */
(function () {
  "use strict";
  var X = window.NVX, $ = X.$, $$ = X.$$, usd = X.usd, esc = X.esc, toast = X.toast;
  var root = $("#trade");
  if (!root) return;

  /* ---------- markets ---------- */
  var BASE = {
    BTC: { name: "Bitcoin", px: 61288.4, chg: -1.84, hi: 62810.0, lo: 60020.5, vol: 3120.482, oi: 318244910.2, fund: 0.01, step: 5, pd: 1, sd: 4, color: "#f7931a" },
    ETH: { name: "Ethereum", px: 2122.52, chg: -5.19, hi: 2244.96, lo: 2059.09, vol: 49621.563, oi: 123618174.45, fund: 0.96, step: 0.5, pd: 2, sd: 3, color: "#627eea" },
    SOL: { name: "Solana", px: 142.36, chg: 3.12, hi: 146.8, lo: 136.2, vol: 612480.5, oi: 41822090.7, fund: 0.042, step: 0.05, pd: 2, sd: 1, color: "#14a37f" }
  };
  var CATS = ["Favorites", "All", "Classic Perps", "Stable Funding", "Spot"];
  var KINDS = { "Classic Perps": "Classic Perp", "Stable Funding": "Stable Funding", Spot: "Spot" };
  var KIND_OF = { "Classic Perp": ["BTC", "ETH", "SOL"], "Stable Funding": ["BTC", "ETH"], Spot: ["BTC", "ETH", "SOL"] };
  var fav = { ETH: true, BTC: true };
  var S = { base: "ETH", kind: "Classic Perp", cat: "All", tf: "1h", side: "long", otype: "Limit", margin: "Cross", lev: 10, equity: 17480.22, ticks: 0 };
  var M = function () { return BASE[S.base]; };
  var num = function (n, d) { return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var P = function (n) { return num(n, M().pd); };
  var snap = function (n) { return Math.round(n / M().step) * M().step; };
  var parse = function (v) { var n = parseFloat(String(v).replace(/,/g, "")); return isFinite(n) ? n : 0; };
  var last = M().px;
  var book = { a: [], b: [] }, trades = [], candles = [], pos = {}, orders = [], hist = { oh: [], th: [], ph: [], fh: [] }, tab = "bal", balF = "Perpetual", feeTot = 0;
  var rnd = X.rng("trade" + Math.random());
  var seeded = function (k) { return X.rng(k); };

  /* ---------- header ---------- */
  function chgHTML(n) { return '<span class="' + X.cls(n) + ' nvx-num" style="display:inline-flex;align-items:center;gap:6px"><i class="nvx-tri"></i>' + X.pct(n) + "</span>"; }
  function stats() {
    var m = M(), mark = last * 0.9993, f = m.fund, secs = S.fcount || 0;
    var h = Math.floor(secs / 3600), mi = Math.floor((secs % 3600) / 60), s = secs % 60, cd = [h, mi, s].map(function (x) { return (x < 10 ? "0" : "") + x; }).join(":");
    var rows = [["Mark price", P(mark)], ["24h high", P(m.hi)], ["24h low", P(m.lo)], ["24h volume (" + S.base + ")", num(m.vol, m.sd)], ["24h volume (USDT)", num(m.vol * last, 2)], ["OI", num(m.oi, 2) + " USDT"], ["Funding rate", (f >= 0 ? "+" : "") + f.toFixed(4) + "% / " + cd]];
    $("#stats").innerHTML = rows.map(function (r) { return "<div><span>" + r[0] + "</span><b class='nvx-num'>" + r[1] + "</b></div>"; }).join("");
  }
  function header() {
    var m = M(), up = last >= (S.prevLast || last);
    var el = $("#last"); el.textContent = P(last); el.classList.remove("flash-up", "flash-down"); void el.offsetWidth; el.classList.add(up ? "flash-up" : "flash-down");
    $("#chg24").innerHTML = chgHTML(m.chg);
    $("#roLast").textContent = P(last); $("#roIdx").textContent = P(last * 0.9996); $("#roSym").textContent = S.base + "USDT · " + S.tf;
    $("#age").textContent = "Live · updated just now";
  }
  function mktBtn() {
    var m = M();
    var d = $("#mktDrop"); d.className = "nvx-drop"; d.style.position = "relative";
    d.innerHTML = '<button type="button" class="nvt-sym" aria-haspopup="true" aria-expanded="false"><span class="nvx-logo" style="background:' + m.color + '">' + (S.base === "BTC" ? "₿" : S.base === "ETH" ? "Ξ" : "S") + '</span><span class="t"><b>' + S.base + "USDT</b><small>" + S.kind + '</small></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button><div class="nvx-menu" role="listbox"></div>';
    var btn = $("button", d), menu = $(".nvx-menu", d);
    btn.addEventListener("click", function (e) { e.stopPropagation(); var o = !menu.classList.contains("open"); $$(".nvx-menu.open").forEach(function (x) { x.classList.remove("open"); }); if (o) fillMenu(menu); menu.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); });
  }
  function marketsFor(cat) {
    var out = [];
    Object.keys(KIND_OF).forEach(function (k) { KIND_OF[k].forEach(function (b) { out.push({ b: b, k: k }); }); });
    if (cat === "Favorites") return out.filter(function (x) { return fav[x.b] && x.k === "Classic Perp"; });
    if (cat === "All") return out;
    return out.filter(function (x) { return x.k === KINDS[cat]; });
  }
  function fillMenu(menu) {
    var list = marketsFor(S.cat);
    menu.innerHTML = list.length ? list.map(function (x) {
      var m = BASE[x.b];
      return '<div style="display:flex;align-items:center"><button type="button" class="star' + (fav[x.b] ? " on" : "") + '" data-b="' + x.b + '" aria-label="Favorite ' + x.b + '">★</button><button type="button" class="mrow" data-b="' + x.b + '" data-k="' + x.k + '"><span class="mn"><b>' + x.b + "USDT</b><small>" + x.k + '</small></span><span class="mp nvx-num">' + num(x.b === S.base ? last : m.px, m.pd) + '<br><span class="' + X.cls(m.chg) + '">' + (m.chg > 0 ? "+" : "") + m.chg.toFixed(2) + "%</span></span></button></div>";
    }).join("") : '<div class="nvt-empty" style="min-height:90px">No markets here yet</div>';
    $$(".mrow", menu).forEach(function (b) { b.addEventListener("click", function () { setMarket(b.dataset.b, b.dataset.k); }); });
    $$(".star", menu).forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); fav[b.dataset.b] = !fav[b.dataset.b]; fillMenu(menu); drawQuick(); }); });
  }
  document.addEventListener("click", function () { $$(".nvt .nvx-menu.open").forEach(function (m) { m.classList.remove("open"); }); });
  function drawQuick() {
    $("#quick").innerHTML = Object.keys(BASE).map(function (b) { var m = BASE[b]; return '<button type="button" class="nvx-chip nvt-q" data-b="' + b + '" aria-pressed="' + (b === S.base) + '">' + b + " <i class=\"" + X.cls(m.chg) + '">' + (m.chg > 0 ? "+" : "") + m.chg.toFixed(2) + "%</i></button>"; }).join("");
    $$("#quick .nvx-chip").forEach(function (c) { c.addEventListener("click", function () { setMarket(c.dataset.b, S.kind === "Stable Funding" && b2(c.dataset.b) ? "Stable Funding" : S.kind === "Spot" ? "Spot" : "Classic Perp"); }); });
  }
  function b2(b) { return KIND_OF["Stable Funding"].indexOf(b) > -1; }
  function drawCats() {
    $("#cats").innerHTML = CATS.map(function (c) { return '<button type="button" class="nvx-chip" data-c="' + c + '" aria-pressed="' + (c === S.cat) + '">' + c + "</button>"; }).join("");
    $$("#cats .nvx-chip").forEach(function (c) { c.addEventListener("click", function () { S.cat = c.dataset.c; drawCats(); var l = marketsFor(S.cat); if (l.length && !l.some(function (x) { return x.b === S.base && x.k === S.kind; })) setMarket(l[0].b, l[0].k); else { toast(l.length ? "" : "No markets in " + S.cat + " yet."); } }); });
  }
  function setMarket(b, k) {
    S.base = b; S.kind = k; last = M().px; S.prevLast = last; S.fcount = 6 * 3600 + 59 * 60 + 12;
    var f = $(".nvt-form"); f.classList.toggle("spot", k === "Spot");
    $("#qUnit").textContent = b; $("#bqH").textContent = "Quantity (" + b + ")"; $("#tqH").textContent = "Quantity (" + b + ")"; $("#btH").textContent = "Total (" + b + ")";
    mktBtn(); drawQuick(); buildBook(); buildTrades(); buildCandles(true); header(); stats(); $("#px").value = P(last); recalc(); renderTabs();
  }

  /* ---------- candles ---------- */
  var TF = { "1m": 60, "5m": 300, "30m": 1800, "1h": 3600, "6h": 21600, "1d": 86400 };
  function buildCandles(loading) {
    var n = 72, r = seeded(S.base + S.tf), px = last, arr = [], vol = TF[S.tf] / 3600;
    var amp = M().px * 0.0035 * Math.sqrt(Math.max(vol, 0.05) * 1.5), closes = [px];
    for (var i = 1; i < n; i++) closes.unshift(closes[0] + (r() - 0.5 - (S.tf === "1d" ? 0.02 : 0.0)) * amp * 2);
    for (i = 0; i < n; i++) {
      var o = i ? closes[i - 1] : closes[0] - (r() - 0.5) * amp, c = closes[i], hi = Math.max(o, c) + r() * amp * 0.6, lo = Math.min(o, c) - r() * amp * 0.6;
      arr.push({ t: Date.now() - (n - 1 - i) * TF[S.tf] * 1000, o: o, h: hi, l: lo, c: c, v: 20 + r() * 80 });
    }
    candles = arr;
    if (loading) { $("#cbox").innerHTML = '<i class="nvx-sk sk" style="border-radius:16px"></i>'; setTimeout(drawChart, 350); } else drawChart();
  }
  function drawChart() {
    var box = $("#cbox"), W = box.clientWidth || 640, H = box.clientHeight || 360, pr = 64, pb = 22, volH = 54, pt = 8;
    var mn = Math.min.apply(0, candles.map(function (c) { return c.l; })), mx = Math.max.apply(0, candles.map(function (c) { return c.h; })), pad = (mx - mn) * 0.08; mn -= pad; mx += pad;
    var plotH = H - pb - pt - volH * 0.6, cw = (W - pr) / candles.length, mxv = Math.max.apply(0, candles.map(function (c) { return c.v; }));
    var Y = function (v) { return pt + (1 - (v - mn) / (mx - mn)) * plotH; }, X0 = function (i) { return i * cw + cw / 2; };
    var g = "", k;
    for (k = 0; k < 5; k++) { var v = mn + ((mx - mn) * k) / 4, y = Y(v); g += '<line x1="0" x2="' + (W - pr + 6) + '" y1="' + y + '" y2="' + y + '" stroke="#ececE7" stroke-dasharray="3 4"/><text x="' + (W - pr + 12) + '" y="' + (y + 4) + '" font-size="12" fill="#9a9a94">' + num(v, M().pd > 1 && mx - mn < 200 ? 2 : 0) + "</text>"; }
    var body = candles.map(function (c, i) {
      var up = c.c >= c.o, col = up ? "#2e7417" : "#c43f4b", x = X0(i), top = Y(Math.max(c.o, c.c)), bot = Y(Math.min(c.o, c.c));
      return '<line x1="' + x + '" x2="' + x + '" y1="' + Y(c.h) + '" y2="' + Y(c.l) + '" stroke="' + col + '"/><rect x="' + (x - cw * 0.34) + '" y="' + top + '" width="' + cw * 0.68 + '" height="' + Math.max(1, bot - top) + '" rx="1" fill="' + col + '"/><rect x="' + (x - cw * 0.34) + '" y="' + (H - pb - (c.v / mxv) * volH) + '" width="' + cw * 0.68 + '" height="' + (c.v / mxv) * volH + '" fill="' + col + '" opacity=".22"/>';
    }).join("");
    var lc = candles[candles.length - 1], ly = Y(lc.c), tag = '<line x1="0" x2="' + (W - pr + 6) + '" y1="' + ly + '" y2="' + ly + '" stroke="' + (lc.c >= lc.o ? "#2e7417" : "#c43f4b") + '" stroke-dasharray="2 3"/><rect x="' + (W - pr + 6) + '" y="' + (ly - 11) + '" width="' + (pr - 6) + '" height="22" rx="5" fill="' + (lc.c >= lc.o ? "#2e7417" : "#c43f4b") + '"/><text x="' + (W - pr / 2 + 3) + '" y="' + (ly + 4) + '" font-size="12" font-weight="600" fill="#fff" text-anchor="middle">' + P(lc.c) + "</text>";
    var xl = [0, 0.25, 0.5, 0.75, 1].map(function (f) { var i = Math.min(candles.length - 1, Math.round(f * (candles.length - 1))), d = new Date(candles[i].t); return '<text x="' + X0(i) + '" y="' + (H - 6) + '" font-size="12" fill="#9a9a94" text-anchor="middle">' + (TF[S.tf] >= 86400 ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })) + "</text>"; }).join("");
    box.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + S.base + 'USDT price chart">' + g + body + tag + xl + '<line id="vx" y1="0" y2="' + (H - pb) + '" stroke="#0b0b0a" stroke-opacity=".25" style="display:none"/></svg>';
    function show(c) { var d = c || candles[candles.length - 1], up = d.c >= d.o, p = (d.c - d.o) / d.o * 100; $("#ohlc").innerHTML = "<span>O <b>" + P(d.o) + "</b></span><span>H <b>" + P(d.h) + "</b></span><span>L <b>" + P(d.l) + "</b></span><span>C <b>" + P(d.c) + '</b></span><b class="' + (up ? "nvx-up" : "nvx-down") + '">' + (p >= 0 ? "+" : "") + p.toFixed(2) + "%</b>"; }
    show();
    function mv(e) { var r = box.getBoundingClientRect(), x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left, i = Math.max(0, Math.min(candles.length - 1, Math.floor(x / cw))); var vx = $("#vx", box); vx.style.display = ""; vx.setAttribute("x1", X0(i)); vx.setAttribute("x2", X0(i)); show(candles[i]); }
    box.onmousemove = mv; box.ontouchmove = mv; box.onmouseleave = function () { var vx = $("#vx", box); if (vx) vx.style.display = "none"; show(); };
  }

  /* ---------- order book / trades ---------- */
  function buildBook() {
    var m = M(), r = seeded("bk" + S.base), mid = snap(last), a = [], b = [];
    for (var i = 0; i < 12; i++) { a.push({ p: mid + m.step * (i + 0.5), q: +(r() * (S.base === "BTC" ? 0.9 : S.base === "ETH" ? 1.1 : 140) + 0.02).toFixed(m.sd) }); b.push({ p: mid - m.step * (i + 0.5), q: +(r() * (S.base === "BTC" ? 0.9 : S.base === "ETH" ? 1.1 : 140) + 0.02).toFixed(m.sd) }); }
    book = { a: a, b: b, mid: mid }; drawBook();
  }
  function drawBook() {
    var m = M(), mid = snap(last); book.mid = mid;
    book.a.forEach(function (x, i) { x.p = mid + m.step * (i + 0.5); }); book.b.forEach(function (x, i) { x.p = mid - m.step * (i + 0.5); });
    function rows(arr, cls, rev) {
      var cum = 0, out = arr.map(function (x) { cum += x.q; return { p: x.p, q: x.q, t: cum }; }), mx = out[out.length - 1].t;
      var html = out.map(function (x) { return '<div class="nvt-br ' + cls + '" data-p="' + x.p + '"><i style="width:' + (x.t / mx) * 100 + '%"></i><span>' + P(x.p) + '</span><span class="r">' + num(x.q, m.sd) + '</span><span class="r nvx-hide-m">' + num(x.t, m.sd) + "</span></div>"; });
      return (rev ? html.reverse() : html).join("");
    }
    $("#asks").innerHTML = rows(book.a, "a", true); $("#bids").innerHTML = rows(book.b, "b", false);
    var sp = book.a[0].p - book.b[0].p; $("#spread").innerHTML = "<span>Spread</span><b>" + P(sp) + "</b><span>(" + (sp / last * 100).toFixed(5) + "%)</span>";
    $$("#bookPane .nvt-br").forEach(function (e) { e.addEventListener("click", function () { if (S.otype === "Limit") { $("#px").value = P(+e.dataset.p); recalc(); } }); });
    var bq = book.b.reduce(function (s, x) { return s + x.q; }, 0), aq = book.a.reduce(function (s, x) { return s + x.q; }, 0), bp = Math.round(bq / (bq + aq) * 100);
    $(".nvt-ratio .b").style.width = bp + "%"; $(".nvt-ratio .s").style.width = 100 - bp + "%"; $("#rb").textContent = "Buy " + bp + "%"; $("#rs").textContent = 100 - bp + "% Sell";
  }
  function buildTrades() { trades = []; var r = seeded("tr" + S.base); for (var i = 0; i < 24; i++) trades.push({ p: last + (r() - 0.5) * M().step * 4, q: +(r() * (S.base === "SOL" ? 40 : 0.6) + 0.01).toFixed(M().sd), s: r() > 0.5 ? "b" : "s", t: Date.now() - i * 4200 }); drawTrades(); }
  function drawTrades() { $("#tradeList").innerHTML = trades.slice(0, 24).map(function (t) { return '<div class="nvt-br ' + (t.s === "b" ? "b" : "a") + '"><span>' + P(t.p) + '</span><span class="r">' + num(t.q, M().sd) + '</span><span class="r">' + new Date(t.t).toLocaleTimeString("en-US", { hour12: false }) + "</span></div>"; }).join(""); }

  /* ---------- order form ---------- */
  function liqPrice(entry, lev, side) { var mmr = 0.005; return side === "long" ? entry * (1 - 1 / lev + mmr) : entry * (1 + 1 / lev - mmr); }
  function execPx() { if (S.otype === "Market") return S.side === "long" ? book.a[0].p : book.b[0].p; return parse($("#px").value); }
  function recalc() {
    var m = M(), spot = S.kind === "Spot", lev = spot ? 1 : S.lev, px = execPx(), q = parse($("#qty").value), val = px * q, cost = val / lev;
    var avail = S.equity - Object.keys(pos).reduce(function (s, k) { return s + pos[k].margin; }, 0) - orders.reduce(function (s, o) { return s + o.margin; }, 0);
    S.avail = avail; $("#avail").textContent = usd(avail) + " USDT";
    var p = pos[S.base + S.kind]; $("#curpos").textContent = p ? (p.size > 0 ? "+" : "") + num(p.size, m.sd) + " " + S.base : "0 " + S.base;
    $("#sQty").textContent = q ? num(q, m.sd) + " " + S.base : "—"; $("#sVal").textContent = q ? usd(val) : "—"; $("#sCost").textContent = q ? usd(cost) : "—";
    var liq = q && px ? liqPrice(px, lev, S.side) : 0; $("#sLiq").textContent = liq ? P(liq) : "—";
    var warn = $("#liqWarn"), dist = liq ? Math.abs(liq - last) / last : 1;
    if (liq && !spot && dist < 0.05) { warn.hidden = false; warn.textContent = "Liquidation risk: your estimated liquidation price is " + (dist * 100).toFixed(1) + "% from the mark price. Lower the leverage or size to add buffer."; } else warn.hidden = true;
    $("#pxField").style.display = S.otype === "Market" ? "none" : "";
    $("#post").closest("label").classList.toggle("dis", S.otype === "Market"); if (S.otype === "Market") $("#post").checked = false;
    var cta = $("#cta"); cta.className = "nvx-btn nvt-cta " + S.side; cta.textContent = (S.side === "long" ? "Buy / Long " : "Sell / Short ") + S.base; cta.style.color = "#fff";
    $("#levBtn").textContent = S.lev + "x";
  }
  function setPct(pct) { var px = execPx() || last, lev = S.kind === "Spot" ? 1 : S.lev; var q = (S.avail * lev * pct / 100) / px; $("#qty").value = q ? q.toFixed(M().sd) : ""; $("#pctO").textContent = pct + "%"; recalc(); }
  function formError(msg) { var e = $("#formErr"); e.hidden = !msg; e.textContent = msg || ""; return !msg; }
  function validate() {
    var m = M(), q = parse($("#qty").value), px = execPx(), val = q * px, lev = S.kind === "Spot" ? 1 : S.lev;
    $$(".nvt-field").forEach(function (f) { f.classList.remove("bad"); });
    if (S.otype === "Limit" && !px) { $("#pxField").classList.add("bad"); return formError("Enter an order price."); }
    if (!q) { $("#qty").closest(".nvt-field").classList.add("bad"); return formError("Enter a quantity."); }
    if (Math.abs(q * Math.pow(10, m.sd) - Math.round(q * Math.pow(10, m.sd))) > 1e-6) return formError("Quantity supports up to " + m.sd + " decimals for " + S.base + ".");
    if (val < 10) return formError("Minimum order value is $10.00.");
    if (val > 1e6) return formError("Maximum position per market is $1,000,000.");
    if (val / lev > S.avail + 1e-9) return formError("Not enough available margin. Lower the quantity or leverage, or top up.");
    if ($("#ro").checked) { var p = pos[S.base + S.kind]; if (!p || (S.side === "long") === (p.size > 0)) return formError("Reduce-only needs an open position on the opposite side."); }
    if ($("#tpsl").checked) { var tp = parse($("#tp").value), sl = parse($("#sl").value); if (tp && ((S.side === "long" && tp <= px) || (S.side === "short" && tp >= px))) return formError("Take-profit must be " + (S.side === "long" ? "above" : "below") + " the order price."); if (sl && ((S.side === "long" && sl >= px) || (S.side === "short" && sl <= px))) return formError("Stop-loss must be " + (S.side === "long" ? "below" : "above") + " the order price."); }
    if (S.otype === "Limit" && $("#post").checked && ((S.side === "long" && px >= book.a[0].p) || (S.side === "short" && px <= book.b[0].p))) return formError("Post-only would execute immediately at this price. Choose a price away from the spread.");
    return formError("");
  }

  /* review + sign + status */
  var TAKER = 0.00045, MAKER = 0.00015, NOVRA = 0.0001;
  function review() {
    if (!validate()) return;
    var m = M(), q = parse($("#qty").value), px = execPx(), val = q * px, lev = S.kind === "Spot" ? 1 : S.lev, marketable = S.otype === "Market" || (S.side === "long" ? px >= book.a[0].p : px <= book.b[0].p);
    var vr = marketable ? TAKER : MAKER, vf = val * vr, nf = val * NOVRA, gas = 0, total = vf + nf + gas;
    var verb = S.side === "long" ? "buy" : "sell", ctx = { q: q, px: px, val: val, lev: lev, vf: vf, nf: nf, marketable: marketable };
    $("#rvBody").innerHTML = '<h2 id="rvT">Review order</h2><p class="nvx-note">Nothing is sent until you sign.</p><div class="say">You are about to place a <b>' + S.otype.toLowerCase() + "</b> order to <b>" + verb + " " + num(q, m.sd) + " " + S.base + "</b> " + (S.otype === "Limit" ? "at <b>" + P(px) + " USDT</b> " : "at the market price ") + "on <b>Hyperliquid</b> with <b>" + lev + "x " + S.margin.toLowerCase() + "</b> leverage. Your trading key signs this order for you, so there is no wallet pop-up and no gas.</div>" +
      "<table><tr><td>Order value</td><td>" + usd(val) + "</td></tr><tr><td>Margin required</td><td>" + usd(val / lev) + '</td></tr><tr><td>Venue fee<small>Hyperliquid ' + (marketable ? "taker" : "maker") + " rate " + (vr * 100).toFixed(4) + "%</small></td><td>" + usd(vf) + "</td></tr><tr><td>Novra fee<small>" + (NOVRA * 100).toFixed(4) + "%</small></td><td>" + usd(nf) + "</td></tr><tr><td>Network cost<small>Paid by the venue for trading</small></td><td>" + usd(gas) + '</td></tr><tr class="tot"><td>Total fees</td><td>' + usd(total) + '</td></tr></table><div class="nvt-btns"><button type="button" class="nvx-btn" id="rej">Reject</button><button type="button" class="nvx-btn primary" id="sign">Sign &amp; submit</button></div>';
    var d = $("#review"); if (!d.open) d.showModal();
    $("#rej").onclick = function () { d.close(); toast("Order not signed. Nothing was sent."); };
    $("#sign").onclick = function () { submit(ctx); };
  }
  function submit(c) {
    var d = $("#review"), m = M();
    function steps(st, extra) {
      var names = ["Approve trading key", "Place order", "Confirm"], sub = ["Already enabled on this device", "Signed and sent to the venue", c.marketable ? "Waiting for the fill" : "Waiting for the order to rest on the book"];
      return '<h2 id="rvT">' + (st === 3 ? "Order " + (c.marketable ? "filled" : "placed") : st === -1 ? "Order failed" : "Submitting order") + '</h2><ol class="nvt-steps" aria-live="polite">' + names.map(function (n, i) { var k = st === -1 && i === 1 ? "bad" : i < st ? "ok" : i === st ? "on" : ""; return '<li class="' + k + '"><span class="d">' + (k === "ok" ? "✓" : k === "bad" ? "!" : i + 1) + '</span><span><b style="font-weight:500">' + n + '</b><br><small style="color:#6b6b66">' + sub[i] + "</small></span></li>"; }).join("") + "</ol>" + (extra || "");
    }
    $("#rvBody").innerHTML = steps(1);
    setTimeout(function () { $("#rvBody").innerHTML = steps(2); }, 700);
    setTimeout(function () {
      apply(c);
      $("#rvBody").innerHTML = steps(3, '<p class="nvx-note">Order ID #' + (100000 + Math.floor(rnd() * 899999)) + ' · <a href="https://app.hyperliquid.xyz/explorer" target="_blank" rel="noopener" style="text-decoration:underline">View on explorer</a> (demo order, nothing was placed)</p><div class="nvt-btns"><button type="button" class="nvx-btn primary" id="done">Done</button></div>');
      $("#done").onclick = function () { d.close(); };
    }, 1500);
  }
  function apply(c) {
    var key = S.base + S.kind, dir = S.side === "long" ? 1 : -1, q = c.q, now = new Date();
    feeTot += c.vf + c.nf;
    $("#qty").value = ""; $("#pctR").value = 0; $("#pctO").textContent = "0%";
    if (!c.marketable) { orders.push({ id: Date.now(), key: key, base: S.base, side: S.side, q: q, px: c.px, margin: c.val / c.lev, lev: c.lev, t: now }); hist.oh.push({ t: now, base: S.base, kind: S.kind, side: S.side, type: "Limit", q: q, px: c.px, status: "Open" }); toast("Limit order placed."); }
    else {
      var p = pos[key], entry = c.px;
      hist.th.push({ t: now, base: S.base, side: S.side, q: q, px: entry, fee: c.vf + c.nf }); hist.fh.push({ t: now, base: S.base, venue: c.vf, novra: c.nf });
      hist.oh.push({ t: now, base: S.base, kind: S.kind, side: S.side, type: S.otype, q: q, px: entry, status: "Filled" });
      if (!p) pos[key] = { base: S.base, kind: S.kind, size: dir * q, entry: entry, lev: c.lev, margin: c.val / c.lev, opened: now };
      else if (Math.sign(p.size) === dir) { var ns = p.size + dir * q; p.entry = (p.entry * Math.abs(p.size) + entry * q) / Math.abs(ns); p.size = ns; p.margin += c.val / c.lev; }
      else { var closed = Math.min(Math.abs(p.size), q), pnl = (entry - p.entry) * closed * Math.sign(p.size); S.equity += pnl; p.size += dir * q; p.margin = Math.abs(p.size) * p.entry / p.lev; if (Math.abs(p.size) < 1e-9) { hist.ph.push({ t: now, base: p.base, side: dir > 0 ? "short" : "long", entry: p.entry, exit: entry, pnl: pnl }); delete pos[key]; } }
      toast("Order filled.");
    }
    $("#equity").textContent = usd(S.equity); recalc(); renderTabs();
  }
  function closePos(key) {
    var p = pos[key]; if (!p) return; var px = p.size > 0 ? BASE[p.base].px * (p.base === S.base ? last / BASE[S.base].px : 1) : BASE[p.base].px * (p.base === S.base ? last / BASE[S.base].px : 1);
    var pnl = (px - p.entry) * p.size; S.equity += pnl; hist.ph.push({ t: new Date(), base: p.base, side: p.size > 0 ? "long" : "short", entry: p.entry, exit: px, pnl: pnl }); delete pos[key];
    $("#equity").textContent = usd(S.equity); recalc(); renderTabs(); toast("Position closed at market.");
  }

  /* ---------- bottom tabs ---------- */
  function fmtT(d) { return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function tbl(head, rows, empty, right) { if (!rows.length) return '<div class="nvt-empty">' + empty + "</div>"; return '<table class="nvt-tbl"><thead><tr>' + head.map(function (h, i) { return "<th" + (right && right.indexOf(i) > -1 ? ' class="r"' : "") + ">" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table>"; }
  function sideTag(s) { return '<b class="' + (s === "long" ? "nvx-up" : "nvx-down") + '" style="font-weight:500">' + (s === "long" ? "Long" : "Short") + "</b>"; }
  function renderTabs() {
    var np = Object.keys(pos).length;
    $$(".nvt-btab").forEach(function (b) { var t = b.dataset.t; if (t === "pos") b.textContent = "Positions (" + np + ")"; if (t === "oo") b.textContent = "Open Orders (" + orders.length + ")"; b.setAttribute("aria-selected", t === tab); });
    $("#balF").style.display = tab === "bal" ? "" : "none";
    var h = "";
    if (tab === "bal") h = balF === "Perpetual" ? '<div class="nvt-empty">No balance to show in perpetual for this demo.</div>' : balF === "All assets" ? tbl(["Asset", "Total", "Available", "Value"], ["<tr><td>USDT</td><td>" + num(S.equity, 2) + "</td><td>" + num(S.avail || S.equity, 2) + "</td><td>" + usd(S.equity) + "</td></tr>"], "", [1, 2, 3]) : '<div class="nvt-empty">' + (balF === "Spot" ? "No spot balances yet." : "No funding payments yet.") + "</div>";
    if (tab === "pos") h = tbl(["Market", "Side", "Size", "Entry", "Mark", "PnL", "Liq. price", "Margin", ""], Object.keys(pos).map(function (k) { var p = pos[k], mk = p.base === S.base ? last : BASE[p.base].px, pnl = (mk - p.entry) * p.size; return "<tr><td><b>" + p.base + "USDT</b> " + p.lev + "x</td><td>" + sideTag(p.size > 0 ? "long" : "short") + "</td><td>" + num(Math.abs(p.size), BASE[p.base].sd) + "</td><td>" + num(p.entry, BASE[p.base].pd) + "</td><td>" + num(mk, BASE[p.base].pd) + '</td><td class="' + X.cls(pnl) + '">' + X.susd(pnl) + "</td><td>" + num(liqPrice(p.entry, p.lev, p.size > 0 ? "long" : "short"), BASE[p.base].pd) + "</td><td>" + usd(p.margin) + '</td><td class="r"><button type="button" class="nvt-xbtn" data-c="' + k + '">Close</button></td></tr>'; }), "No open positions.", [8]);
    if (tab === "oo") h = tbl(["Time", "Market", "Side", "Price", "Size", "Margin", ""], orders.map(function (o) { return "<tr><td>" + fmtT(o.t) + "</td><td>" + o.base + "USDT</td><td>" + sideTag(o.side) + "</td><td>" + num(o.px, BASE[o.base].pd) + "</td><td>" + num(o.q, BASE[o.base].sd) + "</td><td>" + usd(o.margin) + '</td><td class="r"><button type="button" class="nvt-xbtn" data-x="' + o.id + '">Cancel</button></td></tr>'; }), "No open orders.", [6]);
    if (tab === "oh") h = tbl(["Time", "Market", "Type", "Side", "Price", "Size", "Status"], hist.oh.slice().reverse().map(function (o) { return "<tr><td>" + fmtT(o.t) + "</td><td>" + o.base + "USDT</td><td>" + o.type + "</td><td>" + sideTag(o.side) + "</td><td>" + num(o.px, BASE[o.base].pd) + "</td><td>" + num(o.q, BASE[o.base].sd) + "</td><td>" + o.status + "</td></tr>"; }), "No order history.");
    if (tab === "th") h = tbl(["Time", "Market", "Side", "Price", "Size", "Fee"], hist.th.slice().reverse().map(function (o) { return "<tr><td>" + fmtT(o.t) + "</td><td>" + o.base + "USDT</td><td>" + sideTag(o.side) + "</td><td>" + num(o.px, BASE[o.base].pd) + "</td><td>" + num(o.q, BASE[o.base].sd) + "</td><td>" + usd(o.fee) + "</td></tr>"; }), "No trade history.");
    if (tab === "ph") h = tbl(["Closed", "Market", "Side", "Entry", "Exit", "Realized PnL"], hist.ph.slice().reverse().map(function (o) { return "<tr><td>" + fmtT(o.t) + "</td><td>" + o.base + "USDT</td><td>" + sideTag(o.side) + "</td><td>" + num(o.entry, BASE[o.base].pd) + "</td><td>" + num(o.exit, BASE[o.base].pd) + '</td><td class="' + X.cls(o.pnl) + '">' + X.susd(o.pnl) + "</td></tr>"; }), "No position history.");
    if (tab === "fh") h = tbl(["Time", "Market", "Venue fee", "Novra fee", "Total"], hist.fh.slice().reverse().map(function (o) { return "<tr><td>" + fmtT(o.t) + "</td><td>" + o.base + "USDT</td><td>" + usd(o.venue) + "</td><td>" + usd(o.novra) + "</td><td>" + usd(o.venue + o.novra) + "</td></tr>"; }), "No fees paid yet.");
    $("#bpane").innerHTML = h;
    $$("[data-c]", $("#bpane")).forEach(function (b) { b.addEventListener("click", function () { closePos(b.dataset.c); }); });
    $$("[data-x]", $("#bpane")).forEach(function (b) { b.addEventListener("click", function () { orders = orders.filter(function (o) { return o.id !== +b.dataset.x; }); hist.oh.forEach(function (o) { if (o.status === "Open") o.status = "Cancelled"; }); recalc(); renderTabs(); toast("Order cancelled."); }); });
  }

  /* ---------- live tick ---------- */
  function tick() {
    var m = M(), r = Math.random() - 0.5;
    S.prevLast = last; last = Math.max(m.step, last + r * m.px * 0.0006);
    m.px = last + 0; var lc = candles[candles.length - 1]; if (lc) { lc.c = last; lc.h = Math.max(lc.h, last); lc.l = Math.min(lc.l, last); lc.v += Math.random() * 3; }
    book.a.forEach(function (x) { x.q = Math.max(0.01, +(x.q * (0.85 + Math.random() * 0.3)).toFixed(m.sd)); }); book.b.forEach(function (x) { x.q = Math.max(0.01, +(x.q * (0.85 + Math.random() * 0.3)).toFixed(m.sd)); });
    if (Math.random() > 0.4) { trades.unshift({ p: last + (Math.random() - 0.5) * m.step, q: +(Math.random() * (S.base === "SOL" ? 30 : 0.5) + 0.01).toFixed(m.sd), s: Math.random() > 0.5 ? "b" : "s", t: Date.now() }); trades.length = Math.min(trades.length, 40); }
    S.fcount = Math.max(0, (S.fcount || 0) - 1);
    // resting limit orders fill when price crosses
    var filled = orders.filter(function (o) { return o.base === S.base && (o.side === "long" ? last <= o.px : last >= o.px); });
    filled.forEach(function (o) {
      orders = orders.filter(function (x) { return x !== o; }); hist.oh.forEach(function (h) { if (h.status === "Open" && h.px === o.px && h.base === o.base) h.status = "Filled"; });
      var key = o.key, dir = o.side === "long" ? 1 : -1, p = pos[key]; hist.th.push({ t: new Date(), base: o.base, side: o.side, q: o.q, px: o.px, fee: o.q * o.px * (MAKER + NOVRA) });
      if (!p) pos[key] = { base: o.base, kind: S.kind, size: dir * o.q, entry: o.px, lev: o.lev, margin: o.margin }; else { p.size += dir * o.q; p.margin += o.margin; }
      toast("Limit order filled at " + num(o.px, M().pd)); renderTabs();
    });
    drawBook(); header(); stats(); drawChart(); if (tab === "trades" || !$("#tradesPane").hidden) drawTrades(); if (tab === "pos") renderTabs(); recalc2();
  }
  function recalc2() { var q = parse($("#qty").value); if (S.otype === "Market" || !q) recalc(); }

  /* ---------- wiring ---------- */
  function wire() {
    $$("#tf button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.r === S.tf); b.addEventListener("click", function () { S.tf = b.dataset.r; $$("#tf button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); $("#roSym").textContent = S.base + "USDT · " + S.tf; buildCandles(true); }); });
    $$(".nvt-tab").forEach(function (b) { b.addEventListener("click", function () { var t = b.dataset.t; $$(".nvt-tab").forEach(function (x) { x.setAttribute("aria-selected", x === b); }); $("#bookPane").hidden = t !== "book"; $("#tradesPane").hidden = t !== "trades"; if (t === "trades") drawTrades(); }); });
    $$(".nvt-btab").forEach(function (b) { b.addEventListener("click", function () { tab = b.dataset.t; renderTabs(); }); });
    $$("#balF .nvx-chip").forEach(function (b) { b.addEventListener("click", function () { balF = b.dataset.f; $$("#balF .nvx-chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); renderTabs(); }); });
    $$(".nvt-sides button").forEach(function (b) { b.addEventListener("click", function () { S.side = b.dataset.s; $$(".nvt-sides button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); recalc(); }); });
    $$("#ot button").forEach(function (b) { b.addEventListener("click", function () { S.otype = b.dataset.o; $$("#ot button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); recalc(); }); });
    X.dropdown($("#marginDrop"), [{ v: "Cross", l: "Cross" }, { v: "Isolated", l: "Isolated" }], "Cross", function (v) { S.margin = v; });
    $("#mid").addEventListener("click", function () { $("#px").value = P((book.a[0].p + book.b[0].p) / 2); recalc(); });
    $("#px").addEventListener("input", recalc);
    $("#qty").addEventListener("input", function () { $("#pctR").value = 0; $("#pctO").textContent = "0%"; formError(""); recalc(); });
    $("#pctR").addEventListener("input", function () { setPct(+this.value); });
    $("#tpsl").addEventListener("change", function () { $("#tpslBox").hidden = !this.checked; });
    $("#cta").addEventListener("click", review);
    $("#topup").addEventListener("click", function () { toast("Top-ups are made from your connected wallet in the live app."); });
    var ld = $("#levDlg"), lr = $("#levR"), lo = $("#levO");
    $("#levBtn").addEventListener("click", function () { lr.value = S.lev; lo.textContent = S.lev + "x"; ld.showModal(); });
    lr.addEventListener("input", function () { lo.textContent = lr.value + "x"; });
    $("#levOk").addEventListener("click", function () { S.lev = +lr.value; recalc(); });
    $$(".nvt-mtabs button").forEach(function (b) { b.addEventListener("click", function () { root.dataset.view = b.dataset.v; $$(".nvt-mtabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); }); if (b.dataset.v === "chart") drawChart(); window.scrollTo({ top: 0 }); }); });
    $$("dialog.nvt-dlg").forEach(function (d) { d.addEventListener("click", function (e) { if (e.target === d && d.id === "levDlg") d.close(); }); });
    window.addEventListener("resize", function () { clearTimeout(wire.t); wire.t = setTimeout(drawChart, 120); });
  }

  /* ---------- boot ---------- */
  S.fcount = 6 * 3600 + 59 * 60 + 12;
  drawCats(); drawQuick(); mktBtn(); wire();
  $("#qUnit").textContent = S.base; $("#bqH").textContent = "Quantity (" + S.base + ")"; $("#tqH").textContent = "Quantity (" + S.base + ")"; $("#btH").textContent = "Total (" + S.base + ")";
  buildBook(); buildTrades(); buildCandles(true); header(); stats(); $("#px").value = P(last); recalc(); renderTabs();
  setInterval(tick, 1200);
})();
