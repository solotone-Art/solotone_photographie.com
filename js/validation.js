/* =============================================================================
   validation.js — form validation rules and error display
   Client-side checks improve the experience and catch mistakes. They are NOT a
   security boundary: anything running in the browser can be bypassed, so the
   studio must still check each booking before confirming it (see README).
   ============================================================================= */
(function () {
  "use strict";

  const SP = (window.SP = window.SP || {});

  const NAME_RE = /^[\p{L}][\p{L}\s.'’-]{1,79}$/u;
  const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,}$/;
  const PHONE_RE = /^\+?\d{10,15}$/;

  /**
   * Find an accepted promo code (PROMO_CODES in config.js).
   * Capital letters and spaces are ignored. Returns the code as written in
   * config.js, or null when the code is not accepted.
   */
  function normaliseCode(v) {
    return String(v || "").toLowerCase().replace(/\s+/g, "");
  }
  function matchPromoCode(v) {
    const wanted = normaliseCode(v);
    if (!wanted || typeof PROMO_CODES === "undefined" || !Array.isArray(PROMO_CODES)) return null;
    for (let i = 0; i < PROMO_CODES.length; i++) {
      if (normaliseCode(PROMO_CODES[i]) === wanted) return PROMO_CODES[i];
    }
    return null;
  }

  /* Each rule returns "" when valid, or the message to show. */
  const rules = {
    fullName: function (v) {
      v = (v || "").trim();
      if (!v) return "Please enter your full name.";
      if (v.length < 2) return "Please enter your full name.";
      if (!NAME_RE.test(v)) return "Names can contain letters, spaces, apostrophes, full stops and hyphens.";
      return "";
    },
    email: function (v) {
      v = (v || "").trim();
      if (!v) return "Please enter your email address.";
      if (v.length > 120 || !EMAIL_RE.test(v)) return "Please enter a valid email address.";
      return "";
    },
    phone: function (v) {
      v = (v || "").trim();
      if (!v) return "Please enter your phone number.";
      const compact = v.replace(/[\s().-]/g, "");
      if (!PHONE_RE.test(compact)) return "Please enter a valid phone number, for example 0801 234 5678.";
      return "";
    },
    service: function (v) {
      if (!v) return "Please choose a service.";
      if (!Object.prototype.hasOwnProperty.call(SERVICES, v)) return "Please choose a service from the list.";
      return "";
    },
    package: function (v, ctx) {
      if (!ctx || !ctx.service || !SERVICES[ctx.service]) return "Please choose a service first.";
      if (!v) return "Please choose a package.";
      const found = SERVICES[ctx.service].packages.some(function (p) { return p.id === v; });
      return found ? "" : "Please choose a package from the list.";
    },
    date: function (v) {
      if (!v) return "Please choose a date.";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !SP.schedule || !SP.schedule.parse(v)) return "Please enter a valid date.";
      const s = SP.schedule;
      if (v < s.minDateISO()) {
        const days = bookingSettings.minimumNoticeDays;
        return days > 0
          ? "Please choose a date at least " + days + " day" + (days === 1 ? "" : "s") + " from today."
          : "Please choose a date from today onwards.";
      }
      if (v > s.maxDateISO()) return "Please choose a date within the next " + bookingSettings.maximumAdvanceDays + " days.";
      if (!s.isOpenDay(v)) return "The studio isn't open for bookings on " + s.weekdayName(v) + "s. Please choose another day.";
      return "";
    },
    time: function (v) {
      if (!v) return "Please choose a time.";
      if (!SP.schedule || SP.schedule.timeSlots().indexOf(v) === -1) return "Please choose a time from the list.";
      return "";
    },
    people: function (v, ctx) {
      if (!ctx || !ctx.askPeople || v === "" || v == null) return "";
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > bookingSettings.maxPeople) {
        return "Please enter a number of people between 1 and " + bookingSettings.maxPeople + ".";
      }
      return "";
    },
    message: function (v) {
      return (v || "").length > 1000 ? "Please keep your message under 1000 characters." : "";
    },
    promoCode: function (v) {
      v = (v || "").trim();
      if (!v) return ""; // optional field
      return matchPromoCode(v) ? "" : "This promo code isn't valid. Check the spelling, or clear the field to continue without a code.";
    }
  };

  /** Show or clear the message under one field. */
  function setFieldError(form, name, message) {
    const input = form.elements[name];
    const slot = form.querySelector('[data-error-for="' + name + '"]');
    const field = input && input.closest(".field");
    if (slot) slot.textContent = message || "";
    if (field) field.classList.toggle("has-error", Boolean(message));
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  /**
   * Validate the booking form.
   * data: plain object of values; ctx: { askPeople }.
   * Returns [{ name, message }] — empty when the form is valid.
   */
  function validateBooking(form, data, ctx) {
    const order = ["fullName", "email", "phone", "service", "package", "date", "time", "people", "message", "promoCode"];
    const errors = [];
    order.forEach(function (name) {
      const message = rules[name](data[name], { service: data.service, askPeople: ctx && ctx.askPeople });
      setFieldError(form, name, message);
      if (message) errors.push({ name: name, message: message });
    });
    return errors;
  }

  /** Summary at the top of the form, with links that move focus to each field. */
  function showSummary(alertEl, errors) {
    alertEl.textContent = "";
    if (!errors.length) { alertEl.hidden = true; return; }
    const intro = document.createElement("p");
    intro.textContent = errors.length === 1
      ? "Please correct 1 field before sending your booking request:"
      : "Please correct " + errors.length + " fields before sending your booking request:";
    const list = document.createElement("ul");
    errors.forEach(function (err) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#" + err.name;
      a.textContent = err.message;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        const target = document.getElementById(err.name);
        if (target) target.focus();
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    alertEl.appendChild(intro);
    alertEl.appendChild(list);
    alertEl.hidden = false;
  }

  SP.validation = {
    rules: rules,
    matchPromoCode: matchPromoCode,
    setFieldError: setFieldError,
    validateBooking: validateBooking,
    showSummary: showSummary
  };
})();
