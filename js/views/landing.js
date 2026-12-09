/* =========================================================
   views/landing.js: the PUBLIC page (no login needed)
   ---------------------------------------------------------
   One scrollable page: hero + login card, about the center,
   the 4 programs, how to get started, and an inquiry form.
   Inquiries are saved with Store.inquiries and show up in
   the Admin portal under "Inquiries".

   Photos are free Unsplash photos, loaded straight from
   images.unsplash.com. Each photo has a soft gradient behind
   it, so the page still looks fine offline.
   To use your own photos: put them in assets/img/ and change
   the PHOTOS paths below (e.g. 'assets/img/hero.jpg').
   ========================================================= */

const Landing = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;

  const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=70`;
  // Photos chosen so no child's face is visible (hands, toys, backs).
  const PHOTOS = {
    hero: unsplash('1532330393533-443990a51d10'),   // child's hands playing with toy cars on a table
    hero2: unsplash('1565886593760-8e80f074d1f7'),  // child pointing at a red brick toy
    hero3: unsplash('1485783522162-1dbb8ffcbe5b'),  // toddlers' hands building with blocks
    about: unsplash('1745233721807-367398c697ea'),  // a child's hands playing in the sand
    LCD: unsplash('1568130408369-274d8b92768e'),    // hands holding a book
    ABA: unsplash('1607211851821-8be3cd6146f0'),    // hand with blue paint (crafts)
    SR: unsplash('1554343594-1c9d305bd51f'),        // toddler holding crayons
    PG: unsplash('1485460535564-844461f37f77'),     // toddler playing with a bead toy
    band: unsplash('1575364289437-fb1479d52732')    // hands playing with wooden blocks (feedback section)
  };
  const TOPICS = ['assessment', 'services', 'fees', 'enrollment', 'other'];
  const PROGRAM_ICON = { LCD: 'chat', ABA: 'target', SR: 'note', PG: 'users' };

  const photo = (src, cls = '', alt = '') =>
    `<div class="lp-photo ${cls}"><img src="${src}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()"></div>`;

  function render(loginCard) {
    return `
    <div class="lp">
      <header class="lp-top">
        <div class="lp-wrap lp-top-row">
          <a class="brand" href="#" data-scroll="lp-hero">
            <img class="logo-img" src="assets/img/logo.jpg" alt="" width="44" height="44">
            <div><div class="brand-name">${esc(CENTER.name)}</div><div class="brand-sub muted small">CareConnect</div></div>
          </a>
          <nav class="lp-links" aria-label="${esc(t('nav.main'))}">
            <button type="button" data-scroll="lp-about">${esc(t('land.about'))}</button>
            <button type="button" data-scroll="lp-programs">${esc(t('land.programs'))}</button>
            <button type="button" data-scroll="lp-how">${esc(t('land.how'))}</button>
            <button type="button" data-scroll="lp-feedback">${esc(t('land.reviews'))}</button>
            <button type="button" data-scroll="lp-inquiry">${esc(t('land.contact'))}</button>
          </nav>
          ${App.langToggle()}
          <button type="button" class="btn lp-pill-btn hide-sm" data-scroll="lp-inquiry">${esc(t('land.sendInquiry'))}</button>
        </div>
      </header>

      <section class="lp-hero" id="lp-hero">
        <div class="lp-wrap lp-hero-grid">
          <div class="lp-hero-text">
            <span class="lp-pill"><span class="lp-dot"></span>${esc(t('land.pill'))}</span>
            <h1>${esc(t('land.h1a'))} <em>${esc(t('land.h1b'))}</em></h1>
            <p class="lp-lead">${esc(t('land.lead'))}</p>
            <div class="lp-cta">
              <button type="button" class="btn lp-btn-lime" data-scroll="lp-inquiry" data-topic="assessment">${esc(t('land.ctaAssess'))} ${UI.icon('arrow', 18)}</button>
              <button type="button" class="btn lp-btn-ghost" data-scroll="lp-programs">${esc(t('land.ctaPrograms'))}</button>
            </div>
          </div>
          <div class="lp-login">${loginCard}</div>
          <div class="lp-hero-media">
            <div class="lp-collage">
              ${photo(PHOTOS.hero, 'tall')}
              ${photo(PHOTOS.hero2, 'warm')}
              ${photo(PHOTOS.hero3, 'cool')}
            </div>
            <div class="lp-stats">
              <div><b>${CENTER.founded}</b><span>${esc(t('land.statSince'))}</span></div>
              <div><b>${PROGRAMS.length}</b><span>${esc(t('land.statPrograms'))}</span></div>
              <div><b>1:1</b><span>${esc(t('land.statPlans'))}</span></div>
            </div>
          </div>
        </div>
        <svg class="lp-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0,40 C360,100 1080,-20 1440,50 L1440,90 L0,90 Z" fill="#fff"/></svg>
      </section>

      <section class="lp-section" id="lp-about">
        <div class="lp-wrap lp-about">
          <div class="lp-about-media">
            ${photo(PHOTOS.about, 'big')}
            <div class="lp-float"><span class="lp-ic">${UI.icon('heart')}</span><div><strong>${esc(t('land.floatT'))}</strong><div class="muted small">${esc(t('land.floatD'))}</div></div></div>
          </div>
          <div>
            <span class="lp-eyebrow">${esc(t('land.aboutEyebrow'))}</span>
            <h2>${esc(t('land.aboutTitle'))}</h2>
            <p class="muted lp-body">${esc(t('land.aboutBody', { name: CENTER.name }))}</p>
            <div class="lp-feats">
              ${[['target', 'f1'], ['users', 'f2'], ['phoneApp', 'f3']].map(([ic, k]) => `
                <div class="lp-feat"><span class="lp-ic">${UI.icon(ic)}</span><div><strong>${esc(t(`land.${k}t`))}</strong><div class="muted">${esc(t(`land.${k}d`))}</div></div></div>`).join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="lp-section lp-tint" id="lp-programs">
        <div class="lp-wrap">
          <div class="lp-center">
            <span class="lp-eyebrow">${esc(t('land.progEyebrow'))}</span>
            <h2>${esc(t('land.progTitle'))}</h2>
            <p class="muted">${esc(t('land.progSub'))}</p>
          </div>
          <div class="lp-programs">
            ${PROGRAMS.map((p) => `
              <article class="lp-prog">
                <div class="lp-prog-media prog-${p.code}">${photo(PHOTOS[p.code])}<span class="lp-prog-ic prog-${p.code}">${UI.icon(PROGRAM_ICON[p.code])}</span></div>
                <div class="lp-prog-body">
                  ${UI.programBadge(p.code)}
                  <h3>${esc(UI.programName(p.code))}</h3>
                  <p class="muted">${esc(I18n.pick(p.desc))}</p>
                  <button type="button" class="lp-link" data-scroll="lp-inquiry" data-topic="services" data-program="${p.code}">${esc(t('land.inquire'))} ${UI.icon('arrow', 16)}</button>
                </div>
              </article>`).join('')}
          </div>
        </div>
      </section>

      <section class="lp-section" id="lp-how">
        <div class="lp-wrap">
          <div class="lp-center"><span class="lp-eyebrow">${esc(t('land.howEyebrow'))}</span><h2>${esc(t('land.howTitle'))}</h2></div>
          <div class="lp-steps">
            ${['s1', 's2', 's3'].map((k, i) => `
              <div class="lp-step"><b class="lp-num">${i + 1}</b><h3>${esc(t(`land.${k}t`))}</h3><p class="muted">${esc(t(`land.${k}d`))}</p></div>`).join('')}
          </div>
        </div>
      </section>

      ${feedbackSection()}

      <section class="lp-section lp-inq-section" id="lp-inquiry">
        <div class="lp-wrap">
          <div class="lp-inq">
            <div class="lp-inq-info">
              <span class="lp-eyebrow lime">${esc(t('land.inqEyebrow'))}</span>
              <h2>${esc(t('land.inqTitle'))}</h2>
              <p class="lp-inq-lead">${esc(t('land.inqLead'))}</p>
              <ul class="lp-contact">
                <li><span class="lp-ic dark">${UI.icon('pin', 18)}</span>${esc(CENTER.address)}</li>
                <li><span class="lp-ic dark">${UI.icon('phone', 18)}</span>${esc(CENTER.landline)} · ${esc(CENTER.phone)}</li>
                <li><span class="lp-ic dark">${UI.icon('mail', 18)}</span>${esc(CENTER.email)}</li>
                <li><span class="lp-ic dark">${UI.icon('clock', 18)}</span>${esc(t('land.hours'))}</li>
                <li><span class="lp-ic dark">${UI.icon('facebook', 18)}</span>${esc(CENTER.facebook.replace(/^https?:\/\//, ''))}</li>
              </ul>
              <p class="lp-note">${esc(t('land.placeholderNote'))}</p>
            </div>
            <div class="lp-form-card" id="lp-form-card">${formHTML()}</div>
          </div>
        </div>
      </section>

      <footer class="lp-footer">
        <div class="lp-wrap spread">
          <div class="brand"><img class="logo-img sm" src="assets/img/logo.jpg" alt="" width="34" height="34"><strong>${esc(CENTER.name)}</strong></div>
          <span class="muted small">© ${new Date().getFullYear()} CareConnect · ${esc(t('land.photos'))}</span>
        </div>
      </footer>
    </div>`;
  }

  /** Parent feedback (4 and 5 stars, with a message) shown as testimonials. */
  function feedbackSection() {
    const list = Store.feedback.all().filter((f) => f.rating >= 4 && f.message && f.message.length > 20).sort((a, b) => b.rating - a.rating).slice(0, 3);
    if (!list.length) return '';
    const all = Store.feedback.all();
    const avg = all.length ? (all.reduce((n, f) => n + f.rating, 0) / all.length).toFixed(1) : '5.0';
    const who = (f) => {
      if (f.anonymous || !f.parentId) return t('land.fbAnon');
      // Cloud mode: visitors can't read accounts, so the names are saved on the feedback itself.
      if (f.parentFirst) return `${f.parentFirst} · ${f.childFirst ? t('land.fbParentOf', { name: f.childFirst }) : t('land.fbAnon')}`;
      const p = Store.users.get(f.parentId);
      const kid = p && Store.children.ofParent(p.id)[0];
      return p ? `${p.name.split(' ')[0]} · ${kid ? t('land.fbParentOf', { name: kid.firstName }) : t('land.fbAnon')}` : t('land.fbAnon');
    };
    return `
      <section class="lp-section lp-fb" id="lp-feedback">
        <div class="lp-fb-bg">${photo(PHOTOS.band)}</div>
        <div class="lp-wrap lp-fb-inner">
          <div class="lp-fb-head">
            <span class="lp-eyebrow lime">${esc(t('land.fbEyebrow'))}</span>
            <h2>${esc(t('land.fbTitle'))}</h2>
            ${Store.isCloud ? '' /* visitors only load the good reviews, so an average would be misleading */ : `<div class="lp-fb-score"><b>${avg}</b><span class="lp-fb-stars">★★★★★</span><span>${all.length} ${esc(t('land.fbReviews'))}</span></div>`}
          </div>
          <div class="lp-fb-grid">
            ${list.map((f) => `
              <figure class="lp-quote">
                <div class="lp-fb-stars">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</div>
                <blockquote>${esc(f.message)}</blockquote>
                <figcaption><span class="avatar">${esc(f.anonymous || !f.parentId ? 'SJ' : Utils.initials(f.parentFirst || (Store.users.get(f.parentId) || {}).name || 'SJ'))}</span><span><strong>${esc(who(f))}</strong><span class="muted small" style="display:block">${esc(t('topic.' + f.topic))}</span></span></figcaption>
              </figure>`).join('')}
          </div>
        </div>
      </section>`;
  }

  /** Longest text allowed in each inquiry field. */
  const LIMITS = { name: 80, childAge: 20, email: 120, phone: 20, message: 1000 };
  let lastSent = { key: '', at: 0 };

  function formHTML() {
    return `
      <form id="inq-form" class="stack-sm" novalidate>
        <fieldset class="lp-topics">
          <legend class="label">${esc(t('land.topicQ'))}</legend>
          <div class="lp-chips">
            ${TOPICS.map((tp, i) => `<label class="lp-chip"><input type="radio" name="topic" value="${tp}" ${i === 0 ? 'checked' : ''}><span>${esc(t('inq.topic.' + tp))}</span></label>`).join('')}
          </div>
        </fieldset>
        <div class="lp-form-grid">
          <div class="field"><label class="label" for="inq-name">${esc(t('land.name'))}</label><input class="input" id="inq-name" name="name" autocomplete="name" maxlength="${LIMITS.name}"></div>
          <div class="field"><label class="label" for="inq-age">${esc(t('land.childAge'))}</label><input class="input" id="inq-age" name="childAge" maxlength="${LIMITS.childAge}" placeholder="${esc(t('land.agePh'))}"></div>
          <div class="field"><label class="label" for="inq-email">${esc(t('land.email'))}</label><input class="input" id="inq-email" name="email" type="email" autocomplete="email" maxlength="${LIMITS.email}"></div>
          <div class="field"><label class="label" for="inq-phone">${esc(t('land.phone'))}</label><input class="input" id="inq-phone" name="phone" type="tel" autocomplete="tel" maxlength="${LIMITS.phone}" placeholder="09xx xxx xxxx"></div>
        </div>
        <div class="field"><label class="label" for="inq-msg">${esc(t('land.message'))}</label><textarea class="input" id="inq-msg" name="message" maxlength="${LIMITS.message}" placeholder="${esc(t('land.msgPh'))}"></textarea></div>
        <button class="btn btn-block lp-submit" type="submit">${esc(t('land.send'))} ${UI.icon('send', 18)}</button>
      </form>`;
  }

  function mount(root) {
    // Smooth scrolling for the menu and buttons (we can't use #anchors: the app uses # for its pages)
    root.querySelectorAll('[data-scroll]').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      const target = root.querySelector('#' + b.dataset.scroll);
      if (!target) return;
      if (b.dataset.topic) prefill(root, b.dataset.topic, b.dataset.program);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    mountForm(root);
  }

  function prefill(root, topic, program) {
    const form = root.querySelector('#inq-form');
    if (!form) return;
    const radio = form.querySelector(`input[name="topic"][value="${topic}"]`);
    if (radio) radio.checked = true;
    if (program && !form.message.value.trim()) {
      form.message.value = I18n.lang === 'fil'
        ? `Hello po! Gusto ko pong malaman ang tungkol sa ${UI.programName(program)}.`
        : `Hi! I'd like to know more about ${UI.programName(program)}.`;
    }
  }

  function mountForm(root) {
    const form = root.querySelector('#inq-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = UI.formValues(form);
      const errors = {};
      if (!v.name) errors.name = 'form.required';
      if (!v.email) errors.email = 'form.required';
      else if (!Utils.isValidEmail(v.email)) errors.email = 'land.invalidEmail';
      if (v.phone && !Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
      if (!v.message) errors.message = 'form.required';
      Object.keys(LIMITS).forEach((k) => { if (!errors[k] && String(v[k] || '').length > LIMITS[k]) errors[k] = 'form.tooLong'; });
      if (!TOPICS.includes(v.topic)) v.topic = 'other';
      if (!UI.showErrors(form, errors)) return;

      // The same message sent twice within a minute (double tap, impatient click) is ignored.
      const key = `${v.email.toLowerCase()}|${v.message}`;
      if (key === lastSent.key && Date.now() - lastSent.at < 60000) { UI.toast(t('land.alreadySent')); return; }
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;

      Store.inquiries.create({ name: v.name, email: v.email, phone: v.phone, childAge: v.childAge, topic: v.topic, message: v.message });
      if (!Store.lastSaveOk()) {
        // Don't say "sent" if it wasn't saved.
        btn.disabled = false;
        UI.errorToast(t('land.sendFailed', { phone: CENTER.phone }), 8000);
        return;
      }
      lastSent = { key, at: Date.now() };
      Store.notifications.sendToRole('admin', {
        en: `New inquiry from ${v.name}: ${I18n.t('inq.topic.' + v.topic)}`,
        fil: `Bagong tanong mula kay ${v.name}: ${I18n.t('inq.topic.' + v.topic)}`
      });

      const card = root.querySelector('#lp-form-card');
      card.innerHTML = `
        <div class="lp-sent">
          <span class="lp-sent-ic">${UI.icon('check', 34)}</span>
          <h3>${esc(t('land.sentTitle', { name: v.name.split(' ')[0] }))}</h3>
          <p class="muted">${esc(t('land.sentBody', { email: v.email }))}</p>
          <button type="button" class="btn btn-outline" id="inq-again">${esc(t('land.sendAnother'))}</button>
        </div>`;
      card.querySelector('#inq-again').addEventListener('click', () => {
        card.innerHTML = formHTML();
        mountForm(root);
      });
    });
  }

  return { render, mount };
})();
