/* =========================================================
   email-config.js: EMAILJS SETTINGS (inquiry replies)
   ---------------------------------------------------------
   The admin's replies to inquiries are sent with EmailJS
   (emailjs.com, free plan: about 200 emails a month).
   These three values are safe to publish: they only let this
   website send with the template you made. NEVER put the
   EmailJS Private Key here.

   In EmailJS, under Account > Security, allow only the site's
   own address (care-connect-web-app.web.app) so other websites
   can't use up the monthly emails.

   Leave publicKey empty ('') to turn email sending off: the
   Reply button then opens the admin's own email app instead.
   Demo mode (no Firebase) never sends real emails.
   ========================================================= */

const EMAILJS_CONFIG = {
  serviceId: 'service_7l5ya9f',
  templateId: 'template_iq246or',
  publicKey: 'JAFXNQr4UosGXF2t-'
};
