/* Novra landing template: load sequence, reveals, counters, dot matrices, nav pill, sticky pillars, tilt. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = $('.lx');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Two-tone headlines split into masked words. "|" starts the second (grey) tone. */
  $$('[data-words]').forEach((el) => {
    let i = 0;
    el.innerHTML = el.textContent.split('|').map((part, k) => {
      const words = part.trim().split(/\s+/).map((w) => `<span class="wd"><span style="--i:${i++}">${w}</span></span>`).join(' ');
      return k ? `<br><span class="t2">${words}</span>` : words;
    }).join('');
    if (el.closest('.lx-hero')) el.style.setProperty('--base', '250ms');
  });

  /* Dot-matrix charts */
  $$('[data-dots]').forEach((el, n) => {
    const cols = +el.dataset.dots || 24, bell = el.hasAttribute('data-bell');
    const rows = Math.max(4, Math.floor((el.clientHeight || 44) / 7));
    let seed = n * 97 + 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const peak = 0.35 + rnd() * 0.3;
    el.innerHTML = Array.from({ length: cols }, (_, c) => {
      const t = c / (cols - 1);
      const h = bell ? Math.exp(-Math.pow((t - peak) / 0.14, 2)) * 0.9 + rnd() * 0.15 : 0.25 + rnd() * 0.5 + 0.25 * Math.sin(t * 7);
      const k = Math.max(1, Math.round(Math.min(1, h) * rows));
      return `<span>${Array.from({ length: k }, (_, r) => `<i style="--c:${c};--r:${r};--o:${(0.45 + 0.55 * (1 - r / rows)).toFixed(2)}"></i>`).join('')}</span>`;
    }).join('');
  });

  /* Counters */
  const fmt = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.count, d = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = fmt(to, d); return; }
    const t0 = performance.now(), dur = 1600;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - p, 4)), d); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* Scroll reveals + section transitions */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(count);
    if (e.target.matches('[data-frag]')) setTimeout(() => e.target.classList.add('merged'), 1400);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
  $$('.rv, .sec-in, [data-words], .dots, [data-frag], .th').forEach((el) => { if (!el.closest('.lx-hero')) io.observe(el); });

  /* Page load sequence */
  requestAnimationFrame(() => setTimeout(() => root.classList.add('lx-ready'), 80));

  /* Nav pill: follows hover, rests on the section in view */
  const tabs = $('[data-tabs]');
  if (tabs) {
    const pill = $('.pill', tabs), links = $$('a', tabs);
    let active = null;
    const moveTo = (a) => {
      if (!a) { pill.style.opacity = 0; links.forEach((l) => l.classList.remove('on')); return; }
      pill.style.opacity = 1; pill.style.width = `${a.offsetWidth}px`; pill.style.height = `${a.offsetHeight}px`; pill.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
      links.forEach((l) => l.classList.toggle('on', l === a));
    };
    links.forEach((a) => a.addEventListener('mouseenter', () => moveTo(a)));
    tabs.addEventListener('mouseleave', () => moveTo(active));
    const secIO = new IntersectionObserver((es) => es.forEach((e) => {
      const a = links.find((l) => l.getAttribute('href') === `#${e.target.id}`);
      if (e.isIntersecting) { active = a; moveTo(a); } else if (active === a) { active = null; moveTo(null); }
    }), { rootMargin: '-45% 0px -45% 0px' });
    links.forEach((l) => { const t = $(l.getAttribute('href')); if (t) secIO.observe(t); });
  }

  /* Sticky pillars: earlier cards recede as the next arrives */
  const pls = $$('.pl');
  const onScroll = () => {
    pls.forEach((p, k) => {
      const n = pls[k + 1]; if (!n || reduce) { p.style.transform = ''; p.style.filter = ''; return; }
      const a = p.getBoundingClientRect(), b = n.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      p.style.transform = `scale(${1 - prog * 0.05})`; p.style.filter = `brightness(${1 - prog * 0.08})`;
    });
  };
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; onScroll(); }); }, { passive: true }); onScroll();

  /* Subtle pointer tilt on mockups */
  if (!reduce && matchMedia('(hover: hover)').matches) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--rx', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`); el.style.setProperty('--ry', `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  /* Trade card ticker: frame-driven scroll so hover eases speed down and back up
     instead of snapping to a stop; idle while the card is off screen. */
  const tkCard = $('.bt-big');
  const tracks = $$('.tk-track');
  if (tkCard && tracks.length && !reduce) {
    const cols = tracks.map((el) => {
      el.classList.add('js');
      const dur = parseFloat(getComputedStyle(el.parentElement).getPropertyValue('--dur')) || 34;
      return { el, dir: el.classList.contains('down') ? 1 : -1, dur, half: 0, pos: 0 };
    });
    const measure = () => cols.forEach((c) => {
      c.half = c.el.scrollHeight / 2;
      if (c.dir > 0 && !c.pos) c.pos = -c.half; // "down" columns start shifted up
    });
    measure(); addEventListener('resize', measure);
    let speed = 1, target = 1, last = 0, raf = 0, visible = false;
    const frame = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      speed += (target - speed) * (1 - Math.exp(-dt * 4)); // smooth ease towards target
      cols.forEach((c) => {
        if (!c.half) return;
        c.pos += c.dir * (c.half / c.dur) * speed * dt;
        if (c.pos <= -c.half) c.pos += c.half; else if (c.pos > 0) c.pos -= c.half;
        c.el.style.transform = `translate3d(0, ${c.pos.toFixed(2)}px, 0)`;
      });
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = 0; measure(); raf = requestAnimationFrame(frame); }
    }).observe(tkCard);
    if (matchMedia('(hover: hover)').matches) {
      tkCard.addEventListener('pointerenter', () => { target = 0.15; });
      tkCard.addEventListener('pointerleave', () => { target = 1; });
    }
  }

  /* CTA stars */
  const stars = $('[data-stars]');
  if (stars) stars.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 100}%;--d:${(i % 7) * 0.5}s"></i>`).join('');

  /* Waitlist form (prototype: no data leaves the page) */
  const form = $('[data-form]');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault(); form.classList.add('done');
    const b = $('button', form); b.innerHTML = 'You’re on the list ✓'; $('input', form).disabled = true;
  });
})();
