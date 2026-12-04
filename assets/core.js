/* Novra core runtime: theme, demo auth, navigation, icons, charts, overlays.
   Every visual comes from classes in /assets/novra.css. */
(function () {
  'use strict';

  const APP = '/v4';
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
  const auth = {
    user() { return store.get('novra.user', null); },
    login() { store.set('novra.user', DEMO_USER); document.dispatchEvent(new CustomEvent('novra:auth')); },
    logout() { store.del('novra.user'); document.dispatchEvent(new CustomEvent('novra:auth')); },
  };

  /* ---------- Helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  const fmt = {
    usd(n, d) {
      const dec = d !== undefined ? d : (Math.abs(n) >= 1 ? 2 : 4);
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
    toastTimer = setTimeout(() => t.remove(), 4000);
  }

  function loginModal(onDone) {
    const m = modal({
      title: 'Log in',
      body: `<div class="col gap-16">
          <div class="col gap-8 text-center" style="padding: var(--space-16) 0 var(--space-8)">
            <div class="row center accent">${brandMark}</div>
            <div class="t-h3 mt-8">Welcome to Novra</div>
            <div class="t-small n2">This is a demo. One click logs you in with a sample account. No email or password needed.</div>
          </div>
          <button class="btn btn-primary btn-lg btn-full" data-login autofocus>Log in</button>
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
    { id: 'stocks', label: 'Stocks', href: APP + '/stocks', icon: 'stocks' },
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
      <a class="brand" href="${APP}/" aria-label="Novra home">${brandMark}<span class="brand-word">novra</span></a>
      ${TABS.map(t => t.soon
        ? `<span class="side-item soon" aria-disabled="true">${icon(t.icon)}${t.label}<span class="badge">Soon</span></span>`
        : `<a class="side-item ${t.id === active ? 'active' : ''}" href="${t.href}" ${t.id === active ? 'aria-current="page"' : ''}>${icon(t.icon)}${t.label}</a>`).join('')}
      <div class="side-foot"><button class="side-item" data-referral style="width:100%">${icon('gift')}Referrals</button></div>
    </aside>`);
    const col = h('<div class="app-main"></div>');
    const top = h(`<header class="topbar">
      <a class="brand" href="${APP}/" aria-label="Novra home">${brandMark}<span class="brand-word">novra</span></a>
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
      top.querySelector('[data-bal]').innerHTML = u ? `<span class="balance-pill">${icon('wallet', 18)}${fmt.usd(totalBalance())}</span>` : '';
      top.querySelector('[data-acct]').innerHTML = u
        ? `<div style="position:relative"><button class="account" data-acct-btn aria-haspopup="menu"><span class="logo md" style="background: var(--ink); color: var(--accent1)">${esc(u.initials)}</span><span class="acct-name t-label">${esc(u.handle)}</span>${icon('chevronDown', 16)}</button></div>`
        : `<button class="btn btn-primary" data-login>Log in</button>`;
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

  let openMenuEl = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
  function openMenu(anchor, el) {
    if (openMenuEl && openMenuEl._anchor === anchor) { closeMenu(); return; }
    closeMenu();
    el._anchor = anchor;
    el.style.right = '0'; el.style.top = 'calc(100% + var(--space-8))';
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
      ...D.markets.map(m => ({ sym: m.sym, name: m.name, mark: m.mark, price: m.price, chg: m.chg, href: APP + '/trade?m=' + encodeURIComponent(m.sym), kind: 'Perp' })),
      ...D.stocks.map(s => ({ sym: s.sym, name: s.name, mark: s.mark, price: s.price, chg: s.chg, href: APP + '/trade?m=' + encodeURIComponent(s.sym), kind: s.type })),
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

  function mount(active, render) {
    const main = document.querySelector('main') || h('<main></main>');
    main.remove();
    renderShell(active, main);
    render(main);
    footer(main.parentElement);
  }

  window.Novra = { iconNames: Object.keys(P), APP, donut, totalBalance, perpValue, referralModal, store, auth, $, $$, h, esc, fmt, rng, series, icon, delta, logo, brandMark, modal, toast, loginModal, lineChart, candleChart, toCandles, sparkline, mount, cssVar, applyTheme, themePref };
})();
