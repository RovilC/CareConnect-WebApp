/* =========================================================
   scheduling.js: finds free time slots and checks conflicts.
   ---------------------------------------------------------
   This part is normal code, NOT AI, on purpose: checking
   "is this therapist free?" must always be correct.
   The AI (ai.js) only RANKS the free slots found here and
   explains its choice. That keeps it reliable and uses fewer
   free-tier AI requests.
   ========================================================= */

const Scheduling = {
  overlaps(aStart, aEnd, bStart, bEnd) {
    return Utils.timeToMinutes(aStart) < Utils.timeToMinutes(bEnd) && Utils.timeToMinutes(bStart) < Utils.timeToMinutes(aEnd);
  },

  /**
   * Returns a list of problems with a proposed session, or [] if it's fine.
   * @param {{childId, therapistId, date, start, end}} s
   * @param {string} [ignoreId] session id to skip (when editing)
   */
  conflicts(s, ignoreId) {
    const problems = [];
    const weekday = (Utils.parseDate(s.date).getDay() + 6) % 7;
    if (!CENTER.openDays.includes(weekday)) problems.push('closedDay');
    if (Utils.timeToMinutes(s.start) < Utils.timeToMinutes(CENTER.openTime) || Utils.timeToMinutes(s.end) > Utils.timeToMinutes(CENTER.closeTime)) problems.push('outsideHours');
    if (Utils.timeToMinutes(s.end) <= Utils.timeToMinutes(s.start)) problems.push('badTime');

    Store.sessions.blocking().forEach((o) => {
      if (o.id === ignoreId || o.date !== s.date) return;
      if (!Scheduling.overlaps(s.start, s.end, o.start, o.end)) return;
      if (o.childId === s.childId) problems.push('childBusy');
      // Playgroup is a group class, so one therapist can have several children at the same time.
      if (o.therapistId === s.therapistId && !(o.program === 'PG' && s.program === 'PG' && o.start === s.start)) problems.push('therapistBusy');
    });
    return [...new Set(problems)];
  },

  /**
   * Find conflict-free slots for a child and program.
   * @returns {Array<{date, start, end, therapistId}>}
   */
  findFreeSlots({ childId, program, preference = 'any', days = 14, minHoursAhead = CENTER.cancelCutoffHours }) {
    const prog = PROGRAMS.find((p) => p.code === program);
    const duration = prog ? prog.duration : 60;
    const therapists = Store.users.therapistsFor(program);
    const open = Utils.timeToMinutes(CENTER.openTime);
    const close = Utils.timeToMinutes(CENTER.closeTime);
    const results = [];
    const start = Utils.today();

    for (let i = 0; i <= days; i++) {
      const date = Utils.addDays(start, i);
      for (let m = open; m + duration <= close; m += 60) {
        // Skip a lunch break from 12:00 to 13:00.
        if (m < 13 * 60 && m + duration > 12 * 60) continue;
        if (preference === 'morning' && m >= 12 * 60) continue;
        if (preference === 'afternoon' && m < 12 * 60) continue;
        const startTime = Utils.minutesToTime(m);
        if (Utils.hoursUntil(date, startTime) < minHoursAhead) continue;
        therapists.forEach((t) => {
          const candidate = { childId, therapistId: t.id, program, date, start: startTime, end: Utils.minutesToTime(m + duration) };
          if (Scheduling.conflicts(candidate).length === 0) results.push(candidate);
        });
      }
    }
    return results;
  },

  /** How many sessions a therapist has in the week of `date` (used to balance workload). */
  therapistLoad(therapistId, date) {
    const monday = Utils.startOfWeek(date);
    const sunday = Utils.addDays(monday, 6);
    return Store.sessions.blocking().filter((s) => s.therapistId === therapistId && s.date >= monday && s.date <= sunday).length;
  }
};
