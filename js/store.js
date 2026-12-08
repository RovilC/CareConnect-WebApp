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
  let db = null;

  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      db = saved ? JSON.parse(saved) : null;
    } catch (e) {
      db = null;
    }
    if (!db || db.version !== 1) {
      db = buildSeedData();
      save();
    }
    // Added after v1: older saved data has no inquiries yet.
    if (!db.inquiries) { db.inquiries = buildSeedInquiries(); save(); }
    // "Closed" was renamed to "Read".
    db.inquiries.forEach((q) => { if (q.status === 'closed') q.status = 'read'; });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }

  /** Wipe local changes and go back to the sample data. */
  function reset() {
    localStorage.removeItem(KEY);
    load();
  }

  const byId = (list, id) => db[list].find((x) => x.id === id) || null;

  // ---------- Users ----------
  const users = {
    all: () => db.users,
    get: (id) => byId('users', id),
    byEmail: (email) => db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase()) || null,
    parents: () => db.users.filter((u) => u.role === 'parent'),
    therapists: () => db.users.filter((u) => u.role === 'therapist'),
    therapistsFor: (program) => db.users.filter((u) => u.role === 'therapist' && (u.programs || []).includes(program)),
    create(data) {
      const user = { id: Utils.uid(data.role === 'therapist' ? 't' : 'p'), ...data };
      db.users.push(user);
      save();
      return user;
    },
    update(id, changes) {
      const u = byId('users', id);
      Object.assign(u, changes);
      save();
      return u;
    },
    emailTaken: (email, exceptId) => db.users.some((u) => u.id !== exceptId && u.email.toLowerCase() === email.trim().toLowerCase())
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
      const now = new Date();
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
    update(id, changes) {
      const s = byId('sessions', id);
      Object.assign(s, changes);
      save();
      return s;
    }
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
    update(id, changes) {
      const r = byId('requests', id);
      Object.assign(r, changes);
      save();
      return r;
    }
  };

  // ---------- Session notes and AI summaries ----------
  const notes = {
    all: () => db.notes,
    forSession: (sessionId) => db.notes.find((n) => n.sessionId === sessionId) || null,
    ofTherapist: (therapistId) => db.notes.filter((n) => n.therapistId === therapistId),
    latestApprovedForChild(childId) {
      return db.notes.filter((n) => n.childId === childId && n.summaryStatus === 'approved')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
    },
    save(data) {
      let n = data.id ? byId('notes', data.id) : null;
      if (n) Object.assign(n, data);
      else {
        n = { id: Utils.uid('n'), summary: '', summaryStatus: 'none', createdAt: new Date().toISOString(), ...data };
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
    update(id, changes) {
      const q = byId('inquiries', id);
      Object.assign(q, changes);
      save();
      return q;
    }
  };

  // ---------- Notifications ----------
  const notifications = {
    forUser: (userId) => db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    unreadCount: (userId) => db.notifications.filter((n) => n.userId === userId && !n.read).length,
    /** text can be a plain string or { en, fil } */
    send(userId, text) {
      db.notifications.push({ id: Utils.uid('nt'), userId, text, read: false, createdAt: new Date().toISOString() });
      save();
    },
    sendToRole(role, text) {
      db.users.filter((u) => u.role === role).forEach((u) => notifications.send(u.id, text));
    },
    markAllRead(userId) {
      db.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
      save();
    }
  };

  load();

  return { reset, users, children, sessions, requests, notes, feedback, announcements, inquiries, notifications };
})();
