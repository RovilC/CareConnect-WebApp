/* =========================================================
   EXAMPLE ONLY (not used yet): serverless AI proxy for Netlify
   ---------------------------------------------------------
   Why: the AI API key must stay secret. Browser JavaScript is
   public, so the browser calls THIS function, and this
   function calls Google Gemini with the key.

   How to use later:
   1. Get a free API key at https://aistudio.google.com/
   2. Deploy the site on Netlify, move this folder to
      netlify/functions/ai.js at the project root.
   3. In Netlify > Site settings > Environment variables,
      add GEMINI_API_KEY = your key.
   4. In js/ai.js set AI_CONFIG.mode = 'live'.

   Check Google's docs for the current free model name.
   ========================================================= */

const MODEL = 'gemini-2.5-flash';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };

  try {
    const { system, prompt } = JSON.parse(event.body || '{}');
    if (!prompt || prompt.length > 20000) return { statusCode: 400, body: 'Bad request' };

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system || '' }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      }
    );
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: 'AI request failed' }) };
  }
};
