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
    send: 'M4 12l16-8-6 16-3-7z'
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
  function toast(message, ms = 3200) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.getElementById('toast-root').appendChild(el);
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
    if (onMount) onMount(backdrop.querySelector('.modal'), close);
    return close;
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
    form.querySelectorAll('.invalid').forEach((e) => e.classList.remove('invalid'));
    Object.entries(errors).forEach(([name, key]) => {
      const input = form.querySelector(`[name="${name}"]`);
      if (!input) return;
      input.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');
      const msg = document.createElement('div');
      msg.className = 'error-text';
      msg.dataset.for = name;
      msg.textContent = t(key);
      input.closest('.field').appendChild(msg);
    });
    const firstBad = form.querySelector('.invalid');
    if (firstBad) firstBad.focus();
    return Object.keys(errors).length === 0;
  }

  function programOptions(selected, list = PROGRAMS.map((p) => p.code)) {
    return list.map((c) => `<option value="${c}" ${c === selected ? 'selected' : ''}>${esc(programName(c))}</option>`).join('');
  }

  return { icon, programName, programBadge, statusBadge, aiBadge, toast, modal, confirmDialog, formValues, showErrors, programOptions };
})();
