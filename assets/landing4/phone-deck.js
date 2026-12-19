/* Phone deck · a row of whole phones you swipe like a stack of cards.

   The centre phone is grabbable (its rim turns blue on hover). Dragging it
   sideways carries the whole device: it tilts in 3D, shrinks, blurs and drops
   behind as it becomes a side phone, while the next phone slides in over it.
   Release snaps to the nearest phone (a flick carries further); a tap on a side
   phone brings it in; arrow keys work when the deck has focus.

   new PhoneDeck(host, {
     items: [{ name, html, bare }],  // bare: no top padding inside the screen
     pw: 404,                        // phone width in px
     side: 220,                      // how far a side phone sits from centre
     autoplay: 0,                    // ms between automatic moves (0 = off)
     canAutoplay: fn -> bool,        // extra gate for autoplay
     onChange: fn(index),            // a new phone is heading for the centre
     onMove: fn(pos)                 // every frame, continuous position
   })
   deck.go(index | pos, ms), deck.goTo(index), deck.index, deck.screens[]
*/
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function PhoneDeck(host, o) {
    var self = this, N = o.items.length, side = o.side || 220;
    this.N = N; this.index = 0; this.pos = 0;
    var dragging = false, hovering = false, focusIn = false, onScreen = true, anim = 0, last = Date.now();

    host.classList.add('deck-host');
    host.tabIndex = 0;
    host.setAttribute('role', 'region');
    host.setAttribute('aria-roledescription', 'carousel');
    if (o.label) host.setAttribute('aria-label', o.label);

    var wrap = document.createElement('div');
    wrap.className = 'gwrap deck';
    if (o.pw) wrap.style.setProperty('--pw', o.pw + 'px');
    wrap.innerHTML = o.items.map(function (it, i) {
      return '<div class="dev" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + N + ': ' + it.name + '">' +
        '<div class="gs"><div class="scr' + (it.bare ? ' bare' : '') + '">' + (it.html || '') + '</div></div>' +
        '<div class="gframe" aria-hidden="true"><div class="g-ring"></div><div class="g-rim"></div><div class="g-hole"></div><div class="island"></div></div></div>';
    }).join('');
    host.insertBefore(wrap, host.firstChild);
    var devs = Array.prototype.slice.call(wrap.children);
    this.devs = devs;
    this.screens = devs.map(function (d) { return d.querySelector('.scr'); });
    if (window.LiquidGlass) devs.forEach(function (d) { LiquidGlass.ring(d.querySelector('.g-ring'), { bezel: 15, strength: 38 }); });

    var wrapD = function (d) { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
    var stepPx = function () { return side * 1.35; };

    function render() {
      var p = self.pos;
      devs.forEach(function (el, i) {
        var d = wrapD(i - p), a = Math.abs(d);
        if (a > 1.6) { el.style.visibility = 'hidden'; return; }
        el.style.visibility = '';
        var c = Math.min(a, 1), s = d < 0 ? -1 : 1;
        var lift = Math.sin(Math.PI * c);                    // 0 at rest, 1 mid-flight
        var x = s * (side * c + Math.max(0, a - 1) * side * .5);
        el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + (c * 22).toFixed(2) + 'px,0) rotateY(' + (-s * lift * 16).toFixed(2) + 'deg) rotate(' + (s * lift * 5.5).toFixed(2) + 'deg) scale(' + (1 - c * .1).toFixed(4) + ')';
        var blur = Math.pow(c, 2) * 9;
        el.style.filter = blur > .25 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
        el.style.opacity = (1 - c * .42).toFixed(3);
        el.style.zIndex = String(100 - Math.round(a * 20));
        var centre = a < .5;
        el.classList.toggle('is-centre', centre);
        el.setAttribute('aria-hidden', centre ? 'false' : 'true');
      });
      if (o.onMove) o.onMove(p);
    }
    this.render = render;

    this.go = function (target, dur) {
      target = Math.round(target);
      var from = self.pos, t0 = performance.now(), D = reduce.matches ? 1 : (dur || 820);
      var ni = ((target % N) + N) % N;
      if (ni !== self.index || !self.started) { self.index = ni; self.started = true; if (o.onChange) o.onChange(ni); }
      cancelAnimationFrame(anim);
      (function frame(now) {
        var t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 4);
        self.pos = from + (target - from) * e; render();
        if (t < 1) anim = requestAnimationFrame(frame);
        else { self.pos = ((target % N) + N) % N; render(); }
      })(t0);
      last = Date.now();
    };
    /* shortest way round to an index */
    this.goTo = function (i, dur) { self.go(Math.round(self.pos) + wrapD(i - Math.round(self.pos)), dur); };
    this.next = function () { self.go(Math.round(self.pos) + 1); };
    this.touch = function () { last = Date.now(); };

    // drag
    var sx = 0, sp = 0, lx = 0, lt = 0, vel = 0, moved = false, pid = null;
    host.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button, a, .no-drag')) return;
      dragging = true; moved = false; pid = e.pointerId;
      sx = lx = e.clientX; sp = self.pos; lt = performance.now(); vel = 0;
    });
    host.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) {
        moved = true; cancelAnimationFrame(anim); sp = self.pos;
        host.classList.add('dragging');
        try { host.setPointerCapture(pid); } catch (er) { /* fine */ }
      }
      if (!moved) return;
      var now = performance.now();
      vel = .75 * vel + .25 * ((e.clientX - lx) / Math.max(1, now - lt));
      lx = e.clientX; lt = now;
      self.pos = sp - dx / stepPx(); render();
    });
    function release(e) {
      if (!dragging || (e && e.pointerId !== pid)) return;
      dragging = false; host.classList.remove('dragging');
      if (!moved) {
        var hit = e && document.elementFromPoint(e.clientX, e.clientY), dv = hit && hit.closest && hit.closest('.dev');
        if (dv) { var d = wrapD(devs.indexOf(dv) - self.pos); if (Math.abs(d) > .5) self.go(self.pos + Math.round(d), 700); }
        return;
      }
      var proj = self.pos - (vel * 160) / stepPx();
      var base = Math.round(sp);
      self.go(Math.max(base - 2, Math.min(base + 2, Math.round(proj))), 680);
    }
    host.addEventListener('pointerup', release);
    host.addEventListener('pointercancel', release);
    host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    host.addEventListener('pointerleave', function () { hovering = false; });
    host.addEventListener('focusin', function () { focusIn = true; });
    host.addEventListener('focusout', function () { focusIn = false; });
    host.addEventListener('dragstart', function (e) { e.preventDefault(); });
    host.addEventListener('keydown', function (e) {
      if (e.target !== host) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); self.go(Math.round(self.pos) + (e.key === 'ArrowRight' ? 1 : -1), 680); }
    });
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }, { threshold: .2 }).observe(host);
    this.busy = function () { return dragging || hovering || focusIn || !onScreen || document.hidden; };

    if (o.autoplay) setInterval(function () {
      if (self.busy() || (o.canAutoplay && !o.canAutoplay())) { if (dragging || hovering) last = Date.now(); return; }
      if (Date.now() - last > o.autoplay) self.next();
    }, 200);

    addEventListener('resize', render);
    render();
  }
  window.PhoneDeck = PhoneDeck;
})();
