/* =========================================================
   tools/seed.js: PUTS THE SAMPLE DATA INTO FIREBASE
   ---------------------------------------------------------
   Creates the demo logins (Firebase Authentication) and the
   sample data (Cloud Firestore) from js/data.js, the same
   sample data demo mode uses. Session dates are made relative
   to today, so run it again before a class demo.

   Usage (from this tools/ folder, after `npm install`):
     node seed.js                 add/refresh the sample data
     node seed.js --reset         delete ALL data first, then add it
     node seed.js --emulator      use the local Firebase emulators

   For the real project you need a service account key:
     Firebase console > Project settings > Service accounts >
     Generate new private key. Save it OUTSIDE the repo and run
       (Mac/Linux)  GOOGLE_APPLICATION_CREDENTIALS=/path/key.json node seed.js
       (Windows)    set GOOGLE_APPLICATION_CREDENTIALS=C:\path\key.json && node seed.js
   Never commit that key file.
   ========================================================= */

process.env.TZ = process.env.TZ || 'Asia/Manila'; // dates in the center's time zone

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

/** Runs js/utils.js and js/data.js like a browser would, and returns the sample data. */
function loadSampleData() {
  const sandbox = { console, Intl, Date, Math, JSON, I18n: { lang: 'en', t: (k) => k } };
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
  const COLLECTIONS = ['users', 'children', 'sessions', 'requests', 'notes', 'feedback', 'announcements', 'inquiries', 'notifications'];

  if (RESET) {
    for (const c of COLLECTIONS) console.log(`Deleted ${await deleteCollection(db, c)} from ${c}`);
  }

  // 1) Logins. The Firebase uid is the same as the sample id (p_ana, t_maria...),
  //    so every link between the sample records keeps working.
  for (const u of data.users) {
    const login = { uid: u.id, email: u.email, password: u.password, displayName: u.name, disabled: u.status === 'inactive' };
    try {
      await auth.getUser(u.id);
      await auth.updateUser(u.id, { email: login.email, password: login.password, displayName: login.displayName, disabled: login.disabled });
      console.log(`Updated login  ${u.email}`);
    } catch (e) {
      if (e.code !== 'auth/user-not-found') throw e;
      await auth.createUser(login);
      console.log(`Created login  ${u.email}`);
    }
    delete u.password; // passwords live only in Firebase Authentication
    if (!u.status) u.status = 'active';
  }

  // 2) Extra fields the cloud rules and landing page need.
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

  // 3) Documents.
  for (const c of COLLECTIONS) {
    const list = data[c] || [];
    for (let i = 0; i < list.length; i += 400) { // a batch holds at most 500 writes
      const batch = db.batch();
      list.slice(i, i + 400).forEach((item) => batch.set(db.collection(c).doc(item.id), JSON.parse(JSON.stringify(item))));
      await batch.commit();
    }
    console.log(`Wrote ${list.length} ${c}`);
  }
  console.log('\nDone. Demo logins: ana@example.com / parent123, maria@stjude.test / therapist123, admin@stjude.test / admin123');
}

main().then(() => process.exit(0)).catch((e) => { console.error('\nSeeding failed:', e.message || e); process.exit(1); });
