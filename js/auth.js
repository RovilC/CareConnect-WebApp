// Sign in, sign out, passwords and new accounts (demo: browser storage, cloud: Firebase Authentication).
const Auth = (() => {
  const CLOUD = Store.isCloud;
  const KEY = 'careconnect-session';
  let signingOut = false;
  let resetState = null;

  const RESET_MINUTES = 10;
  const RESET_TRIES = 5;

  function firebaseError(e, fallback = 'error.generic') {
    const code = (e && e.code) || '';
    if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials', 'auth/invalid-email'].includes(code)) return 'auth.errWrong';
    if (code === 'auth/too-many-requests') return 'auth.errTooMany';
    if (code === 'auth/network-request-failed') return 'error.network';
    if (code === 'auth/email-already-in-use') return 'form.emailTaken';
    if (code === 'auth/weak-password') return 'auth.errPwShort';
    if (code === 'auth/user-disabled') return 'auth.errInactive';
    if (code === 'auth/requires-recent-login') return 'auth.errRelogin';
    console.error(e);
    return fallback;
  }

  function clearVisit() {
    ['cc-child', 'cc-note-session', 'cc-open-request'].forEach((k) => SafeStorage.remove(k, 'session'));
  }

  function currentUser() {
    const id = CLOUD ? Store.cloudUid() : (SafeStorage.get(KEY) || SafeStorage.get(KEY, 'session'));
    if (!id) return null;
    const user = Store.users.get(id);
    if (!user || user.status === 'inactive') {
      if (user) SafeStorage.set('cc-signout-reason', 'auth.errInactive', 'session');
      if (CLOUD) {
        if (!signingOut) { signingOut = true; logout().then(() => location.reload()); }
      } else {
        logout();
      }
      return null;
    }
    return user;
  }

  async function login(email, password, remember) {
    email = String(email || '').trim();
    if (!email || !password) return { ok: false, error: 'auth.errRequired' };
    if (!CLOUD) {
      const user = Store.users.byEmail(email);
      if (!user || user.password !== password) return { ok: false, error: 'auth.errWrong' };
      if (user.status === 'inactive') return { ok: false, error: 'auth.errInactive' };
      logout();
      SafeStorage.set(KEY, user.id, remember ? 'local' : 'session');
      return { ok: true, user };
    }
    Store.holdReload(true);
    try {
      const P = firebase.auth.Auth.Persistence;
      await Cloud.auth.setPersistence(remember ? P.LOCAL : P.SESSION);
      const cred = await Cloud.auth.signInWithEmailAndPassword(email, password);
      const snap = await Cloud.db.collection('users').doc(cred.user.uid).get();
      const user = snap.exists ? { ...snap.data(), id: snap.id } : null;
      if (!user) { await Cloud.auth.signOut(); return { ok: false, error: 'auth.errNoProfile' }; }
      if (user.status === 'inactive') { await Cloud.auth.signOut(); return { ok: false, error: 'auth.errInactive' }; }
      clearVisit();
      return { ok: true, user };
    } catch (e) {
      return { ok: false, error: firebaseError(e) };
    } finally {
      Store.holdReload(false);
    }
  }

  function logout() {
    SafeStorage.remove(KEY);
    SafeStorage.remove(KEY, 'session');
    clearVisit();
    if (!CLOUD || !Cloud.auth) return Promise.resolve();
    Store.holdReload(true);
    return Cloud.auth.signOut().catch((e) => console.error(e));
  }

  async function requestReset(email) {
    email = String(email || '').trim();
    if (!Utils.isValidEmail(email)) return { ok: false, error: 'auth.errEmail' };
    if (CLOUD) {
      try {
        await Cloud.auth.sendPasswordResetEmail(email);
      } catch (e) {
        if (e.code !== 'auth/user-not-found') return { ok: false, error: firebaseError(e) };
      }
      return { ok: true, emailed: true };
    }
    const user = Store.users.byEmail(email);
    if (!user) return { ok: false, error: 'auth.errNoAccount' };
    resetState = { email: user.email, code: String(Math.floor(100000 + Math.random() * 900000)), expires: Date.now() + RESET_MINUTES * 60000, tries: 0 };
    return { ok: true, code: resetState.code };
  }

  function resetPassword(code, newPassword, confirm) {
    if (!resetState || Date.now() > resetState.expires) { resetState = null; return { ok: false, error: 'auth.errExpired' }; }
    if (String(code || '').trim() !== resetState.code) {
      resetState.tries += 1;
      if (resetState.tries >= RESET_TRIES) { resetState = null; return { ok: false, error: 'auth.errTooManyTries' }; }
      return { ok: false, error: 'auth.errCode' };
    }
    const pwError = validatePassword(newPassword, confirm);
    if (pwError) return { ok: false, error: pwError };
    const user = Store.users.byEmail(resetState.email);
    if (!user) { resetState = null; return { ok: false, error: 'auth.errExpired' }; }
    if (user.password === newPassword) return { ok: false, error: 'auth.errPwSame' };
    Store.users.update(user.id, { password: newPassword });
    resetState = null;
    return { ok: true };
  }

  async function changePassword(user, oldPw, newPw, confirm) {
    const err = validatePassword(newPw, confirm);
    if (err) return { ok: false, field: err === 'auth.errPwMatch' ? 'confirm' : 'password', error: err };
    if (newPw === oldPw) return { ok: false, field: 'password', error: 'auth.errPwSame' };
    if (!CLOUD) {
      if (oldPw !== user.password) return { ok: false, field: 'old', error: 'auth.errWrongCurrent' };
      Store.users.update(user.id, { password: newPw });
      return { ok: true };
    }
    const fbUser = Cloud.auth.currentUser;
    if (!fbUser) return { ok: false, field: 'old', error: 'auth.errRelogin' };
    try {
      await fbUser.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(fbUser.email, oldPw || ''));
    } catch (e) {
      const key = firebaseError(e);
      return { ok: false, field: 'old', error: key === 'auth.errWrong' ? 'auth.errWrongCurrent' : key };
    }
    try {
      await fbUser.updatePassword(newPw);
      return { ok: true };
    } catch (e) {
      return { ok: false, field: 'password', error: firebaseError(e) };
    }
  }

  async function createAccount(data) {
    if (!CLOUD) return { ok: true, user: await Store.users.create(data) };
    try {
      const uid = await Cloud.newAccount(String(data.email).trim(), data.password);
      return { ok: true, user: await Store.users.create({ ...data, id: uid }) };
    } catch (e) {
      const key = firebaseError(e);
      return { ok: false, field: key === 'form.emailTaken' ? 'email' : key === 'auth.errPwShort' ? 'password' : null, error: key };
    }
  }

  function validatePassword(pw, confirm) {
    if (!pw || pw.length < 8) return 'auth.errPwShort';
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'auth.errPwMix';
    if (confirm !== undefined && pw !== confirm) return 'auth.errPwMatch';
    return null;
  }

  return { currentUser, login, logout, requestReset, resetPassword, changePassword, createAccount, validatePassword };
})();
