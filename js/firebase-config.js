/* =========================================================
   firebase-config.js: CONNECTS THE APP TO FIREBASE
   ---------------------------------------------------------
   null  = DEMO MODE. Data stays in this browser only
           (localStorage) and the sample accounts on the
           login page work. Nothing is shared between devices.
   {...} = CLOUD MODE. Logins use Firebase Authentication and
           data is saved in Cloud Firestore, shared by everyone.

   To turn on cloud mode, paste your web app's config from
   Firebase console > Project settings > Your apps > SDK setup
   (the "Config" option). These values are NOT secret: every
   website that uses Firebase sends them to the browser. What
   protects the data is firestore.rules.

   Testing on your own computer with the Firebase emulators?
   Run `firebase emulators:start` and open the app with
   ?emulator=1 at the end of the address (localhost only).
   ========================================================= */

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDL3LWIsHOEzgGiJNmR-rG5iu7p0piLghU',
  authDomain: 'care-connect-web-app.firebaseapp.com',
  projectId: 'care-connect-web-app',
  storageBucket: 'care-connect-web-app.firebasestorage.app',
  messagingSenderId: '1051374530027',
  appId: '1:1051374530027:web:d329fe58f07dd49e4a7dae',
  measurementId: 'G-KM3ZMGV31P'
};

/* Example of what it looks like (replace null above with your own):
const FIREBASE_CONFIG = {
  apiKey: 'AIza...',
  authDomain: 'care-connect-web-app.firebaseapp.com',
  projectId: 'care-connect-web-app',
  storageBucket: 'care-connect-web-app.firebasestorage.app',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abc123'
};
*/

/* Show the "sign in as Parent / Therapist / Admin" buttons on the login page.
   Keep true for the class demo (run tools/seed.js so those accounts exist in
   Firebase too). Set to false before real families use the app. */
const SHOW_DEMO_ACCOUNTS = true;

/* ---------- Real AI (Gemini through Firebase AI Logic) ----------
   Turn it on in Firebase console > AI Services > AI Logic > Get started,
   and pick the "Gemini Developer API" (free, no credit card).
   Without a cloud config, the AI uses its built-in sample answers. */
const AI_MODEL = 'gemini-3.5-flash-lite'; // fast, free-tier model; see firebase.google.com/docs/ai-logic/models

/* AI Logic is protected by App Check, so only this website can use your free
   AI quota. Paste the reCAPTCHA Enterprise site key from
   Firebase console > App Check > Apps > your web app. Leave '' to skip App Check
   (only if App Check is NOT enforced for AI Logic). */
const APP_CHECK_SITE_KEY = '';
