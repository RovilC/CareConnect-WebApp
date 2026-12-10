// Firebase setup. ?emulator=1 uses the local emulators and ?demo=1 forces demo mode (localhost only).
const Cloud = (() => {
  const params = new URLSearchParams(location.search);
  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const useEmulator = isLocalHost && params.get('emulator') === '1';
  const forceDemo = isLocalHost && params.get('demo') === '1';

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
      for (const f of SDK) await loadScript('js/vendor/firebase/' + f);
      firebase.initializeApp(config);
      api.auth = firebase.auth();
      api.db = firebase.firestore();
      api.db.settings({ ignoreUndefinedProperties: true, merge: true });
      if (useEmulator) {
        api.auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
        api.db.useEmulator('127.0.0.1', 8080);
      }
      try { await api.db.enablePersistence({ synchronizeTabs: true }); } catch (e) { console.warn('Offline copy not available:', e.code || e); }
      return true;
    })();
    return startPromise;
  }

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
