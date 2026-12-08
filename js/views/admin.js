/* =========================================================
   views/admin.js: Center Admin portal
   Dashboard · Requests · Schedule · Accounts · Feedback · Announcements
   ========================================================= */

const AdminViews = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;
  const childName = (id) => Store.children.fullName(Store.children.get(id));
  const userName = (id) => (Store.users.get(id) || {}).name || '';
  const TOPICS = ['service', 'therapist', 'schedule', 'facility', 'app'];

  /* ================= DASHBOARD ================= */
  const home = {
    render() {
      const today = Utils.today();
      const todays = Store.sessions.onDate(today);
      const pending = Store.requests.pending();
      const fb = Store.feedback.all();
      const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
      const newFb = fb.filter((f) => f.createdAt >= weekAgo).length;
      const avg = fb.length ? (fb.reduce((a, f) => a + f.rating, 0) / fb.length).toFixed(1) : '—';

      return `
        <div class="page-head">
          <div><h1>${esc(t('admin.overview'))}</h1><p class="muted">${esc(Utils.formatLongDate(today))}</p></div>
        </div>
        <div class="grid-sm">
          <div class="card"><div class="label">${esc(t('admin.sessionsToday'))}</div><div class="kpi-value">${todays.length}</div></div>
          <div class="card"><div class="label">${esc(t('admin.pendingRequests'))}</div><div class="kpi-value">${pending.length}</div></div>
          <a class="card kpi-link" href="#/admin/inquiries"><div class="label">${esc(t('admin.newInquiries'))}</div><div class="kpi-value">${Store.inquiries.countNew()}</div></a>
          <div class="card"><div class="label">${esc(t('admin.newFeedback'))}</div><div class="kpi-value">${newFb}</div></div>
          <div class="card"><div class="label">${esc(t('admin.avgRating'))}</div><div class="kpi-value">${avg}</div></div>
        </div>
        <div class="grid">
          <div class="card">
            <h3 style="margin-bottom:6px">${esc(t('admin.todaySessions'))}</h3>
            ${todays.length ? todays.map((s) => `
              <div class="list-item"><div><strong>${esc(childName(s.childId))}</strong>
                <div class="muted small">${esc(UI.programName(s.program))} · ${esc(userName(s.therapistId))}</div></div>
                <strong>${esc(Utils.formatTime(s.start))}</strong></div>`).join('') : `<p class="empty">${esc(t('admin.noSessionsToday'))}</p>`}
          </div>
          <div class="card">
            <div class="card-head"><h3>${esc(t('admin.waiting'))}</h3><a href="#/admin/requests">${esc(t('common.seeAll'))}</a></div>
            ${pending.length ? pending.slice(0, 4).map((r) => {
              const s = Store.sessions.get(r.sessionId);
              return `<div class="list-item"><div><strong>${esc(childName(r.childId))}</strong>
                <div class="muted small">${esc(UI.programName(s.program))} · ${esc(Utils.formatDate(s.date))} ${esc(Utils.formatTime(s.start))}</div></div>
                <span class="badge ${r.type === 'new' ? 'badge-blue' : 'badge-orange'}">${esc(t('request.' + r.type))}</span></div>`;
            }).join('') : `<p class="empty">${esc(t('admin.noPending'))}</p>`}
          </div>
        </div>`;
    },
    fab: () => [
      { label: t('admin.createSchedule'), icon: 'calendar', run: () => createSchedule() },
      { label: t('admin.createParent'), icon: 'user', run: () => createParent() },
      { label: t('admin.createTherapist'), icon: 'users', run: () => createTherapist() },
      { label: t('admin.newAnnouncement'), icon: 'megaphone', run: () => newAnnouncement() }
    ]
  };

  /* ================= REQUESTS ================= */
  let requestTab = 'pending';
  const requests = {
    render() {
      const list = requestTab === 'pending' ? Store.requests.pending() : Store.requests.all().filter((r) => r.status !== 'pending');
      return `
        <div class="page-head"><h1>${esc(t('nav.requests'))}</h1></div>
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" data-tab="pending" aria-selected="${requestTab === 'pending'}">${esc(t('admin.tabPending'))} (${Store.requests.pending().length})</button>
          <button class="tab" role="tab" data-tab="history" aria-selected="${requestTab === 'history'}">${esc(t('admin.tabHistory'))}</button>
        </div>
        <div class="stack-sm">
          ${list.length ? list.map((r) => {
            const s = Store.sessions.get(r.sessionId) || {};
            return `
            <div class="card spread">
              <div class="stack-sm" style="gap:6px;flex:1 1 300px">
                <div class="row"><span class="badge ${r.type === 'new' ? 'badge-blue' : 'badge-orange'}">${esc(t('request.' + r.type))}</span>${UI.programBadge(s.program)}</div>
                <strong>${esc(childName(r.childId))} · ${esc(Utils.formatDate(s.date))}, ${esc(Utils.formatRange(s.start, s.end))}</strong>
                <div class="muted small">${esc(t('admin.therapist'))}: ${esc(userName(s.therapistId))} · ${esc(t('admin.parent'))}: ${esc(userName(r.parentId))} · ${esc(Utils.timeAgo(r.createdAt))}</div>
                ${r.reason ? `<div class="small">${esc(t('admin.reason'))}: “${esc(r.reason)}”</div>` : ''}
              </div>
              ${r.status === 'pending' ? `<div class="btn-row">
                <button class="btn" data-approve="${r.id}">${esc(t('common.approve'))}</button>
                <button class="btn btn-outline" data-decline="${r.id}">${esc(t('common.decline'))}</button></div>`
                : UI.statusBadge(r.status === 'approved' ? 'approved' : 'declined')}
            </div>`;
          }).join('') : `<div class="card empty">${esc(t(requestTab === 'pending' ? 'admin.noPending' : 'admin.noHistory'))}</div>`}
        </div>`;
    },
    fab: () => [
      { label: t('admin.createParent'), icon: 'user', run: () => createParent() },
      { label: t('admin.createTherapist'), icon: 'users', run: () => createTherapist() }
    ],
    mount(el) {
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { requestTab = b.dataset.tab; App.render(); }));
      el.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.approve, true)));
      el.querySelectorAll('[data-decline]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.decline, false)));
    }
  };

  function decide(requestId, approve) {
    const r = Store.requests.all().find((x) => x.id === requestId);
    const s = Store.sessions.get(r.sessionId);
    const child = Store.children.get(r.childId);
    const when = `${s.date} ${Utils.formatTime(s.start)}`;
    if (r.type === 'new') {
      if (approve && Scheduling.conflicts(s, s.id).length) { UI.toast(t('admin.conflictNow')); return; }
      Store.sessions.update(s.id, { status: approve ? 'confirmed' : 'declined' });
      Store.notifications.send(r.parentId, approve
        ? { en: `Your request for ${child.firstName} on ${when} was approved.`, fil: `Inaprubahan ang hiling mo para kay ${child.firstName} sa ${when}.` }
        : { en: `Your request for ${child.firstName} on ${when} was declined. Please choose another time.`, fil: `Hindi naaprubahan ang hiling mo para kay ${child.firstName} sa ${when}. Pumili ng ibang oras.` });
    } else {
      Store.sessions.update(s.id, { status: approve ? 'cancelled' : 'confirmed' });
      Store.notifications.send(r.parentId, approve
        ? { en: `${child.firstName}'s session on ${when} is cancelled.`, fil: `Kanselado na ang sesyon ni ${child.firstName} sa ${when}.` }
        : { en: `We couldn't cancel ${child.firstName}'s session on ${when}. Please call the center.`, fil: `Hindi makansela ang sesyon ni ${child.firstName} sa ${when}. Pakitawagan ang center.` });
    }
    Store.requests.update(r.id, { status: approve ? 'approved' : 'declined', decidedAt: new Date().toISOString() });
    UI.toast(t(approve ? 'admin.approvedToast' : 'admin.declinedToast'));
    App.render();
  }

  /* ================= SCHEDULE ================= */
  let weekStart = null;
  let therapistFilter = 'all';
  const schedule = {
    render() {
      if (!weekStart) weekStart = Utils.startOfWeek(Utils.today());
      const days = [0, 1, 2, 3, 4, 5].map((i) => Utils.addDays(weekStart, i));
      const today = Utils.today();
      const visible = (s) => !['cancelled', 'declined'].includes(s.status) && (therapistFilter === 'all' || s.therapistId === therapistFilter);

      return `
        <div class="page-head">
          <h1>${esc(t('nav.schedule'))}</h1>
        </div>
        <div class="spread">
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" id="prev-week" aria-label="${esc(t('admin.prevWeek'))}">‹</button>
            <strong>${esc(Utils.formatDate(days[0], { month: 'short', day: 'numeric' }))} – ${esc(Utils.formatDate(days[5], { month: 'short', day: 'numeric', year: 'numeric' }))}</strong>
            <button class="btn btn-outline btn-sm" id="next-week" aria-label="${esc(t('admin.nextWeek'))}">›</button>
            <button class="btn btn-ghost btn-sm" id="this-week">${esc(t('admin.thisWeek'))}</button>
          </div>
          <div class="field" style="min-width:220px"><label class="sr-only" for="th-filter">${esc(t('admin.therapist'))}</label>
            <select class="input" id="th-filter"><option value="all">${esc(t('admin.allTherapists'))}</option>
              ${Store.users.therapists().map((th) => `<option value="${th.id}" ${th.id === therapistFilter ? 'selected' : ''}>${esc(th.name)}</option>`).join('')}</select></div>
        </div>
        <div class="row">${PROGRAMS.map((p) => UI.programBadge(p.code)).join('')}<span class="badge badge-grey" style="outline:2px dashed #999;outline-offset:-2px">${esc(t('status.requested'))}</span></div>
        <div class="card week-wrap" style="padding:16px">
          <div class="week">
            ${days.map((d) => `
              <div class="week-col">
                <div class="label ${d === today ? 'today' : ''}">${esc(Utils.formatDate(d, { weekday: 'short', day: 'numeric' }))}</div>
                ${Store.sessions.all().filter((s) => s.date === d && visible(s)).map((s) => `
                  <button type="button" class="chip prog-${s.program} ${s.status === 'requested' || s.status === 'cancel_requested' ? 'is-pending' : ''}" data-session="${s.id}" style="border:0;text-align:left;cursor:pointer;font:inherit;font-size:13px">
                    <strong>${esc(Utils.formatTime(s.start))}</strong>${esc(childName(s.childId))}<br><span class="small">${esc(userName(s.therapistId))}</span>
                  </button>`).join('') || `<span class="muted small">—</span>`}
              </div>`).join('')}
          </div>
        </div>`;
    },
    fab: () => [{ label: t('admin.createSchedule'), run: () => createSchedule() }],
    mount(el) {
      el.querySelector('#prev-week').addEventListener('click', () => { weekStart = Utils.addDays(weekStart, -7); App.render(); });
      el.querySelector('#next-week').addEventListener('click', () => { weekStart = Utils.addDays(weekStart, 7); App.render(); });
      el.querySelector('#this-week').addEventListener('click', () => { weekStart = null; App.render(); });
      el.querySelector('#th-filter').addEventListener('change', (e) => { therapistFilter = e.target.value; App.render(); });
      el.querySelectorAll('[data-session]').forEach((b) => b.addEventListener('click', () => sessionDetails(Store.sessions.get(b.dataset.session))));
    }
  };

  function sessionDetails(s) {
    const child = Store.children.get(s.childId);
    const canCancel = ['confirmed', 'requested'].includes(s.status) && Utils.toDateTime(s.date, s.end) > new Date();
    UI.modal({
      title: Store.children.fullName(child),
      body: `
        <div class="row">${UI.programBadge(s.program)}${UI.statusBadge(s.status)}</div>
        <p><strong>${esc(Utils.formatLongDate(s.date))}</strong><br>${esc(Utils.formatRange(s.start, s.end))}</p>
        <p>${esc(t('admin.therapist'))}: ${esc(userName(s.therapistId))}<br>${esc(t('admin.parent'))}: ${esc(userName(child.parentId))} · ${esc((Store.users.get(child.parentId) || {}).phone || '')}</p>`,
      footer: `${canCancel ? `<button class="btn btn-danger" id="admin-cancel">${esc(t('admin.cancelSession'))}</button>` : ''}<button class="btn btn-outline" data-close>${esc(t('common.close'))}</button>`,
      onMount(el, close) {
        const btn = el.querySelector('#admin-cancel');
        if (btn) btn.addEventListener('click', () => {
          Store.sessions.update(s.id, { status: 'cancelled' });
          Store.requests.pending().filter((r) => r.sessionId === s.id).forEach((r) => Store.requests.update(r.id, { status: 'declined' }));
          Store.notifications.send(child.parentId, {
            en: `The center cancelled ${child.firstName}'s session on ${s.date} ${Utils.formatTime(s.start)}.`,
            fil: `Kinansela ng center ang sesyon ni ${child.firstName} sa ${s.date} ${Utils.formatTime(s.start)}.`
          });
          close();
          UI.toast(t('admin.sessionCancelled'));
          App.render();
        });
      }
    });
  }

  /** Create-schedule dialog, with conflict check and AI slot suggestion. */
  function createSchedule() {
    const kids = Store.children.all();
    const first = kids[0];
    UI.modal({
      title: t('admin.createSchedule'),
      body: `
        <form id="cs" class="stack-sm" novalidate>
          <div class="form-grid">
            <div class="field"><label class="label" for="cs-child">${esc(t('common.child'))}</label>
              <select class="input" id="cs-child" name="childId">${kids.map((c) => `<option value="${c.id}">${esc(Store.children.fullName(c))}</option>`).join('')}</select></div>
            <div class="field"><label class="label" for="cs-prog">${esc(t('common.program'))}</label>
              <select class="input" id="cs-prog" name="program">${UI.programOptions(first.programs[0])}</select></div>
            <div class="field"><label class="label" for="cs-th">${esc(t('admin.therapist'))}</label>
              <select class="input" id="cs-th" name="therapistId"></select></div>
            <div class="field"><label class="label" for="cs-date">${esc(t('common.date'))}</label>
              <input class="input" id="cs-date" name="date" type="date" min="${Utils.today()}" value="${Utils.addDays(Utils.today(), 1)}"></div>
            <div class="field"><label class="label" for="cs-start">${esc(t('admin.start'))}</label>
              <input class="input" id="cs-start" name="start" type="time" step="900" value="09:00"></div>
            <div class="field"><label class="label" for="cs-end">${esc(t('admin.end'))}</label>
              <input class="input" id="cs-end" name="end" type="time" step="900" value="11:00"></div>
            <div class="field"><label class="label" for="cs-repeat">${esc(t('admin.repeat'))}</label>
              <select class="input" id="cs-repeat" name="repeat">${[1, 2, 4, 8].map((n) => `<option value="${n}">${esc(t(n === 1 ? 'admin.once' : 'admin.weeks', { n }))}</option>`).join('')}</select></div>
          </div>
          <div class="error-text" id="cs-conflict" role="alert"></div>
          <div><button type="button" class="btn btn-outline" id="cs-ai">${UI.icon('spark', 18)} ${esc(t('admin.suggestAI'))}</button></div>
          <div id="cs-ai-area"></div>
        </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="cs-save">${esc(t('admin.saveSchedule'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#cs');
        const fillTherapists = () => {
          const list = Store.users.therapistsFor(form.program.value);
          form.therapistId.innerHTML = list.map((th) => `<option value="${th.id}">${esc(th.name)}</option>`).join('');
        };
        const setDuration = () => {
          const dur = (PROGRAMS.find((p) => p.code === form.program.value) || {}).duration || 60;
          form.end.value = Utils.minutesToTime(Utils.timeToMinutes(form.start.value || '09:00') + dur);
        };
        form.childId.addEventListener('change', () => {
          const c = Store.children.get(form.childId.value);
          form.program.value = c.programs[0];
          fillTherapists(); setDuration();
        });
        form.program.addEventListener('change', () => { fillTherapists(); setDuration(); });
        form.start.addEventListener('change', setDuration);
        fillTherapists();

        el.querySelector('#cs-ai').addEventListener('click', async () => {
          const area = el.querySelector('#cs-ai-area');
          area.innerHTML = `<div class="ai-box"><span class="muted">${esc(t('ai.thinking'))}</span></div>`;
          try {
            const free = Scheduling.findFreeSlots({ childId: form.childId.value, program: form.program.value, minHoursAhead: 1 });
            const ranked = await AI.rankSlots({ slots: free, childId: form.childId.value, program: form.program.value });
            if (!ranked.length) { area.innerHTML = `<p class="muted">${esc(t('parent.noSlots'))}</p>`; return; }
            const best = ranked[0];
            form.date.value = best.date; form.start.value = best.start; form.end.value = best.end; form.therapistId.value = best.therapistId;
            area.innerHTML = `<div class="ai-box"><div class="spread"><strong>${esc(Utils.formatDate(best.date))} · ${esc(Utils.formatRange(best.start, best.end))} · ${esc(userName(best.therapistId))}</strong>${UI.aiBadge()}</div>
              <span class="small">${esc(best.reason)}. ${esc(t('admin.aiFilled'))}</span></div>`;
          } catch (err) {
            console.error(err);
            area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          }
        });

        el.querySelector('#cs-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          ['childId', 'program', 'therapistId', 'date', 'start', 'end'].forEach((k) => { if (!v[k]) errors[k] = 'form.required'; });
          if (!UI.showErrors(form, errors)) return;
          const repeat = Number(v.repeat) || 1;
          const planned = [];
          for (let i = 0; i < repeat; i++) planned.push({ childId: v.childId, program: v.program, therapistId: v.therapistId, date: Utils.addDays(v.date, i * 7), start: v.start, end: v.end });
          const problems = planned.map((p) => ({ p, c: Scheduling.conflicts(p) })).filter((x) => x.c.length);
          if (problems.length) {
            const x = problems[0];
            el.querySelector('#cs-conflict').textContent = `${Utils.formatDate(x.p.date)}: ${x.c.map((k) => t('conflict.' + k)).join(', ')}`;
            return;
          }
          planned.forEach((p) => Store.sessions.create({ ...p, status: 'confirmed' }));
          const child = Store.children.get(v.childId);
          Store.notifications.send(child.parentId, {
            en: `New ${UI.programName(v.program)} session(s) scheduled for ${child.firstName}, starting ${v.date}.`,
            fil: `May bagong sesyon sa ${UI.programName(v.program)} para kay ${child.firstName}, simula ${v.date}.`
          });
          close();
          UI.toast(t('admin.scheduleSaved', { n: planned.length }));
          App.render();
        });
      }
    });
  }

  /* ================= ACCOUNTS ================= */
  let accountTab = 'parents';
  let search = '';
  const accounts = {
    render() {
      const q = search.toLowerCase();
      const parents = Store.users.parents().filter((p) => !q || p.name.toLowerCase().includes(q) || Store.children.ofParent(p.id).some((c) => Store.children.fullName(c).toLowerCase().includes(q)));
      const therapists = Store.users.therapists().filter((th) => !q || th.name.toLowerCase().includes(q));
      const statusBadge = (u) => `<span class="badge ${u.status === 'inactive' ? 'badge-grey' : 'badge-green'}">${esc(t(u.status === 'inactive' ? 'admin.inactive' : 'admin.active'))}</span>`;
      const toggleBtn = (u) => `<button class="btn btn-ghost btn-sm" data-toggle="${u.id}">${esc(t(u.status === 'inactive' ? 'admin.activate' : 'admin.deactivate'))}</button>`;

      return `
        <div class="page-head"><h1>${esc(t('nav.accounts'))}</h1>
</div>
        <div class="spread">
          <div class="tabs" role="tablist">
            <button class="tab" role="tab" data-tab="parents" aria-selected="${accountTab === 'parents'}">${esc(t('admin.parents'))} (${Store.users.parents().length})</button>
            <button class="tab" role="tab" data-tab="therapists" aria-selected="${accountTab === 'therapists'}">${esc(t('admin.therapists'))} (${Store.users.therapists().length})</button>
          </div>
          <div style="min-width:260px"><label class="sr-only" for="acc-search">${esc(t('admin.search'))}</label>
            <input class="input" id="acc-search" placeholder="${esc(t('admin.search'))}" value="${esc(search)}"></div>
        </div>
        <div class="card table-wrap" style="padding:0">
          ${accountTab === 'parents' ? `
          <table class="table">
            <thead><tr><th class="label">${esc(t('profile.name'))}</th><th class="label">${esc(t('admin.childrenCol'))}</th><th class="label">${esc(t('profile.phone'))}</th><th class="label">${esc(t('profile.email'))}</th><th class="label">${esc(t('admin.status'))}</th><th></th></tr></thead>
            <tbody>${parents.map((p) => `<tr>
              <td><strong>${esc(p.name)}</strong></td>
              <td>${Store.children.ofParent(p.id).map((c) => `${esc(c.firstName)} (${Utils.ageFromBirthday(c.birthday)})`).join(', ') || '—'}</td>
              <td>${esc(p.phone || '')}</td><td>${esc(p.email)}</td><td>${statusBadge(p)}</td>
              <td><div class="btn-row"><button class="btn btn-outline btn-sm" data-addchild="${p.id}">${esc(t('admin.addChild'))}</button>${toggleBtn(p)}</div></td></tr>`).join('')}
            </tbody></table>${parents.length ? '' : `<p class="empty">${esc(t('admin.noMatch'))}</p>`}` : `
          <table class="table">
            <thead><tr><th class="label">${esc(t('profile.name'))}</th><th class="label">${esc(t('profile.programs'))}</th><th class="label">${esc(t('admin.weekLoad'))}</th><th class="label">${esc(t('profile.email'))}</th><th class="label">${esc(t('admin.status'))}</th><th></th></tr></thead>
            <tbody>${therapists.map((th) => `<tr>
              <td><strong>${esc(th.name)}</strong></td>
              <td><div class="row">${(th.programs || []).map(UI.programBadge).join('')}</div></td>
              <td>${Scheduling.therapistLoad(th.id, Utils.today())}</td>
              <td>${esc(th.email)}</td><td>${statusBadge(th)}</td><td>${toggleBtn(th)}</td></tr>`).join('')}
            </tbody></table>${therapists.length ? '' : `<p class="empty">${esc(t('admin.noMatch'))}</p>`}`}
        </div>`;
    },
    fab: () => [
      { label: t('admin.createParent'), icon: 'user', run: () => createParent() },
      { label: t('admin.createTherapist'), icon: 'users', run: () => createTherapist() }
    ],
    mount(el) {
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { accountTab = b.dataset.tab; App.render(); }));
      const input = el.querySelector('#acc-search');
      input.addEventListener('input', () => {
        search = input.value;
        const pos = input.selectionStart;
        App.render();
        const again = document.getElementById('acc-search');
        again.focus();
        again.setSelectionRange(pos, pos);
      });
      el.querySelectorAll('[data-addchild]').forEach((b) => b.addEventListener('click', () => addChild(b.dataset.addchild)));
      el.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
        const u = Store.users.get(b.dataset.toggle);
        Store.users.update(u.id, { status: u.status === 'inactive' ? 'active' : 'inactive' });
        App.render();
      }));
    }
  };

  function childFields(prefix = '') {
    return `
      <div class="form-grid">
        <div class="field"><label class="label" for="${prefix}cf">${esc(t('admin.childFirst'))}</label><input class="input" id="${prefix}cf" name="childFirst"></div>
        <div class="field"><label class="label" for="${prefix}cl">${esc(t('admin.childLast'))}</label><input class="input" id="${prefix}cl" name="childLast"></div>
        <div class="field"><label class="label" for="${prefix}cb">${esc(t('profile.birthday'))}</label><input class="input" id="${prefix}cb" name="childBirthday" type="date" max="${Utils.today()}"></div>
        <div class="field"><label class="label" for="${prefix}ca">${esc(t('admin.age'))}</label><input class="input" id="${prefix}ca" name="childAge" readonly tabindex="-1"></div>
      </div>
      <div class="field"><label class="label" for="${prefix}cd">${esc(t('admin.diagnosis'))}</label><input class="input" id="${prefix}cd" name="diagnosis"></div>
      <div class="field"><span class="label">${esc(t('profile.programs'))}</span>
        <div class="row">${PROGRAMS.map((p) => `<label class="check"><input type="checkbox" data-program="${p.code}"> ${esc(p.name)}</label>`).join('')}</div>
        <input type="hidden" name="programsCheck"></div>`;
  }
  function mountAge(form) {
    // The birthday picker automatically fills in the age (from the proposal).
    form.childBirthday.addEventListener('change', () => { form.childAge.value = Utils.ageFromBirthday(form.childBirthday.value); });
  }
  function readChild(form, errors) {
    const v = UI.formValues(form);
    const programs = [...form.querySelectorAll('[data-program]:checked')].map((c) => c.dataset.program);
    if (!v.childFirst) errors.childFirst = 'form.required';
    if (!v.childLast) errors.childLast = 'form.required';
    if (!v.childBirthday) errors.childBirthday = 'form.required';
    if (!programs.length) errors.programsCheck = 'admin.errProgram';
    return { firstName: v.childFirst, lastName: v.childLast, birthday: v.childBirthday, diagnosis: v.diagnosis, programs };
  }

  function createParent() {
    UI.modal({
      title: t('admin.createParent'),
      body: `<form id="cp" class="stack-sm" novalidate>
        <h3 class="form-section-title">${esc(t('admin.parentInfo'))}</h3>
        <div class="form-grid">
          <div class="field"><label class="label" for="p-first">${esc(t('admin.firstName'))}</label><input class="input" id="p-first" name="first"></div>
          <div class="field"><label class="label" for="p-last">${esc(t('admin.lastName'))}</label><input class="input" id="p-last" name="last"></div>
          <div class="field"><label class="label" for="p-bday">${esc(t('profile.birthday'))}</label><input class="input" id="p-bday" name="birthday" type="date" max="${Utils.today()}"></div>
          <div class="field"><label class="label" for="p-phone">${esc(t('profile.phone'))}</label><input class="input" id="p-phone" name="phone" placeholder="09XX XXX XXXX"></div>
        </div>
        <div class="field"><label class="label" for="p-address">${esc(t('profile.address'))}</label><input class="input" id="p-address" name="address"></div>
        <h3 class="form-section-title">${esc(t('admin.childInfo'))}</h3>
        ${childFields('p-')}
        <h3 class="form-section-title">${esc(t('admin.loginInfo'))}</h3>
        <div class="form-grid">
          <div class="field"><label class="label" for="p-email">${esc(t('profile.email'))}</label><input class="input" id="p-email" name="email" type="email"></div>
          <div class="field"><label class="label" for="p-pw">${esc(t('auth.password'))}</label><input class="input" id="p-pw" name="password" type="password" autocomplete="new-password"></div>
        </div>
        <p class="muted small">${esc(t('auth.pwRule'))} ${esc(t('admin.moreChildrenLater'))}</p>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="cp-save">${esc(t('admin.createAccount'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#cp');
        mountAge(form);
        el.querySelector('#cp-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          if (!v.first) errors.first = 'form.required';
          if (!v.last) errors.last = 'form.required';
          if (!Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
          else if (Store.users.emailTaken(v.email)) errors.email = 'form.emailTaken';
          const pwErr = Auth.validatePassword(v.password);
          if (pwErr) errors.password = pwErr;
          const child = readChild(form, errors);
          if (!UI.showErrors(form, errors)) return;
          const parent = Store.users.create({ role: 'parent', name: `${v.first} ${v.last}`, email: v.email, password: v.password, phone: v.phone, address: v.address, birthday: v.birthday, status: 'active' });
          Store.children.create({ parentId: parent.id, ...child });
          close();
          UI.toast(t('admin.accountCreated'));
          accountTab = 'parents';
          App.go('admin', 'accounts');
          App.render();
        });
      }
    });
  }

  function addChild(parentId) {
    UI.modal({
      title: t('admin.addChildTo', { name: userName(parentId) }),
      body: `<form id="ac" class="stack-sm" novalidate>${childFields('a-')}</form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ac-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#ac');
        mountAge(form);
        el.querySelector('#ac-save').addEventListener('click', () => {
          const errors = {};
          const child = readChild(form, errors);
          if (!UI.showErrors(form, errors)) return;
          Store.children.create({ parentId, ...child });
          close();
          UI.toast(t('admin.childAdded'));
          App.render();
        });
      }
    });
  }

  function createTherapist() {
    UI.modal({
      title: t('admin.createTherapist'),
      body: `<form id="ct" class="stack-sm" novalidate>
        <div class="field"><label class="label" for="t-name">${esc(t('admin.fullName'))}</label><input class="input" id="t-name" name="name" placeholder="Ms. Juana Dela Cruz"></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="t-phone">${esc(t('profile.phone'))}</label><input class="input" id="t-phone" name="phone"></div>
          <div class="field"><label class="label" for="t-email">${esc(t('profile.email'))}</label><input class="input" id="t-email" name="email" type="email"></div>
        </div>
        <div class="field"><span class="label">${esc(t('admin.handles'))}</span>
          <div class="row">${PROGRAMS.map((p) => `<label class="check"><input type="checkbox" data-program="${p.code}"> ${esc(p.name)}</label>`).join('')}</div>
          <input type="hidden" name="programsCheck"></div>
        <div class="field"><label class="label" for="t-pw">${esc(t('auth.password'))}</label><input class="input" id="t-pw" name="password" type="password" autocomplete="new-password"></div>
        <p class="muted small">${esc(t('auth.pwRule'))}</p>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ct-save">${esc(t('admin.createAccount'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#ct');
        el.querySelector('#ct-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const programs = [...form.querySelectorAll('[data-program]:checked')].map((c) => c.dataset.program);
          const errors = {};
          if (!v.name) errors.name = 'form.required';
          if (v.phone && !Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
          else if (Store.users.emailTaken(v.email)) errors.email = 'form.emailTaken';
          if (!programs.length) errors.programsCheck = 'admin.errProgram';
          const pwErr = Auth.validatePassword(v.password);
          if (pwErr) errors.password = pwErr;
          if (!UI.showErrors(form, errors)) return;
          Store.users.create({ role: 'therapist', name: v.name, email: v.email, phone: v.phone, programs, password: v.password, status: 'active' });
          close();
          UI.toast(t('admin.accountCreated'));
          accountTab = 'therapists';
          App.render();
        });
      }
    });
  }

  /* ================= FEEDBACK SUMMARY ================= */
  let topicFilter = 'all';
  const feedback = {
    render() {
      const all = Store.feedback.all();
      const avg = all.length ? (all.reduce((a, f) => a + f.rating, 0) / all.length).toFixed(1) : '—';
      const counts = TOPICS.map((k) => [k, all.filter((f) => f.topic === k).length]);
      const max = Math.max(1, ...counts.map(([, n]) => n));
      const dist = [5, 4, 3, 2, 1].map((r) => [r, all.filter((f) => f.rating === r).length]);
      const list = topicFilter === 'all' ? all : all.filter((f) => f.topic === topicFilter);

      return `
        <div class="page-head"><h1>${esc(t('admin.feedbackSummary'))}</h1></div>
        <div class="grid">
          <div class="card stack-sm">
            <div class="label">${esc(t('admin.avgRating'))}</div>
            <div class="kpi-value">${avg} <span class="muted" style="font-size:16px">/ 5 · ${esc(t('admin.responses', { n: all.length }))}</span></div>
            ${dist.map(([r, n]) => `<div class="small"><div class="spread"><span>${'★'.repeat(r)}</span><span>${n}</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${all.length ? Math.round((n / all.length) * 100) : 0}%"></div></div></div>`).join('')}
          </div>
          <div class="card stack-sm">
            <div class="label">${esc(t('admin.byTopic'))}</div>
            ${counts.map(([k, n]) => `<div class="small"><div class="spread"><strong>${esc(t('topic.' + k))}</strong><span>${n}</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.round((n / max) * 100)}%"></div></div></div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${esc(t('admin.recentFeedback'))}</h3>
            <div style="min-width:200px"><label class="sr-only" for="fb-filter">${esc(t('feedback.topic'))}</label>
              <select class="input" id="fb-filter"><option value="all">${esc(t('admin.allTopics'))}</option>
                ${TOPICS.map((k) => `<option value="${k}" ${k === topicFilter ? 'selected' : ''}>${esc(t('topic.' + k))}</option>`).join('')}</select></div></div>
          ${list.length ? list.map((f) => `
            <div class="list-item"><div>
              <div class="row"><strong>${esc(f.parentId ? userName(f.parentId) : t('admin.anonymous'))}</strong>
                <span class="muted small">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)} · ${esc(t('topic.' + f.topic))} · ${esc(Utils.timeAgo(f.createdAt))}</span></div>
              <div style="margin-top:4px">${esc(f.message)}</div></div></div>`).join('') : `<p class="empty">${esc(t('admin.noFeedback'))}</p>`}
        </div>`;
    },
    mount(el) {
      el.querySelector('#fb-filter').addEventListener('change', (e) => { topicFilter = e.target.value; App.render(); });
    }
  };

  /* ================= ANNOUNCEMENTS ================= */
  const announcements = {
    render() {
      const list = Store.announcements.all();
      return `
        <div class="page-head"><div><h1>${esc(t('nav.announcements'))}</h1><p class="muted">${esc(t('admin.annHint'))}</p></div></div>
        <div class="card" style="max-width:760px">
          <h3 style="margin-bottom:6px">${esc(t('admin.posted'))}</h3>
          ${list.length ? list.map((a) => `<div class="list-item"><div><strong>${esc(I18n.pick(a.title))}</strong>
            <div class="muted small">${esc(Utils.formatDate(a.date))}</div></div>
            <button class="btn btn-ghost btn-sm" data-del="${a.id}">${esc(t('common.delete'))}</button></div>`).join('') : `<p class="empty">${esc(t('parent.noUpdates'))}</p>`}
        </div>`;
    },
    fab: () => [{ label: t('admin.newAnnouncement'), icon: 'megaphone', run: newAnnouncement }],
    mount(el) {
      el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        const ok = await UI.confirmDialog({ title: t('common.delete'), message: t('admin.annDeleteConfirm'), confirmLabel: t('common.delete'), danger: true });
        if (!ok) return;
        Store.announcements.remove(b.dataset.del);
        App.render();
      }));
    }
  };

  function newAnnouncement() {
    UI.modal({
      title: t('admin.newAnnouncement'),
      body: `<form id="ann-form" class="stack-sm" novalidate>
          <div class="field"><label class="label" for="ann-en">${esc(t('admin.annEnglish'))}</label><input class="input" id="ann-en" name="en"></div>
          <div class="field"><label class="label" for="ann-fil">${esc(t('admin.annFilipino'))}</label><input class="input" id="ann-fil" name="fil"></div>
          <p class="muted small">${esc(t('admin.annHint'))}</p>
        </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ann-save">${esc(t('admin.post'))}</button>`,
      onMount(m, close) {
        const form = m.querySelector('#ann-form');
        const submit = () => {
          const v = UI.formValues(form);
          if (!UI.showErrors(form, v.en ? {} : { en: 'form.required' })) return;
          const title = { en: v.en, fil: v.fil || v.en };
          Store.announcements.create({ title });
          Store.notifications.sendToRole('parent', title);
          close();
          UI.toast(t('admin.annPosted'));
          App.render();
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
        m.querySelector('#ann-save').addEventListener('click', submit);
      }
    });
  }

  /* ================= INQUIRIES (from the public landing page) ================= */
  let inquiryFilter = 'new';
  const INQ_STATUSES = ['new', 'replied', 'closed'];
  const inqBadge = (st) => `<span class="badge ${st === 'new' ? 'badge-orange' : st === 'replied' ? 'badge-green' : 'badge-grey'}">${esc(t('inq.status.' + st))}</span>`;

  const inquiries = {
    render() {
      const all = Store.inquiries.all();
      const list = inquiryFilter === 'all' ? all : all.filter((q) => q.status === inquiryFilter);
      const count = (st) => all.filter((q) => q.status === st).length;
      return `
        <div class="page-head"><div><h1>${esc(t('nav.inquiries'))}</h1><p class="muted">${esc(t('inq.adminHint'))}</p></div></div>
        <div class="tabs" role="tablist">
          ${[...INQ_STATUSES, 'all'].map((st) => `<button class="tab" role="tab" data-inqtab="${st}" aria-selected="${inquiryFilter === st}">${esc(t(st === 'all' ? 'inq.all' : 'inq.status.' + st))} (${st === 'all' ? all.length : count(st)})</button>`).join('')}
        </div>
        ${list.length ? `<div class="stack-sm">${list.map((q) => `
          <div class="card inq-card">
            <div class="spread">
              <div class="row"><strong>${esc(q.name)}</strong>${inqBadge(q.status)}<span class="badge badge-blue">${esc(t('inq.topic.' + q.topic))}</span></div>
              <span class="muted small">${esc(Utils.timeAgo(q.createdAt))}</span>
            </div>
            <p style="margin:10px 0">${esc(q.message)}</p>
            <div class="muted small inq-meta">
              ${q.childAge ? `<span>${esc(t('inq.childAge'))}: ${esc(q.childAge)}</span>` : ''}
              <span>${UI.icon('mail', 14)} <a href="mailto:${esc(q.email)}">${esc(q.email)}</a></span>
              ${q.phone ? `<span>${UI.icon('phone', 14)} ${esc(q.phone)}</span>` : ''}
            </div>
            ${q.reply ? `<div class="inq-reply"><strong>${esc(t('inq.yourReply'))}</strong><p>${esc(q.reply)}</p></div>` : ''}
            <div class="btn-row" style="margin-top:12px">
              ${q.status !== 'closed' ? `<button class="btn btn-sm" data-reply="${q.id}">${UI.icon('send', 16)} ${esc(t(q.reply ? 'inq.replyAgain' : 'inq.reply'))}</button>` : ''}
              ${q.status !== 'closed' ? `<button class="btn btn-outline btn-sm" data-close-inq="${q.id}">${esc(t('inq.markClosed'))}</button>`
                : `<button class="btn btn-ghost btn-sm" data-reopen="${q.id}">${esc(t('inq.reopen'))}</button>`}
            </div>
          </div>`).join('')}</div>` : `<div class="card empty">${esc(t('inq.empty'))}</div>`}`;
    },
    mount(el) {
      el.querySelectorAll('[data-inqtab]').forEach((b) => b.addEventListener('click', () => { inquiryFilter = b.dataset.inqtab; App.render(); }));
      el.querySelectorAll('[data-close-inq]').forEach((b) => b.addEventListener('click', () => { Store.inquiries.update(b.dataset.closeInq, { status: 'closed' }); App.render(); }));
      el.querySelectorAll('[data-reopen]').forEach((b) => b.addEventListener('click', () => { Store.inquiries.update(b.dataset.reopen, { status: 'new' }); App.render(); }));
      el.querySelectorAll('[data-reply]').forEach((b) => b.addEventListener('click', () => replyInquiry(Store.inquiries.get(b.dataset.reply))));
    }
  };

  /** No email server yet: we save the reply, mark it Replied, and open the admin's mail app with the text filled in. */
  function replyInquiry(q) {
    UI.modal({
      title: t('inq.replyTo', { name: q.name }),
      body: `<div class="inq-quote">${esc(q.message)}</div>
        <form id="reply-form" novalidate><div class="field"><label class="label" for="reply-text">${esc(t('inq.yourReply'))}</label>
        <textarea class="input" id="reply-text" name="reply">${esc(q.reply || '')}</textarea></div></form>
        <p class="muted small">${esc(t('inq.replyHint'))}</p>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="reply-save">${UI.icon('send', 16)} ${esc(t('inq.sendReply'))}</button>`,
      onMount(m, close) {
        m.querySelector('#reply-save').addEventListener('click', () => {
          const form = m.querySelector('#reply-form');
          const v = UI.formValues(form);
          if (!UI.showErrors(form, v.reply ? {} : { reply: 'form.required' })) return;
          Store.inquiries.update(q.id, { reply: v.reply, status: 'replied', repliedAt: new Date().toISOString() });
          const subject = encodeURIComponent(`${CENTER.name}: ${t('inq.topic.' + q.topic)}`);
          window.open(`mailto:${encodeURIComponent(q.email)}?subject=${subject}&body=${encodeURIComponent(v.reply)}`, '_blank');
          close();
          UI.toast(t('inq.replied'));
          App.render();
        });
      }
    });
  }

  return { home, requests, schedule, accounts, inquiries, feedback, announcements };
})();
