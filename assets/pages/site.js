/* Motion and interactions for /site and /site-safe. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raf = (fn) => { let t = 0; return () => { if (!t) t = requestAnimationFrame(() => { t = 0; fn(); }); }; };

  /* Split headings into masked words */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span style="--i:${i++}">${w}</span></span>`).join(' ');
  });

  /* Count-up numbers */
  const fmt = (v, dec) => v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    if (reduce || to === 0) { el.textContent = fmt(to, dec); return; }
    const dur = 1800, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e, dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* Scroll reveals */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      $$('[data-count]', en.target).forEach(countUp);
      if (en.target.matches('[data-count]')) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  $$('.rv, .rv-fade, [data-split], .st-stat, .sf-hero-stats, .sf-spot-card, .ln:not([data-hero] .ln)').forEach((el) => io.observe(el));

  /* Hero entrance */
  const hero = $('[data-hero]');
  if (hero) requestAnimationFrame(() => setTimeout(() => {
    hero.classList.add('in');
    $$('.rv, .st-visual', hero).forEach((el) => el.classList.add('in'));
    $$('[data-count]', hero).forEach((el) => setTimeout(() => countUp(el), 600));
  }, 60));

  /* Nav: solid after scroll, hides on scroll down, burger */
  const nav = $('[data-nav]');
  const bar = $('.s-progress');
  let lastY = 0;
  const onScroll = raf(() => {
    const y = scrollY;
    if (nav) {
      nav.classList.toggle('scrolled', y > 24);
      if (!nav.classList.contains('open')) nav.classList.toggle('hide', y > lastY && y > 400);
    }
    if (bar) bar.style.transform = `scaleX(${y / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
    lastY = y;
  });
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('[data-burger]');
  if (burger) {
    burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); nav.classList.remove('hide'); });
    $$('.s-drawer a', nav).forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));
  }

  /* Accordions: propositions (one open) and FAQ (one open) */
  function accordion(root, itemSel, btnSel) {
    if (!root) return;
    $$(itemSel, root).forEach((item) => {
      const btn = $(btnSel, item);
      btn.addEventListener('click', () => {
        const willOpen = !item.classList.contains('open');
        $$(itemSel, root).forEach((o) => { o.classList.remove('open'); $(btnSel, o).setAttribute('aria-expanded', 'false'); });
        if (willOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
      });
    });
  }
  accordion($('[data-props]'), '.st-prop', '.st-prop-btn');
  $$('[data-faq]').forEach((f) => accordion(f, '.st-qa', '.st-qa-btn'));

  /* Hero news ticker */
  const tk = $('[data-ticker]');
  if (tk) {
    const items = $$('.st-ticker-item', tk), count = $('[data-ticker-count]', tk), barI = $('.st-ticker-bar i', tk);
    let i = 0; items[0].classList.add('on');
    const next = () => {
      const cur = items[i]; cur.classList.remove('on'); cur.classList.add('out');
      setTimeout(() => cur.classList.remove('out'), 700);
      i = (i + 1) % items.length; items[i].classList.add('on');
      count.textContent = `${i + 1} / ${items.length}`;
    };
    if (!reduce) { barI.addEventListener('animationiteration', next); }
  }

  /* News carousel: arrows, drag, progress */
  const car = $('[data-car]');
  if (car) {
    const track = $('.st-car-track', car), cards = $$('.st-card', car);
    const prev = $('[data-prev]'), next = $('[data-next]'), prog = $('[data-car-prog]');
    let idx = 0, x = 0;
    const max = () => Math.max(0, track.scrollWidth - car.clientWidth);
    const stepW = () => cards[0].getBoundingClientRect().width + 20;
    const maxIdx = () => Math.ceil(max() / stepW());
    const go = (n) => {
      idx = Math.max(0, Math.min(maxIdx(), n));
      x = -Math.min(max(), idx * stepW());
      track.style.transform = `translateX(${x}px)`;
      prev.disabled = idx === 0; next.disabled = idx >= maxIdx();
      const visible = car.clientWidth / track.scrollWidth;
      prog.style.width = `${Math.min(100, (visible + (1 - visible) * (max() ? -x / max() : 1)) * 100)}%`;
    };
    prev.addEventListener('click', () => go(idx - 1));
    next.addEventListener('click', () => go(idx + 1));
    let sx = 0, dx = 0, down = false;
    car.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; dx = 0; car.classList.add('drag'); car.setPointerCapture(e.pointerId); });
    car.addEventListener('pointermove', (e) => { if (!down) return; dx = e.clientX - sx; track.style.transform = `translateX(${Math.max(-max() - 60, Math.min(60, x + dx))}px)`; });
    const end = () => { if (!down) return; down = false; car.classList.remove('drag'); if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1)); else go(idx); };
    car.addEventListener('pointerup', end); car.addEventListener('pointercancel', end);
    car.addEventListener('click', (e) => { if (Math.abs(dx) > 5) e.preventDefault(); }, true);
    addEventListener('resize', () => go(idx));
    go(0);
  }

  /* ---------- /site-safe ---------- */

  /* Rotating hero word */
  const swap = $('[data-swap]');
  if (swap && !reduce) {
    const words = $$('span', swap); let w = 0; words[0].classList.add('on');
    setInterval(() => {
      const cur = words[w]; cur.classList.remove('on'); cur.classList.add('out');
      setTimeout(() => cur.classList.remove('out'), 900);
      w = (w + 1) % words.length; words[w].classList.add('on');
    }, 2600);
  } else if (swap) $('span', swap).classList.add('on');

  /* Hero glow follows the pointer */
  const glow = $('.sf-glow');
  if (glow && !reduce) addEventListener('pointermove', (e) => {
    const gx = (e.clientX / innerWidth - 0.5) * 80, gy = (e.clientY / innerHeight - 0.5) * 60;
    glow.style.transform = `translate(calc(-50% + ${gx}px), calc(-50% + ${gy}px))`;
  }, { passive: true });

  /* Manifesto: words light up as you scroll */
  const man = $('[data-manifesto]');
  if (man) {
    const accent = (man.dataset.accent || '').split(',');
    man.innerHTML = man.textContent.trim().split(/\s+/).map((t) => `<span class="mw${accent.includes(t.replace(/[^\w$]/g, '')) ? ' acc' : ''}">${t}</span>`).join(' ');
    const ws = $$('.mw', man);
    const upd = raf(() => {
      const r = man.getBoundingClientRect();
      const p = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      const n = Math.round(p * ws.length);
      ws.forEach((w, k) => w.classList.toggle('lit', k < n));
    });
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  }

  /* Sticky stack: earlier panels scale back as the next one arrives */
  const panels = $$('.sf-panel');
  if (panels.length && !reduce) {
    const upd = raf(() => {
      panels.forEach((p, k) => {
        const nextP = panels[k + 1];
        if (!nextP) { p.style.transform = ''; p.style.filter = ''; return; }
        const a = p.getBoundingClientRect(), b = nextP.getBoundingClientRect();
        const prog = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
        p.style.transform = `scale(${1 - prog * 0.06})`;
        p.style.filter = `brightness(${1 - prog * 0.35})`;
      });
    });
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  }

  /* Spotlight cards follow the pointer */
  $$('.sf-spot-card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));
  $$('.sf-spot').forEach((g) => g.addEventListener('pointermove', (e) => {
    $$('.sf-spot-card', g).forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); });
  }));

  /* Horizontal scroll section pinned to vertical scroll */
  const hs = $('[data-hs]');
  if (hs && !reduce) {
    const track = $('.sf-hs-track', hs), barI = $('.sf-hs-bar i', hs), cnt = $('[data-hs-n]', hs), steps = $$('.sf-step', hs);
    const last = steps[steps.length - 1];
    const span = () => Math.max(0, last.offsetLeft + last.offsetWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft));
    const size = () => { hs.style.height = `${innerHeight + span()}px`; };
    const upd = raf(() => {
      const r = hs.getBoundingClientRect(), dist = hs.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
      track.style.transform = `translateX(${-p * span()}px)`;
      barI.style.width = `${p * 100}%`;
      if (cnt) cnt.textContent = String(Math.min(steps.length, 1 + Math.floor(p * steps.length * 0.999))).padStart(2, '0');
    });
    size(); addEventListener('resize', () => { size(); upd(); }); addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* Cursor dot */
  const cur = $('.sf-cursor');
  if (cur && matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    addEventListener('pointermove', (e) => { cur.classList.add('on'); cur.style.left = `${e.clientX}px`; cur.style.top = `${e.clientY}px`; }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    $$('a, button').forEach((el) => { el.addEventListener('pointerenter', () => cur.classList.add('big')); el.addEventListener('pointerleave', () => cur.classList.remove('big')); });
  }
})();
