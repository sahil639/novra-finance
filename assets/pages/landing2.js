/* Landing page (animated): scroll reveals, headline split, counters, live yield, parallax,
   card fan tilt, drawn N pattern and sticky nav. Everything stops for reduced motion. */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.querySelector('.lp2');
  if (!root) return;
  if (reduced) root.classList.add('lp2-still');

  // Headline: words rise in one by one
  root.querySelectorAll('[data-split]').forEach(h => {
    let i = 0;
    h.innerHTML = h.innerHTML.split(/(<br\s*\/?>)/i).map(part => /<br/i.test(part) ? part :
      part.split(' ').filter(Boolean).map(w => `<span class="lp2-w"><span style="--d:${(0.08 * i++).toFixed(2)}s">${w}</span></span>`).join(' ')).join('');
  });
  requestAnimationFrame(() => root.classList.add('lp2-ready'));

  // Scroll reveals (+ stagger for children)
  const counters = new Set();
  function count(el) {
    if (counters.has(el)) return; counters.add(el);
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = to.toFixed(dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    (function tick(t) { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = (to * e).toFixed(dec) + suf; if (k < 1) requestAnimationFrame(tick); })(t0);
  }
  root.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  root.querySelectorAll('.lp2-draw path').forEach(p => { const L = p.getTotalLength(); p.style.setProperty('--len', L); });
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target);
  }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  root.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));
  root.querySelectorAll('.lp-card').forEach(card => io.observe(card));

  // Live yield in the hero card
  const y = root.querySelector('[data-yield]');
  if (y && !reduced) {
    let v = parseFloat(y.dataset.yield);
    setInterval(() => { v += 0.01 + Math.random() * 0.02; const [a, b] = v.toFixed(2).split('.'); y.innerHTML = `US$${a}<small>.${b}</small>`; y.classList.remove('tick'); void y.offsetWidth; y.classList.add('tick'); }, 1600);
  }

  // Market chips cycle
  const chips = root.querySelector('[data-chips]');
  if (chips && !reduced) { let i = 0; const all = [...chips.children]; all[0].classList.add('on'); setInterval(() => { all[i].classList.remove('on'); i = (i + 1) % all.length; all[i].classList.add('on'); }, 1800); }

  // Sticky nav + progress bar + parallax
  const nav = root.querySelector('.lp2-nav'), bar = root.querySelector('.lp2-progress i');
  const par = [...root.querySelectorAll('[data-parallax]')];
  let ticking = false;
  function onScroll() {
    ticking = false;
    const sy = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', sy > 40);
    bar.style.transform = `scaleX(${max > 0 ? sy / max : 0})`;
    if (reduced) return;
    const mid = innerHeight / 2;
    par.forEach(el => { const r = el.getBoundingClientRect(); const d = r.top + r.height / 2 - mid; el.style.transform = `translateY(${(d * parseFloat(el.dataset.parallax)).toFixed(1)}px)`; });
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Feature cards: arrows and drag to scroll
  const rail = root.querySelector('.lp2-cards');
  root.querySelectorAll('[data-cards]').forEach(b => b.addEventListener('click', () => {
    const card = rail.querySelector('.lp-card'); rail.scrollBy({ left: (card.offsetWidth + 12) * +b.dataset.cards, behavior: reduced ? 'auto' : 'smooth' });
  }));
  let drag = null;
  rail.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, s: rail.scrollLeft, moved: false }; rail.classList.add('dragging'); });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = true; rail.scrollLeft = drag.s - dx; });
  addEventListener('pointerup', () => { if (drag) { rail.classList.remove('dragging'); drag = null; } });

  // Card fan tilts toward the pointer
  const fan = root.querySelector('[data-tilt]');
  if (fan && !reduced && matchMedia('(hover: hover)').matches) {
    const box = fan.parentElement;
    box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5; fan.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); fan.style.setProperty('--rx', (-yy * 10).toFixed(2) + 'deg'); });
    box.addEventListener('pointerleave', () => { fan.style.setProperty('--ry', '0deg'); fan.style.setProperty('--rx', '0deg'); });
  }
})();
