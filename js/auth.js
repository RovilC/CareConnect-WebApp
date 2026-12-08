/* =========================================================
   auth.js: login, logout and password reset (DEMO ONLY)
   ---------------------------------------------------------
   Passwords are stored as plain text in the sample data so
   the demo works without a server. A real system must never
   do this. When you add a database, use its login service
   (e.g. Firebase Authentication), which stores passwords
   safely and sends real password-reset emails.
   ========================================================= */

const Auth = (() => {
  const KEY = 'careconnect-session';
  let resetState = null; // { email, code } while resetting a password

  const RESET_MINUTES = 10;   // a reset code stops working after this
  const RESET_TRIES = 5;      // wrong codes allowed before starting over

  function currentUser() {
    const id = SafeStorage.get(KEY) || SafeStorage.get(KEY, 'session');
    if (!id) return null;
    const user = Store.users.get(id);
    // The account was deleted (e.g. demo data reset) or deactivated by the admin
    // after this person logged in: sign them out right away.
    if (!user || user.status === 'inactive') {
      logout();
      if (user) SafeStorage.set('cc-signout-reason', 'auth.errInactive', 'session');
      return null;
    }
    return user;
  }

  /** @returns {{ ok: true, user } | { ok: false, error: string }} */
  function login(email, password, remember) {
    if (!email || !password) return { ok: false, error: 'auth.errRequired' };
    const user = Store.users.byEmail(email);
    if (!user || user.password !== password) return { ok: false, error: 'auth.errWrong' };
    if (user.status === 'inactive') return { ok: false, error: 'auth.errInactive' };
    logout();
    SafeStorage.set(KEY, user.id, remember ? 'local' : 'session');
    return { ok: true, user };
  }

  /** Signs out and forgets everything this person picked during the visit (child, open note...). */
  function logout() {
    SafeStorage.remove(KEY);
    SafeStorage.remove(KEY, 'session');
    ['cc-child', 'cc-note-session', 'cc-open-request'].forEach((k) => SafeStorage.remove(k, 'session'));
  }

  /** Step 1: user enters their email. In the demo, the "emailed" code is shown on screen. */
  function requestReset(email) {
    if (!Utils.isValidEmail(String(email || '').trim())) return { ok: false, error: 'auth.errEmail' };
    const user = Store.users.byEmail(email);
    if (!user) return { ok: false, error: 'auth.errNoAccount' };
    resetState = { email: user.email, code: String(Math.floor(100000 + Math.random() * 900000)), expires: Date.now() + RESET_MINUTES * 60000, tries: 0 };
    return { ok: true, code: resetState.code };
  }

  /** Step 2: user enters the code and a new password. */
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

  /** Returns an i18n error key, or null if the password is OK. */
  function validatePassword(pw, confirm) {
    if (!pw || pw.length < 8) return 'auth.errPwShort';
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'auth.errPwMix';
    if (confirm !== undefined && pw !== confirm) return 'auth.errPwMatch';
    return null;
  }

  return { currentUser, login, logout, requestReset, resetPassword, validatePassword };
})();
