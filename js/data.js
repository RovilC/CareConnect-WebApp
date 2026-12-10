// The center's details, programs and the sample (demo) data.
const CENTER = {
  name: 'St. Jude Therapy Center',
  address: 'Room 3, 4 & 5, 2nd Floor, Racoma Building, Brgy. VII corner Governor Panotes Ave., Daet, Philippines, 4600',
  phone: '0910 535 5835',
  landline: '',
  email: 'careconnectstjude@gmail.com',
  facebook: 'https://www.facebook.com/CareConnect.1',
  founded: 2023,
  openTime: '08:00',
  closeTime: '17:00',
  openDays: [0, 1, 2, 3, 4, 5],
  cancelCutoffHours: 24
};

const PROVINCE = 'Camarines Norte';
const MUNICIPALITIES = [
  ['Basud', '4608'], ['Capalonga', '4607'], ['Daet', '4600'], ['Jose Panganiban', '4606'],
  ['Labo', '4604'], ['Mercedes', '4601'], ['Paracale', '4605'], ['San Lorenzo Ruiz', '4610'],
  ['San Vicente', '4609'], ['Santa Elena', '4611'], ['Talisay', '4602'], ['Vinzons', '4603']
];
function formatAddress(p) {
  if (!p) return '';
  const place = [p.province, p.zip].filter(Boolean).join(' ');
  return [p.street, p.barangay, p.municipality, place].map((x) => String(x || '').trim()).filter(Boolean).join(', ');
}
const demoAddress = (street, barangay, municipality) => {
  const parts = { street, barangay, municipality, province: PROVINCE, zip: (MUNICIPALITIES.find((m) => m[0] === municipality) || [])[1] || '' };
  return { address: formatAddress(parts), addressParts: parts };
};

const ANN_CATEGORIES = ['holiday', 'event', 'schedule', 'reminder', 'general'];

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

const ID_PREFIX = { users: 'U', children: 'C', sessions: 'S', requests: 'R', notes: 'N', feedback: 'F', announcements: 'A', inquiries: 'Q', notifications: 'NT' };
const formatId = (prefix, n) => `${prefix}_${String(n).padStart(4, '0')}`;
const seqCounters = {};
function seqId(collection) {
  seqCounters[collection] = (seqCounters[collection] || 0) + 1;
  return formatId(ID_PREFIX[collection], seqCounters[collection]);
}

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

