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
  /** The lunch break. No sessions are booked from 12:00 to 13:00. */
  LUNCH: ['12:00', '13:00'],

  conflicts(s, ignoreId) {
    const problems = [];
    if (!s || !Utils.isISODate(s.date) || !Utils.isTime(s.start) || !Utils.isTime(s.end)) return ['badTime'];
    const weekday = (Utils.parseDate(s.date).getDay() + 6) % 7;
    if (!CENTER.openDays.includes(weekday)) problems.push('closedDay');
    if (Utils.timeToMinutes(s.start) < Utils.timeToMinutes(CENTER.openTime) || Utils.timeToMinutes(s.end) > Utils.timeToMinutes(CENTER.closeTime)) problems.push('outsideHours');
    if (Utils.timeToMinutes(s.end) <= Utils.timeToMinutes(s.start)) problems.push('badTime');
    if (Utils.toDateTime(s.date, s.start) < Utils.now()) problems.push('pastDate');
    if (Scheduling.overlaps(s.start, s.end, Scheduling.LUNCH[0], Scheduling.LUNCH[1])) problems.push('lunchBreak');

    const therapist = Store.users.get(s.therapistId);
    if (!therapist || therapist.role !== 'therapist') problems.push('noTherapist');
    else {
      if (therapist.status === 'inactive') problems.push('therapistInactive');
      if (s.program && !(therapist.programs || []).includes(s.program)) problems.push('notQualified');
    }
    const child = Store.children.get(s.childId);
    if (!child) problems.push('noChild');
    else if (s.program && !(child.programs || []).includes(s.program)) problems.push('notEnrolled');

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
        // Skip the lunch break.
        if (Scheduling.overlaps(Utils.minutesToTime(m), Utils.minutesToTime(m + duration), Scheduling.LUNCH[0], Scheduling.LUNCH[1])) continue;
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
