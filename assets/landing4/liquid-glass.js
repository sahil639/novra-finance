/* Liquid glass · a refracting glass material for buttons, cards and the phone frame.

   How it works: for each surface we draw a displacement map (red = x, green = y,
   128 = no shift) from the shape's rounded-rect distance field, wrap it in an SVG
   filter (feImage + feDisplacementMap, with a slight per-channel split for
   chromatic fringing) and apply it as `backdrop-filter: url(#id)`, so whatever
   sits behind the surface bends at its edges like thick glass.

   Only Chromium can apply SVG filters to the backdrop. Elsewhere the same layers
   render as frosted glass (blur + milky face + chrome hairline), no refraction.

   API (window.LiquidGlass):
     surface(el, {bezel, strength})  pill / card: edges magnify outward
     ring(el, {bezel, strength})     a hollow frame: both edges of the rim bend
*/
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  var REFRACT = brands.some(function (b) { return /Chromium/.test(b.brand); }) &&
    window.CSS && CSS.supports('backdrop-filter', 'url(#a)');
  document.documentElement.classList.toggle('lg-refract', REFRACT);

  var defs = null, cache = {}, uid = 0;
  function root() {
    if (defs) return defs;
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('aria-hidden', 'true');
    s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    defs = document.createElementNS(NS, 'defs');
    s.appendChild(defs);
    document.body.appendChild(s);
    return defs;
  }

  /* distance inside a rounded rect (positive inside) and its outward normal */
  function sdf(px, py, hw, hh, r) {
    var ax = Math.abs(px), ay = Math.abs(py), qx = ax - (hw - r), qy = ay - (hh - r), d, nx, ny;
    if (qx > 0 && qy > 0) { var l = Math.hypot(qx, qy) || 1; d = r - l; nx = qx / l; ny = qy / l; }
    else if (qx > qy) { d = hw - ax; nx = 1; ny = 0; }
    else { d = hh - ay; nx = 0; ny = 1; }
    return [d, px < 0 ? -nx : nx, py < 0 ? -ny : ny];
  }

  function drawMap(w, h, r, profile, res) {
    var W = Math.max(2, Math.round(w * res)), H = Math.max(2, Math.round(h * res));
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d'), img = ctx.createImageData(W, H), p = img.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var s = sdf((x + .5) / res - w / 2, (y + .5) / res - h / 2, w / 2, h / 2, r);
      var m = profile(s[0]), i = (y * W + x) * 4;
      p[i] = 128 + s[1] * m * 127; p[i + 1] = 128 + s[2] * m * 127; p[i + 2] = 128; p[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  var KEEP = { R: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', G: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', B: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' };
  function filter(key, w, h, url, scale) {
    if (cache[key]) return cache[key];
    var id = 'lg' + (++uid);
    var f = el('filter', { id: id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, root());
    el('feImage', { href: url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }, f);
    // a touch of chromatic split: red bends least, blue most
    [['R', 1], ['G', 1.05], ['B', 1.1]].forEach(function (c) {
      el('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: (scale * c[1]).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + c[0] }, f);
      el('feColorMatrix', { in: 'd' + c[0], type: 'matrix', values: KEEP[c[0]], result: 'c' + c[0] }, f);
    });
    el('feBlend', { in: 'cR', in2: 'cG', mode: 'screen', result: 'rg' }, f);
    el('feBlend', { in: 'rg', in2: 'cB', mode: 'screen' }, f);
    return (cache[key] = id);
  }

  function radius(node, w, h) {
    var r = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
    return Math.min(r, w / 2, h / 2);
  }

  function rrPath(x, y, w, h, r) {
    return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + r) +
      'V' + (y + h - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + w - r) + ' ' + (y + h) +
      'H' + (x + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + (y + h - r) +
      'V' + (y + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + y + 'Z';
  }

  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { e.target._lg && e.target._lg(); }); }) : null;
  function watch(node, fn) { node._lg = fn; fn(); if (ro) ro.observe(node); }

  /* A control or card: material layers sit behind the content. */
  function surface(node, opts) {
    opts = opts || {};
    if (node.dataset.liquidGlass != null) return node;
    node.dataset.liquidGlass = '';
    node.classList.add('liquid');
    var m = document.createElement('span');
    m.className = 'lg-material'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<span class="lg-backdrop"></span><span class="lg-optics"></span><span class="lg-frost"></span>';
    node.insertBefore(m, node.firstChild);
    if (!REFRACT) return node;
    var optics = m.children[1];
    watch(node, function () {
      var w = node.offsetWidth, h = node.offsetHeight;
      if (!w || !h) return;
      var r = radius(node, w, h), bez = Math.min(opts.bezel || 16, h / 2, w / 2), s = opts.strength || 26;
      var key = 's' + w + 'x' + h + 'r' + Math.round(r) + 'b' + bez + 's' + s;
      var id = cache[key] || filter(key, w, h, drawMap(w, h, r, function (d) {
        if (d <= 0) return 0;
        var u = d / bez; return u >= 1 ? 0 : Math.pow(1 - u, 2.2);
      }, w * h > 120000 ? .5 : 1), s);
      optics.style.backdropFilter = 'url(#' + id + ') blur(.4px) saturate(1.35)';
    });
    return node;
  }

  /* A hollow frame (the phone bezel): masked to the rim, both edges bend. */
  function ring(node, opts) {
    opts = opts || {};
    node.classList.add('lg-ring');
    watch(node, function () {
      var w = node.offsetWidth, h = node.offsetHeight;
      if (!w || !h) return;
      var r = radius(node, w, h), b = opts.bezel || 15, ri = Math.max(0, r - b);
      var mask = 'url("data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><path fill-rule="evenodd" d="' +
        rrPath(0, 0, w, h, r) + rrPath(b, b, w - 2 * b, h - 2 * b, ri) + '"/></svg>') + '")';
      node.style.webkitMaskImage = node.style.maskImage = mask;
      node.style.webkitMaskSize = node.style.maskSize = '100% 100%';
      if (!REFRACT) return;
      var s = opts.strength || 34, key = 'r' + w + 'x' + h + 'r' + Math.round(r) + 'b' + b + 's' + s;
      var id = cache[key] || filter(key, w, h, drawMap(w, h, r, function (d) {
        if (d <= 0 || d >= b) return 0;
        var t = 1 - 2 * d / b; // +1 at the outer edge, -1 at the inner edge
        return (t < 0 ? -1 : 1) * Math.pow(Math.abs(t), 1.6);
      }, .5), s);
      node.style.backdropFilter = 'url(#' + id + ') blur(.6px) saturate(1.3) brightness(1.04)';
    });
    return node;
  }

  window.LiquidGlass = { refract: REFRACT, surface: surface, ring: ring };
})();
