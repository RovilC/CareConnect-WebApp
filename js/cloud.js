/* =========================================================
   cloud.js: STARTS FIREBASE (only in cloud mode)
   ---------------------------------------------------------
   Decides whether the app runs in demo mode (browser storage)
   or cloud mode (Firebase), loads the Firebase files only when
   they are needed, and gives store.js and auth.js what they use:
     Cloud.enabled      true in cloud mode
     Cloud.start()      loads Firebase, resolves when ready
     Cloud.auth / Cloud.db
     Cloud.newAccount() creates a login without signing the
                        admin out (uses a second Firebase app)
   ========================================================= */

const Cloud = (() => {
  const params = new URLSearchParams(location.search);
  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  /** Local testing against the Firebase emulators: add ?emulator=1 to the address. */
  const useEmulator = isLocalHost && params.get('emulator') === '1';
  /** Local testing in demo mode (browser storage) even though a config is set: ?demo=1 */
  const forceDemo = isLocalHost && params.get('demo') === '1';

  // The emulators always use the "demo-careconnect" project, so a local test can
  // never touch the real database.
  const config = useEmulator
    ? { apiKey: 'demo-key', authDomain: 'demo-careconnect.firebaseapp.com', projectId: 'demo-careconnect', appId: 'demo-app' }
    : forceDemo ? null : FIREBASE_CONFIG;
  const enabled = !!(config && config.projectId);

  const SDK = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'];
  let startPromise = null;
  let secondary = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }

  async function start() {
    if (!enabled) return false;
    if (startPromise) return startPromise;
    startPromise = (async () => {
      // One after the other: auth and firestore need firebase-app first.
      for (const f of SDK) await loadScript('js/vendor/firebase/' + f);
      firebase.initializeApp(config);
      api.auth = firebase.auth();
      api.db = firebase.firestore();
      // Lets the code save objects that have some fields left empty (undefined).
      api.db.settings({ ignoreUndefinedProperties: true, merge: true });
      if (useEmulator) {
        api.auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
        api.db.useEmulator('127.0.0.1', 8080);
      }
      // Keeps a copy on the device so the app still opens offline. Not every browser allows it.
      try { await api.db.enablePersistence({ synchronizeTabs: true }); } catch (e) { console.warn('Offline copy not available:', e.code || e); }
      return true;
    })();
    return startPromise;
  }

  /** Creates a Firebase login for someone else (admin adding an account). Returns the new uid. */
  async function newAccount(email, password) {
    await start();
    if (!secondary) {
      secondary = firebase.initializeApp(config, 'account-maker');
      if (useEmulator) secondary.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
      await secondary.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    }
    const cred = await secondary.auth().createUserWithEmailAndPassword(email, password);
    const uid = cred.user.uid;
    await secondary.auth().signOut();
    return uid;
  }

  const api = { enabled, useEmulator, config, start, newAccount, auth: null, db: null };
  return api;
})();
