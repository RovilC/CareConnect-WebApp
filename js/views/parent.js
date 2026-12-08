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
    const saved = sessionStorage.getItem('cc-child');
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
      sessionStorage.setItem('cc-child', b.dataset.child);
      App.render();
    }));
  }

  function greeting() {
    const h = new Date().getHours();
    return t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening');
  }

  /* ================= HOME ================= */
  const home = {
    render(user) {
      const child = selectedChild(user);
      if (!child) return `<div class="card empty">${esc(t('parent.noChildren'))}</div>`;
      const next = Store.sessions.upcomingOfChild(child.id)[0];
      const summary = Store.notes.latestApprovedForChild(child.id);
      const in7Days = Utils.addDays(Utils.today(), 7);
      const thisWeek = Store.sessions.upcomingOfChild(child.id).filter((s) => s.date <= in7Days && s.status !== 'cancel_requested').length;
      const news = Store.announcements.all().slice(0, 4);

      return `
        ${childSwitcher(user)}
        <div class="page-head">
          <div><h1>${esc(greeting())}, ${esc(user.name.split(' ')[0])}</h1>
          <p class="muted">${esc(Store.children.fullName(child))} · ${esc(t('common.age', { n: Utils.ageFromBirthday(child.birthday) }))}</p></div>
          <div class="row">${child.programs.map(UI.programBadge).join('')}</div>
        </div>

        <div class="grid">
          <div class="card card-dark stack-sm">
            <div class="label">${esc(t('parent.nextSession'))}</div>
            ${next ? `
              <div style="font-size:26px;font-weight:800">${esc(Utils.formatDate(next.date))} · ${esc(Utils.formatTime(next.start))}</div>
              <div>${esc(UI.programName(next.program))}<br>${esc(t('parent.with', { name: therapistName(next.therapistId) }))}</div>
              <div class="btn-row">
                <button class="btn" style="background:#fff;color:var(--green-900);border-color:#fff" id="add-cal">${UI.icon('download', 18)} ${esc(t('parent.addCalendar'))}</button>
                <a class="btn" style="background:var(--green-500);border-color:var(--green-500)" href="#/parent/schedule">${esc(t('parent.manageSessions'))}</a>
              </div>` : `<p>${esc(t('parent.noUpcoming'))}</p><div><a class="btn" style="background:var(--green-500);border-color:var(--green-500)" href="#/parent/schedule">${esc(t('parent.requestSession'))}</a></div>`}
          </div>

          <div class="card stack-sm">
            <div class="spread"><h3>${esc(t('parent.progress'))}</h3>${UI.aiBadge(t('parent.approvedByTherapist'))}</div>
            ${summary ? `<p style="line-height:1.65">${esc(summary.summary)}</p>
              <p class="muted small">${esc(t('parent.summaryFrom', { name: therapistName(summary.therapistId) }))}</p>`
              : `<p class="muted">${esc(t('parent.noSummary'))}</p>`}
          </div>
        </div>

        <div class="grid">
          <div class="card">
            <div class="label">${esc(t('parent.sessionsThisWeek'))}</div>
            <div class="kpi-value">${thisWeek}</div>
          </div>
          <div class="card">
            <h3 style="margin-bottom:6px">${esc(t('parent.updates'))}</h3>
            ${news.length ? news.map((a) => `<div class="list-item"><div><strong>${esc(I18n.pick(a.title))}</strong>
              <div class="muted small">${esc(Utils.formatDate(a.date))}</div></div></div>`).join('') : `<p class="muted">${esc(t('parent.noUpdates'))}</p>`}
          </div>
        </div>`;
    },
    fab: (user) => (selectedChild(user) ? [{ label: t('parent.requestSession'), run: () => { sessionStorage.setItem('cc-open-request', '1'); App.go('parent', 'schedule'); } }] : null),
    mount(el, user) {
      mountChildSwitcher(el);
      const btn = el.querySelector('#add-cal');
      if (btn) btn.addEventListener('click', () => {
        const child = selectedChild(user);
        const s = Store.sessions.upcomingOfChild(child.id)[0];
        Utils.downloadICS({
          title: `${UI.programName(s.program)} (${child.firstName})`,
          description: t('parent.with', { name: therapistName(s.therapistId) }),
          date: s.date, start: s.start, end: s.end, location: CENTER.name
        });
      });
    }
  };

  /* ================= SCHEDULE ================= */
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

      return `
        ${childSwitcher(user)}
        <div class="page-head">
          <h1>${esc(t('parent.scheduleOf', { name: child.firstName }))}</h1>
        </div>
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
      if (sessionStorage.getItem('cc-open-request')) {
        sessionStorage.removeItem('cc-open-request');
        requestSession(user, child);
      }
      el.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => cancelSession(user, child, Store.sessions.get(b.dataset.cancel))));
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
          Store.sessions.update(s.id, { status: 'cancel_requested' });
          Store.requests.create({ type: 'cancel', sessionId: s.id, childId: child.id, parentId: user.id, reason });
          Store.notifications.sendToRole('admin', {
            en: `${user.name} asked to cancel ${child.firstName}'s session on ${s.date}.`,
            fil: `Humiling si ${user.name} na kanselahin ang sesyon ni ${child.firstName} sa ${s.date}.`
          });
          close();
          UI.toast(t('parent.cancelSent'));
          App.render();
        });
      }
    });
  }

  function requestSession(user, child) {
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

        el.querySelector('#find-slots').addEventListener('click', async () => {
          const { program, preference } = UI.formValues(form);
          area.innerHTML = `<p class="muted">${esc(t('ai.thinking'))}</p>`;
          sendBtn.disabled = true;
          try {
            const free = Scheduling.findFreeSlots({ childId: child.id, program, preference });
            suggestions = await AI.rankSlots({ slots: free, childId: child.id, program });
            picked = 0;
            drawSlots();
          } catch (err) {
            console.error(err);
            area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          }
        });

        sendBtn.addEventListener('click', () => {
          const slot = suggestions[picked];
          // Check again in case something changed while the dialog was open.
          if (Scheduling.conflicts(slot).length) { UI.toast(t('parent.slotTaken')); return; }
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
          UI.toast(t('parent.requestSent'));
          App.render();
        });
      }
    });
  }

  /* ================= AI ASSISTANT ================= */
  let chatHistory = []; // [{ from: 'me' | 'bot', text }]
  const SUGGESTED = ['chat.q1', 'chat.q2', 'chat.q3', 'chat.q4'];

  const assistant = {
    render(user) {
      const kids = Store.children.ofParent(user.id).map((c) => c.firstName);
      return `
        <div class="page-head"><div class="row"><h1>${esc(t('chat.title'))}</h1>${UI.aiBadge()}</div></div>
        <div class="card stack-sm" style="max-width:820px">
          <div class="chat" id="chat" aria-live="polite">
            <div class="bubble bot">${esc(t('chat.greeting', { name: user.name.split(' ')[0], kids: kids.join(' & ') }))}</div>
            ${chatHistory.map((m) => `<div class="bubble ${m.from}">${esc(m.text)}</div>`).join('')}
          </div>
          <div class="btn-row">${SUGGESTED.map((k) => `<button type="button" class="btn btn-outline btn-sm" data-ask="${esc(t(k, { name: kids[0] || '' }))}">${esc(t(k, { name: kids[0] || '' }))}</button>`).join('')}</div>
          <form class="chat-input" id="chat-form">
            <label for="chat-msg" class="sr-only">${esc(t('chat.placeholder'))}</label>
            <input class="input" id="chat-msg" name="msg" autocomplete="off" placeholder="${esc(t('chat.placeholder'))}">
            <button class="btn" type="submit" aria-label="${esc(t('chat.send'))}">${UI.icon('send', 18)}</button>
          </form>
          <p class="muted small">${esc(t('chat.disclaimer'))}</p>
        </div>`;
    },
    mount(el, user) {
      const box = el.querySelector('#chat');
      const form = el.querySelector('#chat-form');
      box.scrollTop = box.scrollHeight;

      const ask = async (text) => {
        if (!text) return;
        chatHistory.push({ from: 'me', text });
        box.insertAdjacentHTML('beforeend', `<div class="bubble me">${esc(text)}</div><div class="bubble bot typing" id="typing">${esc(t('ai.typing'))}</div>`);
        box.scrollTop = box.scrollHeight;
        form.msg.value = '';
        let reply;
        try { reply = await AI.chat(text, user); } catch (e) { console.error(e); reply = t('ai.error'); }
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
        <div class="page-head"><h1>${esc(t('feedback.title'))}</h1></div>
        <form class="card stack" id="fb-form" style="max-width:720px" novalidate>
          <div class="field">
            <span class="label" id="rate-label">${esc(t('feedback.rate'))}</span>
            <div class="stars" role="radiogroup" aria-labelledby="rate-label">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn" data-star="${n}" role="radio" aria-checked="${n === rating}" aria-label="${esc(t('feedback.stars', { n }))}">
                <svg width="32" height="32" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="${n <= rating ? 'currentColor' : 'none'}" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>
              </button>`).join('')}
            </div>
          </div>
          <div class="field"><label class="label" for="fb-topic">${esc(t('feedback.topic'))}</label>
            <select class="input" id="fb-topic" name="topic">${TOPICS.map((k) => `<option value="${k}">${esc(t('topic.' + k))}</option>`).join('')}</select></div>
          <div class="field"><label class="label" for="fb-msg">${esc(t('feedback.message'))}</label>
            <textarea class="input" id="fb-msg" name="message" placeholder="${esc(t('feedback.placeholder'))}"></textarea></div>
          <label class="check"><input type="checkbox" name="anonymous"> ${esc(t('feedback.anonymous'))}</label>
          <div><button class="btn" type="submit">${esc(t('feedback.submit'))}</button></div>
        </form>
        ${mine.length ? `<div class="card" style="max-width:720px"><h3 style="margin-bottom:6px">${esc(t('feedback.yours'))}</h3>
          ${mine.map((f) => `<div class="list-item"><div><strong>${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</strong> · ${esc(t('topic.' + f.topic))}
            <div>${esc(f.message)}</div><div class="muted small">${esc(Utils.timeAgo(f.createdAt))}</div></div></div>`).join('')}</div>` : ''}`;
    },
    mount(el, user) {
      const form = el.querySelector('#fb-form');
      const stars = el.querySelectorAll('[data-star]');
      stars.forEach((b) => b.addEventListener('click', () => {
        rating = Number(b.dataset.star);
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
        if (!rating) { UI.toast(t('feedback.errRating')); return; }
        if (!UI.showErrors(form, v.message ? {} : { message: 'form.required' })) return;
        Store.feedback.create({ parentId: v.anonymous ? null : user.id, rating, topic: v.topic, message: v.message, anonymous: !!v.anonymous });
        Store.notifications.sendToRole('admin', { en: 'New parent feedback was submitted.', fil: 'May bagong puna mula sa magulang.' });
        rating = 0;
        UI.toast(t('feedback.thanks'));
        App.render();
      });
    }
  };

  return { home, schedule, assistant, feedback };
})();
