// Small helpers: dates, times, formatting, validation.
const Utils = {
  esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  uid(prefix = 'id') {
    return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  },

  TIME_ZONE: 'Asia/Manila',

  now() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: Utils.TIME_ZONE, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
      }).formatToParts(new Date()).reduce((o, p) => { o[p.type] = p.value; return o; }, {});
      return new Date(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    } catch (e) {
      return new Date();
    }
  },

  isISODate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Utils.parseDate(v)); },
  isTime(v) { return /^\d{2}:\d{2}$/.test(String(v || '')); },

  toISODate(d) {
    if (!(d instanceof Date) || isNaN(d)) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  parseDate(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!match) return new Date(NaN);
    return new Date(+match[1], +match[2] - 1, +match[3]);
  },
  today() { return Utils.toISODate(Utils.now()); },
  addDays(iso, n) {
    const d = Utils.parseDate(iso);
    d.setDate(d.getDate() + n);
    return Utils.toISODate(d);
  },
  startOfWeek(iso) {
    const d = Utils.parseDate(iso);
    const diff = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - diff);
    return Utils.toISODate(d);
  },
  toDateTime(iso, time) {
    const d = Utils.parseDate(iso);
    const [h, m] = String(time || '').split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return d;
  },
  hoursUntil(iso, time) {
    return (Utils.toDateTime(iso, time) - Utils.now()) / 36e5;
  },
  locale() { return I18n.lang === 'fil' ? 'fil-PH' : 'en-US'; },
  formatDate(iso, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
    const d = Utils.parseDate(iso);
    return isNaN(d) ? '' : d.toLocaleDateString(Utils.locale(), opts);
  },
  formatLongDate(iso) {
    return Utils.formatDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  },
  weekdayShort(iso) { return Utils.formatDate(iso, { weekday: 'short' }); },
  dayNumber(iso) { const d = Utils.parseDate(iso); return isNaN(d) ? '' : d.getDate(); },
  formatTime(time) {
    if (!Utils.isTime(time)) return '';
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
    if (isNaN(mins)) return '';
    if (mins < 1) return I18n.t('time.justNow');
    if (mins < 60) return I18n.t('time.minsAgo', { n: mins });
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return I18n.t('time.hoursAgo', { n: hrs });
    return I18n.t('time.daysAgo', { n: Math.round(hrs / 24) });
  },
  ageFromBirthday(iso) {
    const b = Utils.parseDate(iso);
    if (isNaN(b)) return '';
    const now = Utils.now();
    if (b > now) return '';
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

  downloadICS({ title, description, date, start, end, location }) {
    if (!Utils.isISODate(date) || !Utils.isTime(start) || !Utils.isTime(end)) return false;
    const utc = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const fmt = (iso, time) => {
      const [y, m, d] = iso.split('-').map(Number);
      const [h, min] = time.split(':').map(Number);
      return utc(new Date(Date.UTC(y, m - 1, d, h - 8, min)));
    };
    const text = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
    const stamp = utc(new Date());
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareConnect//EN', 'BEGIN:VEVENT',
      'UID:' + Utils.uid('ev') + '@careconnect', 'DTSTAMP:' + stamp,
      'DTSTART:' + fmt(date, start), 'DTEND:' + fmt(date, end),
      'SUMMARY:' + text(title), 'DESCRIPTION:' + text(description), 'LOCATION:' + text(location),
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'careconnect-session.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }
};
