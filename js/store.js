/* =========================================================
   store.js: THE DATA LAYER
   ---------------------------------------------------------
   Every screen reads and writes data ONLY through Store.
   Right now Store keeps everything in the browser's
   localStorage (so the demo works with no server).

   >>> DATABASE LATER <<<
   When your team chooses a database (Firebase, Supabase,
   MySQL + PHP...), you only need to rewrite the functions
   in this file. The screens won't need to change.
   ========================================================= */

const Store = (() => {
  const KEY = 'careconnect-db-v1';
  const COLLECTIONS = ['users', 'children', 'sessions', 'requests', 'notes', 'feedback', 'announcements', 'inquiries', 'notifications'];
  const MAX_NOTIFICATIONS_PER_USER = 50;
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

  function load() {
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

  const byId = (list, id) => db[list].find((x) => x.id === id) || null;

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
    create(data) {
      const child = { id: Utils.uid('c'), ...data };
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
      const r = { id: Utils.uid('r'), status: 'pending', createdAt: new Date().toISOString(), ...data };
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
      if (n) Object.assign(n, fields);
      else {
        n = { id: Utils.uid('n'), summary: '', summaryStatus: 'none', createdAt: new Date().toISOString(), ...fields };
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

  return {
    reset,
    /** false if the last change could not be saved in the browser. */
    lastSaveOk: () => lastSaveOk,
    /** true once if saved data was damaged and had to be repaired. */
    takeRepairedFlag: () => { const r = repaired; repaired = false; return r; },
    users, children, sessions, requests, notes, feedback, announcements, inquiries, notifications };
})();
