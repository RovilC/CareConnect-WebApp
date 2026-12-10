// Puts the sample (demo) data into Firebase. From this folder: npm install, then
//   node seed.js            add or refresh the sample data (real data is kept)
//   node seed.js --reset    delete ALL data first
//   node seed.js --emulator use the local emulators
// Needs a service account key: set GOOGLE_APPLICATION_CREDENTIALS to its path. Never commit the key file.
process.env.TZ = process.env.TZ || 'Asia/Manila';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const EMULATOR = args.includes('--emulator');

function projectId() {
  const flag = args.find((a) => a.startsWith('--project='));
  if (flag) return flag.split('=')[1];
  if (EMULATOR) return 'demo-careconnect';
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.firebaserc'), 'utf8')).projects.default;
  } catch (e) {
    return undefined;
  }
}

if (EMULATOR) {
  process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
}

let sandbox;
function loadSampleData() {
  sandbox = { console, Intl, Date, Math, JSON, I18n: { lang: 'en', t: (k) => k } };
  vm.createContext(sandbox);
  for (const f of ['utils.js', 'data.js']) {
    const code = fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
    vm.runInContext(code, sandbox, { filename: f });
  }
  const data = vm.runInContext('buildSeedData()', sandbox);
  data.inquiries = vm.runInContext('buildSeedInquiries()', sandbox);
  return data;
}

async function deleteCollection(db, name) {
  const snap = await db.collection(name).get();
  let batch = db.batch();
  let n = 0;
  for (const doc of snap.docs) {
    batch.delete(doc.ref);
    if (++n % 400 === 0) { await batch.commit(); batch = db.batch(); }
  }
  await batch.commit();
  return snap.size;
}

async function main() {
  const pid = projectId();
  if (!pid) throw new Error('No project id. Add .firebaserc or pass --project=your-project-id');
  initializeApp({ projectId: pid });
  const db = getFirestore();
  const auth = getAuth();
  console.log(`Project: ${pid}${EMULATOR ? ' (emulator)' : ''}`);

  const data = loadSampleData();
  const COLLECTIONS = ['users', 'children', 'sessions', 'requests', 'notes', 'feedback', 'announcements', 'inquiries', 'notifications', 'counters'];

  if (RESET) {
    for (const c of COLLECTIONS) console.log(`Deleted ${await deleteCollection(db, c)} from ${c}`);
  }

  for (const u of data.users) {
    const login = { uid: u.id, email: u.email, password: u.password, displayName: u.name, disabled: u.status === 'inactive' };
    const old = await auth.getUserByEmail(u.email).catch(() => null);
    if (old && old.uid !== u.id) {
      await auth.deleteUser(old.uid);
      await db.collection('users').doc(old.uid).delete();
      console.log(`Replaced old login ${u.email}`);
    }
    try {
      await auth.getUser(u.id);
      await auth.updateUser(u.id, { email: login.email, password: login.password, displayName: login.displayName, disabled: login.disabled });
      console.log(`Updated login  ${u.email}`);
    } catch (e) {
      if (e.code !== 'auth/user-not-found') throw e;
      await auth.createUser(login);
      console.log(`Created login  ${u.email}`);
    }
    delete u.password;
    if (!u.status) u.status = 'active';
  }

  const childById = Object.fromEntries(data.children.map((c) => [c.id, c]));
  const userById = Object.fromEntries(data.users.map((u) => [u.id, u]));
  data.notes.forEach((n) => { if (childById[n.childId]) n.parentId = childById[n.childId].parentId; });
  data.feedback.forEach((f) => {
    const p = f.parentId && userById[f.parentId];
    if (p && !f.anonymous) {
      f.parentFirst = p.name.split(' ')[0];
      const kid = data.children.find((c) => c.parentId === p.id);
      if (kid) f.childFirst = kid.firstName;
    }
  });

  for (const c of COLLECTIONS.filter((name) => name !== 'counters')) {
    const list = data[c] || [];
    for (let i = 0; i < list.length; i += 400) {
      const batch = db.batch();
      list.slice(i, i + 400).forEach((item) => batch.set(db.collection(c).doc(item.id), JSON.parse(JSON.stringify(item))));
      await batch.commit();
    }
    console.log(`Wrote ${list.length} ${c}`);
  }
  const prefixes = vm.runInContext('ID_PREFIX', sandbox);
  for (const [c, prefix] of Object.entries(prefixes)) {
    const re = new RegExp('^' + prefix + '_(\\d+)$');
    const sampleLast = (data[c] || []).reduce((m, x) => { const hit = re.exec(x.id); return hit ? Math.max(m, Number(hit[1])) : m; }, 0);
    const ref = db.collection('counters').doc(prefix);
    const now = (await ref.get()).data();
    const last = Math.max(sampleLast, now ? Number(now.last) || 0 : 0);
    await ref.set({ last });
  }
  console.log('Wrote counters');
  console.log('\nDone. Demo logins: ana@example.com / parent123, maria@stjude.test / therapist123, admin@stjude.test / admin123');
}

main().then(() => process.exit(0)).catch((e) => { console.error('\nSeeding failed:', e.message || e); process.exit(1); });
