/* Landing page (draft): icons, logo marks and the waitlist forms. Nothing is sent anywhere. */
(function () {
  const N = window.Novra;
  const mark = (bg, fg) => `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="${bg}"/><path d="M10 9h4l6 8V9h4v16h-4l-6-8v8h-4z" fill="${fg}"/></svg>`;
  document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = N.icon(el.dataset.icon, +(el.dataset.size || 18)); });
  document.querySelectorAll('[data-mark]').forEach(el => { el.outerHTML = mark('url(#lpLogo)', 'var(--lp-night)').replace('<circle', '<defs><linearGradient id="lpLogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--lp-mint)"/><stop offset="1" stop-color="var(--lp-green)"/></linearGradient></defs><circle'); });
  document.querySelectorAll('[data-mark-ink]').forEach(el => { el.outerHTML = '<svg width="40" height="32" viewBox="0 0 40 32" aria-hidden="true"><path d="M0 0h8v32H0zM10 0l20 22V0h8v32h-6L10 9z" fill="currentColor"/></svg>'; });
  document.querySelectorAll('[data-join]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const input = f.querySelector('input'), msg = f.querySelector('.lp-msg');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) { msg.textContent = 'Enter a valid email address.'; msg.className = 'lp-msg err'; return; }
    msg.textContent = 'You’re on the list. We’ll be in touch.'; msg.className = 'lp-msg ok'; input.value = '';
  }));
})();
