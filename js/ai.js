/* =========================================================
   ai.js: AI FEATURES (emerging technology)
   ---------------------------------------------------------
   Three features use AI:
     1. Parent chatbot           -> AI.chat()
     2. Progress summaries       -> AI.summarize()
     3. Smart scheduling (rank)  -> AI.rankSlots()

   MODE 'mock' (default): answers are made by simple rules in
   this file, so the demo works offline with no API key.

   MODE 'firebase' (cloud mode): real Google Gemini through
   Firebase AI Logic (js/ai-firebase.mjs). No server needed.

   MODE 'live': calls a real LLM through YOUR serverless
   function instead. See
   serverless-example/netlify/functions/ai.js and the README.
   NEVER put an API key in this file: anyone can read browser JS.
   ========================================================= */

const AI_CONFIG = {
  // 'firebase' = real Gemini through Firebase AI Logic (used automatically in cloud mode)
  // 'live'     = real AI through your own serverless function (endpoint below)
  // 'mock'     = built-in sample answers (demo mode, no internet needed)
  mode: (typeof Cloud !== 'undefined' && Cloud.enabled) ? 'firebase' : 'mock',
  endpoint: '/.netlify/functions/ai', // only for 'live'
  timeoutMs: 15000                     // give up on the AI after 15 seconds
};