function buildSeedData() {
  Object.keys(seqCounters).forEach((k) => { delete seqCounters[k]; });
  const today = Utils.today();
  const thisMonday = Utils.startOfWeek(today);
  const now = new Date().toISOString();

  const users = [
    { id: 'U_0001', role: 'admin', name: 'Center Admin', email: 'admin@stjude.test', password: 'admin123', phone: '0917 555 0100', address: '', birthday: '1990-04-12' },

    { id: 'U_0002', role: 'therapist', name: 'Ms. Maria Danica', email: 'maria@stjude.test', password: 'therapist123', phone: '0917 555 0201', programs: ['ABA'] },
    { id: 'U_0003', role: 'therapist', name: 'Dr. Aris Thorne', email: 'aris@stjude.test', password: 'therapist123', phone: '0917 555 0202', programs: ['LCD'] },
    { id: 'U_0004', role: 'therapist', name: 'Coach John Doe', email: 'john@stjude.test', password: 'therapist123', phone: '0917 555 0203', programs: ['SR'] },
    { id: 'U_0005', role: 'therapist', name: 'Ms. Joy Ramos', email: 'joy@stjude.test', password: 'therapist123', phone: '0917 555 0204', programs: ['PG'] },

    { id: 'U_0006', role: 'parent', name: 'Ana Santos', email: 'ana@example.com', password: 'parent123', phone: '0917 555 0142', ...demoAddress('12 Mabini St.', 'Brgy. Lag-on', 'Daet'), birthday: '1991-08-21' },
    { id: 'U_0007', role: 'parent', name: 'Joy Reyes', email: 'joy.reyes@example.com', password: 'parent123', phone: '0918 555 0199', ...demoAddress('Purok 3', 'Brgy. Anahaw', 'Labo'), birthday: '1989-02-03' },
    { id: 'U_0008', role: 'parent', name: 'Paolo Cruz', email: 'paolo@example.com', password: 'parent123', phone: '0920 555 0111', ...demoAddress('45 Rizal St.', 'Brgy. I', 'Vinzons'), birthday: '1993-11-30' },
    { id: 'U_0009', role: 'parent', name: 'Rina Garcia', email: 'rina@example.com', password: 'parent123', phone: '0915 555 0177', ...demoAddress('Purok 1', 'Brgy. San Francisco', 'Talisay'), birthday: '1988-06-14' },
    { id: 'U_0010', role: 'parent', name: 'Mark Tan', email: 'mark@example.com', password: 'parent123', phone: '0916 555 0123', ...demoAddress('8 Quezon St.', 'Brgy. VI', 'Mercedes'), birthday: '1990-01-09' }
  ];

  const yearsAgo = (n, m = 3) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); d.setMonth(m); return Utils.toISODate(d); };

  const children = [
    { id: 'C_0001', parentId: 'U_0006', firstName: 'Liam', lastName: 'Santos', birthday: yearsAgo(6, 1), diagnosis: 'Autism Spectrum Disorder (sample)', programs: ['ABA', 'LCD'] },
    { id: 'C_0002', parentId: 'U_0006', firstName: 'Sofia', lastName: 'Santos', birthday: yearsAgo(4, 5), diagnosis: 'Speech delay (sample)', programs: ['PG'] },
    { id: 'C_0003', parentId: 'U_0007', firstName: 'Mia', lastName: 'Reyes', birthday: yearsAgo(5, 2), diagnosis: 'ADHD (sample)', programs: ['ABA'] },
    { id: 'C_0004', parentId: 'U_0008', firstName: 'Noah', lastName: 'Cruz', birthday: yearsAgo(4, 8), diagnosis: 'Global developmental delay (sample)', programs: ['SR', 'PG'] },
    { id: 'C_0005', parentId: 'U_0009', firstName: 'Ella', lastName: 'Garcia', birthday: yearsAgo(7, 0), diagnosis: 'Speech sound disorder (sample)', programs: ['LCD'] },
    { id: 'C_0006', parentId: 'U_0010', firstName: 'Lucas', lastName: 'Tan', birthday: yearsAgo(5, 10), diagnosis: 'Autism Spectrum Disorder (sample)', programs: ['ABA'] }
  ];

  const weekly = [
    ['C_0001', 0, 'ABA', 'U_0002', '10:00', '12:00'],
    ['C_0001', 1, 'LCD', 'U_0003', '14:00', '15:00'],
    ['C_0001', 2, 'ABA', 'U_0002', '10:00', '12:00'],
    ['C_0002', 1, 'PG', 'U_0005', '09:00', '11:00'],
    ['C_0002', 5, 'PG', 'U_0005', '09:00', '11:00'],
    ['C_0003', 0, 'ABA', 'U_0002', '13:00', '15:00'],
    ['C_0003', 4, 'ABA', 'U_0002', '09:00', '11:00'],
    ['C_0004', 2, 'SR', 'U_0004', '09:00', '11:00'],
    ['C_0004', 4, 'SR', 'U_0004', '09:00', '11:00'],
    ['C_0004', 5, 'PG', 'U_0005', '09:00', '11:00'],
    ['C_0005', 0, 'LCD', 'U_0003', '13:00', '14:00'],
    ['C_0005', 3, 'LCD', 'U_0003', '13:00', '14:00'],
    ['C_0006', 3, 'ABA', 'U_0002', '10:00', '12:00'],
    ['C_0006', 5, 'ABA', 'U_0002', '13:00', '15:00']
  ];

  const sessions = [];
  for (let week = -1; week <= 2; week++) {
    weekly.forEach(([childId, weekday, program, therapistId, start, end]) => {
      const date = Utils.addDays(thisMonday, week * 7 + weekday);
      const isPast = Utils.toDateTime(date, end) < new Date();
      sessions.push({
        id: seqId('sessions'), childId, therapistId, program, date, start, end,
        status: isPast ? 'completed' : 'confirmed'
      });
    });
  }

  const notes = [];
  const liamLastWeek = sessions.filter((s) => s.childId === 'C_0001' && s.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  if (liamLastWeek[0]) {
    notes.push({
      id: seqId('notes'), sessionId: liamLastWeek[0].id, childId: 'C_0001', therapistId: liamLastWeek[0].therapistId,
      text: 'Followed 2-step instructions 6/10 trials. Used picture cards to request snack x2 with light prompt. Calm during transitions with visual timer. Home: picture-card requests at snack time.',
      summary: 'Liam had a good session. He followed two-step instructions more often and used picture cards to ask for his snack. A visual timer helped him stay calm when switching activities. At home, try letting him use picture cards to ask for snacks.',
      summaryStatus: 'approved', createdAt: now
    });
  }
  const LIAM_OLDER = [
    { text: 'Matched 8/10 picture cards. Waited for turn with timer x3. Short protest at cleanup, recovered in 1 min. Home: matching game with family photos.',
      summary: 'Liam matched most of his picture cards today and waited for his turn three times using the timer. Clean-up time was a little hard, but he calmed down quickly. At home, try a matching game using family photos.' },
    { text: 'New words: "more", "open". Pointed to request toy x4. Sat at table 8 min. Home: offer two choices at snack and wait for him to point.',
      summary: 'Liam used two new words today, "more" and "open", and pointed to ask for toys four times. He sat at the table for eight minutes. At home, offer him two snack choices and wait for him to point to one.' }
  ];
  liamLastWeek.slice(1, 3).forEach((s, i) => {
    notes.push({ id: seqId('notes'), sessionId: s.id, childId: 'C_0001', therapistId: s.therapistId, ...LIAM_OLDER[i], summaryStatus: 'approved', createdAt: now });
  });
  const sofiaPast = sessions.filter((s) => s.childId === 'C_0002' && s.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  if (sofiaPast[0]) {
    notes.push({
      id: seqId('notes'), sessionId: sofiaPast[0].id, childId: 'C_0002', therapistId: 'U_0005',
      text: 'Played alongside 2 peers for 10 min. Joined circle-time songs, imitated actions. Needed help sharing blocks. Home: turn-taking ball game.',
      summary: 'Sofia had an active class. She played next to two classmates and joined the circle-time songs, copying the actions. Sharing toys is still something she is learning. At home, try a simple turn-taking game with a ball.',
      summaryStatus: 'approved', createdAt: now
    });
  }

  const requests = [];
  const miaNext = sessions.filter((s) => s.childId === 'C_0003' && s.status === 'confirmed' && Utils.hoursUntil(s.date, s.start) > 48).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (miaNext) {
    miaNext.status = 'cancel_requested';
    requests.push({ id: seqId('requests'), type: 'cancel', sessionId: miaNext.id, childId: 'C_0003', parentId: 'U_0007', reason: 'Family trip out of town.', status: 'pending', createdAt: now });
  }

  const feedback = [
    { id: seqId('feedback'), parentId: 'U_0006', rating: 5, topic: 'therapist', message: 'Ms. Danica is so patient with Liam. The weekly summaries help a lot.', anonymous: false, createdAt: now },
    { id: seqId('feedback'), parentId: null, rating: 3, topic: 'facility', message: 'Saturday mornings are crowded and the waiting area gets loud.', anonymous: true, createdAt: now },
    { id: seqId('feedback'), parentId: 'U_0009', rating: 5, topic: 'app', message: 'Love that I can see the schedule without messaging the page.', anonymous: false, createdAt: now },
    { id: seqId('feedback'), parentId: 'U_0008', rating: 4, topic: 'schedule', message: 'Hope there can be more afternoon slots for School Readiness.', anonymous: false, createdAt: now },
    { id: seqId('feedback'), parentId: 'U_0010', rating: 5, topic: 'service', message: 'Front desk staff are always helpful.', anonymous: false, createdAt: now }
  ];

  const announcements = [
    { id: seqId('announcements'), category: 'holiday', title: { en: 'No sessions on Dec 25 and Jan 1 (holiday closure)', fil: 'Walang sesyon sa Dis 25 at Ene 1 (holiday)' }, date: today },
    { id: seqId('announcements'), category: 'event', title: { en: 'Parent orientation on Dec 19, 10:00 AM', fil: 'Parent orientation sa Dis 19, 10:00 AM' }, date: Utils.addDays(today, -3) }
  ];

  const notifications = [
    { id: seqId('notifications'), userId: 'U_0006', text: { en: 'A new progress summary for Liam is ready.', fil: 'May bagong buod ng progreso para kay Liam.' }, read: false, createdAt: now },
    { id: seqId('notifications'), userId: 'U_0001', text: { en: 'Joy Reyes asked to cancel a session for Mia.', fil: 'Humiling si Joy Reyes na kanselahin ang isang sesyon ni Mia.' }, read: false, createdAt: now }
  ];

  const data = { version: 1, users, children, sessions, notes, requests, feedback, announcements, notifications, settings: [] };
  addNames(data);
  return data;
}

function buildSeedInquiries() {
  const ago = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
  return [
    { id: 'Q_0001', name: 'Carmela Reyes', email: 'carmela.reyes@example.com', phone: '0917 555 0101', childAge: '3 years old', topic: 'assessment',
      message: 'Hello po! My son is 3 and still has very few words. When is your next available assessment schedule?', status: 'new', createdAt: ago(3) },
    { id: 'Q_0002', name: 'Paolo Mendoza', email: 'paolo.m@example.com', phone: '', childAge: '5 years old', topic: 'services',
      message: 'Do you offer School Readiness on Saturdays? Our daughter starts kinder next June.', status: 'new', createdAt: ago(20) },
    { id: 'Q_0003', name: 'Liza Santos', email: 'liza.santos@example.com', phone: '0918 555 0123', childAge: '4 years old', topic: 'fees',
      message: 'How much is one ABA session, and do you have package rates?', status: 'replied', createdAt: ago(50),
      reply: 'Hi Liza! Thank you for reaching out. We will send our rate sheet by email. You are also welcome to visit Monday to Saturday.', repliedAt: ago(30) },
    { id: 'Q_0004', name: 'Grace Villanueva', email: 'grace.v@example.com', phone: '', childAge: '2 years old', topic: 'enrollment',
      message: 'Is there still a slot in the Playgroup Class this month?', status: 'read', createdAt: ago(140) }
  ];
}
