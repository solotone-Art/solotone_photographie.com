/* =============================================================================
   email.js — booking emails through EmailJS (https://www.emailjs.com)
   Sends two emails for every booking:
     1. Studio notification  (EMAIL_CONFIG.studioTemplateId) — sent FIRST
     2. Client confirmation  (EMAIL_CONFIG.clientTemplateId) — only after the
        studio notification succeeds, so a client is never told a booking was
        received when the studio never got it.
   Only the EmailJS PUBLIC key is used in the browser. See README.md for the
   template variables and dashboard settings.
   ============================================================================= */
(function () {
  "use strict";

  const SP = (window.SP = window.SP || {});
  const TIMEOUT_MS = 20000;
  let initialised = false;

  function isConfigured() {
    return ["publicKey", "serviceId", "clientTemplateId", "studioTemplateId"].every(function (key) {
      return !SP.isPlaceholder(EMAIL_CONFIG[key]);
    });
  }

  function sdkLoaded() {
    return typeof window.emailjs !== "undefined" && typeof window.emailjs.send === "function";
  }

  function withTimeout(promise) {
    return new Promise(function (resolve, reject) {
      const t = setTimeout(function () { reject(new Error("Email service timed out")); }, TIMEOUT_MS);
      promise.then(
        function (v) { clearTimeout(t); resolve(v); },
        function (e) { clearTimeout(t); reject(e); }
      );
    });
  }

  /** Template variables shared by both emails. Names match the README templates. */
  function buildParams(b) {
    const studioEmail = SP.isPlaceholder(CONFIG.email) ? "" : CONFIG.email;
    return {
      studio_name: CONFIG.studioName,
      studio_email: studioEmail,
      studio_phone: SP.isPlaceholder(CONFIG.phone) ? "" : CONFIG.phone,
      studio_whatsapp: SP.isPlaceholder(CONFIG.whatsapp) ? "" : CONFIG.whatsapp,
      studio_address: SP.isPlaceholder(CONFIG.address) ? "" : CONFIG.address,

      booking_reference: b.reference,
      client_name: b.fullName,
      client_email: b.email,
      client_phone: b.phone,
      service: b.serviceName,
      package: b.packageName,
      date: b.dateLabel,
      time: b.timeLabel,
      location: b.location,
      people: b.people || "Not specified",
      message: b.message || "None",
      promo_code: b.promoCode || "None",
      original_price: b.pricing.originalLabel,
      discount: b.pricing.discountLabel,
      final_price: b.pricing.finalLabel,
      submitted_at: new Date().toLocaleString("en-GB")
    };
  }

  /**
   * Send both booking emails.
   * Resolves (never rejects) with:
   *   { studioSent: boolean, clientSent: boolean, reason: "ok" | "not-configured" | "sdk-missing" | "studio-failed" | "client-failed" }
   */
  async function sendBookingEmails(booking, onProgress) {
    const progress = typeof onProgress === "function" ? onProgress : function () {};

    if (!isConfigured()) {
      console.warn("[Solotone] Email is not configured. Add your EmailJS public key, service ID and template IDs to EMAIL_CONFIG in config/config.js.");
      return { studioSent: false, clientSent: false, reason: "not-configured" };
    }
    if (!sdkLoaded()) {
      console.error("[Solotone] The EmailJS script did not load (offline, blocked by an ad blocker, or the CDN is unreachable).");
      return { studioSent: false, clientSent: false, reason: "sdk-missing" };
    }
    const publicKey = String(EMAIL_CONFIG.publicKey || "").trim();
    const serviceId = String(EMAIL_CONFIG.serviceId || "").trim();
    const studioTemplateId = String(EMAIL_CONFIG.studioTemplateId || "").trim();
    const clientTemplateId = String(EMAIL_CONFIG.clientTemplateId || "").trim();

    if (!initialised) {
      try {
        window.emailjs.init({ publicKey: publicKey });
        initialised = true;
      } catch (err) {
        console.error("[Solotone] EmailJS initialisation failed:", describe(err));
        return { studioSent: false, clientSent: false, reason: "studio-failed" };
      }
    }

    const params = buildParams(booking);

    // 1) Studio notification
    progress("Sending your booking to the studio…");
    try {
      await withTimeout(window.emailjs.send(serviceId, studioTemplateId, Object.assign({}, params, {
        to_email: params.studio_email,
        to_name: CONFIG.studioName,
        reply_to: booking.email
      }), { publicKey: publicKey }));
    } catch (err) {
      console.error("[Solotone] Studio notification failed:", describe(err));
      return { studioSent: false, clientSent: false, reason: "studio-failed" };
    }

    // 2) Client confirmation
    progress("Sending your confirmation email…");
    try {
      await withTimeout(window.emailjs.send(serviceId, clientTemplateId, Object.assign({}, params, {
        to_email: booking.email,
        to_name: booking.fullName,
        reply_to: params.studio_email
      }), { publicKey: publicKey }));
    } catch (err) {
      console.error("[Solotone] Client confirmation failed:", describe(err));
      return { studioSent: true, clientSent: false, reason: "client-failed" };
    }

    return { studioSent: true, clientSent: true, reason: "ok" };
  }

  /** Non-sensitive description of an EmailJS error for the console. */
  function describe(err) {
    if (!err) return "unknown error";
    if (err.status || err.text) return "status " + err.status + " — " + err.text;
    return err.message || String(err);
  }

  SP.email = {
    isConfigured: isConfigured,
    sendBookingEmails: sendBookingEmails
  };
})();
