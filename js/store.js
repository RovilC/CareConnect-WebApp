// Data layer: every screen reads and writes through Store (demo: localStorage, cloud: Firestore).
const Store = (() => {
  const KEY = 'careconnect-db-v2';
  const COLLECTIONS = ['users', 'children', 'sessions', 'requests', 'notes', 'feedback', 'announcements', 'inquiries', 'notifications', 'settings'];
  const MAX_NOTIFICATIONS_PER_USER = 50;
  const CLOUD = typeof Cloud !== 'undefined' && Cloud.enabled;
  let db = null;
  let lastSaveOk = true;
  let repaired = false;

  const REQUIRED = {
    users: ['id', 'email', 'role'],
    children: ['id', 'parentId', 'firstName'],
    sessions: ['id', 'childId', 'therapistId', 'date', 'start', 'end'],
    requests: ['id', 'sessionId', 'createdAt'],
    notes: ['id', 'sessionId'],
    feedback: ['id', 'createdAt'],
    announcements: ['id', 'date'],
    inquiries: ['id', 'createdAt'],
    notifications: ['id', 'userId', 'createdAt'],
    settings: ['id']
  };

  function check(data) {
    if (!data || typeof data !== 'object' || data.version !== 1) return false;
    if (!Array.isArray(data.users) || !data.users.length) return false;
    let seed = null;
    COLLECTIONS.forEach((name) => {
      if (!Array.isArray(data[name])) {
        if (name !== 'inquiries' && name !== 'settings') repaired = true;
        seed = seed || buildSeedData();
        data[name] = name === 'inquiries' ? buildSeedInquiries() : seed[name] || [];
      }
      data[name].forEach((x) => {
        if (x && typeof x === 'object' && !x.id) {
          x.id = 'X_' + Math.random().toString(36).slice(2, 10);
          if (name !== 'notes') repaired = true;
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

  function readSaved() {
    try {
      const saved = SafeStorage.get(KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      repaired = true;
      return null;
    }
  }

  function emptyDb() {
    const d = { version: 1 };
    COLLECTIONS.forEach((c) => { d[c] = []; });
    return d;
  }

  function load() {
    if (CLOUD) { db = emptyDb(); return; }
    const saved = readSaved();
    if (saved && check(saved)) {
      db = saved;
    } else {
      if (saved) repaired = true;
      db = buildSeedData();
      db.inquiries = buildSeedInquiries();
    }
    db.inquiries.forEach((q) => { if (q.status === 'closed') q.status = 'read'; });
    applyCenter();
    save();
  }

  const CENTER_FIELDS = ['address', 'phone', 'landline', 'email', 'facebook', 'openTime', 'closeTime'];
  function applyCenter() {
    const saved = (db.settings || []).find((x) => x.id === 'center');
    if (!saved) return;
    CENTER_FIELDS.forEach((f) => { if (typeof saved[f] === 'string' && saved[f]) CENTER[f] = saved[f]; });
  }

  function save() {
    if (!CLOUD || isAdminNow()) addNames(db);
    if (CLOUD) return cloudSave();
    let text = JSON.stringify(db);
    let ok = SafeStorage.set(KEY, text);
    if (!ok && SafeStorage.available) {
      db.notifications = db.notifications.filter((n) => !n.read).slice(-200);
      text = JSON.stringify(db);
      ok = SafeStorage.set(KEY, text);
    }
    lastSaveOk = ok;
    if (!ok) window.dispatchEvent(new CustomEvent('cc-save-failed'));
    return ok;
  }

  function reset() {
    if (CLOUD) return;
    SafeStorage.remove(KEY);
    repaired = false;
    load();
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const fresh = readSaved();
    if (fresh && check(fresh)) {
      db = fresh;
      window.dispatchEvent(new CustomEvent('cc-data-changed'));
    }
  });

  const synced = {};
  const parts = {};
  let unsubscribers = [];
  let readyResolve;
  const ready = new Promise((resolve) => { readyResolve = resolve; });
  let me = null;
  let holdReload = false;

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
    lastSaveOk = true;
    return true;
  }

  let changedTimer = null;
  function announceChange() {
    clearTimeout(changedTimer);
    changedTimer = setTimeout(() => window.dispatchEvent(new CustomEvent('cc-data-changed')), 50);
  }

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
        if (name === 'settings') applyCenter();
      };
      const onSnap = (snap) => {
        handle(snap.docs ? snap.docs : (snap.exists ? [snap] : []));
        if (first) { first = false; resolve(); }
        else if (!snap.metadata.hasPendingWrites) announceChange();
      };
      const onError = (e) => {
        console.error(`Could not load ${name} (${queryName})`, e);
        if (first) { first = false; resolve(); }
      };
      unsubscribers.push(query.onSnapshot(onSnap, onError));
    });
  }

  function queriesFor(role, uid) {
    const fs = Cloud.db;
    const col = (n) => fs.collection(n);
    const mine = (n, field) => col(n).where(field, '==', uid);
    if (role === 'admin') return COLLECTIONS.map((n) => [n, 'all', col(n)]);
    if (role === 'therapist') {
      return [
        ['settings', 'all', col('settings')],
        ['users', 'all', col('users')], ['children', 'all', col('children')], ['sessions', 'all', col('sessions')],
        ['notes', 'all', col('notes')], ['announcements', 'all', col('announcements')],
        ['notifications', 'mine', mine('notifications', 'userId')]
      ];
    }
    if (role === 'parent') {
      return [
        ['settings', 'all', col('settings')],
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
    return [['settings', 'all', col('settings')], ['feedback', 'public', col('feedback').where('rating', '>=', 4)]];
  }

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
        if (!role) { me = null; await Cloud.auth.signOut(); }
      }
      await Promise.all(queriesFor(role, me).map(([name, qn, q]) => listen(name, qn, q)));
      Cloud.auth.onAuthStateChanged((u) => { if (!holdReload && (u ? u.uid : null) !== me) location.reload(); });
      readyResolve({ ok: true });
    } catch (e) {
      console.error('Could not start Firebase', e);
      readyResolve({ ok: false, error: e });
    }
  }

  const byId = (list, id) => db[list].find((x) => x.id === id) || null;
  const isAdminNow = () => { const u = me && byId('users', me); return !!u && u.role === 'admin'; };

  async function newIds(collection, count = 1) {
    const prefix = ID_PREFIX[collection];
    if (!CLOUD) {
      const re = new RegExp('^' + prefix + '_(\\d+)$');
      const last = db[collection].reduce((m, x) => { const hit = re.exec(x.id); return hit ? Math.max(m, Number(hit[1])) : m; }, 0);
      return Array.from({ length: count }, (_, i) => formatId(prefix, last + 1 + i));
    }
    const run = (idQueue[prefix] || Promise.resolve()).catch(() => {}).then(() => Cloud.db.runTransaction(async (tx) => {
      const ref = Cloud.db.collection('counters').doc(prefix);
      const snap = await tx.get(ref);
      const last = snap.exists ? Number(snap.data().last) || 0 : 0;
      tx.set(ref, { last: last + count });
      return last + 1;
    }));
    idQueue[prefix] = run;
    const first = await run;
    return Array.from({ length: count }, (_, i) => formatId(prefix, first + i));
  }
  const idQueue = {};
  const newId = async (collection) => (await newIds(collection, 1))[0];

  function stampNames(item) {
    const kid = item.childId ? byId('children', item.childId) : null;
    if (kid) item.childName = `${kid.firstName} ${kid.lastName}`.trim();
    const parent = byId('users', item.parentId || (kid && kid.parentId));
    if (parent && parent.name) item.parentName = parent.name;
    return item;
  }

  function updateItem(list, id, changes) {
    const item = byId(list, id);
    if (!item) return null;
    Object.assign(item, changes);
    save();
    return item;
  }

  const users = {
    all: () => db.users,
    get: (id) => byId('users', id),
    byEmail: (email) => db.users.find((u) => String(u.email).toLowerCase() === String(email || '').trim().toLowerCase()) || null,
    parents: () => db.users.filter((u) => u.role === 'parent'),
    therapists: () => db.users.filter((u) => u.role === 'therapist'),
    therapistsFor: (program) => db.users.filter((u) => u.role === 'therapist' && u.status !== 'inactive' && (u.programs || []).includes(program)),
    async create(data) {
      const user = { ...data, id: data.id || await newId('users') };
      if (CLOUD) delete user.password;
      db.users.push(user);
      save();
      return user;
    },
    update: (id, changes) => updateItem('users', id, changes),
    emailTaken: (email, exceptId) => db.users.some((u) => u.id !== exceptId && String(u.email).toLowerCase() === String(email || '').trim().toLowerCase())
  };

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
    async create(data) {
      const child = stampNames({ ...data, id: await newId('children') });
      db.children.push(child);
      save();
      return child;
    }
  };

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
    blocking: () => db.sessions.filter((s) => ACTIVE.includes(s.status) || s.status === 'completed'),
    async create(data) {
      return (await sessions.createMany([data]))[0];
    },
    async createMany(list) {
      const ids = await newIds('sessions', list.length);
      const made = list.map((data, i) => ({ status: 'confirmed', ...data, id: ids[i] }));
      db.sessions.push(...made);
      save();
      return made;
    },
    update: (id, changes) => updateItem('sessions', id, changes)
  };

  const requests = {
    all: () => db.requests.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    pending: () => requests.all().filter((r) => r.status === 'pending'),
    async create(data) {
      const r = stampNames({ status: 'pending', createdAt: new Date().toISOString(), ...data, id: await newId('requests') });
      db.requests.push(r);
      save();
      return r;
    },
    update: (id, changes) => updateItem('requests', id, changes)
  };

  const notes = {
    all: () => db.notes,
    forSession: (sessionId) => db.notes.find((n) => n.sessionId === sessionId) || null,
    ofTherapist: (therapistId) => db.notes.filter((n) => n.therapistId === therapistId),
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
    async save(data) {
      const { id, ...fields } = data;
      let n = id ? byId('notes', id) : null;
      if (id && !n) return null;
      const child = fields.childId ? byId('children', fields.childId) : null;
      if (child && !fields.parentId) fields.parentId = child.parentId;
      if (n) Object.assign(n, fields);
      else {
        const nid = await newId('notes');
        n = stampNames({ summary: '', summaryStatus: 'none', createdAt: new Date().toISOString(), ...fields, id: nid });
        db.notes.push(n);
      }
      save();
      return n;
    }
  };

  const feedback = {
    all: () => db.feedback.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    async create(data) {
      const f = { createdAt: new Date().toISOString(), ...data, id: await newId('feedback') };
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

  const center = {
    fields: CENTER_FIELDS,
    save(changes) {
      const clean = {};
      CENTER_FIELDS.forEach((f) => { if (f in changes) clean[f] = String(changes[f] || '').trim(); });
      const existing = db.settings.find((x) => x.id === 'center');
      if (existing) Object.assign(existing, clean, { updatedAt: new Date().toISOString() });
      else db.settings.push({ id: 'center', ...clean, updatedAt: new Date().toISOString() });
      applyCenter();
      save();
    }
  };

  const announcements = {
    all: () => db.announcements.slice().sort((a, b) => b.date.localeCompare(a.date)),
    async create(data) {
      const a = { date: Utils.today(), ...data, id: await newId('announcements') };
      db.announcements.push(a);
      save();
      return a;
    },
    remove(id) {
      db.announcements = db.announcements.filter((a) => a.id !== id);
      save();
    }
  };

  const inquiries = {
    all: () => db.inquiries.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    get: (id) => byId('inquiries', id),
    countNew: () => db.inquiries.filter((q) => q.status === 'new').length,
    async create(data) {
      const q = { status: 'new', createdAt: new Date().toISOString(), ...data, id: await newId('inquiries') };
      db.inquiries.push(q);
      save();
      return q;
    },
    update: (id, changes) => updateItem('inquiries', id, changes)
  };

  function add(id, userId, text) {
    db.notifications.push({ id, userId, text, read: false, createdAt: new Date().toISOString() });
    const mine = db.notifications.filter((n) => n.userId === userId);
    if (mine.length > MAX_NOTIFICATIONS_PER_USER) {
      const drop = new Set(mine.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(0, mine.length - MAX_NOTIFICATIONS_PER_USER).map((n) => n.id));
      db.notifications = db.notifications.filter((n) => !drop.has(n.id));
    }
  }

  const notifications = {
    forUser: (userId) => db.notifications.filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    unreadCount: (userId) => db.notifications.filter((n) => n.userId === userId && !n.read).length,
    send(userId, text) {
      if (!userId) return Promise.resolve();
      return notifications.sendMany([userId], text);
    },
    sendToRole(role, text) {
      return notifications.sendMany(db.users.filter((u) => u.role === role).map((u) => u.id), text);
    },
    async sendMany(userIds, text) {
      if (!userIds.length) return;
      try {
        const ids = await newIds('notifications', userIds.length);
        userIds.forEach((u, i) => add(ids[i], u, text));
        save();
      } catch (e) {
        console.error('Could not send notification', e);
      }
    },
    markAllRead(userId) {
      db.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
      save();
    }
  };

  load();
  if (CLOUD) startCloud(); else readyResolve({ ok: true });

  return {
    ready,
    isCloud: CLOUD,
    cloudUid: () => me,
    holdReload: (v) => { holdReload = !!v; },
    reset,
    lastSaveOk: () => lastSaveOk,
    takeRepairedFlag: () => { const r = repaired; repaired = false; return r; },
    users, children, sessions, requests, notes, feedback, announcements, inquiries, notifications, center };
})();
