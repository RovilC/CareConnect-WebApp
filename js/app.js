// App start, routing (#/role/page) and the page frame (top bar, menu).
const App = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;

  const NAV = {
    parent: [['home', 'nav.home', 'home'], ['schedule', 'nav.schedule', 'calendar'], ['assistant', 'nav.assistant', 'spark'], ['feedback', 'nav.feedback', 'star'], ['profile', 'nav.profile', 'user']],
    therapist: [['home', 'nav.today', 'home'], ['notes', 'nav.notes', 'note'], ['children', 'nav.myChildren', 'users'], ['profile', 'nav.profile', 'user']],
    admin: [['home', 'nav.dashboard', 'home'], ['requests', 'nav.requests', 'inbox'], ['schedule', 'nav.schedule', 'calendar'], ['accounts', 'nav.accounts', 'users'], ['inquiries', 'nav.inquiries', 'mail'], ['feedback', 'nav.feedback', 'chat'], ['announcements', 'nav.announcements', 'megaphone'], ['profile', 'nav.profile', 'user']]
  };

  const PAGES = () => ({
    parent: ParentViews,
    therapist: TherapistViews,
    admin: AdminViews
  });

  function parseHash() {
    const [, role, page] = (location.hash || '').split('/');
    return { role, page };
  }

  function go(role, page) { location.hash = `#/${role}/${page}`; }

  let saveFailed = false;
  function bannersHTML() {
    const out = [];
    if (!navigator.onLine) out.push(`<div class="app-banner" id="offline-banner" role="status">${esc(t('common.offline'))}</div>`);
    if (!SafeStorage.available) out.push(`<div class="app-banner danger" role="alert">${esc(t('error.storageBlocked'))}</div>`);
    else if (saveFailed) out.push(`<div class="app-banner danger" role="alert">${esc(t('error.storageFull'))}</div>`);
    return out.join('');
  }
  function refreshBanners() {
    const holder = document.getElementById('banners');
    if (holder) holder.innerHTML = bannersHTML();
  }

  function showErrorScreen(err) {
    console.error(err);
    const app = document.getElementById('app');
    if (!app) return;
    let user = null;
    try { user = Auth.currentUser(); } catch (e) {  }
    app.innerHTML = `
      <main class="main">
        <div class="card error-screen" role="alert">
          <h1>${esc(t('error.title'))}</h1>
          <p class="muted" style="margin-top:8px">${esc(t('error.body'))}</p>
          <div class="btn-row">
            <button class="btn" id="err-home">${esc(t('error.home'))}</button>
            <button class="btn btn-outline" id="err-reset">${esc(t('profile.resetData'))}</button>
          </div>
        </div>
      </main>`;
    app.querySelector('#err-home').addEventListener('click', () => {
      location.hash = user ? `#/${user.role}/home` : '';
      location.reload();
    });
    app.querySelector('#err-reset').addEventListener('click', async () => {
      try { Store.reset(); } catch (e) { SafeStorage.remove('careconnect-db-v1'); }
      await Auth.logout();
      location.hash = '';
      location.reload();
    });
  }

  function render() {
    try {
      renderPage();
    } catch (err) {
      showErrorScreen(err);
    }
  }

  function renderPage() {
    const app = document.getElementById('app');
    document.documentElement.lang = I18n.lang === 'fil' ? 'fil' : 'en';
    const user = Auth.currentUser();

    if (!user) {
      app.innerHTML = `<div id="banners">${bannersHTML()}</div>` + SharedViews.login.render();
      SharedViews.login.mount(app);
      document.title = 'CareConnect · ' + t('auth.signIn');
      return;
    }

    let { role, page } = parseHash();
    if (role !== user.role || !NAV[user.role].some(([p]) => p === page)) {
      go(user.role, 'home');
      return;
    }

    const views = PAGES()[role];
    const view = page === 'profile' ? SharedViews.profile : views[page];
    if (!view) { go(user.role, 'home'); return; }
    const unread = Store.notifications.unreadCount(user.id);
    const pendingCount = role === 'admin' ? Store.requests.pending().length : 0;
    const navLabel = NAV[role].find(([p]) => p === page)[1];

    const newInquiries = role === 'admin' ? Store.inquiries.countNew() : 0;
    const badge = (p) => (p === 'requests' && pendingCount ? pendingCount : p === 'inquiries' && newInquiries ? newInquiries : 0);
    const fab = view.fab ? view.fab(user) : null;

    app.innerHTML = `
      <div id="banners">${bannersHTML()}</div>
      <header class="topbar">
        <div class="topbar-row">
          <button class="icon-btn menu-btn" id="menu-btn" aria-label="${esc(t('nav.menu'))}" aria-expanded="false" aria-controls="topnav">${UI.icon('menu')}</button>
          <a class="brand" href="#/${role}/home">
            <img class="logo-img" src="assets/img/logo.jpg" alt="${esc(CENTER.name)} logo" width="44" height="44">
            <div><div class="brand-name">CareConnect</div><div class="muted small brand-sub">${esc(t('portal.' + role))}</div></div>
          </a>
          <div class="topbar-actions">
            ${langToggle()}
            <button class="icon-btn" id="notif-btn" aria-label="${esc(t('notif.title'))}" aria-expanded="false">
              ${UI.icon('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}
            </button>
            <a href="#/${role}/profile" class="avatar" title="${esc(user.name)}" aria-label="${esc(t('nav.profile'))}">${esc(Utils.initials(user.name))}</a>
            <button class="icon-btn hide-sm" id="logout-btn" aria-label="${esc(t('auth.signOut'))}" title="${esc(t('auth.signOut'))}">${UI.icon('logout')}</button>
          </div>
        </div>
        <nav class="topnav" id="topnav" aria-label="${esc(t('nav.main'))}">
          <div class="topnav-inner">
            ${NAV[role].map(([p, label, ic]) => `
              <a class="nav-link ${p === page ? 'active' : ''} ${p === 'profile' ? 'nav-profile' : ''}" href="#/${role}/${p}" ${p === page ? 'aria-current="page"' : ''}>
                <span class="nav-ic">${UI.icon(ic)}</span><span>${esc(t(label))}</span>
                ${badge(p) ? `<span class="count">${badge(p)}</span>` : ''}
              </a>`).join('')}
            <button class="nav-link nav-logout" id="logout-btn-menu" type="button"><span class="nav-ic">${UI.icon('logout')}</span><span>${esc(t('auth.signOut'))}</span></button>
          </div>
        </nav>
      </header>
      <main class="main" id="main" tabindex="-1">${view.render(user)}</main>
      ${fab ? UI.fab(fab) : ''}
      <div id="notif-holder"></div>`;

    document.title = `${t(navLabel)} · CareConnect`;
    mountShell(app, user);
    view.mount && view.mount(app.querySelector('#main'), user);
  }

  function currentView(user) {
    const { page } = parseHash();
    return page === 'profile' ? SharedViews.profile : PAGES()[user.role][page];
  }

  function langToggle() {
    return `<div class="lang-toggle" role="group" aria-label="${esc(t('common.language'))}">
      <button type="button" data-lang="en" aria-pressed="${I18n.lang === 'en'}">EN</button>
      <button type="button" data-lang="fil" aria-pressed="${I18n.lang === 'fil'}">FIL</button>
    </div>`;
  }

  function hasUnsavedInput() {
    return [...document.querySelectorAll('#app textarea, #app input')].some((el) =>
      !['button', 'checkbox', 'radio', 'submit', 'hidden', 'password'].includes(el.type) && !el.readOnly &&
      el.id !== 'acc-search' && el.value !== el.defaultValue);
  }

  function mountLangToggle(root) {
    root.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
      if (b.dataset.lang === I18n.lang) return;
      if (hasUnsavedInput()) {
        const ok = await UI.confirmDialog({ title: t('error.unsavedTitle'), message: t('error.unsavedBody'), confirmLabel: t('error.discard'), danger: true });
        if (!ok) return;
      }
      I18n.setLang(b.dataset.lang);
      render();
    }));
  }

  function mountShell(app, user) {
    mountLangToggle(app);
    const logout = async () => {
      const ok = await UI.confirmDialog({ title: t('auth.signOut'), message: t('auth.logoutConfirm'), confirmLabel: t('auth.signOut') });
      if (!ok) return;
      await Auth.logout();
      location.hash = '';
      location.reload();
    };
    app.querySelector('#logout-btn').addEventListener('click', logout);
    app.querySelector('#logout-btn-menu').addEventListener('click', logout);

    const menuBtn = app.querySelector('#menu-btn');
    const nav = app.querySelector('#topnav');
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.innerHTML = UI.icon(open ? 'close' : 'menu');
    });

    const view = currentView(user);
    if (view && view.fab) UI.mountFab(app, view.fab(user));

    const btn = app.querySelector('#notif-btn');
    btn.addEventListener('click', () => {
      const holder = app.querySelector('#notif-holder');
      if (holder.innerHTML) { holder.innerHTML = ''; btn.setAttribute('aria-expanded', 'false'); return; }
      const list = Store.notifications.forUser(user.id);
      holder.innerHTML = `
        <div class="notif-panel" role="region" aria-label="${esc(t('notif.title'))}">
          <div class="spread" style="padding:8px 0"><h3>${esc(t('notif.title'))}</h3>
            ${list.length ? `<button class="btn btn-ghost btn-sm" id="notif-read">${esc(t('notif.markRead'))}</button>` : ''}</div>
          ${list.length ? list.slice(0, 12).map((n) => `
            <div class="notif-item ${n.read ? '' : 'unread'}">${esc(I18n.pick(n.text))}
              <div class="muted small">${esc(Utils.timeAgo(n.createdAt))}</div></div>`).join('')
            : `<p class="empty">${esc(t('notif.empty'))}</p>`}
        </div>`;
      btn.setAttribute('aria-expanded', 'true');
      const markBtn = holder.querySelector('#notif-read');
      if (markBtn) markBtn.addEventListener('click', () => { Store.notifications.markAllRead(user.id); render(); });
    });
  }

  function renderIfIdle() {
    const a = document.activeElement;
    const typing = a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['button', 'checkbox', 'radio', 'submit'].includes(a.type)));
    if (UI.modalOpen() || typing) return;
    render();
  }

  async function start() {
    window.addEventListener('error', (e) => {
      console.error(e.error || e.message);
      UI.errorToast(t('error.generic'));
    });
    window.addEventListener('unhandledrejection', (e) => {
      console.error(e.reason);
      UI.errorToast(t('error.generic'));
    });

    window.addEventListener('hashchange', render);
    window.addEventListener('online', refreshBanners);
    window.addEventListener('offline', refreshBanners);
    window.addEventListener('cc-save-failed', () => { if (!saveFailed) { saveFailed = true; refreshBanners(); } });
    window.addEventListener('cc-data-changed', renderIfIdle);
    window.addEventListener('cc-cloud-error', (e) => {
      const code = e.detail && e.detail.code;
      UI.errorToast(t(code === 'permission-denied' ? 'error.cloudDenied' : 'error.cloudSave'), 8000);
    });

    const app = document.getElementById('app');
    if (Store.isCloud) app.innerHTML = `<main class="main"><p class="muted" role="status" style="padding:40px 0;text-align:center">${esc(t('common.loading'))}</p></main>`;
    const ready = await Store.ready;
    if (!ready.ok) {
      app.innerHTML = `<main class="main"><div class="card error-screen" role="alert"><h1>${esc(t('error.title'))}</h1>
        <p class="muted" style="margin-top:8px">${esc(t('error.cloudStart'))}</p>
        <div class="btn-row"><button class="btn" onclick="location.reload()">${esc(t('error.retry'))}</button></div></div></main>`;
      return;
    }
    render();
    if (Store.takeRepairedFlag()) UI.errorToast(t('error.repaired'), 8000);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Service worker not registered', e));
    }
  }

  return { start, render, go, langToggle, mountLangToggle, hasUnsavedInput };
})();

App.start();
