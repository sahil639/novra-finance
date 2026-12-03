/* Novra — behaviour for Home, Portfolio and Stocks. Sample data only; nothing leaves the browser. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var usd = function (n) { return "$" + nf2.format(n); };
  var sgn = function (n) { return (n > 0 ? "+" : n < 0 ? "-" : ""); };
  var susd = function (n) { return sgn(n) + "$" + nf2.format(Math.abs(n)); };
  var compact = function (n) {
    var a = Math.abs(n);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
    if (a >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(0);
  };
  var cls = function (n) { return n > 0 ? "nvx-up" : n < 0 ? "nvx-down" : "nvx-flat"; };
  var pct = function (n, d) { return Math.abs(n).toFixed(d == null ? 2 : d) + "%"; };
  var chg = function (n) {
    return '<span class="' + cls(n) + ' nvx-num" style="display:inline-flex;align-items:center;gap:6px"><i class="nvx-tri"></i>' + pct(n) + "</span>";
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- toast ---------- */
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "nvx-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- deterministic series ---------- */
  function rng(seed) {
    var h = 1779033703 ^ seed.length;
    for (var i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    var a = h >>> 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  /* walk from start to end with bridged noise (amp = fraction of |range| or of level) */
  function series(seed, n, start, end, amp) {
    var r = rng(seed), w = [0];
    for (var i = 1; i < n; i++) w.push(w[i - 1] + (r() - 0.5));
    var last = w[n - 1], out = [], level = Math.max(Math.abs(start), Math.abs(end)) || 1;
    var sc = (amp == null ? 0.02 : amp) * level;
    var mx = 0; for (i = 0; i < n; i++) { w[i] -= (last * i) / (n - 1); mx = Math.max(mx, Math.abs(w[i])); }
    for (i = 0; i < n; i++) out.push(start + ((end - start) * i) / (n - 1) + (mx ? (w[i] / mx) * sc : 0));
    out[n - 1] = end; out[0] = start;
    return out;
  }
  function spark(vals, up, w, h) {
    w = w || 84; h = h || 38;
    var mn = Math.min.apply(0, vals), mx = Math.max.apply(0, vals), rg = mx - mn || 1;
    var d = vals.map(function (v, i) { return (i ? "L" : "M") + ((i / (vals.length - 1)) * w).toFixed(1) + " " + (h - 3 - ((v - mn) / rg) * (h - 6)).toFixed(1); }).join("");
    var c = up === 0 ? "#9a9a94" : up > 0 ? "#2e7417" : "#c43f4b";
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function sparkFor(sym, change) {
    var base = 100, end = base * (1 + change / 100 * 3);
    return spark(series("sp" + sym, 28, base, end, 0.035), change);
  }

  /* ---------- area chart with hover ---------- */
  var RANGES = { "1D": [48, 30 * 60e3], "1W": [56, 3 * 3600e3], "1M": [60, 12 * 3600e3], "3M": [60, 36 * 3600e3], "1Y": [72, 5 * 864e5], ALL: [80, 14 * 864e5] };
  function mountChart(box, o) {
    var state = { range: o.range || "1D" };
    var vEl = $(o.value), dEl = $(o.delta), noteEl = o.note && $(o.note);
    function build() {
      var cfg = RANGES[state.range], n = cfg[0], step = cfg[1], delta = o.deltas[state.range];
      var end = o.total, start = end - delta;
      var vals = series(o.seed + state.range, n, start, end, o.amp || 0.012);
      var now = Date.now();
      var labels = vals.map(function (_, i) {
        var t = new Date(now - (n - 1 - i) * step);
        return state.range === "1D" ? t.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" }) : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: state.range === "1Y" || state.range === "ALL" ? "numeric" : undefined });
      });
      return { vals: vals, labels: labels, delta: delta, start: start, end: end };
    }
    function draw() {
      var s = build(), W = box.clientWidth || 600, H = box.clientHeight || 240, padL = 8, padR = 56, padT = 12, padB = 24;
      var mn = Math.min.apply(0, s.vals), mx = Math.max.apply(0, s.vals), pad = (mx - mn) * 0.15 || 1; mn -= pad; mx += pad;
      var X = function (i) { return padL + (i / (s.vals.length - 1)) * (W - padL - padR); };
      var Y = function (v) { return padT + (1 - (v - mn) / (mx - mn)) * (H - padT - padB); };
      var line = s.vals.map(function (v, i) { return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join("");
      var area = line + "L" + X(s.vals.length - 1).toFixed(1) + " " + (H - padB) + "L" + X(0).toFixed(1) + " " + (H - padB) + "Z";
      var col = s.delta >= 0 ? "#2e7417" : "#c43f4b", grid = "";
      for (var g = 0; g < 4; g++) {
        var gv = mn + ((mx - mn) * (g + 0.5)) / 4, gy = Y(gv);
        grid += '<line x1="' + padL + '" x2="' + (W - padR + 8) + '" y1="' + gy + '" y2="' + gy + '" stroke="#ececE7" stroke-dasharray="3 4"/><text x="' + (W - padR + 14) + '" y="' + (gy + 4) + '" font-size="12" fill="#9a9a94">' + compact(gv).replace(".0", "") + "</text>";
      }
      var xl = "", ticks = 4;
      for (var k = 0; k < ticks; k++) { var idx = Math.round((k / (ticks - 1)) * (s.vals.length - 1)); xl += '<text x="' + X(idx) + '" y="' + (H - 4) + '" font-size="12" fill="#9a9a94" text-anchor="' + (k === 0 ? "start" : k === ticks - 1 ? "end" : "middle") + '">' + s.labels[idx].replace(/, \d{4}$/, "") + "</text>"; }
      var gid = "g" + Math.random().toString(36).slice(2, 7);
      box.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.aria) + '"><defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".16"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' + grid + '<path d="' + area + '" fill="url(#' + gid + ')"/><path d="' + line + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + xl + '<g class="hv" style="display:none"><line y1="' + padT + '" y2="' + (H - padB) + '" stroke="#0b0b0a" stroke-opacity=".25"/><circle r="5" fill="#fff" stroke="' + col + '" stroke-width="2"/></g></svg><div class="tt"></div>';
      var hv = $(".hv", box), tt = $(".tt", box), ln = $("line", hv), dot = $("circle", hv);
      function move(ev) {
        var r = box.getBoundingClientRect(), cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
        var i = Math.max(0, Math.min(s.vals.length - 1, Math.round(((cx - padL) / (W - padL - padR)) * (s.vals.length - 1))));
        var x = X(i), y = Y(s.vals[i]);
        hv.style.display = ""; ln.setAttribute("x1", x); ln.setAttribute("x2", x); dot.setAttribute("cx", x); dot.setAttribute("cy", y);
        tt.innerHTML = "<b>" + usd(s.vals[i]) + "</b><span>" + s.labels[i] + "</span>"; tt.style.left = Math.max(60, Math.min(W - 60, x)) + "px"; tt.style.top = y + "px"; tt.style.opacity = 1;
      }
      box.onmousemove = move; box.ontouchmove = move; box.ontouchstart = move;
      box.onmouseleave = box.ontouchend = function () { hv.style.display = "none"; tt.style.opacity = 0; };
      var p = (s.delta / s.start) * 100;
      if (vEl) vEl.textContent = usd(o.total);
      if (dEl) dEl.innerHTML = '<span class="' + cls(s.delta) + ' nvx-num" style="display:inline-flex;align-items:center;gap:6px"><i class="nvx-tri"></i>' + susd(s.delta) + " (" + sgn(p) + pct(p) + ")</span>";
      if (noteEl) noteEl.textContent = state.range === "ALL" ? "All time" : "Past " + { "1D": "day", "1W": "week", "1M": "month", "3M": "3 months", "1Y": "year" }[state.range] + (o.noteSuffix || "");
    }
    $$(o.seg + " button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.r === state.range);
      b.addEventListener("click", function () { state.range = b.dataset.r; $$(o.seg + " button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); draw(); });
    });
    draw();
    if (window.ResizeObserver) { var last = box.clientWidth; new ResizeObserver(function () { if (box.clientWidth !== last) { last = box.clientWidth; draw(); } }).observe(box); }
  }

  /* ---------- donut ---------- */
  function donut(el, legend, items, centerTop, centerBottom) {
    var R = 48, C = 2 * Math.PI * R, off = 0, gap = 1.5, segs = "";
    items.forEach(function (it, i) {
      var len = (it.pct / 100) * C;
      segs += '<circle data-i="' + i + '" cx="60" cy="60" r="' + R + '" fill="none" stroke="' + it.color + '" stroke-width="14" stroke-dasharray="' + Math.max(0, len - gap) + " " + (C - Math.max(0, len - gap)) + '" stroke-dashoffset="' + -off + '"/>';
      off += len;
    });
    el.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#f0f0ec" stroke-width="14"/>' + segs + '</svg><div class="c"><b>' + centerTop + "</b><span>" + centerBottom + "</span></div>";
    legend.innerHTML = items.map(function (it, i) { return '<li data-i="' + i + '"><i style="background:' + it.color + '"></i>' + esc(it.label) + "<em>" + it.pct + "%</em></li>"; }).join("");
    function hl(i) { $$("circle[data-i]", el).forEach(function (c) { c.style.opacity = i == null || +c.dataset.i === i ? 1 : 0.25; c.setAttribute("stroke-width", +c.dataset.i === i ? 17 : 14); }); }
    $$("li", legend).forEach(function (li) { li.addEventListener("mouseenter", function () { hl(+li.dataset.i); }); li.addEventListener("mouseleave", function () { hl(null); }); });
    $$("circle[data-i]", el).forEach(function (c) { c.addEventListener("mouseenter", function () { hl(+c.dataset.i); }); c.addEventListener("mouseleave", function () { hl(null); }); });
  }

  /* ---------- dropdown ---------- */
  function dropdown(root, items, value, onChange) {
    var cur = items.filter(function (i) { return i.v === value; })[0] || items[0];
    root.classList.add("nvx-drop");
    root.innerHTML = '<button type="button" class="nvx-dropbtn" aria-haspopup="true" aria-expanded="false"><span></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button><div class="nvx-menu" role="menu"></div>';
    var btn = $("button", root), menu = $(".nvx-menu", root), lab = $("span", btn);
    function paint() { lab.textContent = cur.l; menu.innerHTML = items.map(function (i) { return '<button type="button" role="menuitemradio" aria-checked="' + (i.v === cur.v) + '" data-v="' + esc(i.v) + '">' + esc(i.l) + "</button>"; }).join(""); }
    function close() { menu.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    btn.addEventListener("click", function (e) { e.stopPropagation(); var o = !menu.classList.contains("open"); $$(".nvx-menu.open").forEach(function (m) { m.classList.remove("open"); }); menu.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); });
    menu.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; cur = items.filter(function (i) { return i.v === b.dataset.v; })[0]; paint(); close(); onChange(cur.v); });
    document.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    paint();
  }

  /* ---------- table ---------- */
  function table(el, cfg) {
    var st = { key: cfg.sort.key, dir: cfg.sort.dir, rows: [] };
    function head() {
      return '<div class="nvx-tr head" role="row">' + cfg.cols.map(function (c) {
        var on = st.key === c.key;
        return '<div role="columnheader" class="' + (c.align === "r" ? "r " : "") + (c.hide ? "nvx-hide-m" : "") + '"><button type="button" class="nvx-th' + (c.sort ? " sortable" : "") + (on ? " on" : "") + (c.align === "r" ? " r" : "") + '" ' + (c.sort ? 'data-k="' + c.key + '"' : "tabindex=-1") + ">" + (c.sort ? '<span class="arr">' + (st.dir < 0 ? "↓" : "↑") + "</span>" : "") + esc(c.label) + "</button></div>";
      }).join("") + "</div>";
    }
    function sorted() {
      var c = cfg.cols.filter(function (x) { return x.key === st.key; })[0];
      var get = c && c.val ? c.val : function (r) { return r[st.key]; };
      return st.rows.slice().sort(function (a, b) { var x = get(a), y = get(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * st.dir; });
    }
    function rowHTML(r, i) {
      var inner = cfg.cols.map(function (c) { return '<div class="nvx-cell ' + (c.cell || "") + (c.align === "r" ? " r" : "") + (c.hide ? " nvx-hide-m" : "") + '" role="cell">' + c.render(r, i) + "</div>"; }).join("");
      var href = cfg.href && cfg.href(r);
      return href ? '<a class="nvx-tr row" role="row" href="' + href + '">' + inner + "</a>" : '<div class="nvx-tr row" role="row" tabindex="0" data-i="' + i + '">' + inner + "</div>";
    }
    function paint() {
      var rows = sorted();
      el.style.setProperty("--cols", cfg.tpl); el.style.setProperty("--cols-m", cfg.tplM || cfg.tpl);
      el.innerHTML = '<div class="nvx-table" role="table" aria-label="' + esc(cfg.aria) + '">' + head() + (rows.length ? rows.map(rowHTML).join("") : "") + "</div>" + (rows.length ? "" : cfg.empty);
      $$(".nvx-th.sortable", el).forEach(function (b) { b.addEventListener("click", function () { if (st.key === b.dataset.k) st.dir *= -1; else { st.key = b.dataset.k; st.dir = -1; } paint(); }); });
      if (cfg.onRow) $$(".nvx-tr.row[data-i]", el).forEach(function (r) { var act = function () { cfg.onRow(rows[+r.dataset.i]); }; r.addEventListener("click", act); r.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } }); });
    }
    function skeleton(n) {
      el.style.setProperty("--cols", cfg.tpl); el.style.setProperty("--cols-m", cfg.tplM || cfg.tpl);
      var rows = ""; for (var i = 0; i < n; i++) rows += '<div class="nvx-tr" aria-hidden="true">' + cfg.cols.map(function (c, j) { return '<div class="' + (c.hide ? "nvx-hide-m" : "") + '">' + (j === 1 && c.cell === "asset" ? '<div style="display:flex;gap:12px;align-items:center"><i class="nvx-sk c"></i><div style="flex:1"><i class="nvx-sk" style="width:60%"></i></div></div>' : '<i class="nvx-sk" style="width:' + (c.align === "r" ? "70%;margin-left:auto" : "50%") + '"></i>') + "</div>"; }).join("") + "</div>";
      el.innerHTML = '<div class="nvx-table" aria-busy="true">' + head() + rows + "</div>";
    }
    return { set: function (rows) { st.rows = rows; paint(); }, skeleton: skeleton };
  }

  /* ---------- logos ---------- */
  var COLORS = { USDC: "#2775ca", BTC: "#f7931a", ETH: "#627eea", SOL: "#14a37f", AAPL: "#1d1d1f", MSFT: "#2f7dd1", NVDA: "#6aa51a", TSLA: "#d6232a", AMZN: "#f08a00", GOOGL: "#3b82f6", META: "#0866ff", COIN: "#1652f0", MSTR: "#e9531d", JPM: "#3a4e6e", XOM: "#d3302f", SPY: "#8a1c2c", QQQ: "#1f4ea1", IWM: "#4b2e83", GLD: "#c19a1d", US500: "#0b0b0a", NAS100: "#0b0b0a", USDT: "#26a17b" };
  function logo(sym, big) { return '<span class="nvx-logo' + (big ? " lg" : "") + (sym.length > 3 ? " xs" : "") + '" style="background:' + (COLORS[sym] || "#0b0b0a") + '" aria-hidden="true">' + esc(sym.length > 4 ? sym.slice(0, 2) : sym) + "</span>"; }
  var SEARCH_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';

  function mountSearch(root, onInput) {
    root.className = "nvx-search"; root.setAttribute("role", "search");
    root.innerHTML = SEARCH_SVG + '<input type="search" placeholder="Search" aria-label="Search" tabindex="-1">';
    var inp = $("input", root);
    root.addEventListener("click", function () { if (!root.classList.contains("open")) { root.classList.add("open"); inp.tabIndex = 0; inp.focus(); } });
    inp.addEventListener("input", function () { onInput(inp.value.trim().toLowerCase()); });
    inp.addEventListener("blur", function () { if (!inp.value) { root.classList.remove("open"); inp.tabIndex = -1; } });
  }

  /* ---------- shared shell wiring ---------- */
  function shell() {
    var dlg = $("dialog");
    var ref = $(".referral-sidebar-module__70E9Da__footerButton");
    if (dlg && ref) {
      ref.addEventListener("click", function () { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); });
      var x = $('button[aria-label="Close"]', dlg); if (x) x.addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      $$(".referral-sidebar-module__70E9Da__copyBtn", dlg).forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.parentElement.querySelector(".referral-sidebar-module__70E9Da__valueBox"), t = v && v.textContent, l = $("span", b);
          if (navigator.clipboard && t) navigator.clipboard.writeText(t).catch(function () {});
          if (l) { var o = l.textContent; l.textContent = "Copied"; setTimeout(function () { l.textContent = o; }, 1400); }
        });
      });
    }
  }

  /* =====================================================================
     HOME
     ===================================================================== */
  var ASSETS = [
    { sym: "USDC", name: "USD Coin", cat: "Stablecoin", price: 1.0, chg: 0.0, bal: 17480.22, val: 17480.22 },
    { sym: "BTC", name: "Bitcoin", cat: "Crypto", price: 61451.0, chg: 2.4, bal: 0.082, val: 7120.44 },
    { sym: "ETH", name: "Ethereum", cat: "Crypto", price: 5155.0, chg: 1.2, bal: 0.88, val: 4512.0 },
    { sym: "SOL", name: "Solana", cat: "Crypto", price: 148.2, chg: 3.0, bal: 12.4, val: 1837.68 },
    { sym: "AAPL", name: "Apple Inc.", cat: "Stocks", price: 198.4, chg: 0.6, bal: 8, val: 1587.2 }
  ];
  var ACTIVITY = [
    { ic: "✦", t: "Earn reward", s: "USDC Flexible Earn", a: 2.48 },
    { ic: "₿", t: "Bought BTC", s: "Spot Trade", a: -562.48 },
    { ic: "▭", t: "Card payment", s: "Nova Card", a: 2.48 },
    { ic: "↓", t: "Received USDC", s: "From 0x3a…8f2c", a: 2.48 },
    { ic: "Ξ", t: "Sold ETH", s: "Spot Trade", a: 2.48 }
  ];

  function home() {
    mountChart($("#chart"), { seed: "home", total: 48642.8, deltas: { "1D": 1224.36, "1W": 2310.12, "1M": 4105.6, "3M": 6820.35, "1Y": 15240.9, ALL: 28642.8 }, value: "#chartValue", delta: "#chartDelta", note: "#chartNote", seg: "#rangeSeg", aria: "Total balance over time" });

    /* trending rail */
    $("#trending").innerHTML = ASSETS.filter(function (a) { return a.sym !== "USDC"; }).map(function (a) {
      return '<a class="nvx-mini" href="/trade">' + logo(a.sym, true) + '<div class="meta"><div class="n">' + esc(a.name) + '</div><div class="s">' + a.sym + " " + chg(a.chg) + "</div></div>" + sparkFor(a.sym, a.chg) + "</a>";
    }).join("");

    /* earn */
    var EARN = [{ sym: "USDC", n: "USDC Flexible", s: "Variable · redeem from 1 day", apy: 4.82 }, { sym: "USDT", n: "USDT 30 Day", s: "Fixed · 30 days", apy: 5.1 }, { sym: "USDC", n: "USDC 90 Day", s: "Fixed · 90 days", apy: 5.64 }];
    $("#earnCards").innerHTML = EARN.map(function (e) { return '<a class="nvx-mini" href="/earn">' + logo(e.sym, true) + '<div class="meta"><div class="n">' + e.n + '</div><div class="s">' + e.s + '</div></div><div class="apy nvx-num">' + e.apy.toFixed(2) + '%<div class="s" style="justify-content:flex-end;font-weight:400">APY</div></div></a>'; }).join("");

    /* waitlist */
    var wl = $("#waitlist");
    wl.addEventListener("click", function (e) { e.preventDefault(); var on = wl.dataset.on !== "1"; wl.dataset.on = on ? "1" : "0"; $("span", wl).textContent = on ? "You're on the waitlist" : "Join the waitlist"; if (on) toast("You're on the Novracard waitlist."); });

    /* tabs */
    var tab = "assets", filter = "All";
    var T = table($("#assetTable"), {
      aria: "Your assets", sort: { key: "val", dir: -1 }, tpl: "48px minmax(180px,2.2fr) 1fr 1fr 1fr 1fr 140px", tplM: "minmax(0,1fr) auto auto",
      href: function () { return "/trade"; },
      empty: '<div class="nvx-empty"><b>No assets here yet</b>You don\'t hold any assets in this category.<a class="nvx-btn primary sm" href="/trade">Explore markets</a></div>',
      cols: [
        { key: "i", label: "#", hide: 1, cell: "idx", render: function (r, i) { return i + 1; } },
        { key: "name", label: "Asset", sort: 1, cell: "asset", render: function (r) { return logo(r.sym) + '<div class="t"><b>' + r.sym + "</b><span>" + esc(r.name) + "</span></div>"; } },
        { key: "price", label: "Price", sort: 1, align: "r", hide: 1, render: function (r) { return '<span class="nvx-num">' + usd(r.price) + "</span>"; } },
        { key: "chg", label: "24h", sort: 1, align: "r", render: function (r) { return chg(r.chg); } },
        { key: "bal", label: "Balance", sort: 1, align: "r", hide: 1, render: function (r) { return '<span class="nvx-num">' + (r.bal < 100 ? r.bal : nf2.format(r.bal)) + "</span>"; } },
        { key: "val", label: "Value", sort: 1, align: "r", render: function (r) { return '<span class="nvx-num">' + usd(r.val) + "</span>"; } },
        { key: "spark", label: "1D chart", align: "r", hide: 1, cell: "spark", render: function (r) { return sparkFor(r.sym, r.chg); } }
      ]
    });
    var tb = table($("#activityTable"), {
      aria: "Recent activity", sort: { key: "i", dir: 1 }, tpl: "minmax(0,1fr)", tplM: "minmax(0,1fr)", empty: "", cols: []
    });
    function rows() { return ASSETS.filter(function (a) { return filter === "All" || a.cat === filter; }); }
    function showAssets() { T.set(rows()); }
    function showActivity() {
      $("#activityTable").innerHTML = '<div class="nvx-act" role="list">' + ACTIVITY.map(function (a) {
        return '<div class="nvx-tr" role="listitem" style="--cols:40px minmax(0,1fr) auto;--cols-m:40px minmax(0,1fr) auto"><span class="ic" aria-hidden="true">' + a.ic + '</span><div class="nvx-cell"><div class="t"><b>' + a.t + "</b><span>" + a.s + '</span></div></div><div class="nvx-cell r" style="flex-direction:column;align-items:flex-end;gap:2px"><b class="nvx-num ' + cls(a.a) + '" style="font-weight:500">' + susd(a.a) + '</b><span class="nvx-note">Today 4:32 PM</span></div></div>';
      }).join("") + "</div>";
    }
    function setTab(t) {
      tab = t;
      $$(".nvx-tab").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.t === t); });
      $("#assetPane").hidden = t !== "assets"; $("#activityPane").hidden = t !== "activity";
      if (t === "assets") showAssets(); else showActivity();
    }
    $$(".nvx-tab").forEach(function (b) { b.addEventListener("click", function () { setTab(b.dataset.t); }); });
    $$("#assetChips .nvx-chip").forEach(function (b) { b.addEventListener("click", function () { filter = b.dataset.f; $$("#assetChips .nvx-chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); showAssets(); }); });
    T.skeleton(5);
    setTimeout(showAssets, 450);
  }

  /* =====================================================================
     PORTFOLIO
     ===================================================================== */
  var POS = [
    { n: "Bitcoin (BTC)", s: "Crypto", p: "Trade", share: 61, v: 7120.44, sym: "BTC" },
    { n: "Ethereum (ETH)", s: "Crypto", p: "Trade", share: 39, v: 4512.0, sym: "ETH" },
    { n: "Northstar Credit Fund II", s: "Private credit fund", p: "Invest", share: 21, v: 5118.3 },
    { n: "Cedar Municipal Bond Ladder", s: "Municipal bond ladder", p: "Invest", share: 16, v: 3967.66 },
    { n: "Meridian Growth Fund (Class I)", s: "Mutual fund (Class I)", p: "Invest", share: 13, v: 3280.08 },
    { n: "Global 100 ETF", s: "ETF (fractional units)", p: "Invest", share: 9, v: 2137.13 },
    { n: "Northwind Logistics Pre-IPO", s: "Pre-IPO access (SPV)", p: "Invest", share: 41, v: 10000.0 },
    { n: "USDC Flexible", s: "Variable rate · Redeemable from 1 day", p: "Earn", share: 64, v: 8728.14, sym: "USDC" },
    { n: "USDT 30 Day", s: "Fixed · 30 days", p: "Earn", share: 36, v: 5000.0, sym: "USDT" }
  ];
  var PCOL = { Cash: "#b6dc10", Earn: "#0b0b0a", Trade: "#4ca0fa", Invest: "#a66cf6" };
  var HREF = { Trade: "/trade", Invest: "/invest", Earn: "/earn" };

  function portfolio() {
    mountChart($("#chart"), { seed: "pf", total: 67343.97, deltas: { "1D": 538.75, "1W": 1420.3, "1M": 3180.55, "3M": 7240.1, "1Y": 14980.65, ALL: 27343.97 }, value: "#chartValue", delta: "#chartDelta", note: "#chartNote", noteSuffix: " · illustrative", seg: "#rangeSeg", aria: "Portfolio value over time" });
    donut($("#donut"), $("#legend"), [{ label: "Cash", pct: 26, color: PCOL.Cash }, { label: "Earn", pct: 20, color: PCOL.Earn }, { label: "Trade", pct: 17, color: PCOL.Trade }, { label: "Invest", pct: 36, color: PCOL.Invest }], "$67.3k", "Total");

    var filter = "All", q = "";
    var T = table($("#posTable"), {
      aria: "Positions", sort: { key: "v", dir: -1 }, tpl: "48px minmax(220px,2.6fr) 120px 1fr 1fr", tplM: "minmax(0,1fr) auto",
      href: function (r) { return HREF[r.p]; },
      empty: '<div class="nvx-empty"><b>No positions found</b>Try another product or clear your search.</div>',
      cols: [
        { key: "i", label: "#", hide: 1, cell: "idx", render: function (r, i) { return i + 1; } },
        { key: "n", label: "Position", sort: 1, cell: "asset", render: function (r) { return (r.sym ? logo(r.sym) : '<span class="nvx-logo sq" style="background:' + PCOL[r.p] + ';color:' + (r.p === "Earn" ? "#dcff34" : "#fff") + '">' + r.n.charAt(0) + "</span>") + '<div class="t"><b>' + esc(r.n) + "</b><span>" + esc(r.s) + "</span></div>"; } },
        { key: "p", label: "Product", sort: 1, hide: 1, render: function (r) { return '<span class="nvx-pill"><i class="dot" style="color:' + PCOL[r.p] + '"></i>' + r.p + "</span>"; } },
        { key: "share", label: "Share of product", sort: 1, align: "r", hide: 1, render: function (r) { return '<span class="nvx-num">' + r.share + "%</span>"; } },
        { key: "v", label: "Value", sort: 1, align: "r", render: function (r) { return '<span class="nvx-num">' + usd(r.v) + "</span>"; } }
      ]
    });
    function show() { T.set(POS.filter(function (r) { return (filter === "All" || r.p === filter) && (!q || (r.n + " " + r.s).toLowerCase().indexOf(q) > -1); })); }
    $$("#posChips .nvx-chip").forEach(function (b) { b.addEventListener("click", function () { filter = b.dataset.f; $$("#posChips .nvx-chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); show(); }); });
    mountSearch($("#posSearch"), function (v) { q = v; show(); });
    T.skeleton(6); setTimeout(show, 450);
  }

  /* =====================================================================
     STOCKS
     ===================================================================== */
  var STOCKS = [
    ["AAPL", "Apple Inc.", "Stock", "Technology", 198.4, 0.62, 412.5e6, 1, 1],
    ["MSFT", "Microsoft Corp.", "Stock", "Technology", 421.15, -0.34, 305.2e6, 1, 1],
    ["NVDA", "NVIDIA Corp.", "Stock", "Technology", 131.08, 2.15, 1.42e9, 1, 1],
    ["TSLA", "Tesla Inc.", "Stock", "Consumer", 242.9, -1.87, 986.4e6, 1, 1],
    ["AMZN", "Amazon.com Inc.", "Stock", "Consumer", 186.72, 0.41, 402.8e6, 1, 1],
    ["GOOGL", "Alphabet Inc.", "Stock", "Communication", 171.36, 0.88, 268.9e6, 1, 1],
    ["META", "Meta Platforms", "Stock", "Communication", 512.4, -0.52, 244.1e6, 1, 0],
    ["COIN", "Coinbase Global", "Stock", "Financials", 248.1, 3.42, 188.6e6, 1, 1],
    ["MSTR", "Strategy Inc.", "Stock", "Technology", 1612.3, 4.18, 322.7e6, 1, 0],
    ["JPM", "JPMorgan Chase", "Stock", "Financials", 204.55, 0.19, 96.3e6, 1, 1],
    ["XOM", "Exxon Mobil", "Stock", "Energy", 113.8, -0.73, 74.5e6, 0, 1],
    ["SPY", "SPDR S&P 500 ETF", "ETF", "Broad market", 534.22, 0.27, 1.12e9, 1, 1],
    ["QQQ", "Invesco QQQ Trust", "ETF", "Broad market", 462.18, 0.51, 640.3e6, 1, 1],
    ["IWM", "iShares Russell 2000", "ETF", "Broad market", 207.64, -0.42, 158.2e6, 0, 1],
    ["GLD", "SPDR Gold Shares", "ETF", "Commodities", 214.9, 0.35, 212.7e6, 1, 1],
    ["US500", "S&P 500 Index", "Index", "Indices", 5342.2, 0.26, 2.04e9, 1, 0],
    ["NAS100", "Nasdaq-100 Index", "Index", "Indices", 18890.5, 0.49, 1.31e9, 1, 0]
  ].map(function (r) { return { sym: r[0], name: r[1], type: r[2], sector: r[3], price: r[4], chg: r[5], vol: r[6], perp: !!r[7], spot: !!r[8] }; });

  var HOLIDAYS = ["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"];
  function usSession(now) {
    var p = {}; new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now).forEach(function (x) { p[x.type] = x.value; });
    var dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), mins = (+p.hour % 24) * 60 + +p.minute;
    var key = p.year + "-" + p.month + "-" + p.day, hol = HOLIDAYS.indexOf(key) > -1, wk = dow > 0 && dow < 6;
    function fmt(m) { var h = Math.floor(m / 60), mm = m % 60; return h ? h + "h " + (mm < 10 ? "0" : "") + mm + "m" : mm + "m"; }
    if (wk && !hol && mins >= 570 && mins < 960) return { s: "Open", l: "Open · closes in " + fmt(960 - mins) };
    if (hol && wk) return { s: "Holiday", l: "Holiday" };
    var add = 0, d = dow, m = mins;
    if (wk && !hol && mins < 570) { return { s: "Closed", l: "Closed · opens in " + fmt(570 - mins) }; }
    var t = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
    for (var i = 1; i < 10; i++) { var n = new Date(t.getTime() + i * 864e5), k = n.toISOString().slice(0, 10), wd = n.getUTCDay(); if (wd > 0 && wd < 6 && HOLIDAYS.indexOf(k) < 0) { add = i; break; } }
    return { s: "Closed", l: "Closed · opens in " + fmt(add * 1440 + 570 - m) };
  }
  function badge(sess) { return '<span class="nvx-pill ' + (sess.s === "Open" ? "pos" : sess.s === "Holiday" ? "neg" : "") + '"><i class="dot"></i>' + esc(sess.l) + "</span>"; }

  function stocks() {
    var sess = usSession(new Date());
    $("#sessionBadge").innerHTML = badge(sess);
    $("#sessionTitle").textContent = "US market · " + sess.s;
    function refreshSess() { sess = usSession(new Date()); $("#sessionBadge").innerHTML = badge(sess); $("#sessionTitle").textContent = "US market · " + sess.s; $$(".sess-cell").forEach(function (c) { c.innerHTML = badge(sess); }); }
    setInterval(refreshSess, 60000);

    var movers = STOCKS.slice().sort(function (a, b) { return Math.abs(b.chg) - Math.abs(a.chg); }).slice(0, 4);
    $("#movers").innerHTML = movers.map(function (s) { return '<button type="button" class="nvx-mini" style="text-align:left;width:100%;cursor:pointer" data-s="' + s.sym + '">' + logo(s.sym, true) + '<div class="meta"><div class="n">' + esc(s.name) + '</div><div class="s">' + s.sym + " " + chg(s.chg) + "</div></div>" + sparkFor(s.sym, s.chg) + "</button>"; }).join("");
    $$("#movers [data-s]").forEach(function (b) { b.addEventListener("click", detail); });
    function detail() { toast("Stock detail isn't part of this prototype yet."); }

    var type = "All", sector = "All sectors", q = "";
    var sectors = ["All sectors"].concat(STOCKS.map(function (s) { return s.sector; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort());
    dropdown($("#sectorDrop"), sectors.map(function (s) { return { v: s, l: s }; }), sector, function (v) { sector = v; show(); });
    mountSearch($("#stockSearch"), function (v) { q = v; show(); });

    var T = table($("#stockTable"), {
      aria: "US stocks, ETFs and indices", sort: { key: "vol", dir: -1 }, tpl: "48px minmax(200px,2.2fr) 1fr 1fr 1.1fr 120px 130px minmax(190px,1.4fr)", tplM: "minmax(0,1fr) auto auto",
      onRow: detail,
      empty: '<div class="nvx-empty"><b>No matches</b>No stocks, ETFs or indices match your filters.<button type="button" class="nvx-btn primary sm" id="clear">Clear filters</button></div>',
      cols: [
        { key: "i", label: "#", hide: 1, cell: "idx", render: function (r, i) { return i + 1; } },
        { key: "sym", label: "Stock", sort: 1, cell: "asset", render: function (r) { return logo(r.sym) + '<div class="t"><b>' + esc(r.name) + "</b><span>" + r.sym + " · " + r.type + "</span></div>"; } },
        { key: "price", label: "Price", sort: 1, align: "r", render: function (r) { return '<span class="nvx-num">' + usd(r.price) + "</span>"; } },
        { key: "chg", label: "1D", sort: 1, align: "r", render: function (r) { return chg(r.chg); } },
        { key: "vol", label: "1D volume", sort: 1, align: "r", hide: 1, render: function (r) { return '<span class="nvx-num">' + compact(r.vol) + "</span>"; } },
        { key: "spark", label: "1D chart", align: "r", hide: 1, cell: "spark", render: function (r) { return sparkFor(r.sym, r.chg); } },
        { key: "mk", label: "Markets", hide: 1, render: function (r) { return (r.perp ? '<span class="nvx-pill ink">Perp</span> ' : "") + (r.spot ? '<span class="nvx-pill">Spot</span>' : ""); } },
        { key: "sess", label: "Session", hide: 1, render: function () { return '<span class="sess-cell">' + badge(sess) + "</span>"; } }
      ]
    });
    function show() {
      T.set(STOCKS.filter(function (s) { return (type === "All" || s.type === type) && (sector === "All sectors" || s.sector === sector) && (!q || (s.sym + " " + s.name).toLowerCase().indexOf(q) > -1); }));
      var c = $("#clear"); if (c) c.addEventListener("click", function () { type = "All"; sector = "All sectors"; q = ""; location.reload(); });
    }
    $$("#typeChips .nvx-chip").forEach(function (b) { b.addEventListener("click", function () { type = b.dataset.f; $$("#typeChips .nvx-chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); show(); }); });
    T.skeleton(8); setTimeout(show, 450);
  }

  window.NVX = { $: $, $$: $$, usd: usd, nf2: nf2, susd: susd, sgn: sgn, cls: cls, pct: pct, esc: esc, toast: toast, rng: rng, series: series, dropdown: dropdown, compact: compact };

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    shell();
    var p = document.body.getAttribute("data-nv");
    if (p === "home") home(); else if (p === "portfolio") portfolio(); else if (p === "stocks") stocks();
    $$("[data-toast]").forEach(function (b) { b.addEventListener("click", function () { toast(b.dataset.toast); }); });
  });
})();
