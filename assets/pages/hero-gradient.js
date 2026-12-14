/* Hero: dark green → green → white gradient anchored to the top.
   Three soft layers drift on slow, non-repeating paths (sums of sines with irrational ratios),
   lean gently toward the cursor/touch, and ease back when interaction stops.
   Only transforms change per frame. Settings are tweakable live and saved locally. */
(function () {
  const hero = document.querySelector('[data-fluid-hero]');
  if (!hero) return;
  const layers = [...hero.querySelectorAll('.hg-b')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DEFAULTS = { speed: 1, intensity: 0.35, smooth: 1.4, height: 62, soft: 62, c1: '#04200f', c2: '#1f7a45', c3: '#ffffff', ambient: true, interact: true };
  let cfg = { ...DEFAULTS };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('novra.heroGradient') || '{}')); } catch (e) { /* defaults */ }
  const save = () => { try { localStorage.setItem('novra.heroGradient', JSON.stringify(cfg)); } catch (e) { /* ignore */ } };

  function applyVars() {
    hero.style.setProperty('--hg-c1', cfg.c1); hero.style.setProperty('--hg-c2', cfg.c2); hero.style.setProperty('--hg-c3', cfg.c3);
    hero.style.setProperty('--hg-h', `${cfg.height}%`); hero.style.setProperty('--hg-soft', `${cfg.soft}%`);
  }

  // per layer: drift amplitude (% of its own size), phase, and how strongly it follows the cursor
  const L = [
    { ax: 9, ay: 6, p: 0.0, follow: 1.0 },
    { ax: 11, ay: 7, p: 2.1, follow: 0.7 },
    { ax: 7, ay: 5, p: 4.3, follow: -0.45 }, // the white layer moves slightly against the cursor for depth
  ];
  const PHI = 1.6180339887, SQ2 = 1.41421356;
  let t = Math.random() * 1000;           // random start so it never looks like it begins from a fixed pose
  const off = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  let lastMove = 0;

  function frame(dt) {
    if (cfg.ambient && !reduce) t += dt * 0.045 * cfg.speed;   // very slow base rate
    const idle = performance.now() - lastMove > 1600;
    if (!cfg.interact || idle) { target.x = 0; target.y = 0; }
    const k = 1 - Math.exp(-dt / Math.max(0.05, cfg.smooth * 0.5));   // smoothing time constant
    off.x += (target.x - off.x) * k; off.y += (target.y - off.y) * k;
    layers.forEach((el, i) => {
      const l = L[i];
      const ax = Math.sin(t + l.p) * 0.65 + Math.sin(t * PHI + l.p * 1.7) * 0.35;
      const ay = Math.cos(t * SQ2 + l.p) * 0.6 + Math.sin(t * PHI * 0.73 + l.p) * 0.4;
      const s = 1 + 0.04 * Math.sin(t * 0.61 + l.p);
      const x = ax * l.ax + off.x * 14 * l.follow, y = ay * l.ay + off.y * 10 * l.follow;
      el.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) scale(${s.toFixed(4)})`;
    });
  }

  let raf = 0, last = performance.now(), visible = true;
  function loop(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    frame(dt);
    const moving = (cfg.ambient && !reduce) || Math.abs(off.x - target.x) + Math.abs(off.y - target.y) > 0.0005;
    if (visible && moving) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  function onPointer(e) {
    if (!cfg.interact || reduce) return;
    const r = hero.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width * 2 - 1, ny = (e.clientY - r.top) / r.height * 2 - 1;
    if (nx < -1 || nx > 1 || ny < -1 || ny > 1) return;
    target.x = nx * cfg.intensity; target.y = ny * cfg.intensity;
    lastMove = performance.now(); kick();
  }
  hero.addEventListener('pointermove', onPointer, { passive: true });
  hero.addEventListener('pointerdown', onPointer, { passive: true });
  hero.addEventListener('pointerleave', () => { lastMove = 0; kick(); });

  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });

  /* ---------- Tweak panel ---------- */
  const btn = hero.querySelector('[data-hg-btn]'), panel = hero.querySelector('[data-hg-panel]');
  const fmt = { speed: (v) => `${(+v).toFixed(2)}×`, intensity: (v) => `${Math.round(v * 100)}%`, smooth: (v) => `${(+v).toFixed(2)}s`, height: (v) => `${v}%`, soft: (v) => `${v}%` };
  function sync() {
    panel.querySelectorAll('[data-k]').forEach((i) => { i.value = cfg[i.dataset.k]; panel.querySelector(`[data-o="${i.dataset.k}"]`).textContent = fmt[i.dataset.k](cfg[i.dataset.k]); });
    panel.querySelectorAll('[data-c]').forEach((i) => { i.value = cfg[i.dataset.c]; });
    panel.querySelectorAll('[data-t]').forEach((i) => { i.checked = !!cfg[i.dataset.t]; });
  }
  btn.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  panel.addEventListener('pointermove', (e) => e.stopPropagation());
  panel.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.k) cfg[el.dataset.k] = +el.value;
    else if (el.dataset.c) cfg[el.dataset.c] = el.value;
    else if (el.dataset.t) cfg[el.dataset.t] = el.checked;
    else return;
    applyVars(); sync(); save(); kick();
  });
  panel.addEventListener('click', async (e) => {
    const a = e.target.dataset.cp; if (!a) return;
    if (a === 'reset') { cfg = { ...DEFAULTS }; applyVars(); sync(); save(); kick(); }
    if (a === 'copy') { const txt = JSON.stringify(cfg); try { await navigator.clipboard.writeText(txt); e.target.textContent = 'Copied'; } catch (err) { console.log(txt); e.target.textContent = 'See console'; } setTimeout(() => (e.target.textContent = 'Copy settings'), 1400); }
  });

  // keep the wordmark legible: white while the nav sits over the dark top of the gradient
  const nav = document.querySelector('.lx-nav');
  const navTone = () => { if (nav) nav.classList.toggle('on-dark', scrollY < hero.offsetHeight * (cfg.height / 100) * 0.3); };
  addEventListener('scroll', navTone, { passive: true }); navTone();
  applyVars(); sync(); frame(0); kick();
  hero.classList.add('gl-on');
})();
