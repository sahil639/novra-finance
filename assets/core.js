/* Novra core runtime: theme, demo auth, navigation, icons, charts, overlays.
   Every visual comes from classes in /assets/novra.css. */
(function () {
  'use strict';

  // Every version shares this runtime; the URL decides which shell and layout to use
  const APP = /^\/v2(\/|$)/.test(location.pathname) ? '/v2' : '/v1';
  const VERSION = APP === '/v2' ? 2 : 1;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } },
  };

  /* ---------- Theme ---------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function themePref() { return store.get('novra.theme', 'system'); }
  function applyTheme() {
    const p = themePref();
    const dark = p === 'dark' || (p === 'system' && mq.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.dispatchEvent(new CustomEvent('novra:theme'));
  }
  mq.addEventListener && mq.addEventListener('change', applyTheme);
  applyTheme();

  /* ---------- Demo auth (one click, nothing sent anywhere) ---------- */
  const DEMO_USER = { name: 'Alex Morgan', handle: 'alex.novra', initials: 'AM' };
  // Screen links: ?as=demo opens logged in, ?as=guest logged out (for design captures)
  const LINK = new URLSearchParams(location.search);
  if (LINK.get('as') === 'demo') store.set('novra.user', DEMO_USER);
  if (LINK.get('as') === 'guest') store.del('novra.user');
  const auth = {
    user() { return store.get('novra.user', null); },
    login(user) { store.set('novra.user', user || DEMO_USER); document.dispatchEvent(new CustomEvent('novra:auth')); },
    logout() { store.del('novra.user'); document.dispatchEvent(new CustomEvent('novra:auth')); },
  };

  /* ---------- Helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const fmt = {
    usd(n, d) {
      // USD to 2 decimals (PRD G7); sub-cent prices keep enough precision to be readable
      const dec = d !== undefined ? d : (Math.abs(n) >= 0.01 || n === 0 ? 2 : 6);
      return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    },
    compact(n) {
      const a = Math.abs(n);
      if (a >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
      if (a >= 1e9) return '$' + (n / 1e9).toFixed(1) + 'B';
      if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
      if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
      return fmt.usd(n);
    },
    num(n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); },
    pct(n, d) { return Math.abs(n).toFixed(d === undefined ? 2 : d) + '%'; },
    signedPct(n) { return (n >= 0 ? '+' : '-') + Math.abs(n).toFixed(2) + '%'; },
  };

  // Deterministic random so charts look the same on every load
  function rng(seed) {
    let s = 0;
    for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Random walk that ends exactly at `end` and moves `changePct` over the series
  function series(seed, n, end, changePct, vol) {
    const r = rng(seed);
    const start = end / (1 + changePct / 100);
    const raw = [0];
    for (let i = 1; i < n; i++) raw.push(raw[i - 1] + (r() - 0.5) * (vol || 1));
    const drift = raw[n - 1];
    return raw.map((v, i) => {
      const t = i / (n - 1);
      return start + (end - start) * t + (v - drift * t) * end * 0.012;
    });
  }

  /* ---------- Icons ---------- */
  // Icons: Hugeicons free set (MIT, https://hugeicons.com), stroke-rounded style. Generated from @hugeicons/core-free-icons.
  const P = {
    search: '<path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    settings: '<path d="M15.5 12C15.5 13.933 13.933 15.5 12 15.5C10.067 15.5 8.5 13.933 8.5 12C8.5 10.067 10.067 8.5 12 8.5C13.933 8.5 15.5 10.067 15.5 12Z" stroke="currentColor" stroke-width="1.5"/><path d="M21.011 14.0965C21.5329 13.9558 21.7939 13.8854 21.8969 13.7508C22 13.6163 22 13.3998 22 12.9669V11.0332C22 10.6003 22 10.3838 21.8969 10.2493C21.7938 10.1147 21.5329 10.0443 21.011 9.90358C19.0606 9.37759 17.8399 7.33851 18.3433 5.40087C18.4817 4.86799 18.5509 4.60156 18.4848 4.44529C18.4187 4.28902 18.2291 4.18134 17.8497 3.96596L16.125 2.98673C15.7528 2.77539 15.5667 2.66972 15.3997 2.69222C15.2326 2.71472 15.0442 2.90273 14.6672 3.27873C13.208 4.73448 10.7936 4.73442 9.33434 3.27864C8.95743 2.90263 8.76898 2.71463 8.60193 2.69212C8.43489 2.66962 8.24877 2.77529 7.87653 2.98663L6.15184 3.96587C5.77253 4.18123 5.58287 4.28891 5.51678 4.44515C5.45068 4.6014 5.51987 4.86787 5.65825 5.4008C6.16137 7.3385 4.93972 9.37763 2.98902 9.9036C2.46712 10.0443 2.20617 10.1147 2.10308 10.2492C2 10.3838 2 10.6003 2 11.0332V12.9669C2 13.3998 2 13.6163 2.10308 13.7508C2.20615 13.8854 2.46711 13.9558 2.98902 14.0965C4.9394 14.6225 6.16008 16.6616 5.65672 18.5992C5.51829 19.1321 5.44907 19.3985 5.51516 19.5548C5.58126 19.7111 5.77092 19.8188 6.15025 20.0341L7.87495 21.0134C8.24721 21.2247 8.43334 21.3304 8.6004 21.3079C8.76746 21.2854 8.95588 21.0973 9.33271 20.7213C10.7927 19.2644 13.2088 19.2643 14.6689 20.7212C15.0457 21.0973 15.2341 21.2853 15.4012 21.3078C15.5682 21.3303 15.7544 21.2246 16.1266 21.0133L17.8513 20.034C18.2307 19.8187 18.4204 19.711 18.4864 19.5547C18.5525 19.3984 18.4833 19.132 18.3448 18.5991C17.8412 16.6616 19.0609 14.6226 21.011 14.0965Z" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
    close: '<path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    chevronDown: '<path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    chevronRight: '<path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    chevronLeft: '<path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    arrowDown: '<path d="M12 18.502V5.00195" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 13.002C18 13.002 13.5811 19.0019 12 19.002C10.4188 19.002 6 13.002 6 13.002" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    arrowUpRight: '<path d="M9 6.65032C9 6.65032 15.9383 6.10759 16.9154 7.08463C17.8924 8.06167 17.3496 15 17.3496 15M16.5 7.5L6.5 17.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    home: '<path d="M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    trade: '<path d="M20 13V8H15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 8L15 13C14.1174 13.8826 13.6762 14.3238 13.1346 14.3726C13.045 14.3807 12.955 14.3807 12.8654 14.3726C12.3238 14.3238 11.8826 13.8826 11 13C10.1174 12.1174 9.67615 11.6762 9.13457 11.6274C9.04504 11.6193 8.95496 11.6193 8.86543 11.6274C8.32385 11.6762 7.88256 12.1174 7 13L4 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    stocks: '<path d="M21 21H10C6.70017 21 5.05025 21 4.02513 19.9749C3 18.9497 3 17.2998 3 14V3" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M13 10L13 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 13L18 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8 13L8 20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21 7.98693C19.16 7.98693 17.1922 8.24252 15.8771 6.49346C14.3798 4.50218 11.6202 4.50218 10.1229 6.49346C8.80782 8.24252 6.84003 7.98693 5 7.98693H3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    invest: '<path d="M12.125 5.75H12M12.25 5.75C12.25 5.88807 12.1381 6 12 6C11.8619 6 11.75 5.88807 11.75 5.75C11.75 5.61193 11.8619 5.5 12 5.5C12.1381 5.5 12.25 5.61193 12.25 5.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M9 9V19M5 19V9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 9V19M15 19V9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M2.64822 9H21.3518C21.7098 9 22 8.70651 22 8.34447C22 8.12259 21.889 7.91577 21.7051 7.79485L15.2699 3.56485C13.6829 2.52162 12.8893 2 12 2C11.1107 2 10.3171 2.52162 8.73007 3.56485L2.29495 7.79485C2.11099 7.91577 2 8.12259 2 8.34447C2 8.70651 2.29022 9 2.64822 9Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20.3519 19.5858L21.0397 20.2929C21.7464 21.0194 22.0998 21.3827 21.9754 21.6913C21.8511 22 21.3513 22 20.3519 22H3.64814C2.64867 22 2.14893 22 2.02456 21.6913C1.9002 21.3827 2.25356 21.0194 2.9603 20.2929L3.64814 19.5858C3.92929 19.2968 4.06987 19.1522 4.24863 19.0761C4.4274 19 4.62621 19 5.02382 19H18.9762C19.3738 19 19.5726 19 19.7514 19.0761C19.9301 19.1522 20.0707 19.2968 20.3519 19.5858Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    earn: '<ellipse cx="15.5" cy="11" rx="6.5" ry="2" stroke="currentColor" stroke-width="1.5"/><path d="M22 15.5C22 16.6046 19.0899 17.5 15.5 17.5C11.9101 17.5 9 16.6046 9 15.5" stroke="currentColor" stroke-width="1.5"/><path d="M22 11V19.8C22 21.015 19.0899 22 15.5 22C11.9101 22 9 21.015 9 19.8V11" stroke="currentColor" stroke-width="1.5"/><ellipse cx="8.5" cy="4" rx="6.5" ry="2" stroke="currentColor" stroke-width="1.5"/><path d="M6 11C4.10819 10.7698 2.36991 10.1745 2 9M6 16C4.10819 15.7698 2.36991 15.1745 2 14" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M6 21C4.10819 20.7698 2.36991 20.1745 2 19V4" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M15 6V4" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
    portfolio: '<path d="M2.00127 8.5L1.99911 13.997C1.99782 17.2979 1.99717 18.9484 3.02235 19.974C4.04754 20.9996 5.69801 20.9996 8.99895 20.9997L15 20.9998C18.2994 20.9999 19.949 21 20.9741 19.9751C21.9992 18.9502 21.9996 17.3005 22.0002 14.0012L22.0013 8.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8.49857 6.5C8.49857 5.09554 8.49857 4.39331 8.83563 3.88886C8.98154 3.67048 9.16904 3.48298 9.38743 3.33706C9.89187 3 10.5941 3 11.9986 3C13.403 3 14.1053 3 14.6097 3.33706C14.8281 3.48298 15.0156 3.67048 15.1615 3.88886C15.4986 4.39331 15.4986 5.09554 15.4986 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.99885 6.5L19.998 6.50016C21.1024 6.50023 21.998 7.39582 21.9981 8.5003C21.998 10.7093 20.2068 12.5005 17.9978 12.5006H5.99901C3.79005 12.5004 1.99876 10.7091 1.99866 8.50013C1.99876 7.39568 2.8944 6.50007 3.99885 6.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M9.99857 12.5V13.5C9.99857 13.965 9.99857 14.1975 10.0497 14.3882C10.1884 14.9059 10.5927 15.3102 11.1103 15.4489C11.3011 15.5 11.5336 15.5 11.9986 15.5C12.4636 15.5 12.696 15.5 12.8868 15.4489C13.4044 15.3102 13.8088 14.9059 13.9475 14.3882C13.9986 14.1975 13.9986 13.965 13.9986 13.5V12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    sun: '<path d="M17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 2V3.5M12 20.5V22M19.0708 19.0713L18.0101 18.0106M5.98926 5.98926L4.9286 4.9286M22 12H20.5M3.5 12H2M19.0713 4.92871L18.0106 5.98937M5.98975 18.0107L4.92909 19.0714" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
    moon: '<path d="M21.5 14.0784C20.3003 14.7189 18.9301 15.0821 17.4751 15.0821C12.7491 15.0821 8.91792 11.2509 8.91792 6.52485C8.91792 5.06986 9.28105 3.69968 9.92163 2.5C5.66765 3.49698 2.5 7.31513 2.5 11.8731C2.5 17.1899 6.8101 21.5 12.1269 21.5C16.6849 21.5 20.503 18.3324 21.5 14.0784Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    monitor: '<path d="M14 21H16M14 21C13.1716 21 12.5 20.3284 12.5 19.5V17L12 17M14 21H10M10 21H8M10 21C10.8284 21 11.5 20.3284 11.5 19.5V17L12 17M12 17V21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16 3H8C5.17157 3 3.75736 3 2.87868 3.87868C2 4.75736 2 6.17157 2 9V11C2 13.8284 2 15.2426 2.87868 16.1213C3.75736 17 5.17157 17 8 17H16C18.8284 17 20.2426 17 21.1213 16.1213C22 15.2426 22 13.8284 22 11V9C22 6.17157 22 4.75736 21.1213 3.87868C20.2426 3 18.8284 3 16 3Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    logout: '<path d="M15.5 18.5C15.5 18.9644 15.5 19.1966 15.4743 19.3916C15.2971 20.7378 14.2378 21.7971 12.8916 21.9743C12.6966 22 12.4644 22 12 22H8.5C5.67157 22 4.25736 22 3.37868 21.1213C2.5 20.2426 2.5 18.8284 2.5 16V8C2.5 5.17157 2.5 3.75736 3.37868 2.87868C4.25736 2 5.67157 2 8.5 2H12C12.4644 2 12.6966 2 12.8916 2.02567C14.2378 2.2029 15.2971 3.26222 15.4743 4.60842C15.5 4.80337 15.5 5.03558 15.5 5.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.5 3L7.28886 4.89443L7.28886 4.89443C8.12141 5.43234 8.53769 5.7013 8.76885 6.18461C9 6.66791 9 7.26932 9 8.47214V14.8593C9 15.9072 9 16.4312 8.81686 16.8733C8.63372 17.3155 8.29634 17.6062 7.62158 18.1875L3.5 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21.2131 12H13.4987M18.6316 9C19.6036 9.76 21.5 11.3289 21.5 12.0008C21.5 12.6728 19.6036 14.2417 18.6316 15.0017" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    check: '<path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    info: '<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    alert: '<path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 9V13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    copy: '<path d="M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7.5 16.5C6.10355 16.5 5.40533 16.5 4.84402 16.3036C3.83866 15.9518 3.0482 15.1613 2.69641 14.156C2.5 13.5947 2.5 12.8964 2.5 11.5V9.5C2.5 6.20017 2.5 4.55025 3.52513 3.52513C4.55025 2.5 6.20017 2.5 9.5 2.5H11.5C12.8964 2.5 13.5947 2.5 14.156 2.69641C15.1613 3.0482 15.9518 3.83866 16.3036 4.84402C16.5 5.40533 16.5 6.10355 16.5 7.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    star: '<path d="M12.7972 2.90494C13.2554 3.57043 13.9479 4.70769 14.6514 6.04507C15.1942 7.07701 15.4657 7.59298 15.8551 7.86959C16.2444 8.14621 16.812 8.2313 17.9472 8.40149C19.5204 8.63736 20.6806 8.89214 21.3467 9.05516C21.735 9.15017 21.9976 9.50036 21.9976 9.9001C21.9976 10.1262 21.9127 10.344 21.7606 10.5113C21.0637 11.2777 20.3487 12.0836 19.4701 12.961C18.605 13.8249 18.1724 14.2569 18.0253 14.7261C17.8781 15.1954 17.9834 15.7792 18.1939 16.9469C18.3735 17.9433 18.5569 19.1306 18.6921 20.4219C18.7528 21.0024 18.2921 21.5 17.7085 21.5C17.6522 21.5 17.5967 21.4962 17.542 21.4824C17.0502 21.3578 15.919 20.7845 14.1246 19.7243C13.0722 19.1025 12.5461 18.7917 11.9993 18.7917C11.4526 18.7917 10.9265 19.1026 9.87427 19.7244C8.08025 20.7845 6.94977 21.3578 6.45797 21.4824C6.40334 21.4962 6.34784 21.5 6.29148 21.5C5.70788 21.5 5.24716 21.0024 5.30793 20.4219C5.44314 19.1306 5.6265 17.9433 5.80612 16.9469C6.01661 15.7792 6.12186 15.1954 5.97471 14.7261C5.82756 14.2569 5.395 13.8249 4.52987 12.961C3.65132 12.0836 2.93633 11.2777 2.23944 10.5113C2.08729 10.344 2.00244 10.1262 2.00244 9.9001C2.00244 9.50036 2.265 9.15017 2.65328 9.05516C3.31945 8.89214 4.4796 8.63736 6.05284 8.40149C7.18801 8.2313 7.75559 8.14621 8.14498 7.86958C8.53437 7.59295 8.80577 7.07698 9.34859 6.04505C10.0521 4.70768 10.7445 3.57044 11.2026 2.90495C11.3825 2.64364 11.6827 2.5 11.9999 2.5C12.3171 2.5 12.6173 2.64364 12.7972 2.90494Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    plus: '<path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    send: '<path d="M21.0477 3.05293C18.8697 0.707363 2.48648 6.4532 2.50001 8.551C2.51535 10.9299 8.89809 11.6617 10.6672 12.1581C11.7311 12.4565 12.016 12.7625 12.2613 13.8781C13.3723 18.9305 13.9301 21.4435 15.2014 21.4996C17.2278 21.5892 23.1733 5.342 21.0477 3.05293Z" stroke="currentColor" stroke-width="1.5"/><path d="M11.4999 12.5L14.9999 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    wallet: '<path d="M5 3H14C14.93 3 15.395 3 15.7765 3.10222C16.8117 3.37962 17.6204 4.18827 17.8978 5.22354C18 5.60504 18 6.07003 18 7H5C3.89543 7 3 6.10457 3 5C3 3.89543 3.89543 3 5 3Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 5V15C3 17.8284 3 19.2426 3.87868 20.1213C4.75736 21 6.17157 21 9 21H15C17.8284 21 19.2426 21 20.1213 20.1213C21 19.2426 21 17.8284 21 15V13C21 10.1716 21 8.75736 20.1213 7.87868C19.2426 7 17.8284 7 15 7H7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21 12H19C18.535 12 18.3025 12 18.1118 12.0511C17.5941 12.1898 17.1898 12.5941 17.0511 13.1118C17 13.3025 17 13.535 17 14C17 14.465 17 14.6975 17.0511 14.8882C17.1898 15.4059 17.5941 15.8102 18.1118 15.9489C18.3025 16 18.535 16 19 16H21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    clock: '<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><path d="M12 8V12L14 14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    shield: '<path d="M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    filter: '<path d="M3 7H6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 17H9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 17L21 17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M15 7L21 7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M6 7C6 6.06812 6 5.60218 6.15224 5.23463C6.35523 4.74458 6.74458 4.35523 7.23463 4.15224C7.60218 4 8.06812 4 9 4C9.93188 4 10.3978 4 10.7654 4.15224C11.2554 4.35523 11.6448 4.74458 11.8478 5.23463C12 5.60218 12 6.06812 12 7C12 7.93188 12 8.39782 11.8478 8.76537C11.6448 9.25542 11.2554 9.64477 10.7654 9.84776C10.3978 10 9.93188 10 9 10C8.06812 10 7.60218 10 7.23463 9.84776C6.74458 9.64477 6.35523 9.25542 6.15224 8.76537C6 8.39782 6 7.93188 6 7Z" stroke="currentColor" stroke-width="1.5"/><path d="M12 17C12 16.0681 12 15.6022 12.1522 15.2346C12.3552 14.7446 12.7446 14.3552 13.2346 14.1522C13.6022 14 14.0681 14 15 14C15.9319 14 16.3978 14 16.7654 14.1522C17.2554 14.3552 17.6448 14.7446 17.8478 15.2346C18 15.6022 18 16.0681 18 17C18 17.9319 18 18.3978 17.8478 18.7654C17.6448 19.2554 17.2554 19.6448 16.7654 19.8478C16.3978 20 15.9319 20 15 20C14.0681 20 13.6022 20 13.2346 19.8478C12.7446 19.6448 12.3552 19.2554 12.1522 18.7654C12 18.3978 12 17.9319 12 17Z" stroke="currentColor" stroke-width="1.5"/>',
    candles: '<path d="M11 11V13C11 13.465 11 13.6975 10.9489 13.8882C10.8102 14.4059 10.4059 14.8102 9.88823 14.9489C9.69748 15 9.46499 15 9 15C8.53501 15 8.30252 15 8.11177 14.9489C7.59413 14.8102 7.18981 14.4059 7.05111 13.8882C7 13.6975 7 13.465 7 13V11C7 10.535 7 10.3025 7.05111 10.1118C7.18981 9.59413 7.59413 9.18981 8.11177 9.05111C8.30252 9 8.53501 9 9 9C9.46499 9 9.69748 9 9.88823 9.05111C10.4059 9.18981 10.8102 9.59413 10.9489 10.1118C11 10.3025 11 10.535 11 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 8V12C19 12.465 19 12.6975 18.9489 12.8882C18.8102 13.4059 18.4059 13.8102 17.8882 13.9489C17.6975 14 17.465 14 17 14C16.535 14 16.3025 14 16.1118 13.9489C15.5941 13.8102 15.1898 13.4059 15.0511 12.8882C15 12.6975 15 12.465 15 12V8C15 7.53501 15 7.30252 15.0511 7.11177C15.1898 6.59413 15.5941 6.18981 16.1118 6.05111C16.3025 6 16.535 6 17 6C17.465 6 17.6975 6 17.8882 6.05111C18.4059 6.18981 18.8102 6.59413 18.9489 7.11177C19 7.30252 19 7.53501 19 8Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M9 9V5M9 15V17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M17 6V3M17 14V17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 3V13C3 16.7712 3 18.6569 4.17157 19.8284C5.34315 21 7.22876 21 11 21H21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    line: '<path d="M21 21H10C6.70017 21 5.05025 21 4.02513 19.9749C3 18.9497 3 17.2998 3 14V3" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M5 20C5.43938 16.8438 7.67642 8.7643 10.4282 8.7643C12.3301 8.7643 12.8226 12.6353 14.6864 12.6353C17.8931 12.6353 17.4282 4 21 4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    grid: '<path d="M13.6903 19.4567C13.5 18.9973 13.5 18.4149 13.5 17.25C13.5 16.0851 13.5 15.5027 13.6903 15.0433C13.944 14.4307 14.4307 13.944 15.0433 13.6903C15.5027 13.5 16.0851 13.5 17.25 13.5C18.4149 13.5 18.9973 13.5 19.4567 13.6903C20.0693 13.944 20.556 14.4307 20.8097 15.0433C21 15.5027 21 16.0851 21 17.25C21 18.4149 21 18.9973 20.8097 19.4567C20.556 20.0693 20.0693 20.556 19.4567 20.8097C18.9973 21 18.4149 21 17.25 21C16.0851 21 15.5027 21 15.0433 20.8097C14.4307 20.556 13.944 20.0693 13.6903 19.4567Z" stroke="currentColor" stroke-linecap="square" stroke-linejoin="round" stroke-width="1.5"/><path d="M13.6903 8.95671C13.5 8.49728 13.5 7.91485 13.5 6.75C13.5 5.58515 13.5 5.00272 13.6903 4.54329C13.944 3.93072 14.4307 3.44404 15.0433 3.1903C15.5027 3 16.0851 3 17.25 3C18.4149 3 18.9973 3 19.4567 3.1903C20.0693 3.44404 20.556 3.93072 20.8097 4.54329C21 5.00272 21 5.58515 21 6.75C21 7.91485 21 8.49728 20.8097 8.95671C20.556 9.56928 20.0693 10.056 19.4567 10.3097C18.9973 10.5 18.4149 10.5 17.25 10.5C16.0851 10.5 15.5027 10.5 15.0433 10.3097C14.4307 10.056 13.944 9.56928 13.6903 8.95671Z" stroke="currentColor" stroke-linecap="square" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.1903 19.4567C3 18.9973 3 18.4149 3 17.25C3 16.0851 3 15.5027 3.1903 15.0433C3.44404 14.4307 3.93072 13.944 4.54329 13.6903C5.00272 13.5 5.58515 13.5 6.75 13.5C7.91485 13.5 8.49728 13.5 8.95671 13.6903C9.56928 13.944 10.056 14.4307 10.3097 15.0433C10.5 15.5027 10.5 16.0851 10.5 17.25C10.5 18.4149 10.5 18.9973 10.3097 19.4567C10.056 20.0693 9.56928 20.556 8.95671 20.8097C8.49728 21 7.91485 21 6.75 21C5.58515 21 5.00272 21 4.54329 20.8097C3.93072 20.556 3.44404 20.0693 3.1903 19.4567Z" stroke="currentColor" stroke-linecap="square" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.1903 8.95671C3 8.49728 3 7.91485 3 6.75C3 5.58515 3 5.00272 3.1903 4.54329C3.44404 3.93072 3.93072 3.44404 4.54329 3.1903C5.00272 3 5.58515 3 6.75 3C7.91485 3 8.49728 3 8.95671 3.1903C9.56928 3.44404 10.056 3.93072 10.3097 4.54329C10.5 5.00272 10.5 5.58515 10.5 6.75C10.5 7.91485 10.5 8.49728 10.3097 8.95671C10.056 9.56928 9.56928 10.056 8.95671 10.3097C8.49728 10.5 7.91485 10.5 6.75 10.5C5.58515 10.5 5.00272 10.5 4.54329 10.3097C3.93072 10.056 3.44404 9.56928 3.1903 8.95671Z" stroke="currentColor" stroke-linecap="square" stroke-linejoin="round" stroke-width="1.5"/>',
    book: '<path d="M15.5 7H8.5M12.499 11H8.49902" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 22H6C4.89543 22 4 21.1046 4 20M4 20C4 18.8954 4.89543 18 6 18H20V6C20 4.11438 20 3.17157 19.4142 2.58579C18.8284 2 17.8856 2 16 2H10C7.17157 2 5.75736 2 4.87868 2.87868C4 3.75736 4 5.17157 4 8V20Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19.5 18C19.5 18 18.5 18.7628 18.5 20C18.5 21.2372 19.5 22 19.5 22" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    gift: '<path d="M4 11V15C4 18.2998 4 19.9497 5.02513 20.9749C6.05025 22 7.70017 22 11 22H13C16.2998 22 17.9497 22 18.9749 20.9749C20 19.9497 20 18.2998 20 15V11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 9C3 8.25231 3 7.87846 3.20096 7.6C3.33261 7.41758 3.52197 7.26609 3.75 7.16077C4.09808 7 4.56538 7 5.5 7H18.5C19.4346 7 19.9019 7 20.25 7.16077C20.478 7.26609 20.6674 7.41758 20.799 7.6C21 7.87846 21 8.25231 21 9C21 9.74769 21 10.1215 20.799 10.4C20.6674 10.5824 20.478 10.7339 20.25 10.8392C19.9019 11 19.4346 11 18.5 11H5.5C4.56538 11 4.09808 11 3.75 10.8392C3.52197 10.7339 3.33261 10.5824 3.20096 10.4C3 10.1215 3 9.74769 3 9Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M6 3.78571C6 2.79949 6.79949 2 7.78571 2H8.14286C10.2731 2 12 3.7269 12 5.85714V7H9.21429C7.43908 7 6 5.56091 6 3.78571Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 3.78571C18 2.79949 17.2005 2 16.2143 2H15.8571C13.7269 2 12 3.7269 12 5.85714V7H14.7857C16.5609 7 18 5.56091 18 3.78571Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 11L12 22" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    bell: '<path d="M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    spend: '<path d="M10 4H14C17.7712 4 19.6569 4 20.8284 5.17157C22 6.34315 22 8.22876 22 12C22 15.7712 22 17.6569 20.8284 18.8284C19.6569 20 17.7712 20 14 20H10C6.22876 20 4.34315 20 3.17157 18.8284C2 17.6569 2 15.7712 2 12C2 8.22876 2 6.34315 3.17157 5.17157C4.34315 4 6.22876 4 10 4Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M2.5 9H21.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14 15L18 15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    account: '<path d="M2 12C2 8.22876 2 6.34315 3.11299 5.17157C4.22599 4 6.01733 4 9.6 4L14.4 4C17.9827 4 19.774 4 20.887 5.17157C22 6.34315 22 8.22876 22 12C22 15.7712 22 17.6569 20.887 18.8284C19.774 20 17.9827 20 14.4 20H9.6C6.01733 20 4.22599 20 3.11299 18.8284C2 17.6569 2 15.7712 2 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.5002 16.4998C12.3747 14.9008 11.0691 13.6349 9.43556 13.5282L9.00024 13.4998C8.84474 13.5039 8.69983 13.5094 8.5631 13.516C6.94399 13.5938 5.62457 14.9165 5.50024 16.4998" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M10.75 9.25C10.75 10.2165 9.9665 11 9 11C8.0335 11 7.25 10.2165 7.25 9.25C7.25 8.2835 8.0335 7.5 9 7.5C9.9665 7.5 10.75 8.2835 10.75 9.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14.5 8.99927L18.5 9.00001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14.5 12.4993L18.5 12.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    activity: '<path d="M12 21C7.75736 21 5.63604 21 4.31802 19.682C3 18.364 3 16.2426 3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7 14L9 12C9.40894 11.5911 9.61341 11.3866 9.83398 11.2773C10.2536 11.0693 10.7464 11.0693 11.166 11.2773C11.3866 11.3866 11.5911 11.5911 12 12L12 12C12.4089 12.4089 12.6134 12.6134 12.834 12.7227C13.2536 12.9307 13.7464 12.9307 14.166 12.7227C14.3866 12.6134 14.5911 12.4089 15 12L17 10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    globe: '<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><path d="M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M21 15H3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21 9H3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    passport: '<path d="M13.5 2H7.5C5.61438 2 4.67157 2 4.08579 2.58579C3.5 3.17157 3.5 4.11438 3.5 6V18C3.5 19.8856 3.5 20.8284 4.08579 21.4142C4.67157 22 5.61438 22 7.5 22H13.5C16.7998 22 18.4497 22 19.4749 20.9749C20.5 19.9497 20.5 18.2998 20.5 15V9C20.5 5.70017 20.5 4.05025 19.4749 3.02513C18.4497 2 16.7998 2 13.5 2Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M15.5 9.5C15.5 11.433 13.933 13 12 13C10.067 13 8.5 11.433 8.5 9.5C8.5 7.567 10.067 6 12 6C13.933 6 15.5 7.567 15.5 9.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8.5 17H15.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    idCard: '<path d="M14 3.5H10C6.22876 3.5 4.34315 3.5 3.17157 4.67157C2 5.84315 2 7.72876 2 11.5V12.5C2 16.2712 2 18.1569 3.17157 19.3284C4.34315 20.5 6.22876 20.5 10 20.5H14C17.7712 20.5 19.6569 20.5 20.8284 19.3284C22 18.1569 22 16.2712 22 12.5V11.5C22 7.72876 22 5.84315 20.8284 4.67157C19.6569 3.5 17.7712 3.5 14 3.5Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M5 16C6.03569 13.4189 9.89616 13.2491 11 16" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M9.75 9.75C9.75 10.7165 8.9665 11.5 8 11.5C7.0335 11.5 6.25 10.7165 6.25 9.75C6.25 8.7835 7.0335 8 8 8C8.9665 8 9.75 8.7835 9.75 9.75Z" stroke="currentColor" stroke-width="1.5"/><path d="M14 8.5H19M14 12H19M14 15.5H16.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    license: '<path d="M20.4999 14V10C20.4999 6.22876 20.4999 4.34315 19.3284 3.17157C18.1568 2 16.2712 2 12.4999 2H11.5C7.72883 2 5.84323 2 4.67166 3.17156C3.50008 4.34312 3.50007 6.22872 3.50004 9.99993L3.5 13.9999C3.49997 17.7712 3.49995 19.6568 4.67153 20.8284C5.8431 22 7.72873 22 11.5 22H12.4999C16.2712 22 18.1568 22 19.3284 20.8284C20.4999 19.6569 20.4999 17.7712 20.4999 14Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8 7H16M8 12H16M8 17L12 17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    phone: '<path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    message: '<path d="M21.9598 12.9919C21.6856 17.2342 18.3536 20.6134 14.1706 20.8915C13.4574 20.9389 12.7285 21.001 12 21.001C10.4054 21.001 8.95127 20.8637 7.44544 20.2902C7.44544 20.2902 5.56108 21.7589 3.69962 21.4587C3.31009 21.3959 3.11532 21.3644 3.00091 21.1343C2.8865 20.9042 3.00788 20.6756 3.25063 20.2185C3.65964 19.4483 3.92248 18.6737 3.80076 17.8306C3.73703 17.3892 3.50433 16.9974 3.27644 16.6136L3.26529 16.5948C2.62637 15.5188 2.12462 14.2975 2.04024 12.9919C1.98659 12.1617 1.98659 11.3019 2.04024 10.4717C2.31441 6.22935 5.64639 2.85011 9.8294 2.57205C11.2536 2.47738 12.7435 2.47719 14.1706 2.57205C18.3536 2.85011 21.6856 6.22935 21.9598 10.4717C22.0134 11.3019 22.0134 12.1617 21.9598 12.9919Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8.75 14.501H15.25M8.75 9.50098H12.25" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    camera: '<path d="M12.6974 3.5H11.303C10.5884 3.5 10.2311 3.5 9.91067 3.612C9.71499 3.68039 9.53113 3.77879 9.36568 3.90367C9.09474 4.10816 8.89655 4.40544 8.50018 5L8.50017 5.00001C8.29717 5.30453 7.99794 5.75337 7.87867 5.87871C7.58314 6.18927 7.19563 6.39666 6.77329 6.47029C6.60284 6.5 6.41985 6.5 6.05387 6.5C5.07379 6.5 4.58376 6.5 4.18307 6.61342C3.18074 6.89716 2.39734 7.68055 2.1136 8.68289C2.00018 9.08357 2.00018 9.57361 2.00018 10.5537V14.5C2.00018 17.3284 2.00018 18.7426 2.87886 19.6213C3.75754 20.5 5.17176 20.5 8.00018 20.5H16.0002C18.8286 20.5 20.2428 20.5 21.1215 19.6213C22.0002 18.7426 22.0002 17.3284 22.0002 14.5V10.5537C22.0002 9.57361 22.0002 9.08357 21.8868 8.68289C21.603 7.68055 20.8196 6.89716 19.8173 6.61342C19.4166 6.5 18.9266 6.5 17.9465 6.5C17.5805 6.5 17.3975 6.5 17.2271 6.47029C16.8047 6.39666 16.4172 6.18927 16.1217 5.87871C16.0024 5.75336 15.7032 5.30451 15.5002 5C15.1038 4.40544 14.9056 4.10816 14.6347 3.90367C14.4692 3.77879 14.2854 3.68039 14.0897 3.612C13.7693 3.5 13.412 3.5 12.6974 3.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16.0002 13C16.0002 15.2091 14.2093 17 12.0002 17C9.79104 17 8.00018 15.2091 8.00018 13C8.00018 10.7909 9.79104 9 12.0002 9C14.2093 9 16.0002 10.7909 16.0002 13Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19.1252 9.5H19.0002M19.2502 9.5C19.2502 9.63807 19.1383 9.75 19.0002 9.75C18.8621 9.75 18.7502 9.63807 18.7502 9.5C18.7502 9.36193 18.8621 9.25 19.0002 9.25C19.1383 9.25 19.2502 9.36193 19.2502 9.5Z" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
    upload: '<path d="M5.25 21H18.75C18.9822 21 19.0983 21 19.196 20.9904C20.1456 20.8968 20.8968 20.1456 20.9904 19.196C21 19.0983 21 18.9822 21 18.75C21 18.5178 21 18.4017 20.9904 18.304C20.8968 17.3544 20.1456 16.6032 19.196 16.5096C19.0983 16.5 18.9822 16.5 18.75 16.5H17.0607C16.8324 16.5 16.7182 16.5 16.6087 16.5121C16.2317 16.5538 15.8742 16.7018 15.5781 16.939C15.4921 17.0079 15.4114 17.0886 15.25 17.25C15.0886 17.4114 15.0079 17.4921 14.9219 17.561C14.6258 17.7982 14.2683 17.9462 13.8913 17.9879C13.7818 18 13.6676 18 13.4393 18H10.5607C10.3324 18 10.2182 18 10.1087 17.9879C9.73165 17.9462 9.37423 17.7982 9.07814 17.561C8.99213 17.4921 8.91142 17.4114 8.75 17.25C8.58858 17.0886 8.50787 17.0079 8.42186 16.939C8.12577 16.7018 7.76835 16.5538 7.3913 16.5121C7.28177 16.5 7.16763 16.5 6.93934 16.5H5.25C5.01783 16.5 4.90175 16.5 4.80397 16.5096C3.85441 16.6032 3.10315 17.3544 3.00963 18.304C3 18.4017 3 18.5178 3 18.75C3 18.9822 3 19.0983 3.00963 19.196C3.10315 20.1456 3.85441 20.8968 4.80397 20.9904C4.90175 21 5.01783 21 5.25 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16.5 7.49996C16.5 7.49996 13.1858 3.00001 12 3C10.8141 2.99999 7.5 7.5 7.5 7.5M12 4V15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    mail: '<path d="M2 6L8.91302 9.91697C11.4616 11.361 12.5384 11.361 15.087 9.91697L22 6" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M2.01577 13.4756C2.08114 16.5412 2.11383 18.0739 3.24496 19.2094C4.37608 20.3448 5.95033 20.3843 9.09883 20.4634C11.0393 20.5122 12.9607 20.5122 14.9012 20.4634C18.0497 20.3843 19.6239 20.3448 20.7551 19.2094C21.8862 18.0739 21.9189 16.5412 21.9842 13.4756C22.0053 12.4899 22.0053 11.5101 21.9842 10.5244C21.9189 7.45886 21.8862 5.92609 20.7551 4.79066C19.6239 3.65523 18.0497 3.61568 14.9012 3.53657C12.9607 3.48781 11.0393 3.48781 9.09882 3.53656C5.95033 3.61566 4.37608 3.65521 3.24495 4.79065C2.11382 5.92608 2.08114 7.45885 2.01576 10.5244C1.99474 11.5101 1.99475 12.4899 2.01577 13.4756Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>',
    lock: '<path d="M4.26781 18.8447C4.49269 20.515 5.87613 21.8235 7.55966 21.9009C8.97627 21.966 10.4153 22 12 22C13.5847 22 15.0237 21.966 16.4403 21.9009C18.1239 21.8235 19.5073 20.515 19.7322 18.8447C19.879 17.7547 20 16.6376 20 15.5C20 14.3624 19.879 13.2453 19.7322 12.1553C19.5073 10.485 18.1239 9.17649 16.4403 9.09909C15.0237 9.03397 13.5847 9 12 9C10.4153 9 8.97627 9.03397 7.55966 9.09909C5.87613 9.17649 4.49269 10.485 4.26781 12.1553C4.12105 13.2453 4 14.3624 4 15.5C4 16.6376 4.12105 17.7547 4.26781 18.8447Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7.5 9V6.5C7.5 4.01472 9.51472 2 12 2C14.4853 2 16.5 4.01472 16.5 6.5V9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 15.5H12M12.25 15.5C12.25 15.6381 12.1381 15.75 12 15.75C11.8619 15.75 11.75 15.6381 11.75 15.5C11.75 15.3619 11.8619 15.25 12 15.25C12.1381 15.25 12.25 15.3619 12.25 15.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8.125 15.5H8M8.25 15.5C8.25 15.6381 8.13807 15.75 8 15.75C7.86193 15.75 7.75 15.6381 7.75 15.5C7.75 15.3619 7.86193 15.25 8 15.25C8.13807 15.25 8.25 15.3619 8.25 15.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16.125 15.5H16M16.25 15.5C16.25 15.6381 16.1381 15.75 16 15.75C15.8619 15.75 15.75 15.6381 15.75 15.5C15.75 15.3619 15.8619 15.25 16 15.25C16.1381 15.25 16.25 15.3619 16.25 15.5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    eye: '<path d="M2 8C2 8 6.47715 3 12 3C17.5228 3 22 8 22 8" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M21.544 13.045C21.848 13.4713 22 13.6845 22 14C22 14.3155 21.848 14.5287 21.544 14.955C20.1779 16.8706 16.6892 21 12 21C7.31078 21 3.8221 16.8706 2.45604 14.955C2.15201 14.5287 2 14.3155 2 14C2 13.6845 2.15201 13.4713 2.45604 13.045C3.8221 11.1294 7.31078 7 12 7C16.6892 7 20.1779 11.1294 21.544 13.045Z" stroke="currentColor" stroke-width="1.5"/><path d="M15 14C15 12.3431 13.6569 11 12 11C10.3431 11 9 12.3431 9 14C9 15.6569 10.3431 17 12 17C13.6569 17 15 15.6569 15 14Z" stroke="currentColor" stroke-width="1.5"/>',
    eyeOff: '<path d="M22 8C22 8 18 14 12 14C6 14 2 8 2 8" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/><path d="M15 13.5L16.5 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 11L22 13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M2 13L4 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M9 13.5L7.5 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    google: '<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><path d="M12 12H17C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C13.3807 7 14.6307 7.55964 15.5355 8.46447" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    apple: '<path d="M12 5.75C12 3.75 13.5 1.75 15.5 1.75C15.5 3.75 14 5.75 12 5.75Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.5 8.09001C11.9851 8.09001 11.5867 7.92646 11.1414 7.74368C10.5776 7.51225 9.93875 7.25 8.89334 7.25C7.02235 7.25 4 8.74945 4 12.7495C4 17.4016 7.10471 22.25 9.10471 22.25C9.77426 22.25 10.3775 21.9871 10.954 21.7359C11.4815 21.5059 11.9868 21.2857 12.5 21.2857C13.0132 21.2857 13.5185 21.5059 14.046 21.7359C14.6225 21.9871 15.2257 22.25 15.8953 22.25C17.2879 22.25 18.9573 19.8992 20 16.9008C18.3793 16.2202 17.338 14.618 17.338 12.75C17.338 11.121 18.2036 10.0398 19.5 9.25C18.5 7.75 17.0134 7.25 15.9447 7.25C14.8993 7.25 14.2604 7.51225 13.6966 7.74368C13.2514 7.92646 13.0149 8.09001 12.5 8.09001Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>',
    checkCircle: '<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-width="1.5"/><path d="M8 12.5L10.5 15L16 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    userCheck: '<path d="M3 21.0001C3.28417 17.3057 6.3 14.2192 10.0008 14.0378C10.3134 14.0225 10.6446 14.0096 11 13.9999L11.995 14.0662C13.0751 14.1382 14.0925 14.4366 15 14.9146" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><circle cx="11" cy="6.99988" r="4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14 19.3332C14 19.3332 14.875 19.3332 15.75 20.9999C15.75 20.9999 18.5294 16.8332 21 15.9999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    qr: '<path d="M3 6C3 4.58579 3 3.87868 3.43934 3.43934C3.87868 3 4.58579 3 6 3C7.41421 3 8.12132 3 8.56066 3.43934C9 3.87868 9 4.58579 9 6C9 7.41421 9 8.12132 8.56066 8.56066C8.12132 9 7.41421 9 6 9C4.58579 9 3.87868 9 3.43934 8.56066C3 8.12132 3 7.41421 3 6Z" stroke="currentColor" stroke-width="1.5"/><path d="M3 18C3 16.5858 3 15.8787 3.43934 15.4393C3.87868 15 4.58579 15 6 15C7.41421 15 8.12132 15 8.56066 15.4393C9 15.8787 9 16.5858 9 18C9 19.4142 9 20.1213 8.56066 20.5607C8.12132 21 7.41421 21 6 21C4.58579 21 3.87868 21 3.43934 20.5607C3 20.1213 3 19.4142 3 18Z" stroke="currentColor" stroke-width="1.5"/><path d="M3 12L9 12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 3V8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M15 6C15 4.58579 15 3.87868 15.4393 3.43934C15.8787 3 16.5858 3 18 3C19.4142 3 20.1213 3 20.5607 3.43934C21 3.87868 21 4.58579 21 6C21 7.41421 21 8.12132 20.5607 8.56066C20.1213 9 19.4142 9 18 9C16.5858 9 15.8787 9 15.4393 8.56066C15 8.12132 15 7.41421 15 6Z" stroke="currentColor" stroke-width="1.5"/><path d="M21 12H15C13.5858 12 12.8787 12 12.4393 12.4393C12 12.8787 12 13.5858 12 15M12 17.7692V20.5385M15 15V16.5C15 17.9464 15.7837 18 17 18C17.5523 18 18 18.4477 18 19M16 21H15M18 15C19.4142 15 20.1213 15 20.5607 15.44C21 15.8799 21 16.5881 21 18.0043C21 19.4206 21 20.1287 20.5607 20.5687C20.24 20.8898 19.7767 20.9766 19 21" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
  };
  function icon(name, size, cls) {
    const s = size || 18;
    return `<svg class="${cls || ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${P[name] || ''}</svg>`;
  }
  function deltaArrow(v) {
    return v >= 0
      ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 7l6 9H6z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 17l-6-9h12z"/></svg>';
  }
  function delta(v, cls) {
    return `<span class="delta ${v >= 0 ? 'up' : 'down'} ${cls || ''}">${deltaArrow(v)}${fmt.pct(v)}</span>`;
  }
  // NOVRA wordmark (assets/brand/novra-wordmark.svg), inherits text colour
  const wordmark = '<svg class="nv-wordmark" viewBox="0 0 779 137" fill="currentColor" fill-rule="evenodd" role="img" aria-label="Novra"><path d="M2.46332 2.66617L17.5855 2.66617C18.5435 2.66617 19.3874 3.05357 20.1173 3.82835L118.172 107.262L118.172 5.12725C118.172 3.48653 119.016 2.66617 120.704 2.66617L134.868 2.66617C136.51 2.66617 137.331 3.48653 137.331 5.12725L137.331 131.599C137.331 133.286 136.487 134.129 134.799 134.129H119.267C118.309 134.129 117.465 133.741 116.735 132.967L19.2277 30.4217L19.2277 131.599C19.2277 133.286 18.3838 134.129 16.6959 134.129H2.46332C0.821097 134.129 0 133.286 0 131.599L0 5.12725C0 3.48653 0.821097 2.66617 2.46332 2.66617Z"/><path d="M239.149 0C288.69 0 320.166 25.8413 320.166 68.4317C320.166 111.022 288.69 137 239.149 137C189.472 137 158.201 111.022 158.201 68.4317C158.201 25.8413 189.472 0 239.149 0ZM239.149 17.7745C201.173 17.7745 177.839 36.6427 177.839 68.4317C177.839 100.221 201.173 119.089 239.149 119.089C277.126 119.089 300.391 100.221 300.391 68.4317C300.391 36.6427 277.126 17.7745 239.149 17.7745Z"/><path d="M323.04 2.66617L339.188 2.66617C340.374 2.66617 341.264 3.25865 341.857 4.44362L395.777 114.03L449.696 4.44362C450.29 3.25865 451.179 2.66617 452.365 2.66617L468.445 2.66617C470.681 2.66617 471.319 3.66885 470.361 5.67417L407.82 132.283C407.227 133.514 406.314 134.129 405.083 134.129H386.402C385.216 134.129 384.327 133.514 383.734 132.283L321.124 5.67417C320.166 3.66885 320.805 2.66617 323.04 2.66617Z"/><path d="M488.768 2.66617L554.388 2.66617C589.423 2.66617 607.829 15.8603 607.829 42.9322C607.829 61.6637 597.565 74.1058 578.885 78.8229L617.956 130.3C619.53 132.488 618.641 134.129 616.109 134.129H598.934C598.021 134.129 597.246 133.719 596.607 132.898L558.289 81.7625H505.532V131.599C505.532 133.286 504.688 134.129 503 134.129H488.768C487.08 134.129 486.236 133.286 486.236 131.599V5.12725C486.236 3.48653 487.08 2.66617 488.768 2.66617ZM505.532 20.7824V63.6462L553.636 63.6462C579.09 63.6462 588.396 57.4252 588.396 42.6587C588.396 27.6188 579.09 20.7824 553.636 20.7824L505.532 20.7824Z"/><path d="M695.688 2.66617L711.153 2.66617C712.43 2.66617 713.365 3.28145 713.958 4.51199L778.552 131.052C779.556 133.103 778.872 134.129 776.5 134.129H760.967C759.735 134.129 758.8 133.514 758.161 132.283L742.697 102.34H663.87L648.474 132.283C647.836 133.514 646.901 134.129 645.669 134.129H630.136C627.81 134.129 627.148 133.103 628.152 131.052L692.951 4.51199C693.59 3.28145 694.502 2.66617 695.688 2.66617ZM673.108 84.2919H733.46L703.352 24.8842L673.108 84.2919Z"/></svg>';
  const brandMark = '<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--accent1)"/><path d="M9.5 23V9h2.6l7.4 9.6V9h2.6v14h-2.6l-7.4-9.6V23z" fill="var(--on-accent)"/></svg>';

  // Logo chip for an asset: colour comes from the --mark-* palette
  function logo(sym, mark, size, square) {
    const base = sym.replace(/-.*$/, '');
    const label = base.slice(0, size === 'sm' || size === 'md' ? 1 : size === 'lg' ? 3 : 2);
    return `<span class="logo ${size || ''} ${square ? 'sq' : ''}" style="background: var(--mark-${mark || 5})" aria-hidden="true">${esc(label)}</span>`;
  }

  /* ---------- Overlays ---------- */
  function modal(opts) {
    const scrim = h(`<div class="scrim ${opts.sheet ? 'sheet' : ''}" role="presentation"></div>`);
    const box = h(`<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Dialog')}" ${opts.width ? `style="max-width:${opts.width}"` : ''}>
      ${opts.title !== undefined ? `<div class="modal-head"><div class="t-h5">${esc(opts.title)}</div><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>` : ''}
      <div class="modal-body"></div></div>`);
    const body = box.querySelector('.modal-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    scrim.appendChild(box);
    const prev = document.activeElement;
    function close() { scrim.remove(); document.removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); opts.onClose && opts.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    scrim.addEventListener('click', e => { if (e.target === scrim || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(scrim);
    const f = box.querySelector('[autofocus], input, button:not([data-close])');
    f && f.focus();
    return { el: box, body, close };
  }
  let toastTimer;
  function toast(title, sub, kind) {
    $$('.toast').forEach(t => t.remove());
    const t = h(`<div class="toast" role="status"><span class="${kind === 'error' ? 'down' : 'up'}">${icon(kind === 'error' ? 'alert' : 'check', 24)}</span><div><div class="t-label">${esc(title)}</div>${sub ? `<div class="t-small n2">${esc(sub)}</div>` : ''}</div></div>`);
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), LINK.has('view') ? 600000 : 4000);
  }

  function loginModal(onDone) {
    const m = modal({
      title: 'Log in',
      body: `<div class="col gap-16">
          <div class="col gap-8 text-center" style="padding: var(--space-16) 0 var(--space-8)">
            <div class="row center nv-wordmark-lg">${wordmark}</div>
            <div class="t-h3 mt-8">Welcome to Novra</div>
            <div class="t-small n2">This is a demo. One click logs you in with a sample account. No email or password needed.</div>
          </div>
          <button class="btn btn-primary btn-lg btn-full" data-login autofocus>Log in</button>
          <div class="t-small n2 text-center">New to Novra? <a class="w-medium n1" href="${APP}/signup" style="text-decoration: underline">Create an account</a></div>
          <div class="t-caption n3 text-center">Nothing is sent or stored outside this browser.</div>
        </div>`,
    });
    m.body.querySelector('[data-login]').addEventListener('click', () => {
      auth.login(); m.close(); toast('Logged in', 'Welcome back, ' + DEMO_USER.name.split(' ')[0]);
      onDone && onDone();
    });
    return m;
  }

  /* ---------- App shell (Novra layout: sidebar + top bar) ---------- */
  const TABS = [
    { id: 'home', label: 'Home', href: APP + '/', icon: 'home' },
    { id: 'spend', label: 'Spend', icon: 'spend', soon: true },
    { id: 'trade', label: 'Trade', href: APP + '/trade', icon: 'trade' },
    { id: 'stocks', label: 'Stocks & ETFs', short: 'Stocks', href: APP + '/stocks', icon: 'stocks' },
    { id: 'earn', label: 'Earn', href: APP + '/earn', icon: 'earn' },
    { id: 'invest', label: 'Invest', href: APP + '/invest', icon: 'invest' },
    { id: 'portfolio', label: 'My Portfolio', short: 'Portfolio', href: APP + '/portfolio', icon: 'portfolio' },
    { id: 'account', label: 'Account', icon: 'account', soon: true },
    { id: 'activity', label: 'Activity', icon: 'activity', soon: true },
  ];

  function totalBalance() {
    const D = window.NovraData; if (!D) return 0;
    const t = D.holdings.reduce((a, x) => a + x.qty * x.price, 0);
    return t + perpValue() + D.invested.reduce((a, i) => a + i.value, 0) + D.earnBalance;
  }
  // Margin plus open PnL across perp positions
  function perpValue() {
    const D = window.NovraData; if (!D) return 0;
    return D.positions.reduce((a, p) => { const m = D.markets.find(x => x.sym === p.sym); return a + (p.size * p.entry) / p.lev + (m.price - p.entry) * p.size * (p.side === 'Long' ? 1 : -1); }, 0);
  }

  function renderShell(active, main) {
    const app = h('<div class="app"></div>');
    const side = h(`<aside class="sidebar" aria-label="Main">
      <a class="brand" href="${APP}/" aria-label="Novra home">${wordmark}</a>
      ${TABS.map(t => t.soon
        ? `<span class="side-item soon" aria-disabled="true">${icon(t.icon)}${t.label}<span class="badge">Soon</span></span>`
        : `<a class="side-item ${t.id === active ? 'active' : ''}" href="${t.href}" ${t.id === active ? 'aria-current="page"' : ''}>${icon(t.icon)}${t.label}</a>`).join('')}
      <div class="side-foot"><button class="side-item" data-referral style="width:100%">${icon('gift')}Referrals</button></div>
    </aside>`);
    const col = h('<div class="app-main"></div>');
    const top = h(`<header class="topbar">
      <a class="brand" href="${APP}/" aria-label="Novra home">${wordmark}</a>
      <label class="search" data-search>${icon('search', 18)}<input type="search" placeholder="Search assets and markets" aria-label="Search" autocomplete="off"><span class="kbd">/</span></label>
      <div class="topbar-right">
        <button class="icon-btn nav-search-icon" data-open-search aria-label="Search">${icon('search', 22)}</button>
        <div data-bal></div>
        <div style="position:relative"><button class="icon-btn" data-settings aria-label="Preferences" aria-haspopup="menu">${icon('settings', 22)}</button></div>
        <div data-acct></div>
      </div>
    </header>`);
    app.appendChild(side); app.appendChild(col);
    col.appendChild(top); col.appendChild(main);
    document.body.prepend(app);

    const bar = h(`<nav class="bottom-bar" aria-label="Main">${TABS.filter(t => !t.soon && t.id !== 'invest').map(t => `<a href="${t.href}" class="${t.id === active ? 'active' : ''}">${icon(t.icon, 24)}<span>${t.short || t.label}</span></a>`).join('')}</nav>`);
    document.body.appendChild(bar);
    document.body.classList.add('has-bottom-bar');

    function renderAcct() {
      const u = auth.user();
      top.querySelector('[data-acct]').className = 'row gap-8';
      top.querySelector('[data-acct]').innerHTML = u
        ? `<div style="position:relative"><button class="account" data-acct-btn aria-haspopup="menu"><span class="logo md" style="background: var(--ink); color: var(--accent1)">${esc(u.initials)}</span><span class="acct-name t-label">${esc(u.handle)}</span>${icon('chevronDown', 16)}</button></div>`
        : `<a class="btn btn-ghost hide-sm" href="${APP}/signup">Sign up</a><button class="btn btn-primary" data-login>Log in</button>`;
    }
    renderAcct();
    document.addEventListener('novra:auth', renderAcct);

    app.addEventListener('click', e => {
      if (e.target.closest('[data-login]') && e.target.closest('.topbar')) loginModal();
      const ab = e.target.closest('[data-acct-btn]'); if (ab) openMenu(ab, acctMenu());
      const sb = e.target.closest('[data-settings]'); if (sb) openMenu(sb, settingsMenu());
      if (e.target.closest('[data-open-search]')) openSearchModal();
      if (e.target.closest('[data-referral]')) referralModal();
    });
    const input = top.querySelector('[data-search] input');
    wireSearch(top.querySelector('[data-search]'), input);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        if (getComputedStyle(top.querySelector('[data-search]')).display === 'none') openSearchModal(); else input.focus();
      }
    });
  }

  function referralModal() {
    const code = 'ALEX-7K2M';
    const m = modal({ title: 'Invite friends', body: `<div class="col gap-16">
      <p class="t-body n2">Share your code or link. Friends get a smoother onboarding, and you earn trading perks when they join.</p>
      <div class="well pad"><span class="t-small n2">Referral reward</span><div class="t-h4 mt-4">1 month of fee-free trading for every 5 friends</div></div>
      <div class="field"><span class="field-label">Your referral code</span><div class="row gap-8"><input class="input" value="${code}" readonly aria-label="Referral code"><button class="btn btn-secondary btn-lg" data-copy="${code}">${icon('copy', 18)}Copy</button></div></div>
      <div class="field"><span class="field-label">Referral link</span><div class="row gap-8"><input class="input" value="https://novra.app/r/${code}" readonly aria-label="Referral link"><button class="btn btn-secondary btn-lg" data-copy="https://novra.app/r/${code}">${icon('copy', 18)}Copy</button></div></div>
    </div>` });
    m.body.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.copy); } catch (e) { /* clipboard unavailable */ } toast('Copied', b.dataset.copy); });
  }

  // Donut chart. parts: [{value, color}]
  function donut(parts, center, ringColor) {
    const total = parts.reduce((a, p) => a + p.value, 0) || 1, r = 15.5, c = 2 * Math.PI * r;
    let off = 0;
    const segs = parts.map(p => { const len = (p.value / total) * c; const seg = `<circle r="${r}" cx="18" cy="18" fill="none" stroke="${p.color}" stroke-width="4" stroke-dasharray="${Math.max(0, len - 0.6)} ${c}" stroke-dashoffset="${-off}"/>`; off += len; return seg; }).join('');
    return `<div class="donut"><svg viewBox="0 0 36 36" aria-hidden="true"><circle r="${r}" cx="18" cy="18" fill="none" stroke="${ringColor || 'var(--surface3)'}" stroke-width="4"/>${segs}</svg><div class="donut-center">${center || ''}</div></div>`;
  }


  /* ---------- V2 shell: grouped sidebar, no top bar ---------- */
  const GROUPS = [
    { id: 'main', label: '', items: ['home', 'portfolio'] },
    { id: 'markets', label: 'Markets', items: ['trade', 'stocks'] },
    { id: 'grow', label: 'Grow', items: ['earn', 'invest'] },
    { id: 'account', label: 'Account', items: ['spend', 'account', 'activity', 'referrals'] },
  ];
  function renderShellV2(active, main) {
    const D = window.NovraData || {};
    const byId = Object.fromEntries(TABS.map(t => [t.id, t]));
    byId.referrals = { id: 'referrals', label: 'Referrals', icon: 'gift', action: 'referral' };
    const counts = { trade: (D.positions || []).length, stocks: (D.stocks || []).length, portfolio: (D.holdings || []).length };
    const collapsed = new Set(store.get('novra.v2.collapsed', []));
    const app = h('<div class="app v2-app"></div>');
    const side = h('<aside class="v2-side" aria-label="Main"></aside>');
    const col = h('<div class="app-main v2-main"></div>');
    const mtop = h(`<header class="topbar v2-mtop"><a class="brand" href="${APP}/" aria-label="Novra home">${wordmark}</a><div class="topbar-right"><button class="icon-btn" data-open-search aria-label="Search">${icon('search', 22)}</button><div data-macct></div></div></header>`);
    app.appendChild(side); app.appendChild(col); col.appendChild(mtop); col.appendChild(main);
    document.body.prepend(app);

    function item(id) {
      const t = byId[id];
      if (t.soon) return `<span class="v2-item soon" aria-disabled="true">${icon(t.icon)}<span class="grow">${t.label}</span><span class="badge">Soon</span></span>`;
      if (t.action) return `<button class="v2-item" data-${t.action}>${icon(t.icon)}<span class="grow">${t.label}</span></button>`;
      return `<a class="v2-item ${id === active ? 'active' : ''}" href="${t.href}" ${id === active ? 'aria-current="page"' : ''}>${icon(t.icon)}<span class="grow">${t.label}</span>${counts[id] ? `<span class="v2-count">${counts[id]}</span>` : ''}</a>`;
    }
    function render() {
      const u = auth.user();
      const fav = store.get('novra.fav', ['BTC-USD', 'ETH-USD', 'NVDA-PERP', 'GOLD-USD']);
      const watch = fav.map(sym => (D.allMarkets || []).find(m => m.sym === sym)).filter(Boolean).slice(0, 5);
      side.innerHTML = `
        <div class="v2-side-top">
          <a class="brand" href="${APP}/" aria-label="Novra home">${wordmark}</a>
          <label class="search v2-search" data-search>${icon('search', 16)}<input type="search" placeholder="Search" aria-label="Search" autocomplete="off"><span class="kbd">/</span></label>
        </div>
        <nav class="v2-nav">${GROUPS.map(g => `
          <div class="v2-group ${collapsed.has(g.id) ? 'collapsed' : ''}">
            ${g.label ? `<button class="v2-group-head" data-group="${g.id}" aria-expanded="${!collapsed.has(g.id)}"><span>${g.label}</span>${icon('chevronDown', 16)}</button>` : ''}
            <div class="v2-group-items">${g.items.map(item).join('')}</div>
          </div>`).join('')}
          <div class="v2-group ${collapsed.has('watch') ? 'collapsed' : ''}">
            <div class="v2-group-head-row"><button class="v2-group-head" data-group="watch" aria-expanded="${!collapsed.has('watch')}"><span>Watchlist</span>${icon('chevronDown', 16)}</button><a class="icon-btn v2-add" href="${APP}/trade" aria-label="Add to watchlist">${icon('plus', 16)}</a></div>
            <div class="v2-group-items">${watch.map(m => `<a class="v2-item v2-watch" href="${APP}/trade?m=${encodeURIComponent(m.sym)}">${logo(m.base === 'USD' ? m.quote : m.base, m.mark, 'sm')}<span class="grow ellipsis">${esc(m.sym)}</span><span class="t-caption ${m.chg >= 0 ? 'up' : 'down'}">${fmt.signedPct(m.chg)}</span></a>`).join('') || '<span class="t-caption n3 v2-empty">Star markets in Trade to pin them here.</span>'}</div>
          </div>
        </nav>
        <div class="v2-side-foot">
          ${u ? `<div style="position:relative"><button class="v2-user" data-v2-acct aria-haspopup="menu">
              <span class="logo md" style="background: var(--ink); color: var(--accent1)">${esc(u.initials)}</span>
              <span class="col grow" style="align-items:flex-start;min-width:0"><span class="t-label ellipsis">${esc(u.name)}</span><span class="t-caption n2 ellipsis">${esc(u.handle)}</span></span>${icon('chevronDown', 16)}</button></div>`
            : `<div class="col gap-8"><button class="btn btn-primary btn-full" data-login>Log in</button><a class="btn btn-ghost btn-full" href="${APP}/signup">Sign up</a></div>`}
          <div class="row between mt-8"><div style="position:relative"><button class="icon-btn" data-settings aria-label="Preferences">${icon('settings', 18)}</button></div><a class="t-caption n2" href="/">All versions</a></div>
        </div>`;
      mtop.querySelector('[data-macct]').innerHTML = u ? `<button class="icon-btn" data-v2-acct-m aria-label="Account"><span class="logo sm" style="background: var(--ink); color: var(--accent1)">${esc(u.initials[0])}</span></button>` : `<button class="btn btn-primary btn-sm" data-login>Log in</button>`;
      const input = side.querySelector('[data-search] input');
      wireSearch(side.querySelector('[data-search]'), input);
    }
    render();
    document.addEventListener('novra:auth', render);

    app.addEventListener('click', e => {
      const g = e.target.closest('[data-group]');
      if (g) { const id = g.dataset.group; collapsed.has(id) ? collapsed.delete(id) : collapsed.add(id); store.set('novra.v2.collapsed', [...collapsed]); g.closest('.v2-group').classList.toggle('collapsed', collapsed.has(id)); g.setAttribute('aria-expanded', !collapsed.has(id)); return; }
      if (e.target.closest('[data-login]')) loginModal();
      if (e.target.closest('[data-referral]')) referralModal();
      if (e.target.closest('[data-open-search]')) openSearchModal();
      const ab = e.target.closest('[data-v2-acct]'); if (ab) openMenu(ab, acctMenu(), true);
      const am = e.target.closest('[data-v2-acct-m]'); if (am) openMenu(am, acctMenu());
      const sb = e.target.closest('.v2-side [data-settings]'); if (sb) openMenu(sb, settingsMenu(), true);
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        const input = side.querySelector('[data-search] input');
        e.preventDefault();
        if (getComputedStyle(side).display === 'none') openSearchModal(); else input.focus();
      }
    });
    const bar = h(`<nav class="bottom-bar" aria-label="Main">${TABS.filter(t => !t.soon && t.id !== 'invest').map(t => `<a href="${t.href}" class="${t.id === active ? 'active' : ''}">${icon(t.icon, 24)}<span>${t.short || t.label}</span></a>`).join('')}</nav>`);
    document.body.appendChild(bar);
    document.body.classList.add('has-bottom-bar');
  }

  // Delta with a filled circle arrow (V2 KPI cards)
  function deltaCircle(v, text) {
    const up = v >= 0;
    return `<span class="dc ${up ? 'up' : 'down'}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="M8 ${up ? '11.5V4.5M5 7.5l3-3 3 3' : '4.5v7M5 8.5l3 3 3-3'}" stroke="var(--surface1)" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>${text}</span>`;
  }

  let openMenuEl = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
  function openMenu(anchor, el, up) {
    if (openMenuEl && openMenuEl._anchor === anchor) { closeMenu(); return; }
    closeMenu();
    el._anchor = anchor;
    if (up) { el.style.left = '0'; el.style.bottom = 'calc(100% + var(--space-8))'; }
    else { el.style.right = '0'; el.style.top = 'calc(100% + var(--space-8))'; }
    anchor.parentElement.appendChild(el);
    openMenuEl = el;
    setTimeout(() => document.addEventListener('click', function off(ev) {
      if (!el.contains(ev.target) || ev.target.closest('[data-menu-close]')) { closeMenu(); document.removeEventListener('click', off); }
    }), 0);
  }
  function acctMenu() {
    const u = auth.user();
    const el = h(`<div class="menu" role="menu">
      <div class="row gap-12" style="padding: var(--space-8) var(--space-12) var(--space-12)">
        <span class="logo" style="background: var(--ink); color: var(--accent1)">${esc(u.initials)}</span>
        <div><div class="t-label">${esc(u.name)}</div><div class="t-small n2">${esc(u.handle)}</div></div>
      </div>
      <a class="menu-item" href="${APP}/portfolio" role="menuitem">${icon('portfolio')}Portfolio</a>
      <a class="menu-item" href="/design-system" role="menuitem">${icon('grid')}Design system</a>
      <a class="menu-item" href="/" role="menuitem">${icon('book')}All versions</a>
      <div class="menu-sep"></div>
      <button class="menu-item" data-logout data-menu-close role="menuitem">${icon('logout')}Log out</button>
    </div>`);
    el.querySelector('[data-logout]').addEventListener('click', () => { auth.logout(); toast('Logged out'); });
    return el;
  }
  function settingsMenu() {
    const p = themePref();
    const opt = (v, i, l) => `<button class="pill ${p === v ? 'active' : ''}" data-theme="${v}" aria-pressed="${p === v}">${icon(i, 16)}<span class="sr-only">${l}</span></button>`;
    const el = h(`<div class="menu" role="menu">
      <div class="t-label-sm n2" style="padding: var(--space-8) var(--space-12)">Preferences</div>
      <div class="row between" style="padding: var(--space-8) var(--space-12)">
        <span class="t-body">Theme</span>
        <div class="seg">${opt('system', 'monitor', 'System')}${opt('light', 'sun', 'Light')}${opt('dark', 'moon', 'Dark')}</div>
      </div>
      <div class="menu-sep"></div>
      <a class="menu-item" href="/design-system">${icon('grid')}Design system</a>
      <a class="menu-item" href="/">${icon('book')}All versions</a>
    </div>`);
    $$('[data-theme]', el).forEach(b => b.addEventListener('click', () => {
      store.set('novra.theme', b.dataset.theme); applyTheme();
      $$('[data-theme]', el).forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
    }));
    return el;
  }

  /* ---------- Search ---------- */
  function searchIndex() {
    const D = window.NovraData;
    if (!D) return [];
    return [
      ...D.stocks.map(s => ({ sym: s.sym, name: s.name, mark: s.mark, price: s.price, chg: s.chg, href: APP + '/stocks?s=' + encodeURIComponent(s.sym), kind: s.type === 'ETF' ? 'ETF · Ondo' : 'Stock · Ondo' })),
      ...(D.allMarkets || []).filter(m => m.kind === 'perp').map(m => ({ sym: m.sym, name: m.name, mark: m.mark, price: m.price, chg: m.chg, href: APP + '/trade?m=' + encodeURIComponent(m.sym), kind: ({ crypto: 'Crypto perp', stocks: 'Stock perp', commodities: 'Commodity perp', fx: 'FX perp' })[m.cls] })),
      ...D.products.map(p => ({ sym: p.initials, name: p.name, mark: p.mark, href: APP + '/invest#' + p.id, kind: 'Fund' })),
    ];
  }
  function resultsHtml(q) {
    const all = searchIndex();
    const ql = q.trim().toLowerCase();
    const list = (ql ? all.filter(x => x.sym.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql)) : all.filter(x => x.chg !== undefined).slice(0, 6)).slice(0, 8);
    if (!list.length) return `<div class="empty t-small">No results for “${esc(q)}”</div>`;
    return `<div class="t-label-sm n2" style="padding: var(--space-8)">${ql ? 'Results' : 'Popular'}</div>` + list.map(x => `
      <a class="menu-item" href="${x.href}">
        ${logo(x.sym, x.mark, 'md', x.kind === 'Fund')}
        <div class="grow"><div class="t-label ellipsis">${esc(x.name)}</div><div class="t-small n2">${esc(x.sym)} · ${esc(x.kind)}</div></div>
        ${x.price !== undefined ? `<div class="r"><div class="t-body tnum">${fmt.usd(x.price)}</div>${delta(x.chg, 't-small')}</div>` : ''}
      </a>`).join('');
  }
  function wireSearch(wrap, input) {
    let box;
    function show() {
      if (!box) { box = h('<div class="search-results"></div>'); wrap.appendChild(box); }
      box.innerHTML = resultsHtml(input.value);
    }
    input.addEventListener('focus', show);
    input.addEventListener('input', show);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const a = box && box.querySelector('a'); if (a) location.href = a.href; }
      if (e.key === 'Escape') input.blur();
    });
    input.addEventListener('blur', () => setTimeout(() => { if (box) { box.remove(); box = null; } }, 150));
  }
  function openSearchModal() {
    const m = modal({ title: 'Search', sheet: true, body: `<label class="search" style="width:100%">${icon('search')}<input type="search" placeholder="Search stocks, markets and funds" autofocus></label><div data-res class="mt-8"></div>` });
    const input = m.body.querySelector('input'), res = m.body.querySelector('[data-res]');
    const upd = () => { res.innerHTML = resultsHtml(input.value); };
    input.addEventListener('input', upd); upd(); input.focus();
  }

  /* ---------- Charts ---------- */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  // Area/line chart with crosshair. opts: { data, height, color, labels(i)->string, onHover(i|null) }
  function lineChart(el, opts) {
    const data = opts.data, n = data.length;
    const H = opts.height || 300;
    el.classList.add('chart'); el.style.height = H + 'px';
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    function draw() {
      const W = el.clientWidth || 600;
      const min = Math.min(...data), max = Math.max(...data), pad = (max - min) * 0.12 || 1;
      const y = v => H - 8 - ((v - (min - pad)) / ((max + pad) - (min - pad))) * (H - 16);
      const x = i => (i / (n - 1)) * W;
      const color = opts.color || (data[n - 1] >= data[0] ? 'var(--success)' : 'var(--critical)');
      let d = '';
      data.forEach((v, i) => { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(opts.label || 'Price chart')}">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.16"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
        ${opts.baseline !== false ? `<line x1="0" x2="${W}" y1="${y(data[0])}" y2="${y(data[0])}" stroke="var(--surface3)" stroke-dasharray="2 4"/>` : ''}
        <path d="${d} L${W} ${H} L0 ${H} Z" fill="url(#${id})"/>
        <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <g data-x style="display:none"><line y1="0" y2="${H}" stroke="var(--neutral3)" stroke-dasharray="3 3"/><circle r="5" fill="${color}" stroke="var(--surface1)" stroke-width="2"/></g>
      </svg>`;
      const g = el.querySelector('[data-x]'), ln = g.querySelector('line'), c = g.querySelector('circle');
      function move(clientX) {
        const r = el.getBoundingClientRect();
        const i = Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1))));
        g.style.display = ''; ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i)); c.setAttribute('cx', x(i)); c.setAttribute('cy', y(data[i]));
        opts.onHover && opts.onHover(i);
      }
      function leave() { g.style.display = 'none'; opts.onHover && opts.onHover(null); }
      el.onpointermove = e => move(e.clientX);
      el.onpointerdown = e => move(e.clientX);
      el.onpointerleave = leave;
    }
    draw();
    if (el._ro) el._ro.disconnect();
    el._ro = new ResizeObserver(() => { if (el._w !== el.clientWidth) { el._w = el.clientWidth; draw(); } });
    el._ro.observe(el);
    return { redraw: draw };
  }

  // Candlestick chart. candles: [{o,h,l,c}]
  function candleChart(el, opts) {
    const cs = opts.candles, H = opts.height || 300;
    el.classList.add('chart'); el.style.height = H + 'px';
    function draw() {
      const W = el.clientWidth || 600;
      const lo = Math.min(...cs.map(c => c.l)), hi = Math.max(...cs.map(c => c.h)), pad = (hi - lo) * 0.08;
      const y = v => H - 8 - ((v - (lo - pad)) / ((hi + pad) - (lo - pad))) * (H - 16);
      const step = W / cs.length, bw = Math.max(1, step * 0.62);
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(opts.label || 'Candlestick chart')}">${cs.map((c, i) => {
        const up = c.c >= c.o, col = up ? 'var(--success)' : 'var(--critical)', cx = i * step + step / 2;
        const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
        return `<line x1="${cx}" x2="${cx}" y1="${y(c.h)}" y2="${y(c.l)}" stroke="${col}" stroke-width="1"/><rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${Math.max(1, bot - top)}" fill="${col}" rx="1"/>`;
      }).join('')}</svg>`;
      el.onpointermove = e => { const r = el.getBoundingClientRect(); const i = Math.max(0, Math.min(cs.length - 1, Math.floor(((e.clientX - r.left) / r.width) * cs.length))); opts.onHover && opts.onHover(i); };
      el.onpointerleave = () => opts.onHover && opts.onHover(null);
    }
    draw();
    if (el._ro) el._ro.disconnect();
    el._ro = new ResizeObserver(() => { if (el._w !== el.clientWidth) { el._w = el.clientWidth; draw(); } });
    el._ro.observe(el);
    return { redraw: draw };
  }
  function toCandles(seriesData, seed) {
    const r = rng(seed + 'c'), out = [];
    for (let i = 1; i < seriesData.length; i++) {
      const o = seriesData[i - 1], c = seriesData[i], w = Math.abs(c - o) + c * 0.002;
      out.push({ o, c, h: Math.max(o, c) + r() * w * 0.8, l: Math.min(o, c) - r() * w * 0.8 });
    }
    return out;
  }
  function sparkline(data, w, hgt) {
    const W = w || 120, H = hgt || 32, n = data.length;
    const min = Math.min(...data), max = Math.max(...data);
    const pts = data.map((v, i) => `${((i / (n - 1)) * W).toFixed(1)},${(H - 2 - ((v - min) / (max - min || 1)) * (H - 4)).toFixed(1)}`).join(' ');
    const col = data[n - 1] >= data[0] ? 'var(--success)' : 'var(--critical)';
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  }

  function footer(col) {
    col.appendChild(h(`<footer class="footer">
      <span>© 2026 Novra · Prototype. All figures are sample data.</span>
      <div class="row gap-24 wrap"><a href="/">All versions</a><a href="/design-system">Design system</a></div>
    </footer>`));
  }


  /* ---------- Novracard illustration: stacked cards with oversized currency glyphs ---------- */
  let cardArtN = 0;
  function cardArt() {
    const k = 'nc' + (cardArtN++);
    const W = 230, H = 146, R = 18;
    const card = (id, x, y, rot, fill, inner, extra) => `
      <g transform="translate(${x} ${y}) rotate(${rot})">
        <clipPath id="${k}${id}"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
        ${extra || ''}
        <rect width="${W}" height="${H}" rx="${R}" fill="${fill}"/>
        <g clip-path="url(#${k}${id})">${inner}</g>
      </g>`;
    const glyph = (t, x, y, size, fill, op) => `<text x="${x}" y="${y}" font-family="Inter Tight, Inter, sans-serif" font-weight="800" font-size="${size}" fill="${fill}" ${op ? `opacity="${op}"` : ''}>${t}</text>`;
    const pill = (x, y, fg, bg) => `<rect x="${x}" y="${y}" width="44" height="18" rx="9" fill="${bg}"/><text x="${x + 22}" y="${y + 12.5}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="10" fill="${fg}">24/7</text>`;
    return `<svg class="ncard-art" viewBox="0 0 400 345" role="img" aria-label="Novracard: spend your stablecoins anywhere">
      ${card('g', 128, 168, 9, 'var(--card-glass)',
        glyph('€', 10, 150, 170, 'var(--on-ink)', 0.10) + glyph('$', 150, 140, 150, 'var(--on-ink)', 0.10),
        `<rect width="${W}" height="${H}" rx="${R}" fill="none" stroke="var(--card-glass-line)" stroke-width="1.2"/>`)}
      ${card('b', 158, 100, -22, 'var(--mark-10)',
        glyph('¥', 104, 128, 150, 'var(--accent1)') + pill(168, 16, 'var(--accent1)', 'var(--card-ink)'))}
      ${card('a', 62, 118, -9, 'var(--accent1)',
        glyph('$', -14, 128, 168, 'var(--mark-10)') + glyph('€', 150, 132, 160, 'var(--mark-10)') +
        `<circle cx="117" cy="64" r="30" fill="var(--card-ink)"/><path d="M103 64h24m-9-10 10 10-10 10" stroke="var(--accent1)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<text x="16" y="130" font-family="Inter Tight, Inter, sans-serif" font-weight="700" font-size="17" fill="var(--card-ink)">novra</text>` +
        pill(96, 116, 'var(--accent1)', 'var(--card-ink)') +
        `<text x="214" y="121" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="9" fill="var(--card-ink)">Spend</text><text x="214" y="133" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="9" fill="var(--card-ink)">anywhere</text>`,
        `<rect x="4" y="8" width="${W}" height="${H}" rx="${R}" fill="var(--card-ink)" opacity="0.35"/>`)}
    </svg>`;
  }

  /* ---------- Market ticker (both versions): scrolling prices across every asset class ---------- */
  const TICKER = [
    ['crypto', 'BTC-USD'], ['stock', 'NVDA'], ['commodity', 'GOLD-USD'], ['crypto', 'ETH-USD'], ['stock', 'AAPL'], ['fx', 'EUR/USD'],
    ['crypto', 'SOL-USD'], ['stock', 'TSLA'], ['commodity', 'WTI-USD'], ['crypto', 'HYPE-USD'], ['etf', 'SPY'], ['fx', 'USD/JPY'],
    ['stock', 'MSFT'], ['commodity', 'SILVER-USD'], ['crypto', 'DOGE-USD'], ['stock', 'META'], ['etf', 'QQQ'], ['fx', 'GBP/USD'],
    ['stock', 'AMZN'], ['commodity', 'NATGAS-USD'], ['crypto', 'AAVE-USD'], ['stock', 'COIN'], ['commodity', 'COPPER-USD'], ['crypto', 'PEPE-USD'],
  ];
  const TAG = { crypto: 'Crypto', stock: 'Stock', etf: 'ETF', commodity: 'Commodity', fx: 'FX' };
  function tickerItems() {
    const D = window.NovraData; if (!D || !D.allMarkets) return [];
    return TICKER.map(([cls, sym]) => {
      const stock = cls === 'stock' || cls === 'etf';
      const m = stock ? D.stocks.find(s => s.sym === sym) : D.allMarkets.find(x => x.sym === sym);
      if (!m) return null;
      const base = stock ? m.sym : (m.base === 'USD' ? m.quote : m.base);
      return { id: sym, cls, label: stock ? m.sym : sym.replace('-USD', ''), base, mark: m.mark, price: m.price, chg: m.chg, fxq: m.cls === 'fx',
        href: stock ? APP + '/stocks?s=' + encodeURIComponent(m.sym) : APP + '/trade?m=' + encodeURIComponent(sym) };
    }).filter(Boolean);
  }
  function tickPx(it) {
    const p = it.price, d = it.fxq ? (p > 20 ? 3 : 5) : p >= 1000 ? 2 : p >= 1 ? 2 : p >= 0.01 ? 4 : 8;
    return (it.fxq ? '' : '$') + p.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function renderTicker() {
    const items = tickerItems(); if (!items.length) return;
    const cell = it => `<a class="tk-item" href="${it.href}" data-tk="${esc(it.id)}">${logo(it.base, it.mark, 'sm')}<span class="tk-sym">${esc(it.label)}</span><span class="tk-tag">${TAG[it.cls]}</span><span class="tk-px tnum">${tickPx(it)}</span><span class="tk-chg tnum ${it.chg >= 0 ? 'up' : 'down'}">${it.chg >= 0 ? '▲' : '▼'} ${Math.abs(it.chg).toFixed(2)}%</span></a>`;
    const bar = h(`<div class="ticker" role="region" aria-label="Market prices">
      <span class="tk-label"><span class="tk-live" aria-hidden="true"></span>Markets</span>
      <div class="tk-viewport"><div class="tk-track">${items.map(cell).join('')}<span aria-hidden="true" class="tk-copy">${items.map(cell).join('')}</span></div></div>
    </div>`);
    bar.querySelectorAll('.tk-copy a').forEach(a => a.setAttribute('tabindex', '-1'));
    document.body.prepend(bar);
    // Sample prices move a little every few seconds so the strip feels live
    const rnd = rng('ticker' + Date.now());
    setInterval(() => {
      for (let k = 0; k < 3; k++) {
        const it = items[Math.floor(rnd() * items.length)];
        const move = (rnd() - 0.5) * 0.002;
        it.price *= 1 + move; it.chg += move * 100;
        bar.querySelectorAll(`[data-tk="${CSS.escape(it.id)}"]`).forEach(a => {
          a.querySelector('.tk-px').textContent = tickPx(it);
          const c = a.querySelector('.tk-chg'); c.className = 'tk-chg tnum ' + (it.chg >= 0 ? 'up' : 'down'); c.textContent = `${it.chg >= 0 ? '▲' : '▼'} ${Math.abs(it.chg).toFixed(2)}%`;
          a.classList.remove('flash-up', 'flash-down'); void a.offsetWidth; a.classList.add(move >= 0 ? 'flash-up' : 'flash-down');
        });
      }
    }, 2500);
  }

  function mount(active, render) {
    const main = document.querySelector('main') || h('<main></main>');
    main.remove();
    if (VERSION === 2) { document.body.classList.add('v2'); renderShellV2(active, main); } else renderShell(active, main);
    render(main);
    footer(main.parentElement);
    renderTicker();
  }

  window.Novra = { wordmark, cardArt, iconNames: Object.keys(P), APP, VERSION, deltaCircle, donut, totalBalance, perpValue, referralModal, store, auth, $, $$, h, esc, fmt, rng, series, icon, delta, logo, brandMark, modal, toast, loginModal, lineChart, candleChart, toCandles, sparkline, mount, cssVar, applyTheme, themePref };
})();
