/* =========================================================
   data.js: SAMPLE DATA for the demo.
   ---------------------------------------------------------
   There is no database yet. The first time the app opens,
   this data is copied into the browser's localStorage by
   store.js. Session dates are created relative to today, so
   the demo always has upcoming sessions.

   When the team picks a database, this file becomes the
   "seed" you import once, and store.js talks to the database.
   ========================================================= */

const CENTER = {
  name: 'St. Jude Therapy Center',
  // Contact details below are DUMMY placeholders. Replace with the real ones.
  address: '123 Sample Street, Barangay Sample, Sample City',
  phone: '0917 000 0000',
  landline: '(02) 8000 0000',
  email: 'hello@stjudetherapy.example',
  facebook: 'https://facebook.com/stjudetherapy.example',
  founded: 2023,
  openTime: '08:00',
  closeTime: '17:00',
  openDays: [0, 1, 2, 3, 4, 5], // Monday (0) to Saturday (5)
  cancelCutoffHours: 24
};

/** Announcement categories. Colors are in css/styles.css (.ann-<code>). */
const ANN_CATEGORIES = ['holiday', 'event', 'schedule', 'reminder', 'general'];

/** The four programs offered by the center. `code` is used everywhere else. */
const PROGRAMS = [
  {
    code: 'LCD',
    name: 'Language and Communication Development',
    duration: 60,
    desc: {
      en: 'Helps children understand and use words, sentences and gestures, and practice clear speech and conversation.',
      fil: 'Tumutulong sa mga bata na maunawaan at gamitin ang mga salita, pangungusap at kilos, at magsanay ng malinaw na pagsasalita at pakikipag-usap.'
    }
  },
  {
    code: 'ABA',
    name: 'Applied Behavior Analysis',
    duration: 120,
    desc: {
      en: 'Builds everyday skills like communication, following instructions and routines through small, rewarded steps.',
      fil: 'Bumubuo ng pang-araw-araw na kakayahan gaya ng pakikipag-usap, pagsunod sa utos at routine sa pamamagitan ng maliliit na hakbang na may gantimpala.'
    }
  },
  {
    code: 'SR',
    name: 'School Readiness',
    duration: 120,
    desc: {
      en: 'Prepares children for the classroom: sitting for tasks, early academics, taking turns and working in a group.',
      fil: 'Inihahanda ang mga bata sa silid-aralan: pag-upo sa gawain, maagang aralin, salitan at pakikipagtulungan sa grupo.'
    }
  },
  {
    code: 'PG',
    name: 'Playgroup Class',
    duration: 120,
    desc: {
      en: 'A small group class where children practice social skills, play, sharing and following simple routines.',
      fil: 'Maliit na klase kung saan nagsasanay ang mga bata ng pakikisalamuha, paglalaro, pagbabahagi at pagsunod sa simpleng routine.'
    }
  }
];

/** Copies readable names onto records that only hold ids, so the Firebase console
    shows "Liam Santos" instead of just "c_liam". Updates names that changed and
    returns how many records it changed. Two collections are skipped on purpose:
    sessions (every parent can read all of them to find free slots) and feedback
    (good reviews are public testimonials, so they keep first names only). */
function addNames(data) {
  const users = new Map((data.users || []).map((u) => [u.id, u]));
  const kids = new Map((data.children || []).map((c) => [c.id, c]));
  let changed = 0;
  const set = (item, field, value) => {
    if (!value || item[field] === value) return;
    item[field] = value;
    changed++;
  };
  const parentName = (id) => (users.get(id) || {}).name || '';
  const childName = (id) => { const c = kids.get(id); return c ? `${c.firstName} ${c.lastName}`.trim() : ''; };
  (data.children || []).forEach((c) => set(c, 'parentName', parentName(c.parentId)));
  ['notes', 'requests'].forEach((name) => (data[name] || []).forEach((item) => {
    const kid = kids.get(item.childId);
    set(item, 'childName', childName(item.childId));
    set(item, 'parentName', parentName(item.parentId || (kid && kid.parentId)));
  }));
  return changed;
}

