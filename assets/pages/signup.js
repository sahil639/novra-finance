/* Sign-up / onboarding flow (demo). Nothing leaves the browser.
   Steps: get started → verify email → password → about you → identity → 2FA → done. */
(function () {
  const N = window.Novra;
  const { icon, esc } = N;
  const APP = N.APP;
  const TOTAL = 5;
  const st = { step: 0, email: '', sso: '', first: '', last: '', dob: '', country: '', phone: '', idType: 'passport', doc: false, selfie: false, kyc: 'Not started', tfaMode: 'app', tfa: 'Off' };

  const root = document.querySelector('main');
  root.className = 'auth';
  root.innerHTML = `
    <div class="auth-main">
      <header class="auth-top">
        <a class="brand" href="${APP}/" aria-label="Novra home">${N.brandMark}<span class="brand-word">novra</span></a>
        <span class="t-small n2">Already have an account? <a class="w-medium n1" href="${APP}/login" style="text-decoration: underline">Log in</a></span>
      </header>
      <div class="auth-center">
        <div class="auth-card">
          <div class="auth-progress" data-progress aria-hidden="true">${Array.from({ length: TOTAL }, () => '<i></i>').join('')}</div>
          <div data-step></div>
        </div>
      </div>
      <p class="t-caption n3 text-center auth-fine">Prototype. No data leaves your browser. Don't enter real personal information.</p>
    </div>
    <aside class="auth-side ink-card">
      <div class="col gap-16">
        <span class="badge on-ink" style="align-self:flex-start">Novra account</span>
        <h2 class="t-h1">Trade, earn and spend <span style="color: var(--accent1)">in one place.</span></h2>
        <p class="t-body-lg n2">Join in minutes and get one account for your crypto, stablecoins and everyday spending.</p>
      </div>
      <div class="novracard-visual auth-cardvis"><span class="t-h6" style="color: var(--on-ink)">Novra</span><span class="row between"><span class="novracard-chip"></span><span class="t-small n2 tnum">•••• 4242</span></span></div>
      <ul class="auth-perks">
        <li>${icon('shield', 18)}Two-factor security on every account</li>
        <li>${icon('earn', 18)}Earn fixed yield on stablecoins</li>
        <li>${icon('spend', 18)}Spend anywhere with Novracard</li>
      </ul>
    </aside>`;

  const $ = s => root.querySelector(s);
  const stepEl = $('[data-step]');

  function err(sel, msg) { const e = stepEl.querySelector(sel); if (!e) return; e.textContent = msg || ''; e.classList.toggle('hide', !msg); }
  function eyebrow(n) { return `<div class="t-label-sm accent">Step ${n} of ${TOTAL}</div>`; }
  function back() { return `<button class="btn btn-ghost btn-sm auth-back" data-back>${icon('chevronLeft', 16)}Back</button>`; }

  function go(n) {
    st.step = n;
    const bars = root.querySelectorAll('[data-progress] i');
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    $('[data-progress]').classList.toggle('hide', n === 0 || n === 6);
    STEPS[n]();
    const backBtn = stepEl.querySelector('[data-back]');
    if (backBtn) backBtn.onclick = () => go(n === 3 && st.sso ? 0 : n - 1);
    window.scrollTo(0, 0);
    const f = stepEl.querySelector('input:not([type=checkbox]), [data-focus]');
    f && f.focus();
  }

  const STEPS = [
    /* 0 — Get started */
    function () {
      stepEl.innerHTML = `
        <div class="t-label-sm accent">Get started</div>
        <h1 class="t-h2 mt-8">Create your account</h1>
        <p class="t-body n2 mt-8">One account to trade, earn and spend globally. Takes about 3 minutes.</p>
        <div class="col gap-8 mt-24">
          <button class="btn btn-ghost btn-lg btn-full" data-sso="Google">${icon('google', 18)}Continue with Google</button>
          <button class="btn btn-ghost btn-lg btn-full" data-sso="Apple">${icon('apple', 18)}Continue with Apple</button>
        </div>
        <div class="auth-or t-caption n3"><span>or sign up with email</span></div>
        <div class="field">
          <label class="field-label" for="su-email">Email address</label>
          <input id="su-email" class="input" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(st.email)}">
          <span class="field-hint is-error hide" data-e="email"></span>
        </div>
        <label class="auth-check mt-16"><input type="checkbox" id="su-terms"><span class="t-small n2">I agree to Novra's <a class="n1" href="#" style="text-decoration: underline">Terms of Service</a> and <a class="n1" href="#" style="text-decoration: underline">Privacy Policy</a>, and confirm I'm 18 or older.</span></label>
        <span class="field-hint is-error hide mt-8" data-e="terms"></span>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next>Continue</button>
        <p class="t-caption n2 text-center mt-12">Referral code? You can add it later in Referrals.</p>`;
      stepEl.querySelectorAll('[data-sso]').forEach(b => b.onclick = () => {
        if (!stepEl.querySelector('#su-terms').checked) return err('[data-e=terms]', 'Accept the terms to continue.');
        st.sso = b.dataset.sso; st.email = 'you@' + (st.sso === 'Google' ? 'gmail.com' : 'icloud.com');
        N.toast(`Connected with ${st.sso}`, 'Email verified, no password needed');
        go(3);
      });
      stepEl.querySelector('[data-next]').onclick = () => {
        const email = stepEl.querySelector('#su-email').value.trim();
        const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        err('[data-e=email]', okEmail ? '' : 'Enter a valid email address.');
        stepEl.querySelector('#su-email').classList.toggle('is-error', !okEmail);
        const okTerms = stepEl.querySelector('#su-terms').checked;
        err('[data-e=terms]', okTerms ? '' : 'Accept the terms to continue.');
        if (!okEmail || !okTerms) return;
        st.email = email; st.sso = ''; go(1);
      };
      stepEl.querySelector('#su-terms').onchange = () => err('[data-e=terms]', '');
    },

    /* 1 — Verify email */
    function () {
      stepEl.innerHTML = `${back()}
        ${eyebrow(1)}
        <h1 class="t-h2 mt-8">Check your email</h1>
        <p class="t-body n2 mt-8">We sent a 6-digit code to <span class="n1 w-medium">${esc(st.email)}</span>. It expires in 10 minutes.</p>
        <div class="otp mt-24" data-otp>${Array.from({ length: 6 }, (_, i) => `<input class="input" inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}">`).join('')}</div>
        <span class="field-hint is-error hide mt-8" data-e="otp"></span>
        <p class="t-small n2 mt-16">Didn't get it? <button class="w-medium n1" data-resend disabled style="text-decoration: underline">Resend code</button> <span data-timer></span></p>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next disabled>Verify email</button>
        <p class="t-caption n3 text-center mt-12">Demo: any 6-digit code works.</p>`;
      const boxes = Array.from(stepEl.querySelectorAll('[data-otp] input'));
      const next = stepEl.querySelector('[data-next]');
      const code = () => boxes.map(b => b.value).join('');
      boxes.forEach((b, i) => {
        b.oninput = () => { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); next.disabled = code().length !== 6; };
        b.onkeydown = e => { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) boxes[i - 1].focus(); if (e.key === 'Enter' && !next.disabled) next.click(); };
        b.onpaste = e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!t) return; e.preventDefault(); boxes.forEach((x, k) => x.value = t[k] || ''); next.disabled = code().length !== 6; (boxes[t.length] || boxes[5]).focus(); };
      });
      let left = 30;
      const timer = stepEl.querySelector('[data-timer]'), resend = stepEl.querySelector('[data-resend]');
      const tick = () => { timer.textContent = left > 0 ? `in ${left}s` : ''; resend.disabled = left > 0; resend.classList.toggle('n3', left > 0); if (left-- > 0 && st.step === 1) setTimeout(tick, 1000); };
      tick();
      resend.onclick = () => { N.toast('Code sent', st.email); left = 30; tick(); };
      next.onclick = () => go(2);
    },

    /* 2 — Password */
    function () {
      stepEl.innerHTML = `${eyebrow(2)}
        <h1 class="t-h2 mt-8">Create a password</h1>
        <p class="t-body n2 mt-8">Use a strong, unique password. You'll need it to log in and approve withdrawals.</p>
        <div class="field mt-24"><label class="field-label" for="su-pw">Password</label>
          <div class="auth-pw"><input id="su-pw" class="input" type="password" autocomplete="new-password"><button class="icon-btn" type="button" data-eye aria-label="Show password">${icon('eye')}</button></div></div>
        <div class="strength mt-8" data-meter><i></i><i></i><i></i><i></i></div>
        <ul class="auth-rules mt-12" data-rules>
          <li data-r="len">${icon('checkCircle', 16)}At least 10 characters</li>
          <li data-r="mix">${icon('checkCircle', 16)}Upper and lower case letters</li>
          <li data-r="num">${icon('checkCircle', 16)}A number</li>
          <li data-r="sym">${icon('checkCircle', 16)}A symbol (e.g. ! @ # $)</li>
        </ul>
        <div class="field mt-16"><label class="field-label" for="su-pw2">Confirm password</label>
          <div class="auth-pw"><input id="su-pw2" class="input" type="password" autocomplete="new-password"><button class="icon-btn" type="button" data-eye aria-label="Show password">${icon('eye')}</button></div>
          <span class="field-hint is-error hide" data-e="pw2"></span></div>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next disabled>Continue</button>`;
      const pw = stepEl.querySelector('#su-pw'), pw2 = stepEl.querySelector('#su-pw2'), next = stepEl.querySelector('[data-next]');
      stepEl.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => {
        const inp = b.previousElementSibling, show = inp.type === 'password';
        inp.type = show ? 'text' : 'password'; b.innerHTML = icon(show ? 'eyeOff' : 'eye'); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      });
      function check() {
        const v = pw.value;
        const r = { len: v.length >= 10, mix: /[a-z]/.test(v) && /[A-Z]/.test(v), num: /\d/.test(v), sym: /[^A-Za-z0-9]/.test(v) };
        const score = Object.values(r).filter(Boolean).length;
        stepEl.querySelectorAll('[data-rules] li').forEach(li => li.classList.toggle('ok', r[li.dataset.r]));
        stepEl.querySelectorAll('[data-meter] i').forEach((b, i) => b.className = i < score ? 's' + score : '');
        const match = pw2.value && pw2.value === v;
        err('[data-e=pw2]', pw2.value && !match ? "Passwords don't match." : '');
        next.disabled = !(score === 4 && match);
      }
      pw.oninput = check; pw2.oninput = check;
      pw2.onkeydown = e => { if (e.key === 'Enter' && !next.disabled) next.click(); };
      next.onclick = () => go(3);
    },

    /* 3 — About you */
    function () {
      const countries = ['United Kingdom', 'India', 'Canada', 'Germany', 'France', 'Singapore', 'United Arab Emirates', 'Australia', 'Brazil', 'Japan'];
      stepEl.innerHTML = `${st.sso ? back() : ''}${eyebrow(3)}
        <h1 class="t-h2 mt-8">Tell us about you</h1>
        <p class="t-body n2 mt-8">We're required to collect this to open a financial account. It must match your government ID.</p>
        <div class="grid-2 mt-24" style="gap: var(--space-12)">
          <div class="field"><label class="field-label" for="su-fn">First name</label><input id="su-fn" class="input" autocomplete="given-name" value="${esc(st.first)}"></div>
          <div class="field"><label class="field-label" for="su-ln">Last name</label><input id="su-ln" class="input" autocomplete="family-name" value="${esc(st.last)}"></div>
        </div>
        <div class="field mt-12"><label class="field-label" for="su-dob">Date of birth</label><input id="su-dob" class="input" type="date" value="${esc(st.dob)}"></div>
        <div class="field mt-12"><label class="field-label" for="su-country">Country of residence</label>
          <select id="su-country" class="input select"><option value="">Select country</option>${countries.map(c => `<option ${c === st.country ? 'selected' : ''}>${c}</option>`).join('')}</select>
          <span class="field-hint">Novra isn't available to residents of the US and other restricted regions.</span></div>
        <div class="field mt-12"><label class="field-label" for="su-phone">Phone number</label><input id="su-phone" class="input" type="tel" autocomplete="tel" placeholder="+44 7700 900000" value="${esc(st.phone)}"></div>
        <span class="field-hint is-error hide mt-12" data-e="about"></span>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next>Continue</button>`;
      stepEl.querySelector('[data-next]').onclick = () => {
        const v = id => stepEl.querySelector(id).value.trim();
        st.first = v('#su-fn'); st.last = v('#su-ln'); st.dob = v('#su-dob'); st.country = v('#su-country'); st.phone = v('#su-phone');
        if (!st.first || !st.last || !st.dob || !st.country || !st.phone) return err('[data-e=about]', 'Fill in every field to continue.');
        const age = (Date.now() - new Date(st.dob).getTime()) / 31557600000;
        if (!(age >= 18)) return err('[data-e=about]', 'You must be 18 or older to open an account.');
        if (st.phone.replace(/\D/g, '').length < 7) return err('[data-e=about]', 'Enter a valid phone number.');
        go(4);
      };
    },

    /* 4 — Identity */
    function () {
      const docs = [['passport', 'passport', 'Passport', 'Recommended · fastest'], ['license', 'license', "Driver's licence", 'Front and back'], ['id', 'idCard', 'National ID card', 'Front and back']];
      const name = () => docs.find(d => d[0] === st.idType)[2];
      stepEl.innerHTML = `${back()}${eyebrow(4)}
        <h1 class="t-h2 mt-8">Verify your identity</h1>
        <p class="t-body n2 mt-8">Pick a document and take a quick selfie. Most people are approved within minutes.</p>
        <div class="col gap-8 mt-24" role="radiogroup" aria-label="Document type">${docs.map(([k, ic, t, d]) => `
          <button class="opt ${k === st.idType ? 'sel' : ''}" role="radio" aria-checked="${k === st.idType}" data-id="${k}"><span class="opt-icon">${icon(ic, 20)}</span><span class="col grow" style="align-items:flex-start"><span class="t-label">${t}</span><span class="t-small n2">${d}</span></span><span class="opt-radio"></span></button>`).join('')}</div>
        <div class="grid-2 mt-12" style="gap: var(--space-8)">
          <button class="upload ${st.doc ? 'done' : ''}" data-up="doc">${icon(st.doc ? 'checkCircle' : 'upload', 22)}<span class="t-label-sm">${st.doc ? 'Document added' : 'Upload ' + esc(name())}</span><span class="t-caption n2">${st.doc ? 'Tap to replace' : 'JPG or PNG · demo, nothing is uploaded'}</span></button>
          <button class="upload ${st.selfie ? 'done' : ''}" data-up="selfie">${icon(st.selfie ? 'checkCircle' : 'camera', 22)}<span class="t-label-sm">${st.selfie ? 'Selfie taken' : 'Take a selfie'}</span><span class="t-caption n2">${st.selfie ? 'Tap to retake' : 'Camera isn’t used in this demo'}</span></button>
        </div>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next ${st.doc && st.selfie ? '' : 'disabled'}>Submit for review</button>
        <button class="btn btn-ghost btn-lg btn-full mt-8" data-skip>I'll do this later</button>`;
      stepEl.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { st.idType = b.dataset.id; st.doc = false; STEPS[4](); wireBack(); });
      stepEl.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { st[b.dataset.up] = true; STEPS[4](); wireBack(); });
      stepEl.querySelector('[data-next]').onclick = () => { st.kyc = 'In review'; go(5); };
      stepEl.querySelector('[data-skip]').onclick = () => { st.kyc = 'Not started'; go(5); };
    },

    /* 5 — Two-factor */
    function () {
      const secret = 'JBSW Y3DP EHPK 3PXP';
      stepEl.innerHTML = `${eyebrow(5)}
        <h1 class="t-h2 mt-8">Secure your account</h1>
        <p class="t-body n2 mt-8">Two-factor authentication protects your funds even if your password leaks.</p>
        <div class="col gap-8 mt-24" role="radiogroup" aria-label="Two-factor method">
          <button class="opt ${st.tfaMode === 'app' ? 'sel' : ''}" role="radio" aria-checked="${st.tfaMode === 'app'}" data-m="app"><span class="opt-icon">${icon('phone', 20)}</span><span class="col grow" style="align-items:flex-start"><span class="t-label">Authenticator app</span><span class="t-small n2">Google Authenticator, Authy, 1Password</span></span><span class="opt-radio"></span></button>
          <button class="opt ${st.tfaMode === 'sms' ? 'sel' : ''}" role="radio" aria-checked="${st.tfaMode === 'sms'}" data-m="sms"><span class="opt-icon">${icon('message', 20)}</span><span class="col grow" style="align-items:flex-start"><span class="t-label">SMS code</span><span class="t-small n2">Less secure, SIM-swap risk</span></span><span class="opt-radio"></span></button>
        </div>
        ${st.tfaMode === 'app' ? `
          <div class="well pad row gap-16 mt-16 auth-qr">
            ${qr(secret)}
            <div class="col gap-8 grow" style="min-width:0">
              <span class="t-small n2">Scan with your app, or enter this key:</span>
              <span class="t-label tnum">${secret}</span>
              <button class="btn btn-secondary btn-sm" style="align-self:flex-start" data-copy>${icon('copy', 16)}Copy key</button>
            </div>
          </div>` : `<div class="callout info mt-16">${icon('info', 18)}<span>We'll text a code to <b>${esc(st.phone || 'your phone')}</b> each time you log in or withdraw.</span></div>`}
        <div class="field mt-16"><label class="field-label" for="su-code">${st.tfaMode === 'app' ? 'Enter the 6-digit code from your app' : 'Enter the 6-digit code we just texted you'}</label>
          <input id="su-code" class="input tnum" inputmode="numeric" maxlength="6" placeholder="000000">
          <span class="field-hint is-error hide" data-e="code"></span></div>
        <button class="btn btn-primary btn-lg btn-full mt-20" data-next>Enable 2FA</button>
        <button class="btn btn-ghost btn-lg btn-full mt-8" data-skip>Skip for now</button>
        <p class="t-caption n3 text-center mt-12">Demo: any 6-digit code works.</p>`;
      stepEl.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { st.tfaMode = b.dataset.m; STEPS[5](); });
      const cp = stepEl.querySelector('[data-copy]');
      if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(secret.replace(/ /g, '')); } catch (e) { /* clipboard unavailable */ } N.toast('Key copied'); };
      const code = stepEl.querySelector('#su-code');
      code.oninput = () => { code.value = code.value.replace(/\D/g, ''); err('[data-e=code]', ''); };
      stepEl.querySelector('[data-next]').onclick = () => {
        if (!/^\d{6}$/.test(code.value)) { code.classList.add('is-error'); return err('[data-e=code]', 'Enter the 6-digit code.'); }
        st.tfa = 'On'; finish();
      };
      stepEl.querySelector('[data-skip]').onclick = () => { st.tfa = 'Off'; finish(); };
    },

    /* 6 — Done */
    function () {
      const task = (label, ok, okText, todo) => `<li class="row between"><span class="row gap-8">${icon(ok ? 'checkCircle' : 'clock', 18)}${label}</span><span class="badge ${ok ? 'success' : 'warning'}">${ok ? okText : todo}</span></li>`;
      stepEl.innerHTML = `
        <div class="auth-done">${icon('check', 28)}</div>
        <h1 class="t-h2 mt-16 text-center">You're in, ${esc(st.first || 'there')}!</h1>
        <p class="t-body n2 mt-8 text-center">Your Novra account is ready. Finish the remaining items to unlock trading and your card.</p>
        <ul class="auth-tasks mt-24">
          ${task(st.sso ? `Signed in with ${esc(st.sso)}` : 'Email verified', true, 'Done', '')}
          ${st.sso ? '' : task('Password set', true, 'Done', '')}
          ${task('Identity verification', st.kyc === 'In review', 'In review', 'Action needed')}
          ${task('Two-factor authentication', st.tfa === 'On', 'Enabled', 'Recommended')}
        </ul>
        <a class="btn btn-primary btn-lg btn-full mt-24" href="${APP}/">Go to dashboard</a>
        <a class="btn btn-ghost btn-lg btn-full mt-8" href="${APP}/invest">Explore investments</a>`;
    },
  ];

  function wireBack() { const b = stepEl.querySelector('[data-back]'); if (b) b.onclick = () => go(st.step - 1); }

  function finish() {
    const name = `${st.first} ${st.last}`.trim() || 'Novra user';
    N.auth.login({ name, handle: (st.email.split('@')[0] || 'novra').toLowerCase(), initials: ((st.first[0] || 'N') + (st.last[0] || '')).toUpperCase(), email: st.email, kyc: st.kyc, tfa: st.tfa });
    go(6);
  }

  // Deterministic QR-style pattern for the demo secret (not a scannable code)
  function qr(seed) {
    const n = 21, r = N.rng(seed), cells = [];
    const finder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
    const finderOn = (x, y) => { for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) { const dx = x - fx, dy = y - fy; if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); } return false; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (finder(x, y) ? finderOn(x, y) : r() > 0.52) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    return `<svg class="auth-qrcode" viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="Authenticator setup code"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="var(--surface1)"/><g fill="var(--neutral1)">${cells.join('')}</g></svg>`;
  }

  if (N.auth.user()) {
    stepEl.innerHTML = `<h1 class="t-h2">You're already logged in</h1><p class="t-body n2 mt-8">Log out first if you want to create a new account.</p><a class="btn btn-primary btn-lg btn-full mt-24" href="${APP}/">Go to dashboard</a><button class="btn btn-ghost btn-lg btn-full mt-8" data-out>Log out and start sign-up</button>`;
    $('[data-progress]').classList.add('hide');
    stepEl.querySelector('[data-out]').onclick = () => { N.auth.logout(); go(0); };
  } else go(0);
})();
