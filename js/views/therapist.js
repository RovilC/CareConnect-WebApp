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
    const now = Utils.now();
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
    SafeStorage.set('cc-note-session', sessionId, 'session');
    App.go('therapist', 'notes');
  }

  /** Summary card that shows a short list of what it counts on hover (or tap/focus on phones). */
  function kpiCard(label, value, rows, emptyText) {
    return `<div class="card kpi-peek" tabindex="0">
      <div class="label">${esc(label)}</div><div class="kpi-value">${value}</div>
      <div class="peek" role="tooltip">${rows.length ? rows.join('') : `<span class="muted small">${esc(emptyText)}</span>`}</div>
    </div>`;
  }
  const peekRow = (left, main, program) =>
    `<div class="peek-row"><span class="peek-time">${esc(left)}</span><span class="peek-main">${esc(main)}</span>${program ? `<span class="badge prog-${program}">${esc(program)}</span>` : ''}</div>`;

  /* ================= TODAY ================= */
  const home = {
    render(user) {
      const today = Utils.today();
      const mine = Store.sessions.ofTherapist(user.id);
      const todays = mine.filter((s) => s.date === today && !['cancelled', 'declined'].includes(s.status));
      const weekStart = Utils.startOfWeek(today);
      const weekCount = mine.filter((s) => s.date >= weekStart && s.date <= Utils.addDays(weekStart, 6) && !['cancelled', 'declined'].includes(s.status)).length;
      const due = needingNotes(user);
      const now = Utils.now();
      const weekDays = [0, 1, 2, 3, 4, 5].map((i) => Utils.addDays(weekStart, i))
        .map((d) => [d, mine.filter((s) => s.date === d && !['cancelled', 'declined'].includes(s.status)).length])
        .filter(([, n]) => n > 0);

      const rowStatus = (s) => {
        if (Store.notes.forSession(s.id)) return `<span class="badge badge-grey">${esc(t('therapist.notesDone'))}</span>`;
        if (Utils.toDateTime(s.date, s.start) <= now) return `<button class="btn btn-sm" data-notes="${s.id}">${esc(t('therapist.writeNotes'))}</button>`;
        return UI.statusBadge(s.status);
      };

      return `
        <div class="page-head"><div><h1>${esc(t('therapist.hello', { name: user.name }))}</h1>
          <p class="muted">${esc(Utils.formatLongDate(today))}</p></div></div>
        <div class="grid-sm">
          ${kpiCard(t('therapist.todayCount'), todays.length, todays.map((s) => peekRow(Utils.formatTime(s.start), childName(s.childId), s.program)), t('therapist.noToday'))}
          ${kpiCard(t('therapist.weekCount'), weekCount, weekDays.map(([d, n]) => peekRow(Utils.formatDate(d, { weekday: 'short', day: 'numeric' }), t('therapist.nSessions', { n }), '')), t('therapist.noWeek'))}
          ${kpiCard(t('therapist.notesDue'), due.length, due.slice(0, 5).map((s) => peekRow(Utils.formatDate(s.date, { month: 'short', day: 'numeric' }), childName(s.childId), s.program)), t('therapist.allNotesDone'))}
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
    mount(el) {
      el.querySelectorAll('[data-notes]').forEach((b) => b.addEventListener('click', () => openNotes(b.dataset.notes)));
    }
  };

  /* ================= SESSION NOTES ================= */
  const notes = {
    render(user) {
      const now = Utils.now();
      const recent = Store.sessions.ofTherapist(user.id)
        .filter((s) => ['completed', 'confirmed'].includes(s.status) && Utils.toDateTime(s.date, s.start) <= now && s.date >= Utils.addDays(Utils.today(), -21))
        .reverse();
      if (!recent.length) return `<div class="page-head"><h1>${esc(t('therapist.notesTitle'))}</h1></div><div class="card empty">${esc(t('therapist.noRecent'))}</div>`;

      const wanted = SafeStorage.get('cc-note-session', 'session');
      const current = recent.find((s) => s.id === wanted) || needingNotes(user)[0] || recent[0];
      const note = Store.notes.forSession(current.id);
      const status = note ? note.summaryStatus : 'none';

      const child = Store.children.get(current.childId);
      return `
        <div class="notes-page">
          <aside class="card notes-list">
            <h2 class="notes-list-title">${esc(t('therapist.notesTitle'))}</h2>
            <p class="muted small">${esc(t('therapist.pickSession'))}</p>
            <div class="notes-items" role="list">
              ${recent.map((s) => {
                const done = !!Store.notes.forSession(s.id);
                return `<button type="button" role="listitem" class="notes-item ${s.id === current.id ? 'active' : ''}" data-pick="${s.id}" ${s.id === current.id ? 'aria-current="true"' : ''}>
                  <span class="notes-dot ${done ? 'done' : ''}">${done ? UI.icon('check', 14) : ''}</span>
                  <span><strong>${esc(childName(s.childId))}</strong><span class="muted small" style="display:block">${esc(Utils.formatDate(s.date))} · ${esc(Utils.formatTime(s.start))} · ${esc(s.program)}</span></span>
                </button>`;
              }).join('')}
            </div>
          </aside>

          <section class="card notes-editor" data-session-id="${current.id}">
            <div class="spread">
              <div><h1 class="notes-child">${esc(Store.children.fullName(child))}</h1>
                <div class="muted">${esc(Utils.formatLongDate(current.date))} · ${esc(Utils.formatRange(current.start, current.end))}</div></div>
              ${UI.programBadge(current.program)}
            </div>
            <form id="note-form" class="notes-form" novalidate>
              <div class="field notes-field"><label class="label" for="n-text">${esc(t('therapist.yourNotes'))}</label>
                <textarea class="input" id="n-text" name="text" placeholder="${esc(t('therapist.notesPlaceholder'))}">${esc(note ? note.text : '')}</textarea></div>
              <div class="btn-row">
                <button class="btn btn-outline" type="submit">${esc(t('therapist.saveNotes'))}</button>
                <button class="btn" type="button" id="gen-summary">${UI.icon('spark', 18)} ${esc(t('therapist.genSummary'))}</button>
              </div>
            </form>
          </section>

          <section class="card notes-summary" id="summary-area">
            ${status === 'draft' ? summaryEditor(note.summary) : ''}
            ${note && note.summaryOutdated && status === 'approved' ? `<p class="app-banner" role="status" style="border-radius:10px;margin-bottom:10px">${esc(t('therapist.summaryOutdated'))}</p>` : ''}
            ${status === 'approved' ? `
              <div class="card card-success stack-sm">
                <div class="spread"><strong>${esc(t('therapist.sentToParent'))}</strong>${UI.statusBadge('approved')}</div>
                <p>${esc(note.summary)}</p>
                <div><button class="btn btn-outline btn-sm" id="edit-approved">${esc(t('common.edit'))}</button></div>
              </div>` : ''}
            ${status === 'none' ? `<div class="notes-empty">${UI.icon('spark', 28)}<h3>${esc(t('therapist.summaryEmptyTitle'))}</h3><p class="muted">${esc(t('therapist.summaryEmpty'))}</p></div>` : ''}
          </section>
        </div>`;
    },

    mount(el, user) {
      const editor = el.querySelector('.notes-editor');
      if (!editor) return;
      const sessionId = editor.dataset.sessionId;
      const session = Store.sessions.get(sessionId);
      if (!session) return UI.goneToast();
      const form = el.querySelector('#note-form');
      const area = el.querySelector('#summary-area');
      const savedText = form.text.value;
      const unsaved = () => form.text.value.trim() !== savedText.trim();

      // Picking another session would throw away notes that weren't saved: ask first.
      el.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', async () => {
        if (b.dataset.pick === sessionId) return;
        if (unsaved()) {
          const ok = await UI.confirmDialog({ title: t('error.unsavedTitle'), message: t('error.unsavedBody'), confirmLabel: t('error.discard'), danger: true });
          if (!ok) return;
        }
        SafeStorage.set('cc-note-session', b.dataset.pick, 'session');
        App.render();
      }));
      // Closing the tab or reloading with unsaved notes: the browser asks "Leave site?".
      window.onbeforeunload = () => (form.isConnected && unsaved() ? true : undefined);

      const saveNote = (extra = {}) => {
        const existing = Store.notes.forSession(sessionId);
        // Notes changed after the parent summary was sent: remind the therapist to update it.
        if (existing && existing.summaryStatus === 'approved' && form.text.value.trim() !== (existing.text || '') && !('summaryStatus' in extra)) {
          extra = { ...extra, summaryOutdated: true };
        }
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
        if (!Store.lastSaveOk()) return UI.savedToast('');
        if (session.status === 'confirmed' && Utils.toDateTime(session.date, session.end) <= Utils.now()) Store.sessions.update(session.id, { status: 'completed' });
        UI.savedToast(t('therapist.notesSaved'));
        SafeStorage.set('cc-note-session', sessionId, 'session');
        App.render();
      });

      el.querySelector('#gen-summary').addEventListener('click', async (e) => {
        const text = form.text.value.trim();
        if (!UI.showErrors(form, text ? {} : { text: 'therapist.errNotesFirst' })) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        area.innerHTML = `<div class="ai-box"><span class="muted">${esc(t('ai.thinking'))}</span></div>`;
        try {
          const child = Store.children.get(session.childId);
          if (!child) return UI.goneToast();
          const summary = await AI.summarize({ noteText: text, child, therapist: user, program: session.program });
          if (!summary || !String(summary).trim()) throw new Error('empty summary');
          const existing = Store.notes.forSession(sessionId);
          Store.notes.save({
            id: existing ? existing.id : undefined,
            sessionId, childId: session.childId, therapistId: user.id,
            text, summary: String(summary).trim(), summaryStatus: 'draft', summaryOutdated: false
          });
          // If the therapist moved to another session while the AI was working,
          // keep them where they are and just tell them the draft is ready.
          const shown = document.querySelector('.notes-editor');
          if (!shown || shown.dataset.sessionId !== sessionId) {
            UI.toast(t('therapist.draftReady', { name: child.firstName }));
            return;
          }
          if (AI.usedFallback()) UI.toast(t('ai.fallback'), 5000);
          App.render();
        } catch (err) {
          console.error(err);
          if (area.isConnected) area.innerHTML = `<p class="error-text">${esc(t('ai.error'))}</p>`;
        } finally {
          btn.disabled = false;
        }
      });

      const approveBtn = el.querySelector('#approve-summary');
      if (approveBtn) approveBtn.addEventListener('click', () => {
        const box = el.querySelector('#summary-text');
        const summary = box.value.trim();
        const msg = el.querySelector('#summary-error');
        if (!summary) { msg.textContent = t('therapist.errSummaryEmpty'); box.focus(); return; }
        const child = Store.children.get(session.childId);
        if (!child) return UI.goneToast();
        const at = new Date().toISOString();
        saveNote({ summary, summaryStatus: 'approved', approvedSummary: summary, approvedAt: at, summaryOutdated: false });
        Store.notifications.send(child.parentId, {
          en: `A new progress summary for ${child.firstName} is ready.`,
          fil: `May bagong buod ng progreso para kay ${child.firstName}.`
        });
        UI.savedToast(t('therapist.summarySent'));
        App.render();
      });

      const editApproved = el.querySelector('#edit-approved');
      if (editApproved) editApproved.addEventListener('click', () => {
        // Parents keep seeing the approved text until the new version is approved.
        const n = Store.notes.forSession(sessionId);
        saveNote({ summaryStatus: 'draft', approvedSummary: (n && (n.approvedSummary || n.summary)) || '' });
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
        <div class="error-text" id="summary-error" role="alert"></div>
        <div><button class="btn" id="approve-summary">${esc(t('therapist.approveSend'))}</button></div>
      </div>`;
  }

  /* ================= MY CHILDREN ================= */
  let childrenView = SafeStorage.get('cc-therapist-view') || 'cards';
  let childWeek = null;
  const children = {
    render(user) {
      const kids = Store.children.ofTherapist(user.id);
      const toggle = `<div class="view-toggle" role="group" aria-label="${esc(t('view.label'))}">
          <button type="button" data-view="cards" aria-pressed="${childrenView === 'cards'}">${UI.icon('users', 16)} ${esc(t('view.cards'))}</button>
          <button type="button" data-view="calendar" aria-pressed="${childrenView === 'calendar'}">${UI.icon('calendar', 16)} ${esc(t('view.calendar'))}</button>
        </div>`;
      const head = `<div class="page-head"><h1>${esc(t('nav.myChildren'))}</h1>${toggle}</div>`;
      if (!kids.length) return `${head}<div class="card empty">${esc(t('therapist.noChildren'))}</div>`;

      if (childrenView === 'calendar') {
        if (!childWeek) childWeek = Utils.startOfWeek(Utils.today());
        const items = Store.sessions.ofTherapist(user.id).filter((s) => !['cancelled', 'declined'].includes(s.status)).map((s) => ({
          date: s.date,
          html: `<div class="cal-chip prog-${s.program} ${['requested', 'cancel_requested'].includes(s.status) ? 'is-pending' : ''}">
            <strong>${esc(Utils.formatTime(s.start))}</strong>${esc(childName(s.childId))}<br><span class="small">${esc(UI.programName(s.program))}</span></div>`
        }));
        return `${head}${UI.calendar({ id: 'th-cal', weekStart: childWeek, items })}`;
      }

      return `${head}
        <div class="grid">${kids.map((c) => {
          const next = Store.sessions.upcomingOfChild(c.id).find((s) => s.therapistId === user.id);
          const parent = Store.users.get(c.parentId) || {};
          const programs = [...new Set(Store.sessions.ofTherapist(user.id).filter((s) => s.childId === c.id).map((s) => s.program))];
          return `<div class="card stack-sm">
            <div><h3>${esc(Store.children.fullName(c))}</h3><div class="muted small">${esc(t('common.age', { n: Utils.ageFromBirthday(c.birthday) }))} · ${esc(c.diagnosis || '')}</div></div>
            <div class="row">${programs.map(UI.programBadge).join('')}</div>
            <div class="small"><strong>${esc(t('therapist.next'))}:</strong> ${next ? esc(`${Utils.formatDate(next.date)} · ${Utils.formatTime(next.start)}`) : '—'}</div>
            <div class="small muted">${esc(t('therapist.parent'))}: ${esc(parent.name || '')} · ${esc(parent.phone || '')}</div>
          </div>`;
        }).join('')}</div>`;
    },
    mount(el) {
      el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
        childrenView = b.dataset.view;
        SafeStorage.set('cc-therapist-view', childrenView);
        App.render();
      }));
      UI.mountCalendar(el, 'th-cal', childWeek, (w) => { childWeek = w; App.render(); });
    }
  };

  return { home, notes, children };
})();
