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
              const s = Store.sessions.get(r.sessionId) || {};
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
    const s = r && Store.sessions.get(r.sessionId);
    const child = r && Store.children.get(r.childId);
    if (!r || !s || !child) return UI.goneToast();
    // Already handled (e.g. in another tab, or a double click).
    if (r.status !== 'pending') { UI.toast(t('admin.alreadyDecided')); return App.render(); }
    const when = `${s.date} ${Utils.formatTime(s.start)}`;
    if (r.type === 'new') {
      if (approve && Utils.toDateTime(s.date, s.start) < Utils.now()) { UI.errorToast(t('admin.requestExpired')); return; }
      if (approve) {
        const problems = Scheduling.conflicts(s, s.id);
        if (problems.length) { UI.errorToast(`${t('admin.conflictNow')} (${problems.map((k) => t('conflict.' + k)).join(', ')})`, 8000); return; }
      }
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
    UI.savedToast(t(approve ? 'admin.approvedToast' : 'admin.declinedToast'));
    App.render();
  }

  /* ================= SCHEDULE ================= */
  let weekStart = null;
  let therapistFilter = 'all';
  const schedule = {
    render() {
      if (!weekStart) weekStart = Utils.startOfWeek(Utils.today());
      const visible = (x) => !['cancelled', 'declined'].includes(x.status) && (therapistFilter === 'all' || x.therapistId === therapistFilter);
      const items = Store.sessions.all().filter(visible).map((x) => ({
        date: x.date,
        html: `<button type="button" class="cal-chip prog-${x.program} ${x.status === 'requested' || x.status === 'cancel_requested' ? 'is-pending' : ''}" data-session="${x.id}">
          <strong>${esc(Utils.formatTime(x.start))}</strong>${esc(childName(x.childId))}<br><span class="small">${esc(userName(x.therapistId))}</span></button>`
      }));
      const filter = `<label class="sr-only" for="th-filter">${esc(t('admin.therapist'))}</label>
        <select class="input" id="th-filter" style="min-height:40px;width:auto"><option value="all">${esc(t('admin.allTherapists'))}</option>
          ${Store.users.therapists().map((th) => `<option value="${th.id}" ${th.id === therapistFilter ? 'selected' : ''}>${esc(th.name)}</option>`).join('')}</select>`;
      return `
        <div class="page-head"><h1>${esc(t('nav.schedule'))}</h1></div>
        <div class="row">${PROGRAMS.map((p) => UI.programBadge(p.code)).join('')}<span class="badge badge-grey" style="outline:2px dashed #999;outline-offset:-2px">${esc(t('status.requested'))}</span></div>
        ${UI.calendar({ id: 'admin-cal', weekStart, items, toolbar: filter })}`;
    },
    fab: () => [{ label: t('admin.createSchedule'), run: () => createSchedule() }],
    mount(el) {
      UI.mountCalendar(el, 'admin-cal', weekStart, (w) => { weekStart = w; App.render(); });
      el.querySelector('#th-filter').addEventListener('change', (e) => { therapistFilter = e.target.value; App.render(); });
      el.querySelectorAll('[data-session]').forEach((b) => b.addEventListener('click', () => {
        const s = Store.sessions.get(b.dataset.session);
        if (!s) return UI.goneToast();
        sessionDetails(s);
      }));
    }
  };

  function sessionDetails(s) {
    const child = Store.children.get(s.childId);
    const canCancel = ['confirmed', 'requested'].includes(s.status) && Utils.toDateTime(s.date, s.end) > Utils.now();
    UI.modal({
      title: Store.children.fullName(child) || t('error.unknownChild'),
      body: `
        <div class="row">${UI.programBadge(s.program)}${UI.statusBadge(s.status)}</div>
        <p><strong>${esc(Utils.formatLongDate(s.date))}</strong><br>${esc(Utils.formatRange(s.start, s.end))}</p>
        <p>${esc(t('admin.therapist'))}: ${esc(userName(s.therapistId))}<br>${esc(t('admin.parent'))}: ${esc(child ? userName(child.parentId) : '—')} · ${esc(child ? (Store.users.get(child.parentId) || {}).phone || '' : '')}</p>`,
      footer: `${canCancel ? `<button class="btn btn-danger" id="admin-cancel">${esc(t('admin.cancelSession'))}</button><button class="btn" id="admin-resched">${UI.icon('calendar', 16)} ${esc(t('admin.reschedule'))}</button>` : ''}<button class="btn btn-outline" data-close>${esc(t('common.close'))}</button>`,
      onMount(el, close) {
        const rs = el.querySelector('#admin-resched');
        if (rs) rs.addEventListener('click', () => { close(); rescheduleSession(s); });
        const btn = el.querySelector('#admin-cancel');
        if (btn) btn.addEventListener('click', async () => {
          close();
          // Cancelling notifies the parent right away, so ask first.
          const ok = await UI.confirmDialog({ title: t('admin.cancelSession'), message: t('admin.cancelConfirm', { name: child ? child.firstName : '' }), confirmLabel: t('admin.cancelSession'), danger: true });
          if (!ok) return;
          const now = Store.sessions.get(s.id);
          if (!now || !['confirmed', 'requested'].includes(now.status)) return UI.goneToast();
          Store.sessions.update(s.id, { status: 'cancelled' });
          Store.requests.pending().filter((r) => r.sessionId === s.id).forEach((r) => Store.requests.update(r.id, { status: 'declined' }));
          if (child) Store.notifications.send(child.parentId, {
            en: `The center cancelled ${child.firstName}'s session on ${s.date} ${Utils.formatTime(s.start)}.`,
            fil: `Kinansela ng center ang sesyon ni ${child.firstName} sa ${s.date} ${Utils.formatTime(s.start)}.`
          });
          UI.savedToast(t('admin.sessionCancelled'));
          App.render();
        });
      }
    });
  }

  /** Create-schedule dialog, with conflict check and AI slot suggestion. */
  function createSchedule() {
    const kids = Store.children.all().filter((c) => (c.programs || []).length);
    if (!kids.length) { UI.errorToast(t('admin.noChildrenYet')); return; }
    const first = kids[0];
    UI.modal({
      title: t('admin.createSchedule'),
      body: `
        <form id="cs" class="stack-sm" novalidate>
          <div class="form-grid">
            <div class="field"><label class="label" for="cs-child">${esc(t('common.child'))}</label>
              <select class="input" id="cs-child" name="childId">${kids.map((c) => `<option value="${c.id}">${esc(Store.children.fullName(c))}</option>`).join('')}</select></div>
            <div class="field"><label class="label" for="cs-prog">${esc(t('common.program'))}</label>
              <select class="input" id="cs-prog" name="program">${UI.programOptions(first.programs[0], first.programs)}</select></div>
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
          form.therapistId.innerHTML = list.length
            ? list.map((th) => `<option value="${th.id}">${esc(th.name)}</option>`).join('')
            : `<option value="">${esc(t('form.noTherapist'))}</option>`;
        };
        const setDuration = () => {
          const dur = (PROGRAMS.find((p) => p.code === form.program.value) || {}).duration || 60;
          form.end.value = Utils.minutesToTime(Utils.timeToMinutes(form.start.value || '09:00') + dur);
        };
        form.childId.addEventListener('change', () => {
          // Only offer the programs this child is enrolled in.
          const c = Store.children.get(form.childId.value);
          const progs = (c && c.programs) || [];
          form.program.innerHTML = UI.programOptions(progs[0], progs);
          fillTherapists(); setDuration();
        });
        form.program.addEventListener('change', () => { fillTherapists(); setDuration(); });
        form.start.addEventListener('change', setDuration);
        fillTherapists();

        const aiBtn = el.querySelector('#cs-ai');
        aiBtn.addEventListener('click', async () => {
          const area = el.querySelector('#cs-ai-area');
          area.innerHTML = `<div class="ai-box"><span class="muted">${esc(t('ai.thinking'))}</span></div>`;
          aiBtn.disabled = true; // one suggestion at a time
          try {
            const free = Scheduling.findFreeSlots({ childId: form.childId.value, program: form.program.value, minHoursAhead: 1 });
            const ranked = await AI.rankSlots({ slots: free, childId: form.childId.value, program: form.program.value });
            if (!ranked.length) { area.innerHTML = `<p class="muted">${esc(t('parent.noSlots'))}</p>`; return; }
            const best = ranked[0];
            form.date.value = best.date; form.start.value = best.start; form.end.value = best.end; form.therapistId.value = best.therapistId;
            area.innerHTML = `<div class="ai-box"><div class="spread"><strong>${esc(Utils.formatDate(best.date))} · ${esc(Utils.formatRange(best.start, best.end))} · ${esc(userName(best.therapistId))}</strong>${UI.aiBadge()}</div>
              <span class="small">${esc(best.reason)}. ${esc(t('admin.aiFilled'))}</span></div>`;
            if (AI.usedFallback()) area.insertAdjacentHTML('afterbegin', `<p class="muted small">${esc(t('ai.fallback'))}</p>`);
          } catch (err) {
            console.error(err);
            area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          } finally {
            aiBtn.disabled = false;
          }
        });

        el.querySelector('#cs-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          ['childId', 'program', 'therapistId', 'date', 'start', 'end'].forEach((k) => { if (!v[k]) errors[k] = 'form.required'; });
          if (!v.therapistId && v.program && !Store.users.therapistsFor(v.program).length) errors.therapistId = 'form.noTherapist';
          if (v.date && !Utils.isISODate(v.date)) errors.date = 'form.badDate';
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
          const child = Store.children.get(v.childId);
          if (!child) return UI.goneToast();
          planned.forEach((p) => Store.sessions.create({ ...p, status: 'confirmed' }));
          Store.notifications.send(child.parentId, {
            en: `New ${UI.programName(v.program)} session(s) scheduled for ${child.firstName}, starting ${v.date}.`,
            fil: `May bagong sesyon sa ${UI.programName(v.program)} para kay ${child.firstName}, simula ${v.date}.`
          });
          close();
          UI.savedToast(t('admin.scheduleSaved', { n: planned.length }));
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
        <div class="card table-wrap" style="padding:0" id="acc-table">
          ${accountTab === 'parents' ? `
          <table class="table acc-table">
            <thead><tr><th class="label">${esc(t('profile.name'))}</th><th class="label">${esc(t('admin.childrenCol'))}</th><th class="label">${esc(t('profile.phone'))}</th><th class="label">${esc(t('profile.email'))}</th><th></th></tr></thead>
            <tbody>${parents.map((p) => `<tr>
              <td data-label="${esc(t('profile.name'))}" class="acc-name"><strong>${esc(p.name)}</strong>${statusBadge(p)}</td>
              <td data-label="${esc(t('admin.childrenCol'))}"><div class="row" style="gap:6px">${Store.children.ofParent(p.id).map((c) => `<button type="button" class="chip-btn" data-editchild="${c.id}" title="${esc(t('admin.editChild'))}">${esc(c.firstName)} (${Utils.ageFromBirthday(c.birthday)}) ${UI.icon('edit', 13)}</button>`).join('') || '—'}</div></td>
              <td data-label="${esc(t('profile.phone'))}">${esc(p.phone || '—')}</td><td data-label="${esc(t('profile.email'))}" class="acc-email">${esc(p.email)}</td>
              <td class="acc-actions"><div class="btn-row"><button class="btn btn-outline btn-sm" data-edituser="${p.id}">${UI.icon('edit', 15)} ${esc(t('admin.edit'))}</button><button class="btn btn-outline btn-sm" data-addchild="${p.id}">${esc(t('admin.addChild'))}</button>${toggleBtn(p)}</div></td></tr>`).join('')}
            </tbody></table>${parents.length ? '' : `<p class="empty">${esc(t('admin.noMatch'))}</p>`}` : `
          <table class="table acc-table">
            <thead><tr><th class="label">${esc(t('profile.name'))}</th><th class="label">${esc(t('profile.programs'))}</th><th class="label">${esc(t('admin.weekLoad'))}</th><th class="label">${esc(t('profile.email'))}</th><th></th></tr></thead>
            <tbody>${therapists.map((th) => `<tr>
              <td data-label="${esc(t('profile.name'))}" class="acc-name"><strong>${esc(th.name)}</strong>${statusBadge(th)}</td>
              <td data-label="${esc(t('profile.programs'))}"><div class="row" style="gap:6px">${(th.programs || []).map(UI.programBadge).join('')}</div></td>
              <td data-label="${esc(t('admin.weekLoad'))}">${Scheduling.therapistLoad(th.id, Utils.today())}</td>
              <td data-label="${esc(t('profile.email'))}" class="acc-email">${esc(th.email)}</td>
              <td class="acc-actions"><div class="btn-row"><button class="btn btn-outline btn-sm" data-edituser="${th.id}">${UI.icon('edit', 15)} ${esc(t('admin.edit'))}</button>${toggleBtn(th)}</div></td></tr>`).join('')}
            </tbody></table>${therapists.length ? '' : `<p class="empty">${esc(t('admin.noMatch'))}</p>`}`}
        </div>`;
    },
    fab: () => [
      { label: t('admin.createParent'), icon: 'user', run: () => createParent() },
      { label: t('admin.createTherapist'), icon: 'users', run: () => createTherapist() }
    ],
    mount(el) {
      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { accountTab = b.dataset.tab; App.render(); }));
      // Typing in the search box only redraws the table, not the whole page.
      const input = el.querySelector('#acc-search');
      input.addEventListener('input', () => {
        search = input.value;
        const fresh = document.createElement('div');
        fresh.innerHTML = accounts.render();
        el.querySelector('#acc-table').replaceWith(fresh.querySelector('#acc-table'));
        mountRows(el);
      });
      mountRows(el);
    }
  };

  function mountRows(el) {
    el.querySelectorAll('[data-edituser]').forEach((b) => b.addEventListener('click', () => {
      const u = Store.users.get(b.dataset.edituser);
      if (!u) return UI.goneToast();
      if (u.role === 'therapist') editTherapist(u); else editParent(u);
    }));
    el.querySelectorAll('[data-editchild]').forEach((b) => b.addEventListener('click', () => {
      const c = Store.children.get(b.dataset.editchild);
      if (!c) return UI.goneToast();
      editChild(c);
    }));
    el.querySelectorAll('[data-addchild]').forEach((b) => b.addEventListener('click', () => addChild(b.dataset.addchild)));
    el.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', async () => {
      const u = Store.users.get(b.dataset.toggle);
      if (!u) return UI.goneToast();
      const deactivating = u.status !== 'inactive';
      if (deactivating) {
        // Tell the admin what happens to this person's upcoming sessions.
        const upcoming = Store.sessions.all().filter((s) => ['confirmed', 'requested'].includes(s.status) && Utils.toDateTime(s.date, s.start) > Utils.now() &&
          (u.role === 'therapist' ? s.therapistId === u.id : Store.children.ofParent(u.id).some((c) => c.id === s.childId)));
        const ok = await UI.confirmDialog({
          title: t('admin.deactivate'),
          message: t('admin.deactivateConfirm', { name: u.name, n: upcoming.length }),
          confirmLabel: t('admin.deactivate'), danger: true
        });
        if (!ok) return;
      }
      Store.users.update(u.id, { status: deactivating ? 'inactive' : 'active' });
      UI.savedToast(t(deactivating ? 'admin.deactivated' : 'admin.activated', { name: u.name }));
      App.render();
    }));
  }

  /** Birthday must be a real date, not in the future. Returns an error key or null. */
  function birthdayError(value, required) {
    if (!value) return required ? 'form.required' : null;
    if (!Utils.isISODate(value)) return 'form.badDate';
    if (value > Utils.today()) return 'form.futureDate';
    return null;
  }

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
    form.childBirthday.addEventListener('change', () => { form.childAge.value = birthdayError(form.childBirthday.value) ? '' : Utils.ageFromBirthday(form.childBirthday.value); });
  }
  function readChild(form, errors) {
    const v = UI.formValues(form);
    const programs = [...form.querySelectorAll('[data-program]:checked')].map((c) => c.dataset.program);
    if (!v.childFirst) errors.childFirst = 'form.required';
    if (!v.childLast) errors.childLast = 'form.required';
    const bErr = birthdayError(v.childBirthday, true);
    if (bErr) errors.childBirthday = bErr;
    if ((v.diagnosis || '').length > 200) errors.diagnosis = 'form.tooLong';
    if (!programs.length) errors.programsCheck = 'admin.errProgram';
    return { firstName: v.childFirst, lastName: v.childLast, birthday: v.childBirthday, diagnosis: v.diagnosis, programs };
  }

  /* ---------- Editing accounts and children ---------- */
  const emailNote = () => (Store.isCloud ? `<p class="muted small">${esc(t('admin.emailCloudNote'))}</p>` : '');

  function editParent(u) {
    UI.modal({
      title: t('admin.editParent', { name: u.name }),
      body: `<form id="ep" class="stack-sm" novalidate>
        <div class="field"><label class="label" for="ep-name">${esc(t('admin.fullName'))}</label><input class="input" id="ep-name" name="name" value="${esc(u.name)}"></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="ep-phone">${esc(t('profile.phone'))}</label><input class="input" id="ep-phone" name="phone" value="${esc(u.phone || '')}"></div>
          <div class="field"><label class="label" for="ep-bday">${esc(t('profile.birthday'))}</label><input class="input" id="ep-bday" name="birthday" type="date" max="${Utils.today()}" value="${esc(u.birthday || '')}"></div>
        </div>
        <div class="field"><label class="label" for="ep-address">${esc(t('profile.address'))}</label><input class="input" id="ep-address" name="address" value="${esc(u.address || '')}"></div>
        <div class="field"><label class="label" for="ep-email">${esc(t('profile.email'))}</label><input class="input" id="ep-email" name="email" type="email" value="${esc(u.email)}" ${Store.isCloud ? 'readonly' : ''}>${emailNote()}</div>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ep-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#ep');
        el.querySelector('#ep-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          if (!v.name) errors.name = 'form.required';
          if (v.phone && !Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          const bErr = birthdayError(v.birthday, false);
          if (bErr) errors.birthday = bErr;
          if (!Store.isCloud) {
            if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
            else if (Store.users.emailTaken(v.email, u.id)) errors.email = 'form.emailTaken';
          }
          if (!UI.showErrors(form, errors)) return;
          const changes = { name: v.name, phone: v.phone, birthday: v.birthday, address: v.address };
          if (!Store.isCloud) changes.email = v.email;
          if (!Store.users.update(u.id, changes)) { close(); return UI.goneToast(); }
          close();
          UI.savedToast(t('admin.accountSaved'));
          App.render();
        });
      }
    });
  }

  function editTherapist(u) {
    UI.modal({
      title: t('admin.editTherapist', { name: u.name }),
      body: `<form id="et" class="stack-sm" novalidate>
        <div class="field"><label class="label" for="et-name">${esc(t('admin.fullName'))}</label><input class="input" id="et-name" name="name" value="${esc(u.name)}"></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="et-phone">${esc(t('profile.phone'))}</label><input class="input" id="et-phone" name="phone" value="${esc(u.phone || '')}"></div>
          <div class="field"><label class="label" for="et-email">${esc(t('profile.email'))}</label><input class="input" id="et-email" name="email" type="email" value="${esc(u.email)}" ${Store.isCloud ? 'readonly' : ''}></div>
        </div>${emailNote()}
        <div class="field"><span class="label">${esc(t('admin.handles'))}</span>
          <div class="row">${PROGRAMS.map((p) => `<label class="check"><input type="checkbox" data-program="${p.code}" ${(u.programs || []).includes(p.code) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}</div>
          <input type="hidden" name="programsCheck"></div>
        <p class="muted small" id="et-warn"></p>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="et-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#et');
        const upcomingIn = (prog) => Store.sessions.ofTherapist(u.id).filter((s) => s.program === prog && ['confirmed', 'requested'].includes(s.status) && Utils.toDateTime(s.date, s.start) > Utils.now()).length;
        // Warn when removing a program the therapist still has sessions in.
        form.addEventListener('change', () => {
          const removed = (u.programs || []).filter((c) => !form.querySelector(`[data-program="${c}"]`).checked);
          const n = removed.reduce((sum, c) => sum + upcomingIn(c), 0);
          el.querySelector('#et-warn').textContent = n ? t('admin.programRemoveWarn', { n }) : '';
        });
        el.querySelector('#et-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const programs = [...form.querySelectorAll('[data-program]:checked')].map((c) => c.dataset.program);
          const errors = {};
          if (!v.name) errors.name = 'form.required';
          if (v.phone && !Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (!programs.length) errors.programsCheck = 'admin.errProgram';
          if (!Store.isCloud) {
            if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
            else if (Store.users.emailTaken(v.email, u.id)) errors.email = 'form.emailTaken';
          }
          if (!UI.showErrors(form, errors)) return;
          const changes = { name: v.name, phone: v.phone, programs };
          if (!Store.isCloud) changes.email = v.email;
          if (!Store.users.update(u.id, changes)) { close(); return UI.goneToast(); }
          close();
          UI.savedToast(t('admin.accountSaved'));
          App.render();
        });
      }
    });
  }

  function editChild(c) {
    UI.modal({
      title: t('admin.editChildTitle', { name: Store.children.fullName(c) }),
      body: `<form id="ec" class="stack-sm" novalidate>${childFields('e-')}</form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ec-save">${esc(t('common.save'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#ec');
        mountAge(form);
        form.childFirst.value = c.firstName || '';
        form.childLast.value = c.lastName || '';
        form.childBirthday.value = c.birthday || '';
        form.childAge.value = c.birthday ? Utils.ageFromBirthday(c.birthday) : '';
        form.diagnosis.value = c.diagnosis || '';
        form.querySelectorAll('[data-program]').forEach((box) => { box.checked = (c.programs || []).includes(box.dataset.program); });
        el.querySelector('#ec-save').addEventListener('click', () => {
          const errors = {};
          const child = readChild(form, errors);
          if (!UI.showErrors(form, errors)) return;
          if (!Store.children.update(c.id, child)) { close(); return UI.goneToast(); }
          close();
          UI.savedToast(t('admin.childSaved', { name: child.firstName }));
          App.render();
        });
      }
    });
  }

  /* ---------- Reschedule a session ---------- */
  function rescheduleSession(s) {
    const child = Store.children.get(s.childId);
    const dur = Utils.timeToMinutes(s.end) - Utils.timeToMinutes(s.start);
    const therapists = Store.users.therapistsFor(s.program);
    if (!therapists.some((th) => th.id === s.therapistId)) { const cur = Store.users.get(s.therapistId); if (cur) therapists.unshift(cur); }
    UI.modal({
      title: t('admin.rescheduleTitle', { name: child ? child.firstName : '' }),
      body: `<form id="rs" class="stack-sm" novalidate>
        <div class="resched-from"><span class="label">${esc(t('admin.currently'))}</span>
          <strong>${esc(Utils.formatLongDate(s.date))} · ${esc(Utils.formatRange(s.start, s.end))}</strong>
          <span class="muted small">${esc(UI.programName(s.program))} · ${esc(userName(s.therapistId))}</span></div>
        <div class="form-grid">
          <div class="field"><label class="label" for="rs-date">${esc(t('admin.newDate'))}</label><input class="input" id="rs-date" name="date" type="date" min="${Utils.today()}" value="${esc(s.date)}"></div>
          <div class="field"><label class="label" for="rs-start">${esc(t('admin.start'))}</label><input class="input" id="rs-start" name="start" type="time" step="900" value="${esc(s.start)}"></div>
          <div class="field"><label class="label" for="rs-end">${esc(t('admin.end'))}</label><input class="input" id="rs-end" name="end" type="time" value="${esc(s.end)}" readonly tabindex="-1"></div>
          <div class="field"><label class="label" for="rs-th">${esc(t('admin.therapist'))}</label>
            <select class="input" id="rs-th" name="therapistId">${therapists.map((th) => `<option value="${th.id}" ${th.id === s.therapistId ? 'selected' : ''}>${esc(th.name)}</option>`).join('')}</select></div>
        </div>
        <div class="error-text" id="rs-conflict" role="alert"></div>
        <div><button type="button" class="btn btn-outline" id="rs-ai">${UI.icon('spark', 18)} ${esc(t('admin.suggestAI'))}</button></div>
        <div id="rs-ai-area"></div>
        <label class="check"><input type="checkbox" name="notify" checked> ${esc(t('admin.notifyParent'))}</label>
      </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="rs-save">${esc(t('admin.saveReschedule'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#rs');
        const setEnd = () => { if (Utils.isTime(form.start.value)) form.end.value = Utils.minutesToTime(Utils.timeToMinutes(form.start.value) + dur); };
        form.start.addEventListener('change', setEnd);
        const aiBtn = el.querySelector('#rs-ai');
        aiBtn.addEventListener('click', async () => {
          const area = el.querySelector('#rs-ai-area');
          area.innerHTML = `<div class="ai-box"><span class="muted">${esc(t('ai.thinking'))}</span></div>`;
          aiBtn.disabled = true;
          try {
            const free = Scheduling.findFreeSlots({ childId: s.childId, program: s.program, minHoursAhead: 1 });
            const ranked = await AI.rankSlots({ slots: free, childId: s.childId, program: s.program });
            if (!ranked.length) { area.innerHTML = `<p class="muted">${esc(t('parent.noSlots'))}</p>`; return; }
            const best = ranked[0];
            form.date.value = best.date; form.start.value = best.start; form.end.value = best.end; form.therapistId.value = best.therapistId;
            area.innerHTML = `<div class="ai-box"><div class="spread"><strong>${esc(Utils.formatDate(best.date))} · ${esc(Utils.formatRange(best.start, best.end))} · ${esc(userName(best.therapistId))}</strong>${UI.aiBadge()}</div>
              <span class="small">${esc(best.reason)}. ${esc(t('admin.aiFilled'))}</span></div>`;
            if (AI.usedFallback()) area.insertAdjacentHTML('afterbegin', `<p class="muted small">${esc(t('ai.fallback'))}</p>`);
          } catch (err) {
            console.error(err);
            area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          } finally { aiBtn.disabled = false; }
        });
        el.querySelector('#rs-save').addEventListener('click', () => {
          const v = UI.formValues(form);
          const errors = {};
          ['date', 'start', 'therapistId'].forEach((k) => { if (!v[k]) errors[k] = 'form.required'; });
          if (!UI.showErrors(form, errors)) return;
          const now = Store.sessions.get(s.id);
          if (!now || !['confirmed', 'requested'].includes(now.status)) { close(); return UI.goneToast(); }
          if (v.date === s.date && v.start === s.start && v.therapistId === s.therapistId) { close(); return; }
          const planned = { childId: s.childId, program: s.program, therapistId: v.therapistId, date: v.date, start: v.start, end: v.end };
          const c = Scheduling.conflicts(planned, s.id);
          if (c.length) { el.querySelector('#rs-conflict').textContent = c.map((k) => t('conflict.' + k)).join(', '); return; }
          Store.sessions.update(s.id, { date: v.date, start: v.start, end: v.end, therapistId: v.therapistId, rescheduledFrom: `${s.date} ${s.start}` });
          if (child && v.notify) Store.notifications.send(child.parentId, {
            en: `${child.firstName}'s ${UI.programName(s.program)} session moved from ${Utils.formatDate(s.date)} ${Utils.formatTime(s.start)} to ${Utils.formatDate(v.date)} ${Utils.formatTime(v.start)} with ${userName(v.therapistId)}.`,
            fil: `Inilipat ang sesyon ni ${child.firstName} sa ${UI.programName(s.program)} mula ${s.date} ${Utils.formatTime(s.start)} papuntang ${v.date} ${Utils.formatTime(v.start)} kasama si ${userName(v.therapistId)}.`
          });
          if (v.therapistId !== s.therapistId) Store.notifications.send(v.therapistId, { en: `New session: ${child ? child.firstName : ''} on ${v.date} ${Utils.formatTime(v.start)}.`, fil: `Bagong sesyon: ${child ? child.firstName : ''} sa ${v.date} ${Utils.formatTime(v.start)}.` });
          close();
          UI.savedToast(t('admin.rescheduled'));
          App.render();
        });
      }
    });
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
        const saveBtn = el.querySelector('#cp-save');
        saveBtn.addEventListener('click', async () => {
          if (saveBtn.disabled) return;
          const v = UI.formValues(form);
          const errors = {};
          if (!v.first) errors.first = 'form.required';
          if (!v.last) errors.last = 'form.required';
          if (!Utils.isValidPhone(v.phone)) errors.phone = 'form.phone';
          if (!Utils.isValidEmail(v.email)) errors.email = 'auth.errEmail';
          else if (Store.users.emailTaken(v.email)) errors.email = 'form.emailTaken';
          const pwErr = Auth.validatePassword(v.password);
          if (pwErr) errors.password = pwErr;
          const pbErr = birthdayError(v.birthday, false);
          if (pbErr) errors.birthday = pbErr;
          const child = readChild(form, errors);
          if (!UI.showErrors(form, errors)) return;
          saveBtn.disabled = true;
          const r = await Auth.createAccount({ role: 'parent', name: `${v.first} ${v.last}`, email: v.email, password: v.password, phone: v.phone, address: v.address, birthday: v.birthday, status: 'active' });
          saveBtn.disabled = false;
          if (!r.ok) {
            if (r.field) return UI.showErrors(form, { [r.field]: r.error });
            return UI.errorToast(t(r.error));
          }
          const parent = r.user;
          Store.children.create({ parentId: parent.id, ...child });
          close();
          UI.savedToast(t('admin.accountCreated'));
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
          if (!Store.users.get(parentId)) { close(); return UI.goneToast(); }
          Store.children.create({ parentId, ...child });
          close();
          UI.savedToast(t('admin.childAdded'));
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
        const saveBtn = el.querySelector('#ct-save');
        saveBtn.addEventListener('click', async () => {
          if (saveBtn.disabled) return;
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
          saveBtn.disabled = true;
          const r = await Auth.createAccount({ role: 'therapist', name: v.name, email: v.email, phone: v.phone, programs, password: v.password, status: 'active' });
          saveBtn.disabled = false;
          if (!r.ok) {
            if (r.field) return UI.showErrors(form, { [r.field]: r.error });
            return UI.errorToast(t(r.error));
          }
          close();
          UI.savedToast(t('admin.accountCreated'));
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
        <div class="row">${ANN_CATEGORIES.map(UI.annTag).join('')}</div>
        <div class="card" style="max-width:860px">
          <h3 style="margin-bottom:6px">${esc(t('admin.posted'))}</h3>
          ${list.length ? list.map((a) => `<div class="list-item ann-item"><div class="stack-sm" style="gap:6px">
            <div class="row" style="gap:8px">${UI.annTag(a.category)}<span class="muted small">${esc(Utils.formatDate(a.date))}</span></div>
            <strong>${esc(I18n.pick(a.title))}</strong></div>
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
          <fieldset class="field ann-cats"><legend class="label">${esc(t('ann.category'))}</legend>
            <div class="lp-chips">${ANN_CATEGORIES.map((c, i) => `<label class="lp-chip ann-chip ann-${c}"><input type="radio" name="category" value="${c}" ${i === 0 ? 'checked' : ''}><span>${esc(t('ann.cat.' + c))}</span></label>`).join('')}</div></fieldset>
          <div class="field"><label class="label" for="ann-text">${esc(t('ann.text'))}</label><textarea class="input" id="ann-text" name="text" placeholder="${esc(t('ann.placeholder'))}"></textarea></div>
          <p class="muted small">${esc(t('admin.annHint'))}</p>
        </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button><button class="btn" id="ann-save">${esc(t('admin.post'))}</button>`,
      onMount(m, close) {
        const form = m.querySelector('#ann-form');
        const submit = () => {
          const v = UI.formValues(form);
          if (!UI.showErrors(form, v.text ? {} : { text: 'form.required' })) return;
          const title = v.text;
          Store.announcements.create({ title, category: v.category });
          Store.notifications.sendToRole('parent', title);
          close();
          UI.savedToast(t('admin.annPosted'));
          App.render();
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
        m.querySelector('#ann-save').addEventListener('click', submit);
      }
    });
  }

  /* ================= INQUIRIES (from the public landing page) ================= */
  let inquiryFilter = 'new';
  const INQ_STATUSES = ['new', 'read', 'replied'];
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
            ${replyHistory(q).length ? `<div class="inq-reply"><strong>${esc(t(replyHistory(q).length > 1 ? 'inq.repliesSent' : 'inq.yourReply'))}</strong>${replyHistory(q).map((r) => `
              <div class="inq-reply-item"><p>${esc(r.text)}</p>${r.at ? `<span class="muted small">${esc(t(r.emailed ? 'inq.emailedOn' : 'inq.savedOn', { date: Utils.timeAgo(r.at) }))}</span>` : ''}</div>`).join('')}</div>` : ''}
            <div class="btn-row" style="margin-top:12px">
              <button class="btn btn-sm" data-reply="${q.id}">${UI.icon('send', 16)} ${esc(t(q.reply ? 'inq.replyAgain' : 'inq.reply'))}</button>
              ${q.status === 'new' ? `<button class="btn btn-outline btn-sm" data-read="${q.id}">${UI.icon('check', 16)} ${esc(t('inq.markRead'))}</button>` : ''}
              ${q.status === 'read' ? `<button class="btn btn-ghost btn-sm" data-unread="${q.id}">${esc(t('inq.markUnread'))}</button>` : ''}
            </div>
          </div>`).join('')}</div>` : `<div class="card empty">${esc(t('inq.empty'))}</div>`}`;
    },
    mount(el) {
      el.querySelectorAll('[data-inqtab]').forEach((b) => b.addEventListener('click', () => { inquiryFilter = b.dataset.inqtab; App.render(); }));
      el.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => { Store.inquiries.update(b.dataset.read, { status: 'read' }); App.render(); }));
      el.querySelectorAll('[data-unread]').forEach((b) => b.addEventListener('click', () => { Store.inquiries.update(b.dataset.unread, { status: 'new' }); App.render(); }));
      el.querySelectorAll('[data-reply]').forEach((b) => b.addEventListener('click', () => {
        const q = Store.inquiries.get(b.dataset.reply);
        if (!q) return UI.goneToast();
        replyInquiry(q);
      }));
    }
  };

  /** Every reply sent for an inquiry, oldest first. Older records only have "reply". */
  function replyHistory(q) {
    if (Array.isArray(q.replies) && q.replies.length) return q.replies;
    return q.reply ? [{ text: q.reply, at: q.repliedAt || '', emailed: q.status === 'replied' }] : [];
  }

  /** Reply modal. With EmailJS set up (js/email-config.js) the email is sent from here;
      otherwise, or if sending fails, the admin's own email app opens instead. */
  function replyInquiry(q) {
    const history = replyHistory(q);
    const canEmail = Email.configured;
    UI.modal({
      title: t('inq.replyTo', { name: q.name }),
      body: `<div class="inq-quote">${esc(q.message)}</div>
        <p class="muted small" style="margin:8px 0 12px">${UI.icon('mail', 14)} ${esc(t('inq.to', { email: q.email }))}</p>
        ${history.length ? `<details class="inq-history"><summary>${esc(t('inq.earlierReplies', { n: history.length }))}</summary>${history.map((r) => `<div class="inq-reply-item"><p>${esc(r.text)}</p>${r.at ? `<span class="muted small">${esc(Utils.timeAgo(r.at))}</span>` : ''}</div>`).join('')}</details>` : ''}
        <form id="reply-form" novalidate><div class="field"><label class="label" for="reply-text">${esc(t('inq.yourReply'))}</label>
        <textarea class="input" id="reply-text" name="reply" maxlength="2000" placeholder="${esc(t('inq.replyPlaceholder', { name: q.name.split(' ')[0] }))}"></textarea></div></form>
        <div class="error-text hidden" id="reply-error" role="alert"></div>
        <p class="muted small" id="reply-hint">${esc(t(canEmail ? (Email.live ? 'inq.emailHint' : 'inq.emailHintDemo') : 'inq.replyHint'))}</p>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button>
        <button class="btn btn-outline hidden" id="reply-mailapp">${UI.icon('mail', 16)} ${esc(t('inq.useMailApp'))}</button>
        <button class="btn" id="reply-save">${UI.icon('send', 16)} ${esc(t(canEmail ? 'inq.sendEmail' : 'inq.sendReply'))}</button>`,
      onMount(m, close) {
        const form = m.querySelector('#reply-form');
        const sendBtn = m.querySelector('#reply-save');
        const mailBtn = m.querySelector('#reply-mailapp');
        const errBox = m.querySelector('#reply-error');
        const readReply = () => {
          const v = UI.formValues(form);
          if (!UI.showErrors(form, v.reply ? {} : { reply: 'form.required' })) return null;
          if (!Store.inquiries.get(q.id)) { close(); UI.goneToast(); return null; }
          return v.reply;
        };
        const record = (text, emailed) => {
          const fresh = Store.inquiries.get(q.id);
          if (!fresh) return;
          const at = new Date().toISOString();
          const replies = [...replyHistory(fresh), { text, at, emailed, by: (Auth.currentUser() || {}).name || '' }];
          Store.inquiries.update(q.id, emailed
            ? { reply: text, replies, status: 'replied', repliedAt: at }
            : { reply: text, replies });
        };

        mailBtn.addEventListener('click', async () => {
          const text = readReply();
          if (!text) return;
          close();
          await openMailApp(q, text, record);
        });

        sendBtn.addEventListener('click', async () => {
          const text = readReply();
          if (!text) return;
          if (!canEmail) { close(); return openMailApp(q, text, record); }
          sendBtn.disabled = true;
          sendBtn.textContent = t('inq.sending');
          errBox.classList.add('hidden');
          const r = await Email.sendInquiryReply(q, text, (Auth.currentUser() || {}).name);
          if (r.ok) {
            record(text, true);
            close();
            UI.savedToast(t(r.demo ? 'inq.emailSentDemo' : 'inq.emailSent', { email: q.email }));
            App.render();
            return;
          }
          sendBtn.disabled = false;
          sendBtn.innerHTML = `${UI.icon('send', 16)} ${esc(t('inq.tryAgain'))}`;
          errBox.textContent = `${t(r.error)} ${t('inq.orMailApp')}`;
          errBox.classList.remove('hidden');
          mailBtn.classList.remove('hidden');
        });
      }
    });
  }

  /** Fallback: open the admin's own email app with the reply filled in, then ask
      whether it was sent before marking the inquiry Replied. */
  async function openMailApp(q, text, record) {
    record(text, false);
    const subject = encodeURIComponent(`${CENTER.name}: ${t('inq.topic.' + q.topic)}`);
    let body = encodeURIComponent(text);
    let copied = false;
    // Mail apps cut off very long mailto: links. Put long replies on the clipboard instead.
    if (body.length > 1500) {
      try { await navigator.clipboard.writeText(text); copied = true; body = encodeURIComponent(t('inq.pasteHere')); } catch (e) { /* keep the long link */ }
    }
    // A normal link click is less likely to be blocked than window.open().
    const a = document.createElement('a');
    a.href = `mailto:${encodeURIComponent(q.email)}?subject=${subject}&body=${body}`;
    a.click();
    if (copied) UI.toast(t('inq.copied'), 6000);

    const sent = await UI.confirmDialog({ title: t('inq.didSendTitle'), message: t('inq.didSendBody', { email: q.email }), confirmLabel: t('inq.didSendYes') });
    if (sent && Store.inquiries.get(q.id)) {
      const fresh = Store.inquiries.get(q.id);
      const replies = replyHistory(fresh).slice();
      if (replies.length) replies[replies.length - 1] = { ...replies[replies.length - 1], emailed: true };
      Store.inquiries.update(q.id, { replies, status: 'replied', repliedAt: new Date().toISOString() });
      UI.savedToast(t('inq.replied'));
    } else {
      UI.toast(t('inq.replySavedOnly'), 5000);
    }
    App.render();
  }


  return { home, requests, schedule, accounts, inquiries, feedback, announcements };
})();
