// Pages every role uses: sign in, forgot password, profile.
const SharedViews = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;

  const DEMO = [
    ['auth.demoParent', 'ana@example.com', 'parent123'],
    ['auth.demoTherapist', 'maria@stjude.test', 'therapist123'],
    ['auth.demoAdmin', 'admin@stjude.test', 'admin123']
  ];

  const login = {
    render() {
      const card = `
          <form class="auth-form" id="login-form" novalidate>
            <div>
              <h2>${esc(t('auth.welcome'))}</h2>
              <p class="muted" style="margin-top:6px">${esc(t('land.loginSub'))}</p>
            </div>
            <div class="error-text hidden" id="login-error" role="alert"></div>
            <div class="field">
              <label class="label" for="email">${esc(t('auth.email'))}</label>
              <input class="input" id="email" name="email" type="email" autocomplete="username" required>
            </div>
            <div class="field">
              <label class="label" for="password">${esc(t('auth.password'))}</label>
              <input class="input" id="password" name="password" type="password" autocomplete="current-password" required>
            </div>
            <div class="spread">
              <label class="check"><input type="checkbox" name="remember" checked> ${esc(t('auth.remember'))}</label>
              <a href="#" id="forgot-link">${esc(t('auth.forgot'))}</a>
            </div>
            <button class="btn btn-block" type="submit">${esc(t('auth.signIn'))}</button>
            ${SHOW_DEMO_ACCOUNTS ? `<div class="demo-box">
              <strong>${esc(t('auth.demoTitle'))}</strong> ${esc(t('auth.demoHint'))}<br>
              ${DEMO.map(([label, email, pw]) => `<button type="button" class="btn btn-outline btn-sm" data-email="${email}" data-pw="${pw}">${esc(t(label))}</button>`).join('')}
            </div>` : ''}
            <p class="muted small" style="text-align:center">${esc(t('land.notEnrolled'))} <a href="#" data-scroll="lp-inquiry">${esc(t('land.askUs'))} ↓</a></p>
          </form>`;
      return Landing.render(card);
    },

    mount(root) {
      App.mountLangToggle(root);
      Landing.mount(root);
      const form = root.querySelector('#login-form');
      const errorBox = root.querySelector('#login-error');

      const reason = SafeStorage.get('cc-signout-reason', 'session');
      if (reason) {
        SafeStorage.remove('cc-signout-reason', 'session');
        errorBox.textContent = t(reason);
        errorBox.classList.remove('hidden');
      }

      UI.passwordToggles(form);
      const submitBtn = form.querySelector('button[type=submit]');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (submitBtn.disabled) return;
        const { email, password, remember } = UI.formValues(form);
        submitBtn.disabled = true;
        const result = await Auth.login(email, password, remember);
        if (!result.ok) {
          submitBtn.disabled = false;
          errorBox.textContent = t(result.error);
          errorBox.classList.remove('hidden');
          return;
        }
        location.hash = `#/${result.user.role}/home`;
        location.reload();
      });

      root.querySelectorAll('[data-email]').forEach((b) => b.addEventListener('click', () => {
        form.email.value = b.dataset.email;
        form.password.value = b.dataset.pw;
        form.requestSubmit();
      }));

      root.querySelector('#forgot-link').addEventListener('click', (e) => {
        e.preventDefault();
        forgotPassword(form.email.value);
      });
    }
  };

  function forgotPassword(prefill = '') {
    UI.modal({
      title: t('auth.forgotTitle'),
      body: `
        <form id="fp-step1" class="stack-sm" novalidate>
          <p>${esc(t('auth.forgotBody'))}</p>
          <div class="field"><label class="label" for="fp-email">${esc(t('auth.registeredEmail'))}</label>
            <input class="input" id="fp-email" name="email" type="email" value="${esc(prefill)}"></div>
          <button class="btn" type="submit">${esc(t('common.continue'))}</button>
        </form>
        <form id="fp-step2" class="stack-sm hidden" novalidate>
          <div class="demo-box" id="fp-code-note"></div>
          <div class="field"><label class="label" for="fp-code">${esc(t('auth.code'))}</label>
            <input class="input" id="fp-code" name="code" inputmode="numeric" maxlength="6"></div>
          <div class="field"><label class="label" for="fp-new">${esc(t('auth.newPassword'))}</label>
            <input class="input" id="fp-new" name="password" type="password" autocomplete="new-password"></div>
          <div class="field"><label class="label" for="fp-confirm">${esc(t('auth.confirmPassword'))}</label>
            <input class="input" id="fp-confirm" name="confirm" type="password" autocomplete="new-password"></div>
          <p class="muted small">${esc(t('auth.pwRule'))}</p>
          <button class="btn" type="submit">${esc(t('auth.resetPassword'))}</button>
        </form>`,
      onMount(el, close) {
        const s1 = el.querySelector('#fp-step1');
        const s2 = el.querySelector('#fp-step2');
        s1.addEventListener('submit', async (e) => {
          e.preventDefault();
          const btn = s1.querySelector('button[type=submit]');
          if (btn.disabled) return;
          btn.disabled = true;
          const r = await Auth.requestReset(s1.email.value);
          btn.disabled = false;
          if (!r.ok) return UI.showErrors(s1, { email: r.error });
          if (r.emailed) {
            close();
            UI.savedToast(t('auth.resetEmailSent'));
            return;
          }
          el.querySelector('#fp-code-note').textContent = t('auth.codeSentDemo', { code: r.code });
          s1.classList.add('hidden');
          s2.classList.remove('hidden');
          s2.code.focus();
        });
        s2.addEventListener('submit', (e) => {
          e.preventDefault();
          const { code, password, confirm } = UI.formValues(s2);
          const r = Auth.resetPassword(code, password, confirm);
          if (!r.ok) {
            if (r.error === 'auth.errExpired' || r.error === 'auth.errTooManyTries') {
              s2.reset();
              s2.classList.add('hidden');
              s1.classList.remove('hidden');
              return UI.showErrors(s1, { email: r.error });
            }
            const field = r.error === 'auth.errCode' ? 'code' : r.error === 'auth.errPwMatch' ? 'confirm' : 'password';
            return UI.showErrors(s2, { [field]: r.error });
          }
          close();
          UI.savedToast(t('auth.resetDone'));
        });
      }
    });
  }

  function editCenter() {
    const field = (name, label, type = 'text', extra = '') => `<div class="field"><label class="label" for="ce-${name}">${esc(label)}</label>
      <input class="input" id="ce-${name}" name="${name}" type="${type}" value="${esc(CENTER[name] || '')}" ${extra}></div>`;
    UI.modal({
      title: t('center.title'),
      body: `<form id="ce" class="stack-sm" novalidate>
        ${field('address', t('center.address'), 'text', 'maxlength="160"')}
        <div class="form-grid">${field('phone', t('center.phone'), 'tel', 'maxlength="30"')}${field('landline', t('center.landline'), 'tel', 'maxlength="30"')}</div>
        ${field('email', t('center.email'), 'email', 'maxlength="120"')}
        ${field('facebook', t('center.facebook'), 'url', 'maxlength="200" placeholder="https://facebook.com/..."')}
        <div class="form-grid">${field('openTime', t('center.opens'), 'time')}${field('closeTime', t('center.closes'), 'time')}</div>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ce-save">${esc(t('common.save'))}</button>`,
      onMount(m, close) {
        const form = m.querySelector('#ce');
        m.querySelector('#ce-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          if (!v.address) errors.address = 'form.required';
          if (!Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (v.landline && !/^[0-9()+\-\s]{7,20}$/.test(v.landline)) errors.landline = 'form.phone';
          if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
          if (v.facebook && !/^https:\/\/[^\s]+$/.test(v.facebook)) errors.facebook = 'center.errLink';
          if (!v.openTime) errors.openTime = 'form.required';
          if (!v.closeTime || v.closeTime <= v.openTime) errors.closeTime = 'center.errHours';
          if (!UI.showErrors(form, errors)) return;
          Store.center.save(v);
          close();
          UI.savedToast(t('center.saved'));
          App.render();
        });
      }
    });
  }

  const profile = {
    render(user) {
      const kids = user.role === 'parent' ? Store.children.ofParent(user.id) : [];
      const row = (label, value) => `<div class="list-item"><span class="muted">${esc(label)}</span><strong>${esc(value || '—')}</strong></div>`;
      return `
        <div class="page-head"><h1>${esc(t('profile.title'))}</h1>
          <div class="btn-row"><button class="btn" id="edit-profile">${esc(t('profile.edit'))}</button>
          <button class="btn btn-outline" id="change-pw">${esc(t('profile.changePassword'))}</button></div></div>
        <div class="grid">
          <div class="card">
            <div class="row" style="margin-bottom:12px"><div class="avatar" style="width:56px;height:56px;font-size:18px">${esc(Utils.initials(user.name))}</div>
              <div><h2>${esc(user.name)}</h2><span class="badge badge-green">${esc(t('role.' + user.role))}</span></div></div>
            ${row(t('profile.email'), user.email)}
            ${row(t('profile.phone'), user.phone)}
            ${user.role !== 'therapist' ? row(t('profile.address'), user.address) : ''}
            ${user.birthday ? row(t('profile.birthday'), Utils.formatDate(user.birthday, { month: 'long', day: 'numeric', year: 'numeric' })) : ''}
            ${user.role === 'therapist' ? row(t('profile.programs'), (user.programs || []).map(UI.programName).join(', ')) : ''}
          </div>
          ${kids.length ? `<div class="card"><h3 style="margin-bottom:8px">${esc(t('profile.children'))}</h3>
            ${kids.map((c) => `<div class="list-item"><div><strong>${esc(Store.children.fullName(c))}</strong>
              <div class="muted small">${esc(t('common.age', { n: Utils.ageFromBirthday(c.birthday) }))}</div></div>
              <div class="row">${(c.programs || []).map(UI.programBadge).join('')}</div></div>`).join('')}</div>` : ''}
        </div>
        ${user.role === 'admin' ? `<div class="card center-card">
          <div class="spread"><h3>${esc(t('center.title'))}</h3><button class="btn btn-outline btn-sm" id="edit-center">${UI.icon('edit', 16)} ${esc(t('center.edit'))}</button></div>
          <p class="muted small" style="margin:4px 0 8px">${esc(t('center.hint'))}</p>
          ${row(t('center.address'), CENTER.address)}
          ${row(t('center.phone'), CENTER.phone)}
          ${row(t('center.landline'), CENTER.landline)}
          ${row(t('center.email'), CENTER.email)}
          ${row(t('center.facebook'), CENTER.facebook)}
          ${row(t('center.hours'), `${Utils.formatTime(CENTER.openTime)} – ${Utils.formatTime(CENTER.closeTime)}`)}
        </div>` : ''}
        ${!Store.isCloud ? `<div class="card">
          <h3>${esc(t('profile.demoData'))}</h3>
          <p class="muted" style="margin:6px 0 12px">${esc(t('profile.demoDataBody'))}</p>
          <button class="btn btn-danger" id="reset-data">${esc(t('profile.resetData'))}</button>
        </div>` : ''}`;
    },

    mount(el, user) {
      el.querySelector('#edit-profile').addEventListener('click', () => editProfile(user));
      el.querySelector('#change-pw').addEventListener('click', () => changePassword(user));
      const centerBtn = el.querySelector('#edit-center');
      if (centerBtn) centerBtn.addEventListener('click', editCenter);
      const resetBtn = el.querySelector('#reset-data');
      if (resetBtn) resetBtn.addEventListener('click', async () => {
        const ok = await UI.confirmDialog({ title: t('profile.resetData'), message: t('profile.resetConfirm'), confirmLabel: t('profile.resetData'), danger: true });
        if (!ok) return;
        Store.reset();
        Auth.logout();
        location.hash = '';
        location.reload();
      });
    }
  };

  function editProfile(user) {
    UI.modal({
      title: t('profile.edit'),
      body: `<form id="pf" class="stack-sm" novalidate>
        <div class="field"><label class="label" for="pf-name">${esc(t('profile.name'))}</label><input class="input" id="pf-name" name="name" value="${esc(user.name)}"></div>
        <div class="field"><label class="label" for="pf-email">${esc(t('profile.email'))}</label><input class="input" id="pf-email" name="email" type="email" value="${esc(user.email)}" ${Store.isCloud ? 'readonly' : ''}>${Store.isCloud ? `<p class="muted small">${esc(t('profile.emailLocked'))}</p>` : ''}</div>
        <div class="field"><label class="label" for="pf-phone">${esc(t('profile.phone'))}</label><input class="input" id="pf-phone" name="phone" value="${esc(user.phone || '')}"></div>
        ${user.role !== 'therapist' ? `<div class="field"><label class="label" for="pf-address">${esc(t('profile.address'))}</label><input class="input" id="pf-address" name="address" value="${esc(user.address || '')}"></div>` : ''}
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="pf-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#pf');
        const submit = () => {
          const v = UI.formValues(form);
          const errors = {};
          if (!v.name) errors.name = 'form.required';
          if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
          else if (Store.users.emailTaken(v.email, user.id)) errors.email = 'form.emailTaken';
          if (v.phone && !Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (!UI.showErrors(form, errors)) return;
          if (Store.isCloud) delete v.email;
          Store.users.update(user.id, v);
          close();
          UI.savedToast(t('profile.saved'));
          App.render();
        };
        el.querySelector('#pf-save').addEventListener('click', submit);
        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
      }
    });
  }

  function changePassword(user) {
    UI.modal({
      title: t('profile.changePassword'),
      body: `<form id="cp" class="stack-sm" novalidate>
        <div class="field"><label class="label" for="cp-old">${esc(t('profile.currentPassword'))}</label><input class="input" id="cp-old" name="old" type="password" autocomplete="current-password"></div>
        <div class="field"><label class="label" for="cp-new">${esc(t('auth.newPassword'))}</label><input class="input" id="cp-new" name="password" type="password" autocomplete="new-password"></div>
        <div class="field"><label class="label" for="cp-confirm">${esc(t('auth.confirmPassword'))}</label><input class="input" id="cp-confirm" name="confirm" type="password" autocomplete="new-password"></div>
        <p class="muted small">${esc(t('auth.pwRule'))}</p>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="cp-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#cp');
        const saveBtn = el.querySelector('#cp-save');
        const submit = async () => {
          if (saveBtn.disabled) return;
          const v = UI.formValues(form);
          saveBtn.disabled = true;
          const r = await Auth.changePassword(user, v.old, v.password, v.confirm);
          saveBtn.disabled = false;
          if (!r.ok) return UI.showErrors(form, { [r.field || 'old']: r.error });
          close();
          UI.savedToast(t('auth.resetDone'));
        };
        el.querySelector('#cp-save').addEventListener('click', submit);
        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
      }
    });
  }

  return { login, profile };
})();
