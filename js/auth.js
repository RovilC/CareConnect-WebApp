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

  function currentUser() {
    const id = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
    return id ? Store.users.get(id) : null;
  }

  /** @returns {{ ok: true, user } | { ok: false, error: string }} */
  function login(email, password, remember) {
    if (!email || !password) return { ok: false, error: 'auth.errRequired' };
    const user = Store.users.byEmail(email);
    if (!user || user.password !== password) return { ok: false, error: 'auth.errWrong' };
    if (user.status === 'inactive') return { ok: false, error: 'auth.errInactive' };
    (remember ? localStorage : sessionStorage).setItem(KEY, user.id);
    return { ok: true, user };
  }

  function logout() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  }

  /** Step 1: user enters their email. In the demo, the "emailed" code is shown on screen. */
  function requestReset(email) {
    if (!Utils.isValidEmail(email)) return { ok: false, error: 'auth.errEmail' };
    const user = Store.users.byEmail(email);
    if (!user) return { ok: false, error: 'auth.errNoAccount' };
    resetState = { email: user.email, code: String(Math.floor(100000 + Math.random() * 900000)) };
    return { ok: true, code: resetState.code };
  }

  /** Step 2: user enters the code and a new password. */
  function resetPassword(code, newPassword, confirm) {
    if (!resetState) return { ok: false, error: 'auth.errExpired' };
    if (code.trim() !== resetState.code) return { ok: false, error: 'auth.errCode' };
    const pwError = validatePassword(newPassword, confirm);
    if (pwError) return { ok: false, error: pwError };
    const user = Store.users.byEmail(resetState.email);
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
