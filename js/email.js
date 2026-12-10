/* =========================================================
   email.js: SENDS EMAILS WITH EMAILJS
   ---------------------------------------------------------
   Used by the admin's Inquiries tab to answer families who
   wrote from the public page. Talks to the EmailJS REST API
   directly, so no extra library is needed.

   The email's look is the template in your EmailJS account
   (see docs/emailjs-template.html). These are the values it
   can use: {{to_name}} {{to_email}} {{subject}} {{topic}}
   {{reply_message}} {{{reply_html}}} {{original_message}}
   {{center_name}} {{center_phone}} {{center_email}}
   {{center_address}} {{logo_url}} {{site_url}} {{admin_name}}
   ========================================================= */

const Email = (() => {
  const cfg = typeof EMAILJS_CONFIG === 'object' && EMAILJS_CONFIG ? EMAILJS_CONFIG : {};
  const configured = !!(cfg.serviceId && cfg.templateId && cfg.publicKey);
  /** Real emails only go out in cloud mode. Demo mode only pretends, so the
      sample inquiries (fake addresses) never use up the monthly emails. */
  const live = configured && Cloud.enabled;
  const API = 'https://api.emailjs.com/api/v1.0/email/send';
  const SITE = 'https://care-connect-web-app.web.app';

  const escHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Sends one reply. Resolves { ok: true, demo? } or { ok: false, error }. */
  async function sendInquiryReply(inquiry, text, adminName) {
    if (!configured) return { ok: false, error: 'inq.emailOff' };
    if (!live) {
      await new Promise((r) => setTimeout(r, 600));
      return { ok: true, demo: true };
    }
    if (!navigator.onLine) return { ok: false, error: 'error.network' };
    const topic = I18n.t('inq.topic.' + inquiry.topic);
    const params = {
      to_name: inquiry.name,
      to_email: inquiry.email,
      subject: `${CENTER.name}: ${topic}`,
      topic,
      reply_message: text,
      reply_html: escHtml(text).replace(/\r?\n/g, '<br>'),
      original_message: inquiry.message,
      center_name: CENTER.name,
      center_phone: CENTER.phone,
      center_email: CENTER.email,
      center_address: CENTER.address,
      logo_url: SITE + '/assets/img/logo.jpg',
      site_url: SITE,
      admin_name: adminName || ''
    };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service_id: cfg.serviceId, template_id: cfg.templateId, user_id: cfg.publicKey, template_params: params }),
        signal: controller.signal
      });
      if (res.ok) return { ok: true };
      const detail = await res.text().catch(() => '');
      console.error('EmailJS error', res.status, detail);
      if (res.status === 429 || /limit|quota/i.test(detail)) return { ok: false, error: 'inq.emailLimit' };
      return { ok: false, error: 'inq.emailFailed' };
    } catch (e) {
      console.error('EmailJS error', e);
      return { ok: false, error: e.name === 'AbortError' ? 'inq.emailTimeout' : 'error.network' };
    } finally {
      clearTimeout(timer);
    }
  }

  return { configured, live, sendInquiryReply };
})();
