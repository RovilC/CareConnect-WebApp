/* =========================================================
   views/parent.js: Parent / Guardian portal
   Home · Schedule (cancel + request) · AI Assistant · Feedback
   ========================================================= */

const ParentViews = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;
  const therapistName = (id) => (Store.users.get(id) || {}).name || '';

  /* Which child is selected (parents can have more than one). */
  function selectedChild(user) {
    const kids = Store.children.ofParent(user.id);
    const saved = SafeStorage.get('cc-child', 'session');
    return kids.find((c) => c.id === saved) || kids[0] || null;
  }

  function childSwitcher(user) {
    const kids = Store.children.ofParent(user.id);
    if (kids.length < 2) return '';
    const current = selectedChild(user);
    return `<div class="pills" role="group" aria-label="${esc(t('parent.chooseChild'))}">
      <span class="label">${esc(t('parent.viewing'))}</span>
      ${kids.map((c) => `<button type="button" class="pill" data-child="${c.id}" aria-pressed="${c.id === current.id}">${esc(c.firstName)}</button>`).join('')}
    </div>`;
  }
  function mountChildSwitcher(el) {
    el.querySelectorAll('[data-child]').forEach((b) => b.addEventListener('click', () => {
      SafeStorage.set('cc-child', b.dataset.child, 'session');
      App.render();
    }));
  }

  function greeting() {
    const h = Utils.now().getHours();
    return t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening');
  }

  /* ================= HOME ================= */
  /** All progress summaries for one child, newest first, grouped by month. */
  function progressHistory(child) {
    if (!child) return;
    const list = Store.notes.approvedForChild(child.id);
    let month = '';
    const items = list.map((n) => {
      const m = n.date ? Utils.formatDate(n.date, { month: 'long', year: 'numeric' }) : '';
      const head = m && m !== month ? `<h4 class="ph-month">${esc(m)}</h4>` : '';
      month = m || month;
      return `${head}<article class="ph-entry">
        <div class="spread"><div class="row" style="gap:8px">${n.program ? UI.programBadge(n.program) : ''}<strong>${esc(n.date ? Utils.formatDate(n.date) : '')}</strong></div>
          <span class="muted small">${esc(therapistName(n.therapistId))}</span></div>
        <p>${esc(n.summary)}</p></article>`;
    }).join('');
    UI.modal({
      title: t('parent.historyTitle', { name: child.firstName }),
      body: list.length ? `<p class="muted small" style="margin-bottom:8px">${esc(t('parent.historyHint', { name: child.firstName }))}</p><div class="ph-list">${items}</div>` : `<p class="empty">${esc(t('parent.noSummary'))}</p>`,
      footer: `<button class="btn" data-close>${esc(t('common.close'))}</button>`,
      onMount(el) { el.scrollTop = 0; const m = el.closest('.modal') || el.querySelector('.modal'); if (m) m.scrollTop = 0; }
    });
  }

  const home = {
    render(user) {
      const child = selectedChild(user);
      if (!child) return `<div class="card empty">${esc(t('parent.noChildren'))}</div>`;
      const today = Utils.today();
      const upcoming = Store.sessions.upcomingOfChild(child.id);
      const next = upcoming[0];
      const summary = Store.notes.latestApprovedForChild(child.id);
      const in7Days = Utils.addDays(today, 7);
      const thisWeek = upcoming.filter((s) => s.date <= in7Days && s.status !== 'cancel_requested').length;
      const attended = Store.sessions.ofChild(child.id).filter((s) => s.status === 'completed' && s.date.slice(0, 7) === today.slice(0, 7)).length;
      const news = Store.announcements.all().slice(0, 4);
      const kids = Store.children.ofParent(user.id);
      const therapists = [...new Set(Store.sessions.ofChild(child.id).map((s) => s.therapistId))].map(therapistName).filter(Boolean);
      const weekStart = Utils.startOfWeek(today);
      const days = [0, 1, 2, 3, 4, 5].map((i) => Utils.addDays(weekStart, i));
      const weekSessions = Store.sessions.ofChild(child.id).filter((s) => !['cancelled', 'declined'].includes(s.status));

      const action = (id, icon, label, href) => href
        ? `<a class="qa-btn" href="${href}">${UI.icon(icon, 22)}<span>${esc(label)}</span></a>`
        : `<button type="button" class="qa-btn" id="${id}">${UI.icon(icon, 22)}<span>${esc(label)}</span></button>`;

      return `
        <div class="ph">
          <aside class="card ph-profile">
            <div class="ph-avatar">${esc(child.firstName[0])}</div>
            <h2 class="ph-name">${esc(Store.children.fullName(child))}</h2>
            <p class="muted small">${esc(t('common.age', { n: Utils.ageFromBirthday(child.birthday) }))}</p>
            ${kids.length > 1 ? `<div class="pills ph-kids" role="group" aria-label="${esc(t('parent.chooseChild'))}">
              ${kids.map((c) => `<button type="button" class="pill" data-child="${c.id}" aria-pressed="${c.id === child.id}">${esc(c.firstName)}</button>`).join('')}</div>` : ''}
            <div class="ph-programs">${(child.programs || []).map(UI.programBadge).join('')}</div>
            ${therapists.length ? `<p class="small muted ph-ther">${esc(t('parent.therapists'))}: ${esc(therapists.join(', '))}</p>` : ''}
            <div class="qa">
              ${action('qa-request', 'calendar', t('parent.qaRequest'))}
              ${action('', 'spark', t('parent.qaAsk'), '#/parent/assistant')}
              ${action('', 'star', t('nav.feedback'), '#/parent/feedback')}
              ${next ? action('add-cal', 'download', t('parent.qaCalendar')) : action('', 'calendar', t('nav.schedule'), '#/parent/schedule')}
            </div>
          </aside>

          <div class="ph-main">
            <div><h1>${esc(greeting())}, ${esc(user.name.split(' ')[0])}</h1><p class="muted">${esc(Utils.formatLongDate(today))}</p></div>

            <div class="ph-stats">
              <a class="card card-dark ph-next" href="#/parent/schedule">
                <div class="label">${esc(t('parent.nextSession'))}</div>
                ${next ? `<div class="ph-next-when">${esc(Utils.formatDate(next.date, { weekday: 'short', month: 'short', day: 'numeric' }))} · ${esc(Utils.formatTime(next.start))}</div>
                  <div class="small" style="color:#CFE3C1">${esc(next.program)} · ${esc(t('parent.with', { name: therapistName(next.therapistId) }))}</div>`
                  : `<div class="small" style="color:#CFE3C1;margin-top:6px">${esc(t('parent.noUpcoming'))}</div>`}
              </a>
              <div class="card"><div class="label">${esc(t('parent.sessionsThisWeek'))}</div><div class="kpi-value">${thisWeek}</div></div>
              <div class="card"><div class="label">${esc(t('parent.attendedMonth'))}</div><div class="kpi-value">${attended}</div></div>
            </div>

            <section class="card">
              <div class="spread" style="margin-bottom:12px">
                <h3>${esc(Utils.formatDate(today, { month: 'long', year: 'numeric' }))} · ${esc(t('parent.thisWeek'))}</h3>
                <a class="small" href="#/parent/schedule" id="open-cal">${esc(t('parent.openCalendar'))} →</a>
              </div>
              <div class="ph-strip">
                ${days.map((d) => `<div class="ph-day ${d === today ? 'is-today' : ''}">
                  <span class="day-name">${esc(Utils.formatDate(d, { weekday: 'short' }))}</span><span class="ph-day-num">${Utils.dayNumber(d)}</span>
                  ${weekSessions.filter((s) => s.date === d).map((s) => `<span class="ph-ev prog-${s.program} ${['requested', 'cancel_requested'].includes(s.status) ? 'is-pending' : ''}">${esc(Utils.formatTime(s.start))} ${esc(s.program)}</span>`).join('')}
                </div>`).join('')}
              </div>
            </section>

            <div class="ph-row">
              <section class="card stack-sm">
                <div class="spread"><h3>${esc(t('parent.progress'))}</h3>${UI.aiBadge(t('parent.approvedByTherapist'))}</div>
                ${summary ? `<p style="line-height:1.65">${esc(summary.summary)}</p>
                  <div class="spread"><p class="muted small">${esc(t('parent.summaryFrom', { name: therapistName(summary.therapistId) }))}</p>
                  <button type="button" class="btn btn-ghost btn-sm" id="progress-history">${UI.icon('note', 16)} ${esc(t('parent.historyBtn', { n: Store.notes.approvedForChild(child.id).length }))}</button></div>`
                  : `<p class="muted">${esc(t('parent.noSummary'))}</p>`}
              </section>
              <section class="card">
                <h3 style="margin-bottom:6px">${esc(t('parent.updates'))}</h3>
                ${news.length ? news.map((a) => `<div class="list-item"><div class="stack-sm" style="gap:4px"><div class="row" style="gap:8px">${UI.annTag(a.category)}<span class="muted small">${esc(Utils.formatDate(a.date))}</span></div>
                  <strong>${esc(I18n.pick(a.title))}</strong></div></div>`).join('') : `<p class="muted">${esc(t('parent.noUpdates'))}</p>`}
              </section>
            </div>
          </div>
        </div>`;
    },
    fab: (user) => (selectedChild(user) ? [{ label: t('parent.requestSession'), run: () => { SafeStorage.set('cc-open-request', '1', 'session'); App.go('parent', 'schedule'); } }] : null),
    mount(el, user) {
      mountChildSwitcher(el);
      const hist = el.querySelector('#progress-history');
      if (hist) hist.addEventListener('click', () => progressHistory(selectedChild(user)));
      const req = el.querySelector('#qa-request');
      if (req) req.addEventListener('click', () => { SafeStorage.set('cc-open-request', '1', 'session'); App.go('parent', 'schedule'); });
      const openCal = el.querySelector('#open-cal');
      if (openCal) openCal.addEventListener('click', () => { scheduleView = 'calendar'; SafeStorage.set('cc-parent-view', 'calendar'); });
      const btn = el.querySelector('#add-cal');
      if (btn) btn.addEventListener('click', () => {
        const child = selectedChild(user);
        const s = child && Store.sessions.upcomingOfChild(child.id)[0];
        // The session may have ended since the page was opened.
        if (!s) { UI.toast(t('parent.noUpcoming')); App.render(); return; }
        Utils.downloadICS({
          title: `${UI.programName(s.program)} (${child.firstName})`,
          description: t('parent.with', { name: therapistName(s.therapistId) }),
          date: s.date, start: s.start, end: s.end, location: CENTER.name
        });
      });
    }
  };

  /* ================= SCHEDULE ================= */
  let scheduleView = SafeStorage.get('cc-parent-view') || 'list';
  let calWeek = null;
  const schedule = {
    render(user) {
      const child = selectedChild(user);
      if (!child) return `<div class="card empty">${esc(t('parent.noChildren'))}</div>`;
      const upcoming = Store.sessions.upcomingOfChild(child.id);
      const past = Store.sessions.ofChild(child.id).filter((s) => !upcoming.includes(s)).reverse().slice(0, 6);

      const sessionRow = (s, isPast) => {
        const canCancel = !isPast && s.status === 'confirmed' && Utils.hoursUntil(s.date, s.start) >= CENTER.cancelCutoffHours;
        const tooLate = !isPast && s.status === 'confirmed' && !canCancel;
        return `
        <div class="card session">
          <div class="session-date"><div class="label">${esc(Utils.weekdayShort(s.date))}</div><div class="day">${Utils.dayNumber(s.date)}</div>
            <div class="muted small">${esc(Utils.formatDate(s.date, { month: 'short' }))}</div></div>
          <div class="session-info">${UI.programBadge(s.program)}
            <div style="margin-top:8px;font-weight:700">${esc(Utils.formatRange(s.start, s.end))}</div>
            <div class="muted">${esc(therapistName(s.therapistId))}</div></div>
          <div class="session-actions">
            ${UI.statusBadge(s.status)}
            ${canCancel ? `<button class="btn btn-danger btn-sm" data-cancel="${s.id}">${esc(t('parent.cancel'))}</button>` : ''}
            ${tooLate ? `<span class="muted small">${esc(t('parent.tooLate', { phone: CENTER.phone }))}</span>` : ''}
          </div>
        </div>`;
      };

      const toggle = `<div class="view-toggle" role="group" aria-label="${esc(t('view.label'))}">
          <button type="button" data-view="list" aria-pressed="${scheduleView === 'list'}">${UI.icon('note', 16)} ${esc(t('view.list'))}</button>
          <button type="button" data-view="calendar" aria-pressed="${scheduleView === 'calendar'}">${UI.icon('calendar', 16)} ${esc(t('view.calendar'))}</button>
        </div>`;
      const head = `
        ${childSwitcher(user)}
        <div class="page-head">
          <h1>${esc(t('parent.scheduleOf', { name: child.firstName }))}</h1>
          ${toggle}
        </div>`;

      if (scheduleView === 'calendar') {
        if (!calWeek) calWeek = Utils.startOfWeek(Utils.today());
        const items = Store.sessions.ofChild(child.id).filter((s) => s.status !== 'declined').map((s) => {
          const canCancel = upcoming.includes(s) && s.status === 'confirmed' && Utils.hoursUntil(s.date, s.start) >= CENTER.cancelCutoffHours;
          return {
            date: s.date,
            html: `<div class="cal-chip prog-${s.program} ${['requested', 'cancel_requested'].includes(s.status) ? 'is-pending' : ''} ${s.status === 'cancelled' ? 'is-off' : ''}">
              <strong>${esc(Utils.formatRange(s.start, s.end))}</strong>${esc(s.program)} · ${esc(therapistName(s.therapistId))}
              <div style="margin-top:6px">${UI.statusBadge(s.status)}</div>
              ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" style="margin-top:6px;min-height:30px" data-cancel="${s.id}">${esc(t('parent.cancel'))}</button>` : ''}
            </div>`
          };
        });
        return `${head}${UI.calendar({ id: 'parent-cal', weekStart: calWeek, items })}`;
      }

      return `
        ${head}
        <div class="stack-sm">
          <h3>${esc(t('parent.upcoming'))}</h3>
          ${upcoming.length ? upcoming.map((s) => sessionRow(s, false)).join('') : `<div class="card empty">${esc(t('parent.noUpcoming'))}</div>`}
        </div>
        ${past.length ? `<div class="stack-sm"><h3>${esc(t('parent.past'))}</h3>${past.map((s) => sessionRow(s, true)).join('')}</div>` : ''}`;
    },

    fab: (user) => (selectedChild(user) ? [{ label: t('parent.requestSession'), run: () => requestSession(user, selectedChild(user)) }] : null),

    mount(el, user) {
      mountChildSwitcher(el);
      const child = selectedChild(user);
      if (!child) return;
      if (SafeStorage.get('cc-open-request', 'session')) {
        SafeStorage.remove('cc-open-request', 'session');
        requestSession(user, child);
      }
      el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
        scheduleView = b.dataset.view;
        SafeStorage.set('cc-parent-view', scheduleView);
        App.render();
      }));
      UI.mountCalendar(el, 'parent-cal', calWeek, (w) => { calWeek = w; App.render(); });
      el.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => {
        const s = Store.sessions.get(b.dataset.cancel);
        if (!s) return UI.goneToast();
        cancelSession(user, child, s);
      }));
    }
  };

  function cancelSession(user, child, s) {
    UI.modal({
      title: t('parent.cancelTitle'),
      body: `
        <p><strong>${esc(UI.programName(s.program))}</strong><br>${esc(Utils.formatLongDate(s.date))}, ${esc(Utils.formatRange(s.start, s.end))}</p>
        <form id="cancel-form" class="stack-sm" novalidate>
          <div class="field"><label class="label" for="c-reason">${esc(t('parent.cancelReason'))}</label>
            <textarea class="input" id="c-reason" name="reason" style="min-height:90px"></textarea></div>
        </form>
        <p class="muted small">${esc(t('parent.cancelNote'))}</p>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.back'))}</button>
               <button class="btn btn-danger" id="c-confirm">${esc(t('parent.sendCancel'))}</button>`,
      onMount(el, close) {
        el.querySelector('#c-confirm').addEventListener('click', () => {
          const form = el.querySelector('#cancel-form');
          const { reason } = UI.formValues(form);
          if (!reason) return UI.showErrors(form, { reason: 'form.required' });
          if (reason.length > 500) return UI.showErrors(form, { reason: 'form.tooLong' });
          // Check again: the dialog may have been open a while, or the admin changed the session meanwhile.
          const now = Store.sessions.get(s.id);
          if (!now || now.status !== 'confirmed') { close(); return UI.goneToast(); }
          if (Utils.hoursUntil(now.date, now.start) < CENTER.cancelCutoffHours) {
            close();
            UI.errorToast(t('parent.tooLate', { phone: CENTER.phone }), 8000);
            return App.render();
          }
          Store.sessions.update(s.id, { status: 'cancel_requested' });
          Store.requests.create({ type: 'cancel', sessionId: s.id, childId: child.id, parentId: user.id, reason });
          Store.notifications.sendToRole('admin', {
            en: `${user.name} asked to cancel ${child.firstName}'s session on ${s.date}.`,
            fil: `Humiling si ${user.name} na kanselahin ang sesyon ni ${child.firstName} sa ${s.date}.`
          });
          close();
          UI.savedToast(t('parent.cancelSent'));
          App.render();
        });
      }
    });
  }

  function requestSession(user, child) {
    if (!child || !(child.programs || []).length) { UI.errorToast(t('parent.noPrograms', { phone: CENTER.phone })); return; }
    let suggestions = [];
    let picked = 0;
    UI.modal({
      title: t('parent.requestSession'),
      body: `
        <form id="req-form" class="stack-sm" novalidate>
          <div class="form-grid">
            <div class="field"><label class="label" for="r-prog">${esc(t('common.program'))}</label>
              <select class="input" id="r-prog" name="program">${UI.programOptions(child.programs[0], child.programs)}</select></div>
            <div class="field"><label class="label" for="r-pref">${esc(t('parent.preferredTime'))}</label>
              <select class="input" id="r-pref" name="preference">
                <option value="any">${esc(t('parent.anyTime'))}</option>
                <option value="morning">${esc(t('parent.mornings'))}</option>
                <option value="afternoon">${esc(t('parent.afternoons'))}</option>
              </select></div>
          </div>
          <button type="button" class="btn btn-outline" id="find-slots">${UI.icon('spark', 18)} ${esc(t('parent.findSlots'))}</button>
          <div id="slot-area"></div>
        </form>`,
      footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button>
               <button class="btn" id="send-req" disabled>${esc(t('parent.sendRequest'))}</button>`,
      onMount(el, close) {
        const form = el.querySelector('#req-form');
        const area = el.querySelector('#slot-area');
        const sendBtn = el.querySelector('#send-req');

        const drawSlots = () => {
          area.innerHTML = suggestions.length ? `
            <div class="spread" style="margin-bottom:8px"><span class="muted small">${esc(t('parent.slotIntro'))}</span>${UI.aiBadge(t('parent.smartScheduling'))}</div>
            <div class="slots" role="group">
              ${suggestions.map((s, i) => `
                <button type="button" class="slot" data-slot="${i}" aria-pressed="${i === picked}">
                  <strong>${i === 0 ? '★ ' : ''}${esc(Utils.formatDate(s.date))} · ${esc(Utils.formatTime(s.start))}</strong>
                  <span class="small">${esc(therapistName(s.therapistId))}</span>
                  <span class="why">${esc(s.reason)}</span>
                </button>`).join('')}
            </div>` : `<p class="muted">${esc(t('parent.noSlots'))}</p>`;
          sendBtn.disabled = !suggestions.length;
          area.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => { picked = Number(b.dataset.slot); drawSlots(); }));
        };

        const findBtn = el.querySelector('#find-slots');
        findBtn.addEventListener('click', async () => {
          const { program, preference } = UI.formValues(form);
          area.innerHTML = `<p class="muted">${esc(t('ai.thinking'))}</p>`;
          sendBtn.disabled = true;
          findBtn.disabled = true; // one search at a time
          try {
            if (!Store.users.therapistsFor(program).length) {
              suggestions = [];
              area.innerHTML = `<p class="muted">${esc(t('form.noTherapist'))}</p>`;
              return;
            }
            const free = Scheduling.findFreeSlots({ childId: child.id, program, preference });
            suggestions = await AI.rankSlots({ slots: free, childId: child.id, program });
            if (!el.isConnected) return; // dialog was closed while waiting
            picked = 0;
            drawSlots();
            if (AI.usedFallback()) area.insertAdjacentHTML('afterbegin', `<p class="muted small">${esc(t('ai.fallback'))}</p>`);
          } catch (err) {
            console.error(err);
            area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          } finally {
            findBtn.disabled = false;
          }
        });

        sendBtn.addEventListener('click', () => {
          const slot = suggestions[picked];
          if (!slot) return;
          // Check again in case something changed while the dialog was open.
          if (Scheduling.conflicts(slot).length) { UI.errorToast(t('parent.slotTaken')); return; }
          if (Utils.hoursUntil(slot.date, slot.start) < CENTER.cancelCutoffHours) { UI.errorToast(t('parent.slotTooSoon')); return; }
          const s = Store.sessions.create({
            childId: slot.childId, therapistId: slot.therapistId, program: slot.program,
            date: slot.date, start: slot.start, end: slot.end, status: 'requested'
          });
          Store.requests.create({ type: 'new', sessionId: s.id, childId: child.id, parentId: user.id });
          Store.notifications.sendToRole('admin', {
            en: `${user.name} requested a ${UI.programName(slot.program)} session for ${child.firstName}.`,
            fil: `Humiling si ${user.name} ng sesyon sa ${UI.programName(slot.program)} para kay ${child.firstName}.`
          });
          close();
          UI.savedToast(t('parent.requestSent'));
          App.render();
        });
      }
    });
  }

  /* ================= AI ASSISTANT ================= */
  // Chat messages for this visit, kept per person so nobody sees another parent's chat.
  const chatByUser = {}; // { userId: [{ from: 'me' | 'bot', text }] }
  const historyOf = (user) => (chatByUser[user.id] = chatByUser[user.id] || []);
  const SUGGESTED = ['chat.q1', 'chat.q2', 'chat.q3', 'chat.q4'];

  const assistant = {
    render(user) {
      const kids = Store.children.ofParent(user.id);
      const names = kids.map((c) => c.firstName);
      return `
        <div class="ai-page">
          <section class="card ai-chat">
            <div class="ai-chat-head">
              <span class="ai-avatar">${UI.icon('spark', 22)}</span>
              <div><h1 class="ai-title">${esc(t('chat.title'))}</h1><div class="muted small">${esc(t('chat.subtitle'))}</div></div>
              ${UI.aiBadge()}
            </div>
            <div class="chat" id="chat" aria-live="polite">
              <div class="bubble bot">${esc(t('chat.greeting', { name: user.name.split(' ')[0], kids: names.join(' & ') }))}</div>
              ${historyOf(user).map((m) => `<div class="bubble ${m.from}">${esc(m.text)}</div>`).join('')}
            </div>
            <div class="ai-suggest">${SUGGESTED.map((k) => `<button type="button" class="ai-chip" data-ask="${esc(t(k, { name: names[0] || '' }))}">${esc(t(k, { name: names[0] || '' }))}</button>`).join('')}</div>
            <form class="chat-input" id="chat-form">
              <label for="chat-msg" class="sr-only">${esc(t('chat.placeholder'))}</label>
              <input class="input" id="chat-msg" name="msg" autocomplete="off" maxlength="500" placeholder="${esc(t('chat.placeholder'))}">
              <button class="btn" type="submit" aria-label="${esc(t('chat.send'))}">${UI.icon('send', 18)}</button>
            </form>
          </section>
          <aside class="ai-side">
            <div class="card stack-sm">
              <h3>${esc(t('chat.knows'))}</h3>
              ${kids.map((c) => {
                const next = Store.sessions.upcomingOfChild(c.id)[0];
                return `<div class="ai-kid"><span class="avatar">${esc(Utils.initials(Store.children.fullName(c)))}</span><div>
                  <strong>${esc(c.firstName)}</strong><div class="muted small">${next ? esc(`${t('parent.nextSession')}: ${Utils.formatDate(next.date)} · ${Utils.formatTime(next.start)}`) : esc(t('parent.noUpcoming'))}</div></div></div>`;
              }).join('')}
            </div>
            <div class="card stack-sm">
              <h3>${esc(t('chat.canHelp'))}</h3>
              <ul class="ai-list">${['chat.help1', 'chat.help2', 'chat.help3'].map((k) => `<li>${UI.icon('check', 16)} ${esc(t(k))}</li>`).join('')}</ul>
              <p class="muted small">${esc(t('chat.disclaimer'))}</p>
            </div>
          </aside>
        </div>`;
    },
    mount(el, user) {
      const box = el.querySelector('#chat');
      const form = el.querySelector('#chat-form');
      box.scrollTop = box.scrollHeight;

      let waiting = false;
      const ask = async (text) => {
        if (!text || waiting) return; // one question at a time
        waiting = true;
        text = text.slice(0, 500);
        const chatHistory = historyOf(user);
        chatHistory.push({ from: 'me', text });
        box.insertAdjacentHTML('beforeend', `<div class="bubble me">${esc(text)}</div><div class="bubble bot typing" id="typing">${esc(t('ai.typing'))}</div>`);
        box.scrollTop = box.scrollHeight;
        form.msg.value = '';
        let reply;
        try {
          reply = await AI.chat(text, user);
          if (AI.usedFallback()) reply += '\n\n' + t('ai.fallback');
        } catch (e) { console.error(e); reply = t('ai.error'); }
        if (!reply) reply = t('ai.error');
        waiting = false;
        chatHistory.push({ from: 'bot', text: reply });
        const typing = box.querySelector('#typing');
        if (typing) typing.remove();
        box.insertAdjacentHTML('beforeend', `<div class="bubble bot">${esc(reply)}</div>`);
        box.scrollTop = box.scrollHeight;
      };

      form.addEventListener('submit', (e) => { e.preventDefault(); ask(form.msg.value.trim()); });
      el.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.ask)));
    }
  };

  /* ================= FEEDBACK ================= */
  const TOPICS = ['service', 'therapist', 'schedule', 'facility', 'app'];
  let rating = 0;

  const feedback = {
    render(user) {
      const mine = Store.feedback.all().filter((f) => f.parentId === user.id);
      return `
        <div class="page-head"><div><h1>${esc(t('feedback.title'))}</h1><p class="muted">${esc(t('feedback.intro'))}</p></div></div>
        <div class="fb-page">
          <form class="card stack" id="fb-form" novalidate>
            <div class="field">
              <span class="label" id="rate-label">${esc(t('feedback.rate'))}</span>
              <div class="stars" role="radiogroup" aria-labelledby="rate-label">
                ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn" data-star="${n}" role="radio" aria-checked="${n === rating}" aria-label="${esc(t('feedback.stars', { n }))}">
                  <svg width="40" height="40" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="${n <= rating ? 'currentColor' : 'none'}" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>
                </button>`).join('')}
              </div>
              <div class="error-text" id="rate-error" role="alert"></div>
            </div>
            <fieldset class="field fb-topics"><legend class="label">${esc(t('feedback.topic'))}</legend>
              <div class="lp-chips">${TOPICS.map((k, i) => `<label class="lp-chip"><input type="radio" name="topic" value="${k}" ${i === 0 ? 'checked' : ''}><span>${esc(t('topic.' + k))}</span></label>`).join('')}</div></fieldset>
            <div class="field"><label class="label" for="fb-msg">${esc(t('feedback.message'))}</label>
              <textarea class="input" id="fb-msg" name="message" maxlength="1000" style="min-height:180px" placeholder="${esc(t('feedback.placeholder'))}"></textarea></div>
            <div class="spread">
              <label class="check"><input type="checkbox" name="anonymous"> ${esc(t('feedback.anonymous'))}</label>
              <button class="btn" type="submit">${UI.icon('send', 18)} ${esc(t('feedback.submit'))}</button>
            </div>
          </form>
          <aside class="card fb-history">
            <h3 style="margin-bottom:6px">${esc(t('feedback.yours'))}</h3>
            ${mine.length ? mine.map((f) => `<div class="list-item" style="display:block"><div class="spread"><strong class="fb-stars">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</strong><span class="badge badge-grey">${esc(t('topic.' + f.topic))}</span></div>
              <p style="margin-top:6px">${esc(f.message)}</p><div class="muted small">${esc(Utils.timeAgo(f.createdAt))}</div></div>`).join('')
              : `<p class="empty">${esc(t('feedback.none'))}</p>`}
          </aside>
        </div>`;
    },
    mount(el, user) {
      const form = el.querySelector('#fb-form');
      const stars = el.querySelectorAll('[data-star]');
      stars.forEach((b) => b.addEventListener('click', () => {
        rating = Number(b.dataset.star);
        form.querySelector('#rate-error').textContent = '';
        // Update the stars in place so the message the parent typed isn't lost.
        stars.forEach((s) => {
          const n = Number(s.dataset.star);
          s.setAttribute('aria-checked', String(n === rating));
          s.querySelector('svg').setAttribute('fill', n <= rating ? 'currentColor' : 'none');
        });
      }));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = UI.formValues(form);
        const errors = {};
        if (!v.message) errors.message = 'form.required';
        else if (v.message.length > 1000) errors.message = 'form.tooLong';
        UI.showErrors(form, errors);
        // The stars aren't a normal field, so their message goes right under them.
        const starsMsg = form.querySelector('#rate-error');
        starsMsg.textContent = rating ? '' : t('feedback.errRating');
        if (!rating) { form.querySelector('[data-star]').focus(); return; }
        if (Object.keys(errors).length) return;
        Store.feedback.create({ parentId: v.anonymous ? null : user.id, rating, topic: v.topic, message: v.message, anonymous: !!v.anonymous });
        Store.notifications.sendToRole('admin', { en: 'New parent feedback was submitted.', fil: 'May bagong puna mula sa magulang.' });
        rating = 0;
        UI.savedToast(t('feedback.thanks'));
        App.render();
      });
    }
  };

  return { home, schedule, assistant, feedback };
})();
