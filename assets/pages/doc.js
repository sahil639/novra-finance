(function () {
  const N = window.Novra;
  document.querySelectorAll('[data-brand]').forEach(el => { el.innerHTML = N.brandMark + '<span class="brand-word">novra</span>'; });
  // Wrap tables so wide ones scroll inside their frame on small screens
  document.querySelectorAll('.prose table').forEach(t => { const w = document.createElement('div'); w.className = 'prose-table'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
  // Highlight the last section whose heading has scrolled past the top third
  const links = Array.from(document.querySelectorAll('.toc-link'));
  const heads = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  function sync() {
    const line = window.innerHeight * 0.3;
    let i = 0;
    heads.forEach((h, k) => { if (h.getBoundingClientRect().top <= line) i = k; });
    links.forEach((a, k) => a.classList.toggle('active', k === i));
  }
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(sync, 50));
  setTimeout(sync, 50);
})();
