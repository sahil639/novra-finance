/* Shared UI parts: dropdown, client sticky notes, tags, illustrations. */
(function () {
  const { i, esc, $, $$, D } = O;

  /* ---------- dropdown ----------
     O.dd({ id, n, v, opts, ph, label, req, off, cls, at }) replaces the browser's own select.
     The value sits in a hidden input, so forms, validation and change handlers work as normal.
     Keys: Up, Down, Home, End, Enter, Space, Esc, Tab, or type the first letters. */
  const norm = a => a.map(x => Array.isArray(x) ? x : [x, x]);
  const optHtml = (id, opts, v) => norm(opts).map(([val, l, off], n) => `<div class="dd-o ${val === '' ? 'none' : ''}" role="option" id="${id}-o${n}" data-v="${esc(val)}" aria-selected="${String(val) === String(v)}" ${off ? 'aria-disabled="true"' : ''}><span>${l}</span>${i('check', 18)}</div>`).join('');
  O.dd = o => {
    const v = o.v ?? '', cur = norm(o.opts).find(x => x[0] !== '' && String(x[0]) === String(v)), ph = o.ph || 'Select';
    return `<div class="dd ${o.cls || ''}" data-dd data-ph="${esc(ph)}"><input type="hidden" name="${o.n}" value="${esc(cur ? v : '')}" ${o.at || ''}><button type="button" class="dd-b ${cur ? 'has' : ''}" id="${o.id}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${o.id}-l" ${o.label ? `aria-label="${esc(o.label)}"` : ''} ${o.by || ''} ${o.off ? 'disabled' : ''}><span class="dd-v">${cur ? cur[1] : ph}</span>${i('caret', 18)}</button><div class="dd-l" id="${o.id}-l" role="listbox" popover="manual" ${o.label ? `aria-label="${esc(o.label)}"` : `aria-labelledby="${o.id}-lb"`}>${optHtml(o.id, o.opts, v)}</div></div>`;
  };
  let open = null, at = -1, typed = '', tt;
  const parts = dd => ({ b: $('.dd-b', dd), l: $('.dd-l', dd), h: $('input[type=hidden]', dd) }), items = dd => $$('.dd-o', dd);
  const place = () => {
    const { b, l } = parts(open), r = b.getBoundingClientRect(), gap = 6, below = innerHeight - r.bottom - 16, above = r.top - 16, flip = below < Math.min(l.scrollHeight, 240) && above > below;
    l.style.minWidth = r.width + 'px'; if (!open.classList.contains('pill')) l.style.width = r.width + 'px'; l.style.maxHeight = Math.max(120, Math.min(304, flip ? above : below)) + 'px';
    l.style.left = Math.max(8, Math.min(r.left, innerWidth - l.offsetWidth - 8)) + 'px'; l.style.top = (flip ? r.top - gap - l.offsetHeight : r.bottom + gap) + 'px';
  };
  const mark = n => { const a = items(open); if (!a.length) return; at = n; a.forEach((e, x) => e.classList.toggle('at', x === n)); if (a[n]) { parts(open).b.setAttribute('aria-activedescendant', a[n].id); a[n].scrollIntoView({ block: 'nearest' }); } };
  const step = (n, dir) => { const a = items(open); let x = n; while (a[x] && a[x].getAttribute('aria-disabled')) x += dir; if (a[x]) mark(x); };
  const show = dd => { if (open) hide(); const { b, l } = parts(dd); if (b.disabled) return; open = dd; l.showPopover(); b.setAttribute('aria-expanded', 'true'); dd.classList.add('open'); place(); const a = items(dd), s = a.findIndex(e => e.getAttribute('aria-selected') === 'true'); step(s < 0 ? 0 : s, 1); };
  const hide = () => { if (!open) return; const { b, l } = parts(open); if (l.isConnected && l.matches(':popover-open')) l.hidePopover(); b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-activedescendant'); open.classList.remove('open'); open = null; at = -1; };
  O.ddSet = (dd, v, quiet) => {
    const { b, h } = parts(dd), o = items(dd).find(e => e.dataset.v === String(v) && v !== ''); h.value = o ? o.dataset.v : ''; $('.dd-v', b).textContent = o ? o.textContent : dd.dataset.ph; b.classList.toggle('has', !!o); items(dd).forEach(e => e.setAttribute('aria-selected', e.dataset.v === h.value));
    if (!quiet) { h.dispatchEvent(new Event('input', { bubbles: true })); h.dispatchEvent(new Event('change', { bubbles: true })); }
  };
  O.ddOpts = (dd, opts, off) => { const { b, l } = parts(dd); l.innerHTML = optHtml(b.id, opts, ''); b.disabled = !!off; O.ddSet(dd, '', 1); };
  const choose = e => { if (!e || e.getAttribute('aria-disabled')) return; const dd = open, id = parts(dd).b.id, was = parts(dd).h.value; hide(); if (e.dataset.v !== was) O.ddSet(dd, e.dataset.v); const b = document.getElementById(id); if (b) b.focus({ preventScroll: true }); };
  document.addEventListener('pointerdown', e => { if (e.target.closest('.dd-l')) e.preventDefault(); else if (open && !open.contains(e.target)) hide(); });
  document.addEventListener('click', e => { const o = e.target.closest('.dd-o'); if (o && open) { choose(o); return; } const b = e.target.closest('.dd-b'); if (b) { const dd = b.closest('.dd'); open === dd ? hide() : show(dd); } });
  document.addEventListener('pointermove', e => { const o = open && e.target.closest && e.target.closest('.dd-o'); if (o && open.contains(o) && !o.getAttribute('aria-disabled')) { const n = items(open).indexOf(o); if (n !== at) { at = n; items(open).forEach((x, y) => x.classList.toggle('at', y === n)); parts(open).b.setAttribute('aria-activedescendant', o.id); } } });
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('.dd-b'); if (!b || e.metaKey || e.ctrlKey || e.altKey) return; const dd = b.closest('.dd'), k = e.key, on = open === dd, a = items(dd);
    if (!on) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); show(dd); } else if (k.length === 1) { show(dd); find(k); } return; }
    if (k === 'ArrowDown') { e.preventDefault(); step(Math.min(a.length - 1, at + 1), 1); } else if (k === 'ArrowUp') { e.preventDefault(); step(Math.max(0, at - 1), -1); } else if (k === 'Home') { e.preventDefault(); step(0, 1); } else if (k === 'End') { e.preventDefault(); step(a.length - 1, -1); }
    else if (k === 'Enter' || (k === ' ' && !typed)) { e.preventDefault(); choose(a[at]); } else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } else if (k === 'Tab') { const o = a[at], h = parts(dd).h; hide(); if (o && o.dataset.v !== h.value) { const next = o.dataset.v; setTimeout(() => dd.isConnected && O.ddSet(dd, next)); } } else if (k.length === 1) { e.preventDefault(); find(k); }
  });
  const find = k => { typed += k.toLowerCase(); clearTimeout(tt); tt = setTimeout(() => typed = '', 600); const n = items(open).findIndex(e => !e.getAttribute('aria-disabled') && e.dataset.v !== '' && e.textContent.trim().toLowerCase().startsWith(typed)); if (n >= 0) mark(n); };
  document.addEventListener('focusout', e => { if (open && open.contains(e.target) && !open.contains(e.relatedTarget)) hide(); });
  addEventListener('scroll', e => { if (open && !(e.target.closest && e.target.closest('.dd-l'))) place(); }, true); addEventListener('resize', hide); addEventListener('hashchange', hide);

  /* ---------- sticky notes for the client. Text lives in data.js (D.notes). Hide them in the Demo panel. ---------- */
  let off = false; try { off = localStorage.getItem('owntra.notes') === 'off'; } catch (e) { }
  O.notesOn = () => !off; O.A.notes = () => { off = !off; try { localStorage.setItem('owntra.notes', off ? 'off' : 'on'); } catch (e) { } O.close(); O.render(); O.toast(off ? 'Client notes hidden' : 'Client notes shown'); };
  O.sticky = (id, force) => { const n = D.notes.find(x => x.id === id); return !n || (off && !force) ? '' : `<aside class="sticky" data-note="${id}" aria-label="Question for the client"><span class="sticky-h">${i('chat', 16)}Question for the client</span><p class="b">${n.q}</p>${n.why ? `<p class="sm">${n.why}</p>` : ''}</aside>`; };

  /* ---------- tags ---------- */
  O.tag = (ic, t) => `<li class="tag">${i(ic, 16)}${t}</li>`;
  const SEC = { 'Data centres': 'server', Aerospace: 'rocket', Entertainment: 'film', Fintech: 'card', Healthcare: 'heart', Robotics: 'bot', AI: 'spark', Consumer: 'bag', Energy: 'sun', Logistics: 'truck', Mobility: 'truck' };
  O.tags = d => `<ul class="tags" aria-label="Theme, stage and city">${O.tag(SEC[d.sector] || 'grid', d.sector)}${O.tag('trend', d.stage)}${O.tag('pin', d.city)}</ul>`;
  O.state = d => ({ Live: 'live', 'Coming soon': 'soon' }[d.status] || 'closed');
  O.status = d => { const s = O.state(d); return `<span class="st ${s}">${s === 'live' ? '<i class="st-dot"></i>' : i(s === 'soon' ? 'clock' : 'lock', 14)}${d.status}${s === 'closed' ? '' : `<span class="st-d">${O.left(d)}</span>`}</span>`; };

  O.country = d => D.country[d.city] || 'India';
  /* The user's picture. People without a photo get their initials. */
  O.av = (big = '') => { const u = O.S.user || { name: 'A' }; return `<span class="av ${big}">${u.photo || u.name === 'Asha Raman' ? '<img src="/assets/owntra/asha.jpg" alt="">' : esc(u.name.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase())}</span>`; };

  /* ---------- crypto payment parts. The code and the address are samples: neither works. ---------- */
  O.qr = () => { const N = 29, fin = (x, y) => [[0, 0], [N - 7, 0], [0, N - 7]].find(([a, b]) => x >= a - 1 && x <= a + 7 && y >= b - 1 && y <= b + 7); let r = 7452, p = ''; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { r = (r * 48271) % 2147483647; const f = fin(x, y), mid = Math.abs(x - 14) < 4 && Math.abs(y - 14) < 4; let on = r % 100 < 50 && !mid; if (f) { const m = Math.max(Math.abs(x - f[0] - 3), Math.abs(y - f[1] - 3)); on = m === 3 || m < 2; } if (on) p += `M${x} ${y}h1v1h-1z`; } return `<div class="qr"><svg viewBox="0 0 ${N} ${N}" role="img" aria-label="Sample QR code. It does not work." shape-rendering="crispEdges"><path d="${p}" fill="var(--ink)"/></svg><span>${i('coin', 26)}</span></div>`; };
  O.newAddr = () => { const h = () => Math.floor(Math.random() * 65536).toString(16).toUpperCase().padStart(4, '0'); return `0x${h()} ${h()} SAMP LE00 ${h()} ${h()} SAMP LE00 ${h()} ${h()}`; };
  O.addr = a => `<div class="stack" style="--g:var(--space-8)"><h4>Payment address</h4><div class="addr"><span class="num grow">${a}</span><button type="button" class="btn alt s" data-act="copyAddr" data-a="${a.replace(/ /g, '')}">Copy</button></div></div>`;
  O.A.copyAddr = async el => { try { await navigator.clipboard.writeText(el.dataset.a); O.toast('Sample address copied'); } catch (e) { O.toast('Could not copy. Select the address instead.'); } };

  /* ---------- illustrations ---------- */
  O.panCard = (ok, num, name) => `<figure class="pan-art"><svg viewBox="0 0 360 232" role="img" aria-label="Sample PAN card${ok ? ', verified' : ''}"><defs>
    <linearGradient id="pc-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f3fb"/><stop offset=".5" stop-color="#b9dcf0"/><stop offset="1" stop-color="#86b9dc"/></linearGradient>
    <linearGradient id="pc-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pc-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7fafc"/><stop offset="1" stop-color="#cfdfe9"/></linearGradient>
    <linearGradient id="pc-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f87a4"/><stop offset="1" stop-color="#355a77"/></linearGradient>
    <linearGradient id="pc-e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5dfa6"/><stop offset=".5" stop-color="#d3a94f"/><stop offset="1" stop-color="#f0d592"/></linearGradient>
    <filter id="pc-drop" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#17324a" flood-opacity=".18"/><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#17324a" flood-opacity=".24"/></filter>
    <filter id="pc-tick" x="-60%" y="-60%" width="220%" height="240%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#17324a" flood-opacity=".3"/></filter><filter id="pc-in" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feOffset in="b" dy="2" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="i"/><feFlood flood-color="#17324a" flood-opacity=".45"/><feComposite in2="i" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter></defs>
    <g filter="url(#pc-drop)"><rect x="24" y="14" width="312" height="188" rx="14" fill="url(#pc-a)"/></g><rect x="24" y="14" width="312" height="90" rx="14" fill="url(#pc-b)"/><rect x="24.750" y="14.750" width="310.500" height="186.500" rx="13.300" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.500"/>
    <text x="44" y="42" class="pan-t" font-size="11" font-weight="600" letter-spacing=".6">PERMANENT ACCOUNT NUMBER</text><text x="44" y="56" class="pan-t" font-size="9" opacity=".75">Sample card</text>
    <g filter="url(#pc-in)"><rect x="44" y="72" width="72" height="88" rx="6" fill="url(#pc-c)"/></g><clipPath id="pc-clip"><rect x="44" y="72" width="72" height="88" rx="6"/></clipPath><g clip-path="url(#pc-clip)" fill="url(#pc-d)"><circle cx="80" cy="107" r="15"/><path d="M50 164c1-24 13-36 30-36s29 12 30 36z"/></g>
    <g filter="url(#pc-in)"><rect x="276" y="34" width="40" height="30" rx="6" fill="url(#pc-e)"/></g><path d="M276 44h12v10h-12M316 44h-12v10h12M296 34v30" fill="none" stroke="#8d6a22" stroke-opacity=".5"/>
    <text x="134" y="84" class="pan-t" font-size="9" opacity=".7">Name</text><text x="134" y="101" class="pan-t" font-size="14" font-weight="600">${esc(name || 'Your name')}</text>
    <text x="134" y="128" class="pan-t" font-size="9" opacity=".7">PAN</text><text x="134" y="151" class="pan-t" font-size="21" font-weight="600" letter-spacing="1.500">${esc(num || 'ABCDE1234F')}</text>
    <path d="M44 180h48" stroke="#17324a" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/><path d="M134 178c8-12 12-10 11-2s8-10 12-4 6 4 10 0 10-4 18-2" fill="none" stroke="#17324a" stroke-width="1.600" stroke-linecap="round" opacity=".7"/>
    ${ok ? '<g filter="url(#pc-tick)"><circle cx="318" cy="186" r="20" fill="#17704a"/><path d="m309 186.500 6.500 6.500 12-13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>' : ''}</svg></figure>`;
  /* Camera frame. s = start, ask, blocked, live, ready, review, check, fail, done */
  O.camArt = s => { const seen = !['start', 'ask', 'blocked'].includes(s), dim = s === 'fail'; return `<svg viewBox="0 0 320 384" aria-hidden="true"><defs>
    <linearGradient id="ca-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${seen ? '#c9d5d3' : '#2a2c30'}"/><stop offset="1" stop-color="${seen ? '#8fa3a1' : '#141517'}"/></linearGradient>
    <linearGradient id="ca-sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9a27c"/><stop offset="1" stop-color="#b87a54"/></linearGradient>
    <linearGradient id="ca-cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5d56"/><stop offset="1" stop-color="#1d3f3a"/></linearGradient>
    <mask id="ca-m"><rect width="320" height="384" fill="#fff"/><ellipse cx="160" cy="172" rx="94" ry="124" fill="#000"/></mask></defs><rect width="320" height="384" fill="url(#ca-bg)"/>
    ${seen ? `<g><path d="M92 170c-8-70 24-106 68-106s76 36 68 106c-4 40-6 62 4 82H88c10-20 8-42 4-82z" fill="#2a1c18"/><path d="M52 384c4-74 44-106 108-106s104 32 108 106z" fill="url(#ca-cl)"/><path d="M136 236h48v44c0 14-10 24-24 24s-24-10-24-24z" fill="#a96c49"/><path d="M108 164c0-44 20-68 52-68s52 24 52 68c0 50-24 88-52 88s-52-38-52-88z" fill="url(#ca-sk)"/><path d="M106 160c2-44 24-70 62-68 28 2 44 24 46 66-22-4-44-18-56-40-8 20-26 36-52 42z" fill="#2a1c18"/><g fill="none" stroke="#3a231b" stroke-width="3" stroke-linecap="round"><path d="M126 158c6-5 14-5 20 0M174 158c6-5 14-5 20 0"/><path d="M146 216c9 7 19 7 28 0"/><path d="M160 172c-2 10-5 16-4 20 2 3 6 3 9 2" stroke-width="2" opacity=".6"/></g><circle cx="136" cy="172" r="4" fill="#2a1c18"/><circle cx="184" cy="172" r="4" fill="#2a1c18"/></g>` : '<g fill="#4a4d53"><circle cx="160" cy="152" r="48"/><path d="M68 330c4-66 40-100 92-100s88 34 92 100z"/></g>'}
    ${dim ? '<rect width="320" height="384" fill="#0b0b0c" opacity=".62"/>' : ''}<rect width="320" height="384" fill="#0b0b0c" opacity="${seen ? .5 : .35}" mask="url(#ca-m)"/><ellipse class="cam-ring" cx="160" cy="172" rx="94" ry="124" fill="none" stroke-width="4"/></svg>`; };
})();
