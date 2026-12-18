/* Landing v4 · interactions
   - header docks the hero CTAs once they scroll away (while the hero is on screen)
   - "Get it on your phone" opens a QR popover (Esc / outside click closes)
   - hero: three phones, click a side phone to bring it to the centre
   - cases: auto-advancing pill rail, scripted chat per example, replay + pause
   - everywhere: desktop window and phone stay in sync while in view
   - closing headline follows the selected example
   Names, figures and rates are illustrative. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var root = $('.l4');
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reduce.matches ? 0 : ms); }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var WM = $('[data-wm-src] svg').outerHTML;
  $$('[data-wm]').forEach(function (el) { el.innerHTML = WM; });
  var C = function (n) { return '/assets/brand/coins/' + n + '.svg'; };

  /* ---------------- small drawing helpers ---------------- */
  function spark(pts, w, h, color, fill) {
    var min = Math.min.apply(null, pts), max = Math.max.apply(null, pts), n = pts.length - 1;
    var xy = pts.map(function (p, i) { return [(i / n) * w, h - 4 - ((p - min) / (max - min || 1)) * (h - 8)]; });
    var d = xy.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    var id = 'g' + Math.random().toString(36).slice(2, 7);
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      (fill ? '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".35"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + 'L' + w + ' ' + h + 'L0 ' + h + 'Z" fill="url(#' + id + ')"/>' : '') +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  function ring(pct, color, track) {
    var r = 26, c = 2 * Math.PI * r;
    return '<svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + (track || '#eee') + '" stroke-width="7"/>' +
      '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (c * pct).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 32 32)"/></svg>';
  }
  function donut(parts) {
    var r = 26, c = 2 * Math.PI * r, off = 0;
    return '<svg class="ring" viewBox="0 0 64 64">' + parts.map(function (p) {
      var s = '<circle cx="32" cy="32" r="' + r + '" fill="none" stroke="' + p[1] + '" stroke-width="9" stroke-dasharray="' + (c * p[0] - 1.5).toFixed(1) + ' ' + c.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" transform="rotate(-90 32 32)"/>';
      off += c * p[0]; return s;
    }).join('') + '</svg>';
  }
  function clock(h, m) {
    var ha = (h % 12 + m / 60) * 30, ma = m * 6, ticks = '';
    for (var i = 0; i < 12; i++) ticks += '<line x1="32" y1="6" x2="32" y2="' + (i % 3 ? 9 : 11) + '" stroke="#bbb" stroke-width="1.4" transform="rotate(' + i * 30 + ' 32 32)"/>';
    return '<svg class="clock" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#fff" stroke="#e8e8e8"/>' + ticks +
      '<line x1="32" y1="32" x2="32" y2="17" stroke="#222" stroke-width="2.6" stroke-linecap="round" transform="rotate(' + ha + ' 32 32)"/>' +
      '<line x1="32" y1="32" x2="32" y2="10" stroke="#222" stroke-width="1.8" stroke-linecap="round" transform="rotate(' + ma + ' 32 32)"/>' +
      '<circle cx="32" cy="32" r="2.4" fill="#e0483e"/></svg>';
  }
  var walk = function (seed, n, drift) { var v = 50, out = []; for (var i = 0; i < n; i++) { seed = (seed * 9301 + 49297) % 233280; v += (seed / 233280 - .5) * 9 + (drift || 0); out.push(v); } return out; };

  /* ---------------- hero: three personas ---------------- */
  var PEOPLE = [
    { name: 'Maya', ini: 'M', grad: 'linear-gradient(140deg,#f59a8c,#d9446a)',
      tiles: [
        '<div class="tile dark"><img class="coin" src="' + C('btc') + '" alt=""><div class="big" style="margin-top:auto">$97,410</div><div class="sub">BTC <span class="up">+2.8%</span></div>' + spark(walk(3, 22, .6), 120, 40, '#5fd68e', true) + '</div>',
        '<div class="tile">' + '<div class="k">Earn</div>' + ring(.72, '#5b55c9') + '<div class="center" style="margin-top:4px"><b>8.2%</b> APY</div></div>',
        '<div class="tile lav"><div class="k">Earn balance</div><div class="big">$24,612</div><div class="sub">+$9.48 today</div></div>',
        '<div class="tile"><img class="coin" src="' + C('nvidia') + '" alt=""><div class="big" style="margin-top:auto">NVDAx</div><div class="sub">$141.20 <span class="up">+2.4%</span></div></div>',
        '<div class="tile mint"><div class="k">ETH-PERP · 5x</div><div class="big">+$412.80</div><div class="sub">Long · liq. $2,712</div></div>',
        '<div class="tile">' + '<div class="k">US market</div>' + clock(7, 16) + '<div class="center">Opens in 2h 14m</div></div>'
      ],
      feed: [
        ['btc', 'Bitcoin alert', 'BTC crossed $97,000. Your alert fired.', '2m', 1],
        ['usdc', 'Idle cash', '$2,000 moved to Earn.', '20m', 1],
        ['nvidia', 'NVIDIA', 'Your $10 buy filled at $141.20.', '1h'],
        ['eth', 'ETH-PERP', 'Stop-loss moved to break-even.', '3h'],
        ['spx', 'Weekly S&P 500', 'Friday buy scheduled. $100.', '5h'],
        ['gold', 'Gold', 'Up 1.1% this week.', '1d']
      ] },
    { name: 'Theo', ini: 'T', grad: 'linear-gradient(140deg,#93b0f2,#4a63d6)',
      tiles: [
        '<div class="tile sky"><div class="k">Earning now</div><div class="big">$12,880</div><div class="sub">USDC · 8.2% APY</div></div>',
        '<div class="tile"><div class="k">Yield paid</div><div class="bars" style="color:#4a63d6">' + [30, 42, 38, 55, 48, 62, 70, 66, 78].map(function (h) { return '<i style="height:' + h + '%"></i>'; }).join('') + '</div><div style="margin-top:6px"><b>$88.40</b> this month</div></div>',
        '<div class="tile"><img class="coin" src="' + C('usdc') + '" alt=""><div class="big" style="margin-top:auto">4,200</div><div class="sub">USDC on Base</div></div>',
        '<div class="tile dark"><div class="k">Treasury fund</div><div class="big">4.9%</div><div class="sub">Coupon paid today</div>' + spark(walk(11, 18, .5), 120, 36, '#93b0f2', true) + '</div>',
        '<div class="tile citrus"><div class="k">Auto-save</div><div class="big">$50</div><div class="sub">every payday</div></div>',
        '<div class="tile">' + '<div class="k">Allocation</div>' + donut([[.55, '#4a63d6'], [.25, '#a9a2ef'], [.2, '#e7c25a']]) + '<div class="center">55% Earn</div></div>'
      ],
      feed: [
        ['usdc', 'Deposit arrived', '500 USDC landed on Base.', '5m', 1],
        ['usdc', 'Yield paid', '+$9.48 USDC to your Earn balance.', '20m', 1],
        ['spx', 'Treasury fund', 'Coupon paid: $14.20.', '1h'],
        ['usdt', 'Swap', '300 USDT converted to USDC.', '4h'],
        ['gold', 'Gold', 'Rebalanced to 20% of savings.', '5h'],
        ['usdc', 'Auto-save', '$50 moved after payday.', '1d']
      ] },
    { name: 'Sam', ini: 'S', grad: 'linear-gradient(140deg,#e7c25a,#3fa66a)',
      tiles: [
        '<div class="tile dark"><img class="coin" src="' + C('spx') + '" alt=""><div class="big" style="margin-top:auto">S&amp;P 500</div><div class="sub"><span class="up">+14.2%</span> this year</div>' + spark(walk(7, 22, .9), 120, 40, '#5fd68e', true) + '</div>',
        '<div class="tile citrus"><div class="k">Pre-IPO</div><div class="big">New deal</div><div class="sub">Allocation open · 3 days</div></div>',
        '<div class="tile">' + '<div class="k">Portfolio</div>' + donut([[.4, '#111'], [.3, '#5fb985'], [.18, '#a9a2ef'], [.12, '#e7c25a']]) + '<div class="center">$48,210</div></div>',
        '<div class="tile"><img class="coin" src="' + C('apple') + '" alt=""><div class="big" style="margin-top:auto">AAPLx</div><div class="sub">$229.80 <span class="up">+0.9%</span></div></div>',
        '<div class="tile mint"><div class="k">Following</div><div class="big">12 traders</div><div class="sub">3 new trades today</div></div>',
        '<div class="tile lav"><div class="k">Recurring</div><div class="big">Fridays</div><div class="sub">$100 into S&amp;P 500</div></div>'
      ],
      feed: [
        ['spx', 'Weekly S&P 500', 'Friday buy filled. $100.', '5m', 1],
        ['apple', 'Apple', 'Earnings next Thursday.', '25m', 1],
        ['tesla', 'Following', 'A trader you follow bought TSLAx.', '1h'],
        ['ndx', 'Nasdaq 100', 'Up 1.8% this week.', '3h'],
        ['gold', 'Gold', 'Hedge back to 12% of portfolio.', '1d'],
        ['nvidia', 'NVIDIA', 'Up 2.4% since your last buy.', '1d']
      ] }
  ];

  function homeScreen(p) {
    return '<div class="island"></div><div class="home"><div class="home-top">' + WM + '<span class="avatar" style="background:' + p.grad + '">' + p.ini + '</span></div>' +
      '<div class="tiles stagger">' + p.tiles.join('') + '</div>' +
      '<div class="feed stagger">' + p.feed.map(function (f) {
        return '<div class="item' + (f[4] ? ' new' : '') + '"><span class="ic"><img src="' + C(f[0]) + '" alt=""></span><div><b>' + esc(f[1]) + '</b><span>' + esc(f[2]) + '</span></div><time>' + f[3] + '</time></div>';
      }).join('') + '</div></div>';
  }
  function play(container) {
    $$('.stagger', container).forEach(function (s) {
      s.classList.remove('go'); void s.offsetWidth;
      $$(':scope > *', s).forEach(function (c, i) { c.style.animationDelay = (s.classList.contains('tiles') ? i * 70 : 260 + i * 90) + 'ms'; });
      s.classList.add('go');
    });
  }

  var stage = $('[data-stage]');
  var slots = PEOPLE.map(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'slot tap';
    b.setAttribute('aria-label', 'Show ' + p.name + '’s Novra home');
    b.innerHTML = '<div class="phone"><div class="screen">' + homeScreen(p) + '</div></div>';
    stage.appendChild(b);
    return b;
  });
  var centre = 0;
  function layout(first) {
    slots.forEach(function (s, i) {
      var pos = ((i - centre + 4) % 3) - 1; // -1, 0, 1
      s.dataset.pos = pos;
      s.setAttribute('aria-pressed', pos === 0 ? 'true' : 'false');
      s.tabIndex = pos === 0 ? -1 : 0;
    });
    play(slots[centre]);
    if (first) slots.forEach(function (s, i) { if (i !== centre) play(s); });
  }
  slots.forEach(function (s, i) { s.addEventListener('click', function () { if (i !== centre) { centre = i; layout(); } }); });
  layout(true);

  /* ---------------- hero headline: letters pop into icons ---------------- */
  (function titleFx() {
    var h1 = $('.hero h1.fx');
    if (!h1) return;
    var ICONS = ['calendar', 'chat', 'espresso', 'table', 'headphones', 'heart', 'ticket', 'camera', 'popcorn', 'star']
      .map(function (n) { return '/assets/landing4/icons/' + n + '.webp'; });
    ICONS.forEach(function (src) { var im = new Image(); im.src = src; });
    var deck = [], chars = [], mode = '';
    var HOLD = 600, RADIUS = .3; // ms an icon stays after the pointer leaves; reach in em
    h1.setAttribute('aria-label', h1.textContent.trim());

    function draw() {
      var m = matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
      if (m === mode) return measure();
      mode = m; chars = [];
      h1.innerHTML = h1.dataset[m].split('|').map(function (line) {
        return '<span class="ln" aria-hidden="true">' + line.split(' ').map(function (word) {
          return '<span class="w">' + word.split('').map(function (c) { return '<span class="ch"><i class="g">' + esc(c) + '</i></span>'; }).join('') + '</span>';
        }).join(' ') + '</span>';
      }).join('');
      chars = $$('.ch', h1);
      measure();
    }
    function measure() {
      var em = parseFloat(getComputedStyle(h1).fontSize);
      chars.forEach(function (ch) {
        ch.style.removeProperty('--w');
        var w = $('.g', ch).getBoundingClientRect().width;
        ch.style.setProperty('--w', w.toFixed(2) + 'px');
        ch.style.setProperty('--wOn', Math.max(w, em * .82).toFixed(2) + 'px');
      });
    }
    function nextIcon(avoid) {
      if (!deck.length) deck = ICONS.slice().sort(function () { return Math.random() - .5; });
      var src = deck.pop();
      if (src === avoid && deck.length) { var alt = deck.pop(); deck.unshift(src); src = alt; }
      return src;
    }
    function on(ch, hold) {
      clearTimeout(ch._t);
      if (!ch.classList.contains('on')) {
        var o = $('.o', ch);
        if (!o) { o = document.createElement('img'); o.className = 'o'; o.alt = ''; o.draggable = false; ch.appendChild(o); }
        var prev = ch.previousElementSibling && $('.o', ch.previousElementSibling);
        o.src = nextIcon(prev && prev.getAttribute('src'));
        ch.style.setProperty('--r', (Math.random() * 26 - 13).toFixed(1) + 'deg');
        ch.style.setProperty('--r0', (Math.random() * 60 - 30).toFixed(1) + 'deg');
        void o.offsetWidth; // start from the folded pose every time
        ch.classList.add('on');
      }
      ch._t = setTimeout(function () { ch.classList.remove('on'); }, hold || HOLD + Math.random() * 260);
    }
    function hit(x, y, hold) {
      var em = parseFloat(getComputedStyle(h1).fontSize), r = em * RADIUS;
      chars.forEach(function (ch) {
        var b = ch.getBoundingClientRect();
        var dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
        if (dx * dx + dy * dy <= r * r) on(ch, hold);
      });
    }
    var last = null;
    function move(e) {
      // fill the gap between pointer events so a fast swipe doesn't skip letters
      if (last) {
        var dx = e.clientX - last[0], dy = e.clientY - last[1], n = Math.min(12, Math.ceil(Math.hypot(dx, dy) / 14));
        for (var i = 1; i <= n; i++) hit(last[0] + dx * i / n, last[1] + dy * i / n);
      } else hit(e.clientX, e.clientY);
      last = [e.clientX, e.clientY];
    }
    h1.addEventListener('pointermove', move);
    h1.addEventListener('pointerdown', move);
    h1.addEventListener('pointerleave', function () { last = null; });

    // one sweep on load, so the effect shows itself before anyone hovers
    function sweep() {
      if (reduce.matches) return;
      var lines = $$('.ln', h1), t = 0;
      lines.forEach(function (ln, li) {
        var b = ln.getBoundingClientRect(), steps = 22;
        for (var i = 0; i <= steps; i++) (function (i, delay) {
          setTimeout(function () {
            var bb = ln.getBoundingClientRect();
            hit(bb.left + (bb.width * i) / steps, bb.top + bb.height * .5, 240);
          }, delay);
        })(i, t + i * 46);
        t += steps * 46 + 160;
      });
    }

    draw();
    var rt;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { measure(); setTimeout(sweep, 900); });
  })();

  /* ---------------- QR popover ---------------- */
  (function qr() {
    var el = $('[data-qr-code]'), n = 25, seed = 7, cells = '';
    var finder = function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" rx="1.6" fill="#111"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" rx="1" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx=".6" fill="#111"/>'; };
    var inFinder = function (x, y) { return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); };
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      seed = (seed * 9301 + 49297) % 233280;
      if (!inFinder(x, y) && seed / 233280 > .52) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#111"/>';
    }
    el.innerHTML = '<svg viewBox="0 0 25 25" shape-rendering="crispEdges" role="img" aria-label="QR code placeholder">' + cells + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  })();
  var pop = $('#qr-pop'), heroBtn = $('[data-hero-ctas] [data-qr]');
  function openPop(open) {
    pop.classList.toggle('open', open);
    heroBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  $$('[data-qr]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (b.closest('.dock')) { window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); setTimeout(function () { openPop(true); }, reduce.matches ? 0 : 500); return; }
      openPop(!pop.classList.contains('open'));
    });
  });
  $('[data-qr-scroll]').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
    setTimeout(function () { openPop(true); }, reduce.matches ? 0 : 700);
  });
  document.addEventListener('click', function (e) { if (!pop.contains(e.target)) openPop(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop.classList.contains('open')) { openPop(false); heroBtn.focus(); } });
  $('[data-copy]').addEventListener('click', function (e) {
    e.preventDefault();
    var span = $('span', this), url = location.origin + '/v2/';
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { span.textContent = 'Copied'; }, function () { span.textContent = url; });
    setTimeout(function () { span.textContent = 'Copy link'; }, 1800);
  });

  /* ---------------- header dock ---------------- */
  var heroCtas = $('[data-hero-ctas]'), hero = $('.hero'), dock = $('.dock');
  var ctaGone = false, heroOn = true;
  function syncDock() {
    var on = ctaGone && heroOn;
    root.classList.toggle('docked', on);
    dock.setAttribute('aria-hidden', on ? 'false' : 'true');
    $$('a,button', dock).forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    if (ctaGone) openPop(false);
  }
  var dockRaf = 0;
  function onScroll() {
    if (dockRaf) return;
    dockRaf = requestAnimationFrame(function () {
      dockRaf = 0;
      var was = ctaGone && heroOn;
      ctaGone = heroCtas.getBoundingClientRect().bottom < 80;
      heroOn = hero.getBoundingClientRect().bottom > innerHeight * .55;
      if (was !== (ctaGone && heroOn)) syncDock();
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- reveal on scroll ---------------- */
  var rio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); rio.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal]').forEach(function (el) { rio.observe(el); });

  /* ---------------- cases ---------------- */
  var dots = '<span class="dot"></span>';
  function chart(pts, color, limit) {
    var w = 260, h = 86, min = Math.min.apply(null, pts.concat(limit || 1e9)), max = Math.max.apply(null, pts), n = pts.length - 1;
    var y = function (v) { return h - 8 - ((v - min) / (max - min || 1)) * (h - 16); };
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + ((i / n) * w).toFixed(1) + ' ' + y(p).toFixed(1); }).join('');
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      (limit ? '<line x1="0" x2="' + w + '" y1="' + y(limit) + '" y2="' + y(limit) + '" stroke="#3b82f6" stroke-dasharray="3 4" stroke-width="1.2"/>' : '') +
      '<path class="ln" pathLength="600" d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  var CASES = [
    { key: 'idle', label: 'Idle cash', icon: 'usdc', word: 'idle cash', title: 'Idle cash',
      msgs: [['n', 'Your deposit of 2,000 USDC just landed on Base.'], ['n', 'It’s been sitting idle for 3 days. Want me to move it to Earn? It stays available to trade.'], ['m', 'Yes, move it.'], ['n', 'Done. Your $2,000 is earning now.']],
      card: function () { return '<div class="rc"><div class="rc-hero" style="background:linear-gradient(150deg,#5b55c9,#a9a2ef 60%,#e3def9)"><div class="k">Earn balance</div><h4>$<span class="tick" data-tick="24612.40" data-rate="0.004">24,612.40</span></h4><p>+$9.48 today · paid daily</p></div><div class="rc-body"><div class="rc-row"><em>APY</em><b>8.2% variable</b></div><div class="rc-row"><em>Just added</em><b>$2,000.00</b></div><div class="rc-row"><em>Withdraw</em><b>Anytime</b></div></div></div>'; } },
    { key: 'dip', label: 'Next dip', icon: 'btc', word: 'next dip', title: 'Bitcoin',
      msgs: [['m', 'Tell me if Bitcoin drops below $90k.'], ['n', 'Alert set. Want me to buy $250 if it gets there?'], ['m', 'Yes please.'], ['n', 'Limit order ready. Every fee is shown before you sign.']],
      card: function () { return '<div class="rc"><div class="rc-body" style="padding-top:14px"><div style="display:flex;align-items:center;gap:8px"><img src="' + C('btc') + '" width="26" height="26" alt=""><div><b style="font-size:13px">Buy BTC</b><div style="color:#8a8a8a">Limit · waiting</div></div><b style="margin-left:auto;font-size:15px">$250</b></div>' + chart([96, 97.4, 95.2, 96.8, 94.1, 95, 93.2, 92.4, 93.6, 91.8, 92.6], '#111', 90) + '<div class="rc-row"><em>Limit price</em><b>$90,000</b></div><div class="rc-row"><em>Est. fee</em><b>$0.38</b></div><div class="rc-row"><em>Now</em><b>$92,610</b></div></div></div>'; } },
    { key: 'stock', label: 'First stock', icon: 'nvidia', word: 'first stock', title: 'NVIDIA',
      msgs: [['m', 'Can I buy NVIDIA with $10?'], ['n', 'Yes. US stocks start from $1, and you own a fraction of a share.'], ['m', 'Buy $10.'], ['n', 'Filled at $141.20. You now own 0.0708 NVDAx.']],
      card: function () { return '<div class="rc"><div class="rc-hero" style="background:linear-gradient(160deg,#2b2f36,#121418)"><div class="k">NVDAx · NVIDIA</div><h4>$141.20</h4><p><span style="color:#5fd68e">+2.4%</span> today</p></div><div class="rc-body">' + chart(walk(21, 26, .7), '#1f9d55') + '<div class="rc-row"><em>You own</em><b>0.0708 NVDAx</b></div><div class="rc-row"><em>Value</em><b>$10.00</b></div></div></div>'; } },
    { key: 'weekly', label: 'Weekly investing', icon: 'spx', word: 'weekly investing', title: 'S&P 500',
      msgs: [['m', 'Put $100 into the S&P 500 every Friday.'], ['n', 'Set. First buy this Friday, then every week after.'], ['n', 'I’ll skip a week if your cash balance runs low, and tell you first.']],
      card: function () { var w = ''; for (var i = 0; i < 16; i++) w += '<i class="' + (i < 6 ? 'done' : '') + '" style="animation-delay:' + i * 80 + 'ms">' + (i < 6 ? '✓' : 'F') + '</i>'; return '<div class="rc"><div class="rc-hero" style="background:linear-gradient(150deg,#3fa66a,#e7c25a 60%,#f2995a)"><div class="k">Recurring buy</div><h4>$100 / week</h4><p>S&amp;P 500 index fund · Fridays</p></div><div class="rc-body"><div class="weeks">' + w + '</div><div class="rc-row"><em>Invested so far</em><b>$600</b></div><div class="rc-row"><em>Next buy</em><b>Friday, 9:30</b></div></div></div>'; } },
    { key: 'perp', label: 'Next trade', icon: 'eth', word: 'next trade', title: 'ETH-PERP',
      msgs: [['m', 'Open a 5x long on ETH with $200.'], ['n', 'Here’s the ticket. Liquidation at $2,712, fee $0.84.'], ['m', 'Add a stop at $2,950.'], ['n', 'Stop added. Position is open.']],
      card: function () { return '<div class="rc"><div class="rc-hero" style="background:linear-gradient(160deg,#eff9f3,#d6f1e2);color:#0b4a26"><div class="k">ETH-PERP · Long 5x</div><h4>+$<span class="tick" data-tick="41.20" data-rate="0.08">41.20</span></h4><p>Unrealised P&amp;L</p></div><div class="rc-body">' + chart(walk(5, 24, 1.1), '#1f9d55') + '<div class="rc-row"><em>Size</em><b>$1,000</b></div><div class="rc-row"><em>Stop-loss</em><b>$2,950</b></div><div class="rc-row"><em>Liquidation</em><b>$2,712</b></div></div></div>'; } },
    { key: 'gold', label: 'Gold hedge', icon: 'gold', word: 'gold hedge', title: 'Portfolio',
      msgs: [['m', 'How much of my portfolio is in gold?'], ['n', '6%. You asked me to keep it near 12%.'], ['m', 'Top it up.'], ['n', 'Bought $1,180 of gold. You’re back at 12%.']],
      card: function () { return '<div class="rc"><div class="rc-body" style="display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:center;padding:16px">' + donut([[.4, '#111'], [.3, '#5fb985'], [.18, '#a9a2ef'], [.12, '#e7c25a']]) + '<div class="legend"><div><i style="background:#111"></i>Stocks<b>40%</b></div><div><i style="background:#5fb985"></i>Earn<b>30%</b></div><div><i style="background:#a9a2ef"></i>Crypto<b>18%</b></div><div><i style="background:#e7c25a"></i>Gold<b>12%</b></div></div></div></div>'; } }
  ];

  var track = $('[data-track]'), rail = track.parentElement, chatEl = $('[data-chat]');
  var COPIES = 3, chips = [];
  for (var k = 0; k < COPIES; k++) CASES.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.dataset.i = i; b.setAttribute('role', 'tab');
    b.innerHTML = '<img src="' + C(c.icon) + '" alt="">' + esc(c.label);
    if (k !== 1) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
    track.appendChild(b); chips.push(b);
  });
  var cur = 0, pos = CASES.length; // index into chips (middle copy)
  function placeTrack(animate) {
    var chip = chips[pos];
    track.classList.toggle('anim', !!animate && !reduce.matches);
    var x = rail.clientWidth / 2 - (chip.offsetLeft + chip.offsetWidth / 2);
    track.style.transform = 'translateX(' + x + 'px)';
    chips.forEach(function (c, i) {
      var on = i === pos; c.classList.toggle('on', on); c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function select(i, fromChipPos) {
    cur = (i + CASES.length) % CASES.length;
    var N = CASES.length, d = ((cur - pos % N) + N) % N; if (d > N / 2) d -= N;
    var target = fromChipPos != null ? fromChipPos : pos + d;
    pos = target; placeTrack(true);
    // after the slide, jump back into the middle copy without animating
    clearTimeout(select.t);
    select.t = setTimeout(function () {
      var mid = CASES.length + cur;
      if (pos !== mid) { pos = mid; placeTrack(false); }
    }, reduce.matches ? 0 : 820);
    setWord(CASES[cur].word);
    run();
  }
  chips.forEach(function (c, i) { c.addEventListener('click', function () { var ci = +c.dataset.i; if (ci === cur && i === pos) { run(); return; } select(ci, i); }); });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(cur + (e.key === 'ArrowRight' ? 1 : -1)); chips[CASES.length + cur].focus(); }
  });
  addEventListener('resize', function () { placeTrack(false); });

  var word = $('[data-closing-word]');
  function setWord(w) {
    if (word.textContent === w) return;
    word.classList.add('out');
    setTimeout(function () { word.textContent = w; word.classList.remove('out'); }, reduce.matches ? 0 : 320);
  }

  function chatTop(c) {
    return '<div class="island"></div><div class="chat"><div class="chat-top"><span class="rb"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 3 5 8l5 5"/></svg></span>' +
      '<span class="who"><img src="' + C(c.icon) + '" alt="">' + esc(c.title) + '</span>' +
      '<span class="rb"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="6.5" cy="5.5" r="2.5"/><path d="M2 13.5c.6-2.4 2.3-3.6 4.5-3.6s3.9 1.2 4.5 3.6M12.5 5v4M10.5 7h4"/></svg></span></div>' +
      '<div class="thread"><div class="thread-in"><div class="stamp">Today 9:41 AM</div></div></div></div>';
  }
  function msgHTML(m, isNew) {
    return m[0] === 'm'
      ? '<div class="msg me' + (isNew ? ' new' : '') + '"><div><div class="nm" style="text-align:right;margin-right:4px">You</div><span class="bub">' + esc(m[1]) + '</span></div></div>'
      : '<div class="msg' + (isNew ? ' new' : '') + '">' + dots + '<div><div class="nm">Novra</div><span class="bub">' + esc(m[1]) + '</span></div></div>';
  }
  function staticChat(c) { // side phones: the finished state, no motion
    var t = chatTop(c);
    return t.replace('<div class="stamp">Today 9:41 AM</div>', '<div class="stamp">Today 9:41 AM</div>' + c.msgs.map(function (m) { return msgHTML(m).replace('class="msg', 'style="opacity:1;transform:none;animation:none" class="msg'); }).join('') + '<div style="margin-top:12px">' + c.card() + '</div>');
  }

  var token = 0, paused = false, resumeFns = [], playing = false, visible = false;
  function gate() { return paused ? new Promise(function (r) { resumeFns.push(r); }) : Promise.resolve(); }
  async function step(ms, my) { var end = ms; while (end > 0) { await wait(Math.min(end, 100)); if (my !== token) throw 0; await gate(); if (my !== token) throw 0; end -= 100; } }
  function scrollThread(inner) {
    var box = inner.parentElement, over = inner.scrollHeight - 120 - box.clientHeight + 40;
    inner.style.transform = over > 0 ? 'translateY(' + (-over) + 'px)' : '';
  }
  async function run() {
    var my = ++token, c = CASES[cur];
    playing = true;
    chatEl.innerHTML = chatTop(c);
    $('[data-side="l"]').innerHTML = staticChat(CASES[(cur + CASES.length - 1) % CASES.length]);
    $('[data-side="r"]').innerHTML = staticChat(CASES[(cur + 1) % CASES.length]);
    var inner = $('.thread-in', chatEl);
    try {
      await step(500, my);
      for (var i = 0; i < c.msgs.length; i++) {
        var m = c.msgs[i];
        if (m[0] === 'n') {
          var t = document.createElement('div');
          t.className = 'msg'; t.innerHTML = dots + '<div><div class="nm">Novra</div><span class="bub typing"><i></i><i></i><i></i></span></div>';
          inner.appendChild(t); scrollThread(inner);
          await step(900 + Math.min(m[1].length * 12, 700), my);
          t.outerHTML = msgHTML(m);
        } else {
          await step(450, my);
          inner.insertAdjacentHTML('beforeend', msgHTML(m));
        }
        scrollThread(inner);
        await step(m[0] === 'm' ? 650 : 900, my);
      }
      var card = document.createElement('div');
      card.className = 'card-in'; card.innerHTML = c.card();
      inner.appendChild(card); scrollThread(inner);
      startTicks(card, my);
      await step(5200, my);
      playing = false;
      if (visible && !paused) select(cur + 1);
    } catch (e) { /* superseded by a newer run */ }
  }
  function startTicks(scope, my) {
    $$('[data-tick]', scope).forEach(function (el) {
      var v = parseFloat(el.dataset.tick), r = parseFloat(el.dataset.rate);
      (function loop() { if (my !== token) return; if (!paused && !reduce.matches) { v += r * (0.6 + Math.random() * 0.8); el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); } setTimeout(loop, 120); })();
    });
    $$('.tick-sec', scope).forEach(function (el) {
      var s = 59; (function loop() { if (my !== token) return; if (!paused && !reduce.matches) { s = (s + 59) % 60; el.textContent = String(s).padStart(2, '0'); } setTimeout(loop, 1000); })();
    });
  }

  var pauseBtn = $('[data-pause]');
  function setPaused(p) {
    paused = p;
    pauseBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
    $('[data-ico-pause]', pauseBtn).hidden = p; $('[data-ico-play]', pauseBtn).hidden = !p;
    if (!p) { var f = resumeFns; resumeFns = []; f.forEach(function (fn) { fn(); }); if (!playing && visible) select(cur + 1); }
  }
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('[data-replay]').addEventListener('click', function () { if (paused) setPaused(false); run(); });

  var started = false;
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !started) { started = true; playing = true; requestAnimationFrame(function () { placeTrack(false); run(); }); }
    else if (visible && !playing && !paused) select(cur + 1);
  }, { threshold: .25 }).observe($('.cstage'));
  // render a still state until it scrolls in
  placeTrack(false);
  chatEl.innerHTML = staticChat(CASES[0]);
  $('[data-side="l"]').innerHTML = staticChat(CASES[CASES.length - 1]);
  $('[data-side="r"]').innerHTML = staticChat(CASES[1]);
  // pause the demo while the tab is hidden
  document.addEventListener('visibilitychange', function () { if (document.hidden && !paused) { setPaused(true); setPaused.auto = true; } else if (!document.hidden && setPaused.auto) { setPaused.auto = false; setPaused(false); } });
  if (reduce.matches) setPaused(true);
  reduce.addEventListener && reduce.addEventListener('change', function () { setPaused(reduce.matches); });

  /* ---------------- everywhere: desktop + phone in sync ---------------- */
  var dev = $('[data-devices]');
  var SIDE = [['novra', 'Novra', 'I keep everything in one place.', '5m'], ['btc', 'Bitcoin', 'Limit order ready at $90k.', 'now', 1], ['usdc', 'Idle cash', '$2,000 is earning now.', '20m'], ['nvidia', 'NVIDIA', 'Filled at $141.20.', '1h'], ['spx', 'Weekly S&P 500', 'Friday buy scheduled.', '3h'], ['eth', 'ETH-PERP', 'Stop added at $2,950.', '5h'], ['gold', 'Gold hedge', 'Back at 12%.', '1d']];
  var BASE = [['m', 'Tell me if Bitcoin drops below $90k.'], ['n', 'Alert set. Want me to buy $250 if it gets there?'], ['m', 'Yes please.'], ['n', 'Limit order ready. Every fee is shown before you sign.']];
  var LOOP = [
    [['m', 'Make it $500.'], ['n', 'Updated to $500. Est. fee $0.76.']],
    [['m', 'And alert me at $85k too.'], ['n', 'Second alert set at $85,000.']],
    [['m', 'Cancel the $85k alert.'], ['n', 'Cancelled. Your $90k order is still on.']]
  ];
  dev.innerHTML =
    '<div class="win" aria-hidden="true"><aside><div class="wt">' + WM.replace('<svg ', '<svg class="wm" ') + '<span class="lights"><i></i><i></i><i></i></span></div><div class="search">Search</div>' +
    SIDE.map(function (s, i) {
      var ic = s[0] === 'novra' ? '<span class="o" style="background:radial-gradient(circle at 35% 30%,#a9a2ef,#4a63d6 55%,#1c2a6b)"></span>' : '<img src="' + C(s[0]) + '" alt="">';
      return '<div class="ch' + (i === 1 ? ' on' : '') + '">' + ic + '<div><b>' + esc(s[1]) + '</b><span>' + esc(s[2]) + '</span></div><time>' + s[3] + '</time></div>';
    }).join('') + '</aside><main><div class="wtop"><span class="who"><img src="' + C('btc') + '" alt="">Bitcoin</span></div><div class="wthread" data-wt></div>' +
    '<div class="compose"><span class="txt" data-wtxt></span><span class="send" data-wsend><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5"/></svg></span></div></main></div>' +
    '<div class="sync" data-sync><i></i>Synced to your phone</div>' +
    '<div class="mini" aria-hidden="true"><div class="phone"><div class="screen"><div class="island"></div><div class="chat"><div class="chat-top"><span class="rb"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10 3 5 8l5 5"/></svg></span><span class="who"><img src="' + C('btc') + '" alt="">Bitcoin</span><span class="rb" style="visibility:hidden"></span></div><div class="pthread" data-pt></div><div class="compose"><span class="txt"></span><span class="send"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5"/></svg></span></div></div></div></div></div>' +
    '<p class="vh">A desktop window and a phone show the same Bitcoin conversation. A message typed on the computer appears on the phone a moment later.</p>';
  var wt = $('[data-wt]', dev), pt = $('[data-pt]', dev), wtxt = $('[data-wtxt]', dev), wsend = $('[data-wsend]', dev), sync = $('[data-sync]', dev);
  function fill() { var h = BASE.map(function (m) { return msgHTML(m); }).join(''); wt.innerHTML = h; pt.innerHTML = h; }
  function trim(el) { while (el.children.length > 6) el.removeChild(el.firstChild); }
  fill();
  var devOn = false, devTok = 0;
  async function devLoop() {
    var my = ++devTok, li = 0;
    var alive = function () { return my === devTok && devOn; };
    while (alive()) {
      var pair = LOOP[li++ % LOOP.length];
      await wait(1600); if (!alive()) return;
      wtxt.innerHTML = '<span class="caret"></span>';
      for (var i = 1; i <= pair[0][1].length; i++) { wtxt.innerHTML = esc(pair[0][1].slice(0, i)) + '<span class="caret"></span>'; await wait(45 + Math.random() * 40); if (!alive()) return; }
      await wait(350); wsend.classList.add('hit'); await wait(160); wsend.classList.remove('hit');
      wtxt.innerHTML = '';
      wt.insertAdjacentHTML('beforeend', msgHTML(pair[0], true)); trim(wt);
      await wait(500); if (!alive()) return;
      pt.insertAdjacentHTML('beforeend', msgHTML(pair[0], true)); trim(pt);
      sync.classList.add('on'); setTimeout(function () { sync.classList.remove('on'); }, 1500);
      await wait(1100); if (!alive()) return;
      wt.insertAdjacentHTML('beforeend', msgHTML(pair[1], true)); trim(wt);
      pt.insertAdjacentHTML('beforeend', msgHTML(pair[1], true)); trim(pt);
      await wait(2600);
      if (li % LOOP.length === 0) { fill(); }
    }
  }
  new IntersectionObserver(function (es) {
    devOn = es[0].isIntersecting && !reduce.matches;
    if (devOn) devLoop(); else devTok++;
  }, { threshold: .35 }).observe(dev);
})();