/** Builds the full sample database. Called once by store.js. */
function buildSeedData() {
  const today = Utils.today();
  const thisMonday = Utils.startOfWeek(today);
  const now = new Date().toISOString();

  const users = [
    { id: 'u_admin', role: 'admin', name: 'Center Admin', email: 'admin@stjude.test', password: 'admin123', phone: '0917 555 0100', address: '', birthday: '1990-04-12' },

    { id: 't_maria', role: 'therapist', name: 'Ms. Maria Danica', email: 'maria@stjude.test', password: 'therapist123', phone: '0917 555 0201', programs: ['ABA'] },
    { id: 't_aris', role: 'therapist', name: 'Dr. Aris Thorne', email: 'aris@stjude.test', password: 'therapist123', phone: '0917 555 0202', programs: ['LCD'] },
    { id: 't_john', role: 'therapist', name: 'Coach John Doe', email: 'john@stjude.test', password: 'therapist123', phone: '0917 555 0203', programs: ['SR'] },
    { id: 't_joy', role: 'therapist', name: 'Ms. Joy Ramos', email: 'joy@stjude.test', password: 'therapist123', phone: '0917 555 0204', programs: ['PG'] },

    { id: 'p_ana', role: 'parent', name: 'Ana Santos', email: 'ana@example.com', password: 'parent123', phone: '0917 555 0142', address: 'Quezon City', birthday: '1991-08-21' },
    { id: 'p_joy', role: 'parent', name: 'Joy Reyes', email: 'joy.reyes@example.com', password: 'parent123', phone: '0918 555 0199', address: 'Marikina City', birthday: '1989-02-03' },
    { id: 'p_paolo', role: 'parent', name: 'Paolo Cruz', email: 'paolo@example.com', password: 'parent123', phone: '0920 555 0111', address: 'Pasig City', birthday: '1993-11-30' },
    { id: 'p_rina', role: 'parent', name: 'Rina Garcia', email: 'rina@example.com', password: 'parent123', phone: '0915 555 0177', address: 'Quezon City', birthday: '1988-06-14' },
    { id: 'p_mark', role: 'parent', name: 'Mark Tan', email: 'mark@example.com', password: 'parent123', phone: '0916 555 0123', address: 'Manila', birthday: '1990-01-09' }
  ];

  const yearsAgo = (n, m = 3) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); d.setMonth(m); return Utils.toISODate(d); };

  const children = [
    { id: 'c_liam', parentId: 'p_ana', firstName: 'Liam', lastName: 'Santos', birthday: yearsAgo(6, 1), diagnosis: 'Autism Spectrum Disorder (sample)', programs: ['ABA', 'LCD'] },
    { id: 'c_sofia', parentId: 'p_ana', firstName: 'Sofia', lastName: 'Santos', birthday: yearsAgo(4, 5), diagnosis: 'Speech delay (sample)', programs: ['PG'] },
    { id: 'c_mia', parentId: 'p_joy', firstName: 'Mia', lastName: 'Reyes', birthday: yearsAgo(5, 2), diagnosis: 'ADHD (sample)', programs: ['ABA'] },
    { id: 'c_noah', parentId: 'p_paolo', firstName: 'Noah', lastName: 'Cruz', birthday: yearsAgo(4, 8), diagnosis: 'Global developmental delay (sample)', programs: ['SR', 'PG'] },
    { id: 'c_ella', parentId: 'p_rina', firstName: 'Ella', lastName: 'Garcia', birthday: yearsAgo(7, 0), diagnosis: 'Speech sound disorder (sample)', programs: ['LCD'] },
    { id: 'c_lucas', parentId: 'p_mark', firstName: 'Lucas', lastName: 'Tan', birthday: yearsAgo(5, 10), diagnosis: 'Autism Spectrum Disorder (sample)', programs: ['ABA'] }
  ];

  // Weekly timetable: [childId, weekday (0 = Mon), program, therapistId, start, end]
  const weekly = [
    ['c_liam', 0, 'ABA', 't_maria', '10:00', '12:00'],
    ['c_liam', 1, 'LCD', 't_aris', '14:00', '15:00'],
    ['c_liam', 2, 'ABA', 't_maria', '10:00', '12:00'],
    ['c_sofia', 1, 'PG', 't_joy', '09:00', '11:00'],
    ['c_sofia', 5, 'PG', 't_joy', '09:00', '11:00'],
    ['c_mia', 0, 'ABA', 't_maria', '13:00', '15:00'],
    ['c_mia', 4, 'ABA', 't_maria', '09:00', '11:00'],
    ['c_noah', 2, 'SR', 't_john', '09:00', '11:00'],
    ['c_noah', 4, 'SR', 't_john', '09:00', '11:00'],
    ['c_noah', 5, 'PG', 't_joy', '09:00', '11:00'],
    ['c_ella', 0, 'LCD', 't_aris', '13:00', '14:00'],
    ['c_ella', 3, 'LCD', 't_aris', '13:00', '14:00'],
    ['c_lucas', 3, 'ABA', 't_maria', '10:00', '12:00'],
    ['c_lucas', 5, 'ABA', 't_maria', '13:00', '15:00']
  ];

  const sessions = [];
  for (let week = -1; week <= 2; week++) {
    weekly.forEach(([childId, weekday, program, therapistId, start, end]) => {
      const date = Utils.addDays(thisMonday, week * 7 + weekday);
      const isPast = Utils.toDateTime(date, end) < new Date();
      sessions.push({
        id: Utils.uid('s'), childId, therapistId, program, date, start, end,
        status: isPast ? 'completed' : 'confirmed'
      });
    });
  }

  // Session notes. Last week's notes for Liam already have an approved summary.
  const notes = [];
  const liamLastWeek = sessions.filter((s) => s.childId === 'c_liam' && s.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  if (liamLastWeek[0]) {
    notes.push({
      id: Utils.uid('n'), sessionId: liamLastWeek[0].id, childId: 'c_liam', therapistId: liamLastWeek[0].therapistId,
      text: 'Followed 2-step instructions 6/10 trials. Used picture cards to request snack x2 with light prompt. Calm during transitions with visual timer. Home: picture-card requests at snack time.',
      summary: 'Liam had a good session. He followed two-step instructions more often and used picture cards to ask for his snack. A visual timer helped him stay calm when switching activities. At home, try letting him use picture cards to ask for snacks.',
      summaryStatus: 'approved', createdAt: now
    });
  }
  // Two older summaries for Liam, so the progress history has something to show.
  const LIAM_OLDER = [
    { text: 'Matched 8/10 picture cards. Waited for turn with timer x3. Short protest at cleanup, recovered in 1 min. Home: matching game with family photos.',
      summary: 'Liam matched most of his picture cards today and waited for his turn three times using the timer. Clean-up time was a little hard, but he calmed down quickly. At home, try a matching game using family photos.' },
    { text: 'New words: "more", "open". Pointed to request toy x4. Sat at table 8 min. Home: offer two choices at snack and wait for him to point.',
      summary: 'Liam used two new words today, "more" and "open", and pointed to ask for toys four times. He sat at the table for eight minutes. At home, offer him two snack choices and wait for him to point to one.' }
  ];
  liamLastWeek.slice(1, 3).forEach((s, i) => {
    notes.push({ id: Utils.uid('n'), sessionId: s.id, childId: 'c_liam', therapistId: s.therapistId, ...LIAM_OLDER[i], summaryStatus: 'approved', createdAt: now });
  });
  const sofiaPast = sessions.filter((s) => s.childId === 'c_sofia' && s.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  if (sofiaPast[0]) {
    notes.push({
      id: Utils.uid('n'), sessionId: sofiaPast[0].id, childId: 'c_sofia', therapistId: 't_joy',
      text: 'Played alongside 2 peers for 10 min. Joined circle-time songs, imitated actions. Needed help sharing blocks. Home: turn-taking ball game.',
      summary: 'Sofia had an active class. She played next to two classmates and joined the circle-time songs, copying the actions. Sharing toys is still something she is learning. At home, try a simple turn-taking game with a ball.',
      summaryStatus: 'approved', createdAt: now
    });
  }

  const requests = [];
  // One sample pending cancellation from another parent, so the admin queue isn't empty.
  const miaNext = sessions.filter((s) => s.childId === 'c_mia' && s.status === 'confirmed' && Utils.hoursUntil(s.date, s.start) > 48).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (miaNext) {
    miaNext.status = 'cancel_requested';
    requests.push({ id: Utils.uid('r'), type: 'cancel', sessionId: miaNext.id, childId: 'c_mia', parentId: 'p_joy', reason: 'Family trip out of town.', status: 'pending', createdAt: now });
  }

  const feedback = [
    { id: Utils.uid('f'), parentId: 'p_ana', rating: 5, topic: 'therapist', message: 'Ms. Danica is so patient with Liam. The weekly summaries help a lot.', anonymous: false, createdAt: now },
    { id: Utils.uid('f'), parentId: null, rating: 3, topic: 'facility', message: 'Saturday mornings are crowded and the waiting area gets loud.', anonymous: true, createdAt: now },
    { id: Utils.uid('f'), parentId: 'p_rina', rating: 5, topic: 'app', message: 'Love that I can see the schedule without messaging the page.', anonymous: false, createdAt: now },
    { id: Utils.uid('f'), parentId: 'p_paolo', rating: 4, topic: 'schedule', message: 'Hope there can be more afternoon slots for School Readiness.', anonymous: false, createdAt: now },
    { id: Utils.uid('f'), parentId: 'p_mark', rating: 5, topic: 'service', message: 'Front desk staff are always helpful.', anonymous: false, createdAt: now }
  ];

  const announcements = [
    { id: Utils.uid('a'), category: 'holiday', title: { en: 'No sessions on Dec 25 and Jan 1 (holiday closure)', fil: 'Walang sesyon sa Dis 25 at Ene 1 (holiday)' }, date: today },
    { id: Utils.uid('a'), category: 'event', title: { en: 'Parent orientation on Dec 19, 10:00 AM', fil: 'Parent orientation sa Dis 19, 10:00 AM' }, date: Utils.addDays(today, -3) }
  ];

  const notifications = [
    { id: Utils.uid('nt'), userId: 'p_ana', text: { en: 'A new progress summary for Liam is ready.', fil: 'May bagong buod ng progreso para kay Liam.' }, read: false, createdAt: now },
    { id: Utils.uid('nt'), userId: 'u_admin', text: { en: 'Joy Reyes asked to cancel a session for Mia.', fil: 'Humiling si Joy Reyes na kanselahin ang isang sesyon ni Mia.' }, read: false, createdAt: now }
  ];

  const data = { version: 1, users, children, sessions, notes, requests, feedback, announcements, notifications };
  addNames(data);
  return data;
}

/** Sample inquiries from the public landing page (no account needed). */
function buildSeedInquiries() {
  const ago = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
  return [
    { id: 'q1', name: 'Carmela Reyes', email: 'carmela.reyes@example.com', phone: '0917 555 0101', childAge: '3 years old', topic: 'assessment',
      message: 'Hello po! My son is 3 and still has very few words. When is your next available assessment schedule?', status: 'new', createdAt: ago(3) },
    { id: 'q2', name: 'Paolo Mendoza', email: 'paolo.m@example.com', phone: '', childAge: '5 years old', topic: 'services',
      message: 'Do you offer School Readiness on Saturdays? Our daughter starts kinder next June.', status: 'new', createdAt: ago(20) },
    { id: 'q3', name: 'Liza Santos', email: 'liza.santos@example.com', phone: '0918 555 0123', childAge: '4 years old', topic: 'fees',
      message: 'How much is one ABA session, and do you have package rates?', status: 'replied', createdAt: ago(50),
      reply: 'Hi Liza! Thank you for reaching out. We will send our rate sheet by email. You are also welcome to visit Monday to Saturday.', repliedAt: ago(30) },
    { id: 'q4', name: 'Grace Villanueva', email: 'grace.v@example.com', phone: '', childAge: '2 years old', topic: 'enrollment',
      message: 'Is there still a slot in the Playgroup Class this month?', status: 'read', createdAt: ago(140) }
  ];
}
