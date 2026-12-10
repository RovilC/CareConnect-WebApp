/* =========================================================
   store.js: THE DATA LAYER
   ---------------------------------------------------------
   Every screen reads and writes data ONLY through Store.
   Screens read from an in-memory copy (db), so they never
   wait for the network. Where the data is saved depends on
   the mode (see firebase-config.js):

   DEMO MODE  : the whole copy is saved in localStorage.
   CLOUD MODE : the copy is filled from Cloud Firestore and
                kept up to date live (onSnapshot). After every
                change, save() compares the copy with what came
                from Firestore and writes only the documents
                that changed. Each signed-in person only loads
                what firestore.rules lets them read.
   ========================================================= */

const Store = (() => {
  const KEY = 'careconnect-db-v1';
  const COLLECTIONS = ['users', 'children', 'sessions', 'requests', 'notes', 'feedback', 'announcements', 'inquiries', 'notifications'];
  const MAX_NOTIFICATIONS_PER_USER = 50;
  const CLOUD = typeof Cloud !== 'undefined' && Cloud.enabled;
  let db = null;
  let lastSaveOk = true;
  /** Set when saved data was damaged and had to be repaired (the app shows a message once). */
  let repaired = false;

  /* Each item needs these fields, or it is thrown away when the data is checked. */
  const REQUIRED = {
    users: ['id', 'email', 'role'],
    children: ['id', 'parentId', 'firstName'],
    sessions: ['id', 'childId', 'therapistId', 'date', 'start', 'end'],
    requests: ['id', 'sessionId', 'createdAt'],
    notes: ['id', 'sessionId'],
    feedback: ['id', 'createdAt'],
    announcements: ['id', 'date'],
    inquiries: ['id', 'createdAt'],
    notifications: ['id', 'userId', 'createdAt']
  };

  /** Checks saved data and fixes what it can. Returns false if it is too damaged to use. */
  function check(data) {
    if (!data || typeof data !== 'object' || data.version !== 1) return false;
    if (!Array.isArray(data.users) || !data.users.length) return false; // nobody could log in
    let seed = null;
    COLLECTIONS.forEach((name) => {
      if (!Array.isArray(data[name])) {
        // inquiries were added after v1, so older saved data simply doesn't have them yet
        if (name !== 'inquiries') repaired = true;
        seed = seed || buildSeedData();
        data[name] = name === 'inquiries' ? buildSeedInquiries() : seed[name] || [];
      }
      // Older versions could save notes without an id: give them one instead of losing them.
      data[name].forEach((x) => {
        if (x && typeof x === 'object' && !x.id) {
          x.id = Utils.uid('fix');
          if (name !== 'notes') repaired = true; // notes: a known old bug, fixed quietly
        }
      });
      const before = data[name].length;
      data[name] = data[name].filter((x) => x && typeof x === 'object' && REQUIRED[name].every((f) => x[f] !== undefined && x[f] !== null && x[f] !== ''));
      if (data[name].length !== before) repaired = true;
    });
    data.children.forEach((c) => { if (!Array.isArray(c.programs)) { c.programs = []; repaired = true; } });
    data.users.forEach((u) => { if (u.role === 'therapist' && !Array.isArray(u.programs)) { u.programs = []; repaired = true; } });
    return true;
  }

  /** Reads the saved data from the browser. Never throws. */
  function readSaved() {
    try {
      const saved = SafeStorage.get(KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      repaired = true; // the text was not valid JSON
      return null;
    }
  }

  function emptyDb() {
    const d = { version: 1 };
    COLLECTIONS.forEach((c) => { d[c] = []; });
    return d;
  }

  function load() {
    if (CLOUD) { db = emptyDb(); return; } // filled by startCloud()
    const saved = readSaved();
    if (saved && check(saved)) {
      db = saved;
    } else {
      if (saved) repaired = true;
      db = buildSeedData();
      db.inquiries = buildSeedInquiries();
    }
    // "Closed" was renamed to "Read".
    db.inquiries.forEach((q) => { if (q.status === 'closed') q.status = 'read'; });
    save();
  }

  /** Writes everything to the browser. Returns false if the browser refused (storage full or blocked). */
  function save() {
    // Keep the readable names on records up to date (see addNames in data.js). In cloud
    // mode only the admin may write every record, so others stamp names when they create.
    if (!CLOUD || isAdminNow()) addNames(db);
    if (CLOUD) return cloudSave();
    let text = JSON.stringify(db);
    let ok = SafeStorage.set(KEY, text);
    if (!ok && SafeStorage.available) {
      // Storage is probably full: drop old read notifications and try once more.
      db.notifications = db.notifications.filter((n) => !n.read).slice(-200);
      text = JSON.stringify(db);
      ok = SafeStorage.set(KEY, text);
    }
    lastSaveOk = ok;
    if (!ok) window.dispatchEvent(new CustomEvent('cc-save-failed'));
    return ok;
  }

  /** Wipe local changes and go back to the sample data. */
  function reset() {
    if (CLOUD) return; // cloud data is reset with tools/seed.js, not from the app
    SafeStorage.remove(KEY);
    repaired = false;
    load();
  }

  /* Another tab of this app saved something: use the newest data so this tab
     doesn't overwrite it on its next save. */
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const fresh = readSaved();
    if (fresh && check(fresh)) {
      db = fresh;
      window.dispatchEvent(new CustomEvent('cc-data-changed'));
    }
  });


  /* =========================================================
     CLOUD MODE (Firestore)
     ========================================================= */
  /* What each collection looked like in Firestore the last time we heard from it:
     synced[collection] = Map(id -> JSON text). save() writes the differences. */
  const synced = {};
  /* Results of each live query: parts[collection][queryName] = Map(id -> item).
     A collection can have more than one query (e.g. parents load therapists + themselves). */
  const parts = {};
  let unsubscribers = [];
  let readyResolve;
  const ready = new Promise((resolve) => { readyResolve = resolve; });
  let me = null; // Firebase uid of the signed-in person (cloud mode)
  let holdReload = false; // true while auth.js is signing someone in or out itself

  /** Firestore can't store `undefined` inside arrays/objects reliably: compare and send plain JSON. */
  const clean = (item) => JSON.parse(JSON.stringify(item));

  function cloudSave() {
    const fs = Cloud.db;
    if (!fs) return true;
    const batch = fs.batch();
    let writes = 0;
    COLLECTIONS.forEach((name) => {
      const before = synced[name] || (synced[name] = new Map());
      const now = new Map();
      db[name].forEach((item) => {
        const text = JSON.stringify(item);
        now.set(item.id, text);
        if (before.get(item.id) !== text) { batch.set(fs.collection(name).doc(item.id), clean(item)); writes++; }
      });
      before.forEach((_, id) => { if (!now.has(id)) { batch.delete(fs.collection(name).doc(id)); writes++; } });
      synced[name] = now;
    });
    if (writes) {
      batch.commit().catch((e) => {
        console.error('Could not save to Firestore', e);
        window.dispatchEvent(new CustomEvent('cc-cloud-error', { detail: e }));
      });
    }
    lastSaveOk = true; // Firestore queues writes while offline and sends them later
    return true;
  }

  let changedTimer = null;
  function announceChange() {
    clearTimeout(changedTimer);
    changedTimer = setTimeout(() => window.dispatchEvent(new CustomEvent('cc-data-changed')), 50);
  }

  /** Starts one live query. Resolves after its first result. */
  function listen(name, queryName, query) {
    return new Promise((resolve) => {
      let first = true;
      const handle = (docs) => {
        parts[name] = parts[name] || {};
        parts[name][queryName] = new Map(docs.map((d) => [d.id, { ...d.data(), id: d.id }]));
        const all = new Map();
        Object.values(parts[name]).forEach((m) => m.forEach((v, k) => all.set(k, v)));
        db[name] = [...all.values()];
        synced[name] = new Map(db[name].map((x) => [x.id, JSON.stringify(x)]));
      };
      const onSnap = (snap) => {
        // A single document (doc().onSnapshot) or a query result
        handle(snap.docs ? snap.docs : (snap.exists ? [snap] : []));
        if (first) { first = false; resolve(); }
        // Our own changes already show on screen: only redraw for changes from others.
        else if (!snap.metadata.hasPendingWrites) announceChange();
      };
      const onError = (e) => {
        console.error(`Could not load ${name} (${queryName})`, e);
        if (first) { first = false; resolve(); }
      };
      unsubscribers.push(query.onSnapshot(onSnap, onError));
    });
  }

  /** Which data each role loads. Must match what firestore.rules allows. */
  function queriesFor(role, uid) {
    const fs = Cloud.db;
    const col = (n) => fs.collection(n);
    const mine = (n, field) => col(n).where(field, '==', uid);
    if (role === 'admin') return COLLECTIONS.map((n) => [n, 'all', col(n)]);
    if (role === 'therapist') {
      return [
        ['users', 'all', col('users')], ['children', 'all', col('children')], ['sessions', 'all', col('sessions')],
        ['notes', 'all', col('notes')], ['announcements', 'all', col('announcements')],
        ['notifications', 'mine', mine('notifications', 'userId')]
      ];
    }
    if (role === 'parent') {
      return [
        ['users', 'staff', col('users').where('role', 'in', ['admin', 'therapist'])],
        ['users', 'self', col('users').doc(uid)],
        ['children', 'mine', mine('children', 'parentId')],
        ['sessions', 'all', col('sessions')],
        ['requests', 'mine', mine('requests', 'parentId')],
        ['notes', 'mine', mine('notes', 'parentId')],
        ['feedback', 'mine', mine('feedback', 'parentId')],
        ['announcements', 'all', col('announcements')],
        ['notifications', 'mine', mine('notifications', 'userId')]
      ];
    }
    // Signed out (landing page): only the good reviews shown as testimonials.
    return [['feedback', 'public', col('feedback').where('rating', '>=', 4)]];
  }

  /** Cloud mode: wait for Firebase to say who is signed in, then load what they may see. */
  async function startCloud() {
    try {
      await Cloud.start();
      const user = await new Promise((resolve) => {
        const stop = Cloud.auth.onAuthStateChanged((u) => { stop(); resolve(u); });
      });
      me = user ? user.uid : null;
      let role = null;
      if (user) {
        const snap = await Cloud.db.collection('users').doc(user.uid).get().catch((e) => { console.error(e); return null; });
        role = snap && snap.exists ? snap.data().role : null;
        if (!role) { me = null; await Cloud.auth.signOut(); } // a login without a profile document
      }
      await Promise.all(queriesFor(role, me).map(([name, qn, q]) => listen(name, qn, q)));
      // Sign-in changes later (e.g. signed out in another tab): start fresh.
      Cloud.auth.onAuthStateChanged((u) => { if (!holdReload && (u ? u.uid : null) !== me) location.reload(); });
      readyResolve({ ok: true });
    } catch (e) {
      console.error('Could not start Firebase', e);
      readyResolve({ ok: false, error: e });
    }
  }

  const byId = (list, id) => db[list].find((x) => x.id === id) || null;
  const isAdminNow = () => { const u = me && byId('users', me); return !!u && u.role === 'admin'; };

  /** Adds childName / parentName to a new record (see addNames in data.js). */
  function stampNames(item) {
    const kid = item.childId ? byId('children', item.childId) : null;
    if (kid) item.childName = `${kid.firstName} ${kid.lastName}`.trim();
    const parent = byId('users', item.parentId || (kid && kid.parentId));
    if (parent && parent.name) item.parentName = parent.name;
    return item;
  }

  /** Changes one item. Returns null (and changes nothing) if it no longer exists. */
  function updateItem(list, id, changes) {
    const item = byId(list, id);
    if (!item) return null;
    Object.assign(item, changes);
    save();
    return item;
  }

  // ---------- Users ----------
  const users = {
    all: () => db.users,
    get: (id) => byId('users', id),
    byEmail: (email) => db.users.find((u) => String(u.email).toLowerCase() === String(email || '').trim().toLowerCase()) || null,
    parents: () => db.users.filter((u) => u.role === 'parent'),
    therapists: () => db.users.filter((u) => u.role === 'therapist'),
    /** Active therapists who teach this program (deactivated ones can't get new sessions). */
    therapistsFor: (program) => db.users.filter((u) => u.role === 'therapist' && u.status !== 'inactive' && (u.programs || []).includes(program)),
    create(data) {
      const user = { id: Utils.uid(data.role === 'therapist' ? 't' : 'p'), ...data };
      if (CLOUD) delete user.password; // Firebase Authentication keeps passwords, never Firestore
      db.users.push(user);
      save();
      return user;
    },
    update: (id, changes) => updateItem('users', id, changes),
    emailTaken: (email, exceptId) => db.users.some((u) => u.id !== exceptId && String(u.email).toLowerCase() === String(email || '').trim().toLowerCase())
  };

  // ---------- Children ----------
  const children = {
    all: () => db.children,
    get: (id) => byId('children', id),
    ofParent: (parentId) => db.children.filter((c) => c.parentId === parentId),
    ofTherapist: (therapistId) => {
      const ids = new Set(db.sessions.filter((s) => s.therapistId === therapistId).map((s) => s.childId));
      return db.children.filter((c) => ids.has(c.id));
    },
    fullName: (c) => (c ? `${c.firstName} ${c.lastName}` : ''),
    update: (id, changes) => updateItem('children', id, changes),
    create(data) {
      const child = stampNames({ id: Utils.uid('c'), ...data });
      db.children.push(child);
      save();
      return child;
    }
  };

  // ---------- Sessions ----------
  const ACTIVE = ['confirmed', 'requested', 'cancel_requested'];
  const sortSessions = (list) => list.slice().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  const sessions = {
    all: () => sortSessions(db.sessions),
    get: (id) => byId('sessions', id),
    ofChild: (childId) => sortSessions(db.sessions.filter((s) => s.childId === childId)),
    ofTherapist: (therapistId) => sortSessions(db.sessions.filter((s) => s.therapistId === therapistId)),
    onDate: (date) => sortSessions(db.sessions.filter((s) => s.date === date && s.status !== 'cancelled' && s.status !== 'declined')),
    upcomingOfChild(childId) {
      const now = Utils.now();
      return sortSessions(db.sessions.filter((s) => s.childId === childId && ACTIVE.includes(s.status) && Utils.toDateTime(s.date, s.end) >= now));
    },
    /** Sessions that block a time slot (used for conflict checks). */
    blocking: () => db.sessions.filter((s) => ACTIVE.includes(s.status) || s.status === 'completed'),
    create(data) {
      const s = { id: Utils.uid('s'), status: 'confirmed', ...data };
      db.sessions.push(s);
      save();
      return s;
    },
    update: (id, changes) => updateItem('sessions', id, changes)
  };

  // ---------- Requests (parent asks to add or cancel a session) ----------
  const requests = {
    all: () => db.requests.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    pending: () => requests.all().filter((r) => r.status === 'pending'),
    create(data) {
      const r = stampNames({ id: Utils.uid('r'), status: 'pending', createdAt: new Date().toISOString(), ...data });
      db.requests.push(r);
      save();
      return r;
    },
    update: (id, changes) => updateItem('requests', id, changes)
  };

  // ---------- Session notes and AI summaries ----------
  const notes = {
    all: () => db.notes,
    forSession: (sessionId) => db.notes.find((n) => n.sessionId === sessionId) || null,
    ofTherapist: (therapistId) => db.notes.filter((n) => n.therapistId === therapistId),
    /** The newest summary a therapist approved for parents. While a therapist edits an
        approved summary, parents keep seeing the last approved text. */
    /** Every summary parents may see for this child, newest first (progress history). */
    approvedForChild(childId) {
      return db.notes
        .filter((n) => n.childId === childId && (n.approvedSummary || n.summaryStatus === 'approved'))
        .map((n) => {
          const s = byId('sessions', n.sessionId) || {};
          return { ...n, summary: n.approvedSummary || n.summary, approvedAt: n.approvedAt || n.createdAt || '', date: s.date || '', program: s.program || '' };
        })
        .sort((a, b) => (b.date || b.approvedAt).localeCompare(a.date || a.approvedAt));
    },
    latestApprovedForChild(childId) {
      const shown = db.notes
        .filter((n) => n.childId === childId && (n.approvedSummary || n.summaryStatus === 'approved'))
        .map((n) => ({ ...n, summary: n.approvedSummary || n.summary, approvedAt: n.approvedAt || n.createdAt || '' }))
        .sort((a, b) => b.approvedAt.localeCompare(a.approvedAt));
      return shown[0] || null;
    },
    save(data) {
      // Take "id" out first: an empty id must not overwrite the new note's id.
      const { id, ...fields } = data;
      let n = id ? byId('notes', id) : null;
      if (id && !n) return null; // the note was removed meanwhile
      // Parents load notes by parentId (see firestore.rules), so every note needs it.
      const child = fields.childId ? byId('children', fields.childId) : null;
      if (child && !fields.parentId) fields.parentId = child.parentId;
      if (n) Object.assign(n, fields);
      else {
        n = stampNames({ id: Utils.uid('n'), summary: '', summaryStatus: 'none', createdAt: new Date().toISOString(), ...fields });
        db.notes.push(n);
      }
      save();
      return n;
    }
  };

  // ---------- Feedback ----------
  const feedback = {
    all: () => db.feedback.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    create(data) {
      const f = { id: Utils.uid('f'), createdAt: new Date().toISOString(), ...data };
      // First names for the testimonials on the landing page (signed-out visitors can't read users).
      const parent = f.parentId ? byId('users', f.parentId) : null;
      if (parent && !f.anonymous) {
        f.parentFirst = String(parent.name || '').split(' ')[0];
        const kid = db.children.find((c) => c.parentId === parent.id);
        if (kid) f.childFirst = kid.firstName;
      }
      db.feedback.push(f);
      save();
      return f;
    }
  };

  // ---------- Announcements ----------
  const announcements = {
    all: () => db.announcements.slice().sort((a, b) => b.date.localeCompare(a.date)),
    create(data) {
      const a = { id: Utils.uid('a'), date: Utils.today(), ...data };
      db.announcements.push(a);
      save();
      return a;
    },
    remove(id) {
      db.announcements = db.announcements.filter((a) => a.id !== id);
      save();
    }
  };

  // ---------- Inquiries (sent from the public landing page, no login) ----------
  const inquiries = {
    all: () => db.inquiries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    get: (id) => byId('inquiries', id),
    countNew: () => db.inquiries.filter((q) => q.status === 'new').length,
    create(data) {
      const q = { id: Utils.uid('q'), status: 'new', createdAt: new Date().toISOString(), ...data };
      db.inquiries.push(q);
      save();
      return q;
    },
    update: (id, changes) => updateItem('inquiries', id, changes)
  };

  // ---------- Notifications ----------
  /** Adds one notification and keeps only the newest ones per person, so storage doesn't fill up. */
  function add(userId, text) {
    db.notifications.push({ id: Utils.uid('nt'), userId, text, read: false, createdAt: new Date().toISOString() });
    const mine = db.notifications.filter((n) => n.userId === userId);
    if (mine.length > MAX_NOTIFICATIONS_PER_USER) {
      const drop = new Set(mine.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, mine.length - MAX_NOTIFICATIONS_PER_USER).map((n) => n.id));
      db.notifications = db.notifications.filter((n) => !drop.has(n.id));
    }
  }

  const notifications = {
    forUser: (userId) => db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    unreadCount: (userId) => db.notifications.filter((n) => n.userId === userId && !n.read).length,
    /** text can be a plain string or { en, fil } */
    send(userId, text) {
      if (!userId) return;
      add(userId, text);
      save();
    },
    sendToRole(role, text) {
      db.users.filter((u) => u.role === role).forEach((u) => add(u.id, text));
      save();
    },
    markAllRead(userId) {
      db.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
      save();
    }
  };

  load();
  if (CLOUD) startCloud(); else readyResolve({ ok: true });

  return {
    /** Resolves when the data is ready to show: { ok, error }. */
    ready,
    /** true in cloud mode (Firebase). */
    isCloud: CLOUD,
    /** Firebase uid of the signed-in person (cloud mode), else null. */
    cloudUid: () => me,
    /** auth.js sets this while it signs in or out, so the page reloads only once. */
    holdReload: (v) => { holdReload = !!v; },
    reset,
    /** false if the last change could not be saved in the browser. */
    lastSaveOk: () => lastSaveOk,
    /** true once if saved data was damaged and had to be repaired. */
    takeRepairedFlag: () => { const r = repaired; repaired = false; return r; },
    users, children, sessions, requests, notes, feedback, announcements, inquiries, notifications };
})();
