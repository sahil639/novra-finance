(function () {
  const N = window.Novra;
  N.mount('', main => {
    const next = new URLSearchParams(location.search).get('next') || N.APP + '/portfolio';
    const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : N.APP + '/portfolio';
    function render() {
      const u = N.auth.user();
      main.innerHTML = `<div class="page login-page">
        <div class="card pad-lg col gap-16 text-center">
          <div class="row center nv-wordmark-lg">${N.wordmark}</div>
          ${u ? `<h1 class="t-h2">You're logged in</h1><p class="t-body n2">Signed in as ${N.esc(u.name)} (${N.esc(u.handle)}).</p>
                 <a class="btn btn-primary btn-lg btn-full" href="${safeNext}">Continue</a><button class="btn btn-ghost btn-lg btn-full" data-out>Log out</button>`
              : `<h1 class="t-h2">Log in to Novra</h1><p class="t-body n2">This is a demo. One click logs you in with a sample account. No email or password needed.</p>
                 <button class="btn btn-primary btn-lg btn-full" data-in>Log in</button>
                 <p class="t-small n2">New to Novra? <a class="w-medium n1" href="${N.APP}/signup" style="text-decoration: underline">Create an account</a></p>
                 <p class="t-caption n3">Nothing is sent or stored outside this browser.</p>`}
        </div></div>`;
      const i = main.querySelector('[data-in]'); if (i) i.onclick = () => { N.auth.login(); location.href = safeNext; };
      const o = main.querySelector('[data-out]'); if (o) o.onclick = () => { N.auth.logout(); render(); };
    }
    render();
  });
})();
