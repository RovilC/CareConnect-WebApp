/* =========================================================
   ai-firebase.mjs: REAL AI THROUGH FIREBASE AI LOGIC
   ---------------------------------------------------------
   Calls Google Gemini through Firebase AI Logic. There's no
   server to run and no API key in the code: Firebase holds
   the Gemini key, and App Check (reCAPTCHA) proves requests
   come from this website. Loaded by ai.js only in cloud mode.
   Settings are in js/firebase-config.js (AI_MODEL,
   APP_CHECK_SITE_KEY).
   ========================================================= */

import { initializeApp } from './vendor/firebase/firebase-app.js';
import { getAI, getGenerativeModel, GoogleAIBackend } from './vendor/firebase/firebase-ai.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from './vendor/firebase/firebase-app-check.js';

let ai = null;

function setup() {
  if (ai) return ai;
  // A separate Firebase "app" for AI (the rest of the site uses the compat SDK).
  const app = initializeApp(Cloud.config, 'careconnect-ai');
  if (typeof APP_CHECK_SITE_KEY === 'string' && APP_CHECK_SITE_KEY) {
    if (Cloud.useEmulator || ['localhost', '127.0.0.1'].includes(location.hostname)) {
      // Local testing: Firebase prints a debug token in the console. Register it in
      // Firebase console > App Check > Apps > Manage debug tokens.
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}

/** Sends one prompt to Gemini and returns its text answer. Throws on any problem. */
export async function generate(system, prompt) {
  const model = getGenerativeModel(setup(), {
    model: (typeof AI_MODEL === 'string' && AI_MODEL) || 'gemini-3.5-flash-lite',
    systemInstruction: system,
    generationConfig: { temperature: 0.4, maxOutputTokens: 800 }
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}