const AI = (() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = () => I18n.lang;
  const progName = (code) => (PROGRAMS.find((p) => p.code === code) || {}).name || code;

  /** Sends a prompt to the serverless function. Only used in 'live' mode.
      Always returns a non-empty string, or throws. */
  async function callLLM(system, prompt) {
    if (!navigator.onLine) throw new Error('offline');
    if (AI_CONFIG.mode === 'firebase') {
      const { generate } = await import('./ai-firebase.mjs');
      const text = await Promise.race([
        generate(system, prompt),
        wait(AI_CONFIG.timeoutMs).then(() => { throw new Error('AI timed out'); })
      ]);
      if (typeof text !== 'string' || !text.trim()) throw new Error('AI sent an empty answer');
      return text.trim();
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs) : null;
    try {
      const res = await fetch(AI_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system, prompt }),
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) throw new Error('AI request failed: ' + res.status);
      const data = await res.json();
      if (!data || typeof data.text !== 'string' || !data.text.trim()) throw new Error('AI sent an empty answer');
      return data.text.trim();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Tries the real AI; if it fails (offline, timeout, bad answer), uses the built-in rules
      so the feature still works. `fallbackUsed` tells the screen to say so. */
  let fallbackUsed = false;
  async function liveOrFallback(liveFn, mockFn) {
    fallbackUsed = false;
    if (AI_CONFIG.mode === 'mock') {
      return mockFn();
    }
    try {
      return await liveFn();
    } catch (e) {
      console.warn('AI unavailable, using basic answers instead:', e);
      fallbackUsed = true;
      return mockFn();
    }
  }

  /* ---------------------------------------------------------
     1) PARENT CHATBOT
     The bot only knows the logged-in parent's own children,
     the center's info, and the programs. It never gives
     medical advice.
     --------------------------------------------------------- */

  /** Facts the chatbot is allowed to use, for one parent. */
  function parentContext(user) {
    const kids = Store.children.ofParent(user.id);
    return kids.map((c) => {
      const upcoming = Store.sessions.upcomingOfChild(c.id).slice(0, 5).map((s) => ({
        date: s.date, start: s.start, end: s.end, program: progName(s.program),
        therapist: (Store.users.get(s.therapistId) || {}).name, status: s.status
      }));
      const summary = Store.notes.latestApprovedForChild(c.id);
      return { name: c.firstName, programs: (c.programs || []).map(progName), upcoming, latestSummary: summary ? summary.summary : null };
    });
  }

  async function chat(message, user) {
    return liveOrFallback(() => liveChat(message, user), async () => { await wait(500); return mockChat(message, user); });
  }

  function liveChat(message, user) {
    const system = `You are the CareConnect assistant for ${CENTER.name}, a child therapy center in the Philippines.
Answer the parent briefly and kindly in ${L() === 'fil' ? 'Filipino (Tagalog)' : 'English'}.
Use ONLY the facts given. If you don't know, tell them to contact the center at ${CENTER.phone}.
Never give medical advice or diagnoses; suggest asking their child's therapist instead.
To cancel or request sessions, tell them to use the Schedule page (cancel at least ${CENTER.cancelCutoffHours} hours before).`;
    const facts = { today: Utils.today(), center: CENTER, programs: PROGRAMS.map((p) => ({ name: p.name, about: p.desc.en })), children: parentContext(user) };
    return callLLM(system, `FACTS:\n${JSON.stringify(facts)}\n\nPARENT: ${message}`);
  }

  function mockChat(message, user) {
    const m = message.toLowerCase();
    const fil = L() === 'fil';
    const kids = Store.children.ofParent(user.id);
    const named = kids.filter((c) => m.includes(c.firstName.toLowerCase()));
    const targets = named.length ? named : kids;
    // Match words from their start, so "which" doesn't count as "hi" and "this" doesn't count as "hi".
    const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const has = (...words) => words.some((w) => new RegExp('(^|[^a-z\u00C0-\u024F])' + escapeRe(w)).test(m));
    // Whole words only (for short words like "hi").
    const hasWord = (...words) => words.some((w) => new RegExp('(^|[^a-z])' + escapeRe(w) + '($|[^a-z])').test(m));

    if (has('medicine', 'gamot', 'diagnos', 'sick', 'sakit', 'fever', 'lagnat', 'therapy plan', 'medical')) {
      return fil
        ? 'Hindi ako makapagbibigay ng payong medikal. Pakikausap ang therapist ng iyong anak o ang inyong doktor para dito.'
        : 'I can’t give medical advice. Please talk to your child’s therapist or doctor about this.';
    }

    if (has('cancel', 'kansel')) {
      return fil
        ? `Para magkansela: pumunta sa Iskedyul, hanapin ang sesyon, at pindutin ang “Kanselahin”. Kailangang ${CENTER.cancelCutoffHours} oras o higit pa bago ang sesyon. Aaprubahan ito ng admin at makakatanggap ka ng abiso.`
        : `To cancel: open Schedule, find the session and tap “Cancel”. You need to cancel at least ${CENTER.cancelCutoffHours} hours before. The admin approves it and you’ll get a notification.`;
    }

    if (has('request', 'reschedule', 'book', 'add a session', 'humiling', 'ilipat', 'bagong sesyon', 'dagdag')) {
      return fil
        ? 'Para humiling ng sesyon: pumunta sa Iskedyul at pindutin ang “Humiling ng sesyon”. Pumili ng programa at gustong oras, at magmumungkahi ang AI ng mga bakanteng oras na walang banggaan.'
        : 'To request a session: open Schedule and tap “Request a session”. Pick the program and preferred time, and AI will suggest open slots with no conflicts.';
    }

    if (has('progress', 'summary', 'progreso', 'buod', 'how is', 'how was', 'kumusta si', 'improve')) {
      const lines = targets.map((c) => {
        const n = Store.notes.latestApprovedForChild(c.id);
        if (!n) return fil ? `Wala pang buod para kay ${c.firstName}.` : `No summary yet for ${c.firstName}.`;
        return `${c.firstName}: ${n.summary}`;
      });
      return lines.join('\n\n');
    }

    const prog = PROGRAMS.find((p) => m.includes(p.name.toLowerCase()) || m.includes(p.code.toLowerCase()) ||
      (p.code === 'PG' && m.includes('playgroup')) || (p.code === 'LCD' && (m.includes('speech') || m.includes('language'))) ||
      (p.code === 'SR' && m.includes('school')) || (p.code === 'ABA' && m.includes('behavior')));
    if (prog || has('program', 'programa', 'offer', 'service')) {
      const list = prog ? [prog] : PROGRAMS;
      return list.map((p) => `${p.name}: ${p.desc[L()]}`).join('\n\n');
    }

    if (has('therapist', 'teacher', 'sino') || hasWord('who')) {
      return targets.map((c) => {
        const ids = [...new Set(Store.sessions.ofChild(c.id).map((s) => s.therapistId))];
        const names = ids.map((id) => (Store.users.get(id) || {}).name).filter(Boolean).join(', ');
        return fil ? `Mga therapist ni ${c.firstName}: ${names}.` : `${c.firstName}’s therapists: ${names}.`;
      }).join('\n');
    }

    // ("bukas" means both "open" and "tomorrow"; it is treated as "tomorrow" below.)
    if (has('hour', 'open', 'oras', 'address', 'where', 'saan', 'contact', 'phone', 'number', 'numero', 'tawag')) {
      return fil
        ? `Bukas ang center Lunes hanggang Sabado, ${Utils.formatTime(CENTER.openTime)} hanggang ${Utils.formatTime(CENTER.closeTime)}. Maaari kang tumawag sa ${CENTER.phone}.`
        : `The center is open Monday to Saturday, ${Utils.formatTime(CENTER.openTime)} to ${Utils.formatTime(CENTER.closeTime)}. You can call ${CENTER.phone}.`;
    }

    if (has('next', 'susunod', 'kailan', 'when', 'what time', 'what day', 'which day', 'attend', 'pasok', 'schedule', 'iskedyul', 'session', 'sesyon', 'today', 'ngayon', 'tomorrow', 'bukas')) {
      return targets.map((c) => {
        const next = Store.sessions.upcomingOfChild(c.id)[0];
        if (!next) return fil ? `Walang paparating na sesyon si ${c.firstName}.` : `${c.firstName} has no upcoming sessions.`;
        const th = (Store.users.get(next.therapistId) || {}).name;
        const when = `${Utils.formatDate(next.date)}, ${Utils.formatTime(next.start)}`;
        return fil
          ? `Ang susunod na sesyon ni ${c.firstName}: ${when}, ${progName(next.program)} kasama si ${th}.`
          : `${c.firstName}’s next session: ${when}, ${progName(next.program)} with ${th}.`;
      }).join('\n');
    }

    if (hasWord('hi', 'hey', 'hello', 'kumusta', 'good morning', 'good afternoon', 'magandang', 'thanks', 'thank you', 'salamat')) {
      return fil ? 'Walang anuman! Ano pa ang maitutulong ko?' : 'Happy to help! What else would you like to know?';
    }

    return fil
      ? `Pasensya, hindi ko pa alam ang sagot diyan. Maaari mo akong tanungin tungkol sa iskedyul, programa, pagkansela, o progreso. Para sa iba pa, tumawag sa ${CENTER.phone}.`
      : `Sorry, I don’t know that yet. You can ask me about schedules, programs, cancelling, or progress. For anything else, call the center at ${CENTER.phone}.`;
  }

  /* ---------------------------------------------------------
     2) PROGRESS SUMMARY
     Turns a therapist's short clinical notes into a friendly
     summary for parents. The therapist must approve it first.
     --------------------------------------------------------- */
  async function summarize({ noteText, child, therapist, program }) {
    return liveOrFallback(
      () => liveSummary({ noteText, child, therapist, program }),
      async () => { await wait(900); return mockSummary({ noteText, child, therapist, program }); }
    );
  }

  function liveSummary({ noteText, child, therapist, program }) {
    const system = `You write short, warm progress updates for parents of children in therapy.
Write 3-4 simple sentences in ${L() === 'fil' ? 'Filipino (Tagalog)' : 'English'}. No jargon, no diagnosis, no medical advice.
Mention one thing that went well, one thing still being worked on, and end with one simple at-home activity.`;
    return callLLM(system, `Child: ${child.firstName}\nProgram: ${progName(program)}\nTherapist: ${therapist.name}\nTherapist notes: ${noteText}`);
  }

  function mockSummary({ noteText, child, therapist, program }) {
    const fil = L() === 'fil';
    // Make shorthand friendlier: "x3" -> "3 times", "w/" -> "with", "7/10 trials" -> "7 out of 10 tries"
    const clean = (s) => s
      .replace(/(\d+)\s*\/\s*(\d+)\s*trials?/gi, '$1 out of $2 tries')
      .replace(/\bx(\d+)\b/gi, '$1 times')
      .replace(/\bw\//gi, 'with ')
      .replace(/\s+/g, ' ').trim();
    // Split into sentences. (No regex "lookbehind" here: older iPhones can't read it.)
    const parts = noteText.replace(/\.\s+/g, '.\n').split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const homeIdx = parts.findIndex((p) => /^home\s*:/i.test(p));
    const home = homeIdx >= 0 ? clean(parts.splice(homeIdx, 1)[0].replace(/^home\s*:\s*/i, '')).replace(/\.$/, '') : '';
    const points = parts.slice(0, 3).map((p) => clean(p).replace(/\.$/, '')).map((p) => p.charAt(0).toLowerCase() + p.slice(1));

    if (fil) {
      return `Nagkaroon si ${child.firstName} ng sesyon sa ${progName(program)} kasama si ${therapist.name}. ` +
        (points.length ? `Ayon sa therapist: ${points.join('; ')}. ` : '') +
        (home ? `Subukan sa bahay: ${home}.` : 'Patuloy na suportahan ang mga natutunan niya sa bahay.');
    }
    const joined = points.length > 1 ? points.slice(0, -1).join(', ') + ', and ' + points[points.length - 1] : points[0];
    return `${child.firstName} had a good ${progName(program)} session with ${therapist.name}. ` +
      (joined ? `Today ${child.firstName} ${joined.replace(/^(he|she)\s/i, '')}. ` : '') +
      (home ? `At home, try this: ${home}.` : 'Keep practicing what was learned at home.');
  }

  /* ---------------------------------------------------------
     3) SMART SCHEDULING
     Scheduling.findFreeSlots() finds slots with no conflicts.
     AI picks the best 3 and says why.
     --------------------------------------------------------- */
  async function rankSlots({ slots, childId, program }) {
    if (!slots.length) return [];
    return liveOrFallback(
      () => liveRank({ slots, childId, program }),
      async () => { await wait(700); return mockRank({ slots, childId, program }); }
    );
  }

  async function liveRank({ slots, childId, program }) {
    const history = Store.sessions.ofChild(childId).filter((s) => s.program === program).map((s) => ({ date: s.date, start: s.start, therapistId: s.therapistId }));
    const loads = {};
    slots.forEach((s) => { loads[s.therapistId] = Scheduling.therapistLoad(s.therapistId, s.date); });
    const system = `You help schedule therapy sessions. Pick the best 3 slots from SLOTS. Prefer the child's usual time and therapist, sooner dates, and therapists with lighter weekly load.
Reply ONLY with JSON: [{"index": number, "reason": "one short sentence in ${L() === 'fil' ? 'Filipino' : 'English'}"}]`;
    const text = await callLLM(system, JSON.stringify({ slots: slots.slice(0, 40), history, therapistLoads: loads }));
    const offered = slots.slice(0, 40);
    const picks = JSON.parse(text.replace(/```json|```/g, '').trim()); // bad JSON throws -> basic ranking is used
    if (!Array.isArray(picks)) throw new Error('AI ranking was not a list');
    const used = new Set();
    const ranked = picks
      .filter((p) => p && Number.isInteger(p.index) && p.index >= 0 && p.index < offered.length && !used.has(p.index) && used.add(p.index))
      .slice(0, 3)
      .map((p) => ({ ...offered[p.index], reason: String(p.reason || '').slice(0, 160) || (L() === 'fil' ? 'Walang banggaan' : 'No conflicts') }));
    if (!ranked.length) throw new Error('AI picked no valid slots');
    return ranked;
  }

  function mockRank({ slots, childId, program }) {
    const fil = L() === 'fil';
    const past = Store.sessions.ofChild(childId).filter((s) => s.program === program);
    const usualTimes = past.map((s) => s.start);
    const usualTherapists = past.map((s) => s.therapistId);
    const usualTime = mostCommon(usualTimes);
    const usualTherapist = mostCommon(usualTherapists);
    const today = Utils.today();

    const scored = slots.map((s) => {
      const daysAhead = (Utils.parseDate(s.date) - Utils.parseDate(today)) / 864e5;
      const load = Scheduling.therapistLoad(s.therapistId, s.date);
      let score = 20 - daysAhead * 1.2 - load * 0.4;
      const reasons = [];
      if (usualTime && s.start === usualTime) { score += 8; reasons.push(fil ? 'tugma sa karaniwang oras' : 'matches the usual time'); }
      if (usualTherapist && s.therapistId === usualTherapist) { score += 6; reasons.push(fil ? 'parehong therapist' : 'same therapist as usual'); }
      if (load <= 6) { score += 2; reasons.push(fil ? 'magaan ang iskedyul ng therapist' : 'therapist has a light week'); }
      if (daysAhead <= 4) reasons.push(fil ? 'malapit na petsa' : 'soon');
      return { ...s, score, reason: reasons.length ? capitalize(reasons.slice(0, 2).join(fil ? ' at ' : ' and ')) : (fil ? 'Walang banggaan' : 'No conflicts') };
    });
    scored.sort((a, b) => b.score - a.score);
    // Avoid three slots on the same day.
    const picked = [];
    for (const s of scored) {
      if (picked.filter((p) => p.date === s.date).length >= 1 && scored.length > 6) continue;
      picked.push(s);
      if (picked.length === 3) break;
    }
    return picked;
  }

  function mostCommon(list) {
    const counts = {};
    list.forEach((x) => { counts[x] = (counts[x] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null;
  }
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  return { chat, summarize, rankSlots, usedFallback: () => fallbackUsed };
})();
