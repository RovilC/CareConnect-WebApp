/* =========================================================
   ui.js: reusable pieces of the interface
   (icons, badges, pop-up dialogs, toasts).
   ========================================================= */

const UI = (() => {
  const t = (...a) => I18n.t(...a);
  const esc = Utils.esc;

  // Simple line icons (24x24). Kept inline so they work offline.
  const ICON_PATHS = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    calendar: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
    chat: 'M4 5h16v11H8l-4 4z',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
    users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 3a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.7',
    note: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
    inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5',
    bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    megaphone: 'M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1zM17 8a5 5 0 0 1 0 8',
    logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
    close: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    send: 'M4 12l16-8-6 16-3-7z',
    menu: 'M4 6h16M4 12h16M4 18h16',
    mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
    pin: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    phoneApp: 'M7 2h10v20H7zM11 18h2',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    check: 'M5 12l5 5 9-10',
    facebook: 'M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8z',
    edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2'
  };
  function icon(name, size = 20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name] || ''}"/></svg>`;
  }

  function programName(code) { return (PROGRAMS.find((p) => p.code === code) || {}).name || code; }
  function programBadge(code) { return `<span class="badge prog-${esc(code)}">${esc(programName(code))}</span>`; }

  const STATUS_CLASS = {
    confirmed: 'badge-green', completed: 'badge-grey', requested: 'badge-blue',
    cancel_requested: 'badge-orange', cancelled: 'badge-grey', declined: 'badge-grey',
    pending: 'badge-orange', approved: 'badge-green'
  };
  function statusBadge(status) { return `<span class="badge ${STATUS_CLASS[status] || 'badge-grey'}">${esc(t('status.' + status))}</span>`; }
  const aiBadge = (label) => `<span class="badge badge-ai">${icon('spark', 12)} ${esc(label || 'AI')}</span>`;

  // ---------- Toast ----------
  function toast(message, ms = 3200, kind = '') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast-' + kind : '');
    el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }
  // ---------- Modal ----------
  let lastFocus = null;
  /**
   * Opens a dialog. `body` is HTML. `onMount(modalEl)` lets the caller wire up events.
   * Returns a close() function.
   */
  function modal({ title, body, footer = '', onMount, onClose }) {
    lastFocus = document.activeElement;
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" data-close>
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title">${esc(title)}</h2>
            <button class="icon-btn" data-close aria-label="${esc(t('common.close'))}">${icon('close')}</button>
          </div>
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
        </div>
      </div>`;
    const backdrop = root.firstElementChild;
    const close = () => {
      root.innerHTML = '';
      document.removeEventListener('keydown', onKey);
      if (lastFocus) lastFocus.focus();
      if (onClose) onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close]') && e.target.closest('[data-close]') !== backdrop) close();
    });
    const first = backdrop.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-foot button');
    if (first) first.focus();
    passwordToggles(backdrop);
    if (onMount) onMount(backdrop.querySelector('.modal'), close);
    return close;
  }

  /** Adds an eye button to every password box inside root, to show or hide what was typed. */
  function passwordToggles(root) {
    root.querySelectorAll('input[type="password"]').forEach((input) => {
      if (input.parentElement.classList.contains('pw-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'pw-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pw-toggle';
      const paint = (shown) => {
        btn.innerHTML = icon(shown ? 'eyeOff' : 'eye', 20);
        btn.setAttribute('aria-label', t(shown ? 'auth.hidePassword' : 'auth.showPassword'));
        btn.title = btn.getAttribute('aria-label');
        btn.setAttribute('aria-pressed', String(shown));
      };
      paint(false);
      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        paint(show);
        input.focus();
      });
      wrap.appendChild(btn);
    });
  }

  /** Yes/No dialog. Resolves true if the user confirms. */
  function confirmDialog({ title, message, confirmLabel, danger }) {
    return new Promise((resolve) => {
      let answered = false;
      modal({
        onClose: () => { if (!answered) resolve(false); },
        title,
        body: `<p>${esc(message)}</p>`,
        footer: `<button class="btn btn-outline" data-close>${esc(t('common.cancel'))}</button>
                 <button class="btn ${danger ? 'btn-danger' : ''}" id="confirm-yes">${esc(confirmLabel || t('common.confirm'))}</button>`,
        onMount(el, close) {
          el.querySelector('#confirm-yes').addEventListener('click', () => { answered = true; close(); resolve(true); });
        }
      });
    });
  }

  // ---------- Form helpers ----------
  /** Reads all named fields of a form into an object. */
  function formValues(form) {
    const data = {};
    new FormData(form).forEach((v, k) => { data[k] = typeof v === 'string' ? v.trim() : v; });
    form.querySelectorAll('input[type=checkbox]').forEach((c) => { if (c.name) data[c.name] = c.checked; });
    return data;
  }
  /** Shows error messages under fields. errors = { fieldName: 'i18n.key' } */
  function showErrors(form, errors) {
    form.querySelectorAll('.error-text[data-for]').forEach((e) => e.remove());
    form.querySelectorAll('.invalid').forEach((e) => { e.classList.remove('invalid'); e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
    Object.entries(errors).forEach(([name, key]) => {
      const input = form.querySelector(`[name="${name}"]`);
      const msg = document.createElement('div');
      msg.className = 'error-text';
      msg.dataset.for = name;
      msg.textContent = t(key);
      if (!input) {
        // No field with that name: show the message at the top of the form so it isn't lost.
        msg.setAttribute('role', 'alert');
        form.prepend(msg);
        return;
      }
      input.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');
      const id = `err-${name}-${Math.random().toString(36).slice(2, 6)}`;
      msg.id = id;
      input.setAttribute('aria-describedby', id);
      (input.closest('.field') || input.parentElement).appendChild(msg);
    });
    const firstBad = form.querySelector('.invalid:not([type=hidden])');
    if (firstBad) firstBad.focus();
    else if (form.querySelector('.invalid[type=hidden]')) {
      // e.g. "pick at least one program": focus the first checkbox near the message
      const near = form.querySelector('.invalid[type=hidden]').closest('.field');
      const box = near && near.querySelector('input:not([type=hidden])');
      if (box) box.focus();
    }
    return Object.keys(errors).length === 0;
  }

  // ---------- Week calendar with a month header (used by every portal) ----------
  /**
   * opts = {
   *   id: 'admin-cal',           unique id (used by mountCalendar)
   *   weekStart: '2026-12-07',   Monday of the week to show
   *   items: [{ date, html }],   what to show in each day (already sorted by time)
   *   toolbar: '',               extra HTML on the right (filters...)
   * }
   */
  function calendar({ id, weekStart, items, toolbar = '' }) {
    const days = [0, 1, 2, 3, 4, 5].map((i) => Utils.addDays(weekStart, i));
    const today = Utils.today();
    const month = (d, withYear) => Utils.formatDate(d, withYear ? { month: 'long', year: 'numeric' } : { month: 'long' });
    const first = days[0];
    const last = days[5];
    const sameMonth = first.slice(0, 7) === last.slice(0, 7);
    const sameYear = first.slice(0, 4) === last.slice(0, 4);
    const title = sameMonth ? month(first, true) : `${month(first, !sameYear)} – ${month(last, true)}`;
    const range = `${Utils.formatDate(first, { month: 'short', day: 'numeric' })} – ${Utils.formatDate(last, { month: 'short', day: 'numeric' })}`;
    const isThisWeek = Utils.startOfWeek(today) === weekStart;
    return `
      <section class="card cal" id="${id}">
        <div class="cal-head">
          <div><h2 class="cal-title">${esc(title)}</h2><div class="muted small">${esc(range)}</div></div>
          <div class="cal-tools">
            ${toolbar}
            <div class="cal-nav">
              <button type="button" class="icon-btn" data-cal="-7" aria-label="${esc(t('admin.prevWeek'))}">‹</button>
              <button type="button" class="btn btn-outline btn-sm" data-cal="0" ${isThisWeek ? 'disabled' : ''}>${esc(t('admin.thisWeek'))}</button>
              <button type="button" class="icon-btn" data-cal="7" aria-label="${esc(t('admin.nextWeek'))}">›</button>
            </div>
          </div>
        </div>
        <div class="week-wrap"><div class="week">
          ${days.map((d) => {
            const list = items.filter((x) => x.date === d);
            return `<div class="week-col ${d === today ? 'is-today' : ''}">
              <div class="day-head"><span class="day-name">${esc(Utils.formatDate(d, { weekday: 'short' }))}</span><span class="day-num">${Utils.dayNumber(d)}</span></div>
              ${list.map((x) => x.html).join('') || '<span class="muted small day-empty">—</span>'}
            </div>`;
          }).join('')}
        </div></div>
      </section>`;
  }
  /** onChange(newWeekStart) is called when the user moves to another week. */
  function mountCalendar(root, id, weekStart, onChange) {
    const el = root.querySelector('#' + id);
    if (!el) return;
    el.querySelectorAll('[data-cal]').forEach((b) => b.addEventListener('click', () => {
      const step = +b.dataset.cal;
      onChange(step ? Utils.addDays(weekStart, step) : Utils.startOfWeek(Utils.today()));
    }));
  }

  /** Colored tag for an announcement category. */
  const annTag = (cat) => `<span class="badge ann-${esc(cat || 'general')}">${esc(t('ann.cat.' + (cat || 'general')))}</span>`;

  // ---------- Floating "+" button ----------
  /** actions = [{ label, icon?, run() }]. One action: the button runs it.
      Several actions: the button opens a small menu (speed dial). */
  function fab(actions) {
    const single = actions.length === 1;
    const label = single ? actions[0].label : t('common.create');
    return `
      <div class="fab-wrap" id="fab-wrap">
        ${single ? '' : `<div class="fab-menu" id="fab-menu" hidden>
          ${actions.map((a, i) => `<button type="button" class="fab-item" data-fab="${i}"><span>${esc(a.label)}</span><span class="fab-mini">${icon(a.icon || 'plus', 18)}</span></button>`).join('')}
        </div>`}
        <button type="button" class="fab" id="fab" aria-label="${esc(label)}" ${single ? '' : 'aria-expanded="false" aria-controls="fab-menu"'}>
          ${icon('plus', 28)}<span class="fab-tip">${esc(label)}</span>
        </button>
      </div>`;
  }
  /* The + button slides away while scrolling down (so it never covers a link
     like "See all") and comes back when scrolling up or after a short stop.
     One listener for the whole app, because the button is redrawn on every page. */
  let fabScrollReady = false;
  function watchFabScroll() {
    if (fabScrollReady) return;
    fabScrollReady = true;
    let lastY = window.scrollY;
    let timer = null;
    const show = (on) => {
      const wrap = document.getElementById('fab-wrap');
      if (wrap && !wrap.classList.contains('open')) wrap.classList.toggle('fab-hidden', !on);
    };
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y > lastY + 4) show(false);
      else if (y < lastY - 4) show(true);
      lastY = y;
      clearTimeout(timer);
      timer = setTimeout(() => show(true), 900);
    }, { passive: true });
  }

  function mountFab(root, actions) {
    const btn = root.querySelector('#fab');
    if (!btn) return;
    watchFabScroll();
    if (actions.length === 1) { btn.addEventListener('click', () => actions[0].run()); return; }
    const menu = root.querySelector('#fab-menu');
    const wrap = root.querySelector('#fab-wrap');
    const setOpen = (open) => {
      menu.hidden = !open;
      wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => setOpen(menu.hidden));
    menu.querySelectorAll('[data-fab]').forEach((b) => b.addEventListener('click', () => { setOpen(false); actions[+b.dataset.fab].run(); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }

  function programOptions(selected, list = PROGRAMS.map((p) => p.code)) {
    return list.map((c) => `<option value="${c}" ${c === selected ? 'selected' : ''}>${esc(programName(c))}</option>`).join('');
  }

  return { icon, annTag, calendar, mountCalendar, fab, mountFab, programName, programBadge, statusBadge, aiBadge, toast, modal, confirmDialog, passwordToggles, formValues, showErrors, programOptions };
})();

/* ---------- Error-message helpers (kept outside the block above on purpose,
   so this file merges cleanly with other changes to UI's list). ---------- */
Object.assign(UI, {
  /** Red message that stays a bit longer. */
  errorToast(message, ms = 6000) { UI.toast(message, ms, 'error'); },

  /** Shows the success message only if the change was really saved in the browser.
      Returns true when saved. */
  savedToast(message) {
    if (Store.lastSaveOk()) { UI.toast(message); return true; }
    UI.errorToast(I18n.t('error.notSaved'), 8000);
    return false;
  },

  /** For buttons on items that were removed or changed in another tab meanwhile. */
  goneToast() {
    UI.errorToast(I18n.t('error.gone'));
    App.render();
  },

  /** Is a pop-up dialog open right now? */
  modalOpen() {
    const r = document.getElementById('modal-root');
    return !!(r && r.innerHTML.trim());
  }
});
