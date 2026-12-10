// Real AI: Gemini through Firebase AI Logic (used by ai.js in cloud mode).
import { initializeApp } from './vendor/firebase/firebase-app.js';
import { getAI, getGenerativeModel, GoogleAIBackend } from './vendor/firebase/firebase-ai.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from './vendor/firebase/firebase-app-check.js';

let ai = null;

function setup() {
  if (ai) return ai;
  const app = initializeApp(Cloud.config, 'careconnect-ai');
  if (typeof APP_CHECK_SITE_KEY === 'string' && APP_CHECK_SITE_KEY) {
    if (Cloud.useEmulator || ['localhost', '127.0.0.1'].includes(location.hostname)) {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}

export async function generate(system, prompt) {
  const model = getGenerativeModel(setup(), {
    model: (typeof AI_MODEL === 'string' && AI_MODEL) || 'gemini-3.5-flash-lite',
    systemInstruction: system,
    generationConfig: { temperature: 0.4, maxOutputTokens: 800 }
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}
