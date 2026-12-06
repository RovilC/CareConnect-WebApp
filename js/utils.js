/* =========================================================
   utils.js: small helper functions used everywhere.
   ========================================================= */

const Utils = {
  /** Escape text before putting it inside HTML, so user input can't inject tags. */
  esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /** Short random id, e.g. "s_k3j9x2". */
  uid(prefix = 'id') {
    return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  },

  /* ---------- Dates ----------
     Dates are stored as "YYYY-MM-DD" strings and times as "HH:MM" (24-hour).
     This keeps them simple to compare, sort and save. */

  toISODate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  parseDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  },
  today() { return Utils.toISODate(new Date()); },
  addDays(iso, n) {
    const d = Utils.parseDate(iso);
    d.setDate(d.getDate() + n);
    return Utils.toISODate(d);
  },
  /** Monday of the week that contains the given date. */
  startOfWeek(iso) {
    const d = Utils.parseDate(iso);
    const diff = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - diff);
    return Utils.toISODate(d);
  },
  /** Date + time as a real Date object. */
  toDateTime(iso, time) {
    const d = Utils.parseDate(iso);
    const [h, m] = time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return d;
  },
  hoursUntil(iso, time) {
    return (Utils.toDateTime(iso, time) - new Date()) / 36e5;
  },
  locale() { return I18n.lang === 'fil' ? 'fil-PH' : 'en-US'; },
  formatDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
    return Utils.parseDate(iso).toLocaleDateString(Utils.locale(), opts);
  },
  formatLongDate(iso) {
    return Utils.formatDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  },
  weekdayShort(iso) { return Utils.formatDate(iso, { weekday: 'short' }); },
  dayNumber(iso) { return Utils.parseDate(iso).getDate(); },
  /** "14:00" -> "2:00 PM" */
  formatTime(time) {
    const [h, m] = time.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  },
  formatRange(start, end) { return `${Utils.formatTime(start)} – ${Utils.formatTime(end)}`; },
  timeToMinutes(time) { const [h, m] = time.split(':').map(Number); return h * 60 + m; },
  minutesToTime(min) { return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`; },
  timeAgo(isoDateTime) {
    const mins = Math.round((Date.now() - new Date(isoDateTime).getTime()) / 60000);
    if (mins < 1) return I18n.t('time.justNow');
    if (mins < 60) return I18n.t('time.minsAgo', { n: mins });
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return I18n.t('time.hoursAgo', { n: hrs });
    return I18n.t('time.daysAgo', { n: Math.round(hrs / 24) });
  },
  ageFromBirthday(iso) {
    if (!iso) return '';
    const b = Utils.parseDate(iso);
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
    return age;
  },

  initials(name) {
    return String(name || '?').replace(/^(Ms\.|Mr\.|Dr\.|Coach)\s+/i, '')
      .split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  },

  isValidEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); },
  isValidPhone(v) { return /^(09|\+639)\d{9}$/.test(String(v).replace(/[\s-]/g, '')); },

  /** Download a calendar file (.ics) so parents can add a session to Google/Apple/Outlook calendar. */
  downloadICS({ title, description, date, start, end, location }) {
    const fmt = (iso, time) => iso.replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareConnect//EN', 'BEGIN:VEVENT',
      'UID:' + Utils.uid('ev') + '@careconnect',
      'DTSTART:' + fmt(date, start), 'DTEND:' + fmt(date, end),
      'SUMMARY:' + title, 'DESCRIPTION:' + (description || ''), 'LOCATION:' + (location || ''),
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'careconnect-session.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};
