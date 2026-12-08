/* =========================================================
   views/therapist.js: Therapist portal
   Today · Session notes (+ AI parent summary) · My children
   ========================================================= */

const TherapistViews = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;
  const childName = (id) => Store.children.fullName(Store.children.get(id));

  /** My sessions that already happened (or are happening) and have no notes yet. */
  function needingNotes(user) {
    const now = new Date();
    return Store.sessions.ofTherapist(user.id)
      .filter((s) => (s.status === 'completed' || s.status === 'confirmed') && Utils.toDateTime(s.date, s.start) <= now)
      .filter((s) => s.date >= Utils.addDays(Utils.today(), -14))
      .filter((s) => !Store.notes.forSession(s.id))
      .reverse();
  }

  function sessionLabel(s) {
    return `${childName(s.childId)} · ${Utils.formatDate(s.date)} · ${Utils.formatTime(s.start)} · ${UI.programName(s.program)}`;
  }

  function openNotes(sessionId) {
    sessionStorage.setItem('cc-note-session', sessionId);
    App.go('therapist', 'notes');
  }

  /** The floating "+" on Today and My children: opens notes for the next session that needs them. */
  function addNoteAction(user) {
    return {
      label: t('therapist.addNote'),
      run: () => {
        const next = needingNotes(user)[0];
        if (next) openNotes(next.id);
        else App.go('therapist', 'notes');
      }
    };
  }

  /* ================= TODAY ================= */
  const home = {
    render(user) {
      const today = Utils.today();
      const mine = Store.sessions.ofTherapist(user.id);
      const todays = mine.filter((s) => s.date === today && !['cancelled', 'declined'].includes(s.status));
      const weekStart = Utils.startOfWeek(today);
      const weekCount = mine.filter((s) => s.date >= weekStart && s.date <= Utils.addDays(weekStart, 6) && !['cancelled', 'declined'].includes(s.status)).length;
      const due = needingNotes(user);
      const now = new Date();

      const rowStatus = (s) => {
        if (Store.notes.forSession(s.id)) return `<span class="badge badge-grey">${esc(t('therapist.notesDone'))}</span>`;
        if (Utils.toDateTime(s.date, s.start) <= now) return `<button class="btn btn-sm" data-notes="${s.id}">${esc(t('therapist.writeNotes'))}</button>`;
        return UI.statusBadge(s.status);
      };

      return `
        <div class="page-head"><div><h1>${esc(t('therapist.hello', { name: user.name }))}</h1>
          <p class="muted">${esc(Utils.formatLongDate(today))}</p></div></div>
        <div class="grid-sm">
          <div class="card"><div class="label">${esc(t('therapist.todayCount'))}</div><div class="kpi-value">${todays.length}</div></div>
          <div class="card"><div class="label">${esc(t('therapist.weekCount'))}</div><div class="kpi-value">${weekCount}</div></div>
          <div class="card"><div class="label">${esc(t('therapist.notesDue'))}</div><div class="kpi-value">${due.length}</div></div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:6px">${esc(t('therapist.todaySessions'))}</h3>
          ${todays.length ? todays.map((s) => `
            <div class="list-item">
              <div class="row"><strong style="width:80px">${esc(Utils.formatTime(s.start))}</strong>
                <div><strong>${esc(childName(s.childId))}</strong><div class="muted small">${esc(UI.programName(s.program))} · ${esc(Utils.formatRange(s.start, s.end))}</div></div></div>
              ${rowStatus(s)}
            </div>`).join('') : `<p class="empty">${esc(t('therapist.noToday'))}</p>`}
        </div>
        ${due.length ? `<div class="card">
          <h3 style="margin-bottom:6px">${esc(t('therapist.needsNotes'))}</h3>
          ${due.slice(0, 6).map((s) => `<div class="list-item"><span>${esc(sessionLabel(s))}</span>
            <button class="btn btn-outline btn-sm" data-notes="${s.id}">${esc(t('therapist.writeNotes'))}</button></div>`).join('')}
        </div>` : ''}`;
    },
    fab: (user) => [addNoteAction(user)],
    mount(el) {
      el.querySelectorAll('[data-notes]').forEach((b) => b.addEventListener('click', () => openNotes(b.dataset.notes)));
    }
  };

  /* ================= SESSION NOTES ================= */
  const notes = {
    render(user) {
      const now = new Date();
      const recent = Store.sessions.ofTherapist(user.id)
        .filter((s) => ['completed', 'confirmed'].includes(s.status) && Utils.toDateTime(s.date, s.start) <= now && s.date >= Utils.addDays(Utils.today(), -21))
        .reverse();
      if (!recent.length) return `<div class="page-head"><h1>${esc(t('therapist.notesTitle'))}</h1></div><div class="card empty">${esc(t('therapist.noRecent'))}</div>`;

      const wanted = sessionStorage.getItem('cc-note-session');
      const current = recent.find((s) => s.id === wanted) || needingNotes(user)[0] || recent[0];
      const note = Store.notes.forSession(current.id);
      const status = note ? note.summaryStatus : 'none';

      return `
        <div class="page-head"><h1>${esc(t('therapist.notesTitle'))}</h1></div>
        <div class="card stack" style="max-width:860px">
          <div class="field"><label class="label" for="n-session">${esc(t('therapist.session'))}</label>
            <select class="input" id="n-session">
              ${recent.map((s) => `<option value="${s.id}" ${s.id === current.id ? 'selected' : ''}>${Store.notes.forSession(s.id) ? '✓ ' : ''}${esc(sessionLabel(s))}</option>`).join('')}
            </select></div>

          <form id="note-form" class="stack-sm" novalidate>
            <div class="field"><label class="label" for="n-text">${esc(t('therapist.yourNotes'))}</label>
              <textarea class="input" id="n-text" name="text" style="min-height:140px" placeholder="${esc(t('therapist.notesPlaceholder'))}">${esc(note ? note.text : '')}</textarea></div>
            <div class="btn-row">
              <button class="btn btn-outline" type="submit">${esc(t('therapist.saveNotes'))}</button>
              <button class="btn" type="button" id="gen-summary">${UI.icon('spark', 18)} ${esc(t('therapist.genSummary'))}</button>
            </div>
          </form>

          <div id="summary-area">
            ${status === 'draft' ? summaryEditor(note.summary) : ''}
            ${status === 'approved' ? `
              <div class="card card-success stack-sm">
                <div class="spread"><strong>${esc(t('therapist.sentToParent'))}</strong>${UI.statusBadge('approved')}</div>
                <p>${esc(note.summary)}</p>
                <div><button class="btn btn-outline btn-sm" id="edit-approved">${esc(t('common.edit'))}</button></div>
              </div>` : ''}
          </div>
        </div>`;
    },

    mount(el, user) {
      const select = el.querySelector('#n-session');
      if (!select) return;
      const sessionId = select.value;
      const session = Store.sessions.get(sessionId);
      const form = el.querySelector('#note-form');
      const area = el.querySelector('#summary-area');

      select.addEventListener('change', () => { sessionStorage.setItem('cc-note-session', select.value); App.render(); });

      const saveNote = (extra = {}) => {
        const existing = Store.notes.forSession(sessionId);
        return Store.notes.save({
          id: existing ? existing.id : undefined,
          sessionId, childId: session.childId, therapistId: user.id,
          text: form.text.value.trim(), ...extra
        });
      };

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!UI.showErrors(form, form.text.value.trim() ? {} : { text: 'form.required' })) return;
        saveNote();
        if (session.status === 'confirmed' && Utils.toDateTime(session.date, session.end) <= new Date()) Store.sessions.update(session.id, { status: 'completed' });
        UI.toast(t('therapist.notesSaved'));
        sessionStorage.setItem('cc-note-session', sessionId);
        App.render();
      });

      el.querySelector('#gen-summary').addEventListener('click', async (e) => {
        const text = form.text.value.trim();
        if (!UI.showErrors(form, text ? {} : { text: 'therapist.errNotesFirst' })) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        area.innerHTML = `<div class="ai-box"><span class="muted">${esc(t('ai.thinking'))}</span></div>`;
        try {
          const summary = await AI.summarize({
            noteText: text,
            child: Store.children.get(session.childId),
            therapist: user,
            program: session.program
          });
          saveNote({ summary, summaryStatus: 'draft' });
          sessionStorage.setItem('cc-note-session', sessionId);
          App.render();
        } catch (err) {
          console.error(err);
          area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
          btn.disabled = false;
        }
      });

      const approveBtn = el.querySelector('#approve-summary');
      if (approveBtn) approveBtn.addEventListener('click', () => {
        const summary = el.querySelector('#summary-text').value.trim();
        if (!summary) return;
        saveNote({ summary, summaryStatus: 'approved', createdAt: new Date().toISOString() });
        const child = Store.children.get(session.childId);
        Store.notifications.send(child.parentId, {
          en: `A new progress summary for ${child.firstName} is ready.`,
          fil: `May bagong buod ng progreso para kay ${child.firstName}.`
        });
        UI.toast(t('therapist.summarySent'));
        App.render();
      });

      const editApproved = el.querySelector('#edit-approved');
      if (editApproved) editApproved.addEventListener('click', () => {
        saveNote({ summaryStatus: 'draft' });
        App.render();
      });
    }
  };

  function summaryEditor(text) {
    return `
      <div class="ai-box">
        <div class="spread"><span class="label" style="color:var(--ai)">${esc(t('therapist.summaryDraft'))}</span>${UI.aiBadge()}</div>
        <p class="muted small">${esc(t('therapist.summaryHint'))}</p>
        <label for="summary-text" class="sr-only">${esc(t('therapist.summaryDraft'))}</label>
        <textarea class="input" id="summary-text" style="min-height:130px">${esc(text)}</textarea>
        <div><button class="btn" id="approve-summary">${esc(t('therapist.approveSend'))}</button></div>
      </div>`;
  }

  /* ================= MY CHILDREN ================= */
  const children = {
    render(user) {
      const kids = Store.children.ofTherapist(user.id);
      return `
        <div class="page-head"><h1>${esc(t('nav.myChildren'))}</h1></div>
        ${kids.length ? `<div class="grid">${kids.map((c) => {
          const next = Store.sessions.upcomingOfChild(c.id).find((s) => s.therapistId === user.id);
          const parent = Store.users.get(c.parentId) || {};
          const programs = [...new Set(Store.sessions.ofTherapist(user.id).filter((s) => s.childId === c.id).map((s) => s.program))];
          return `<div class="card stack-sm">
            <div><h3>${esc(Store.children.fullName(c))}</h3><div class="muted small">${esc(t('common.age', { n: Utils.ageFromBirthday(c.birthday) }))} · ${esc(c.diagnosis || '')}</div></div>
            <div class="row">${programs.map(UI.programBadge).join('')}</div>
            <div class="small"><strong>${esc(t('therapist.next'))}:</strong> ${next ? esc(`${Utils.formatDate(next.date)} · ${Utils.formatTime(next.start)}`) : '—'}</div>
            <div class="small muted">${esc(t('therapist.parent'))}: ${esc(parent.name || '')} · ${esc(parent.phone || '')}</div>
          </div>`;
        }).join('')}</div>` : `<div class="card empty">${esc(t('therapist.noChildren'))}</div>`}`;
    },
    fab: (user) => [addNoteAction(user)]
  };

  return { home, notes, children };
})();
