/* =============================================================================
   main.js — shared helpers and general site behaviour
   - Utilities used by the other scripts (window.SP namespace)
   - Business details from config.js written into the page
   - Navigation, mobile menu, header on scroll
   - Promotion visibility and countdown
   - Scroll reveals, image loading states, back-to-top, sticky mobile CTA
   - Contact page quick message (opens WhatsApp / email; nothing is stored)
   ============================================================================= */
(function () {
  "use strict";

  const SP = (window.SP = window.SP || {});
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------------
     UTILITIES
     --------------------------------------------------------------------------- */

  /** True for empty values and unedited placeholders like "[STUDIO EMAIL]" or "YOUR_PUBLIC_KEY". */
  SP.isPlaceholder = function (value) {
    if (value === undefined || value === null) return true;
    const v = String(value).trim();
    return v === "" || /^\[.*\]$/.test(v) || /^YOUR_/.test(v);
  };

  /** Escape text before it is ever placed inside HTML markup. */
  SP.escapeHTML = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  const moneyFormatter = new Intl.NumberFormat(CONFIG.locale || "en-NG", {
    style: "currency",
    currency: CONFIG.currency || "NGN",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0
  });

  /** 130000 -> "₦130,000" */
  SP.formatPrice = function (amount) {
    if (typeof amount !== "number" || !isFinite(amount)) return "Request quote";
    return moneyFormatter.format(amount);
  };

  /** "2026-12-05" -> "Saturday, 5 December 2026" (local date, no timezone shift). */
  SP.formatDate = function (iso) {
    const parts = String(iso || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return "";
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  };

  /** "14:00" -> "2:00 pm" */
  SP.formatTime = function (hhmm) {
    const m = /^(\d{2}):(\d{2})$/.exec(hhmm || "");
    if (!m) return "";
    let h = Number(m[1]);
    const suffix = h >= 12 ? "pm" : "am";
    h = h % 12 || 12;
    return h + ":" + m[2] + " " + suffix;
  };

  SP.phoneHref = function () {
    return SP.isPlaceholder(CONFIG.phone) ? null : "tel:" + String(CONFIG.phone).replace(/[^\d+]/g, "");
  };

  /** WhatsApp link with an optional pre-filled message, or null if no number is configured. */
  SP.whatsappUrl = function (text) {
    if (SP.isPlaceholder(CONFIG.whatsapp)) return null;
    const digits = String(CONFIG.whatsapp).replace(/\D/g, "");
    if (!digits) return null;
    return "https://wa.me/" + digits + (text ? "?text=" + encodeURIComponent(text) : "");
  };

  /** Disable a link that points at an unconfigured value, so it never goes nowhere silently. */
  SP.setLink = function (el, href, external) {
    if (!href) {
      el.setAttribute("href", "#");
      el.setAttribute("aria-disabled", "true");
      el.setAttribute("data-unconfigured", "");
      el.setAttribute("title", "Not set up yet — add this in config/config.js");
      return;
    }
    el.setAttribute("href", href);
    el.removeAttribute("aria-disabled");
    el.removeAttribute("data-unconfigured");
    el.removeAttribute("title");
    if (external) {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    }
  };

  /* ---------- Promotion state ---------- */
  SP.promo = {
    endsAt: function () {
      const t = Date.parse(promotion.endsAt);
      return isNaN(t) ? null : t;
    },
    /** Active in config AND not past its end date. */
    isLive: function () {
      if (typeof promotion === "undefined" || !promotion.active) return false;
      const end = SP.promo.endsAt();
      return end === null || Date.now() < end;
    },
    discount: function () {
      const d = Number(promotion.discount);
      return d > 0 && d < 100 ? d : 0;
    }
  };

  /* ---------- Image loading state ---------- */
  SP.watchImage = function (img) {
    const done = function () {
      img.classList.add("is-loaded");
      const frame = img.closest(".img-frame, .masonry__item");
      if (frame) frame.classList.add("is-loaded");
    };
    if (img.complete && img.naturalWidth > 0) done();
    else {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", function () {
        done();
        console.warn("[Solotone] Image not found:", img.getAttribute("src"));
      }, { once: true });
    }
  };

  /* ---------------------------------------------------------------------------
     CONFIG → PAGE
     --------------------------------------------------------------------------- */
  function bindConfig() {
    document.querySelectorAll("[data-config]").forEach(function (el) {
      const value = CONFIG[el.getAttribute("data-config")];
      if (value !== undefined) el.textContent = value;
    });

    const links = {
      email: function () { return SP.isPlaceholder(CONFIG.email) ? null : "mailto:" + CONFIG.email; },
      phone: SP.phoneHref,
      whatsapp: function () { return SP.whatsappUrl(CONFIG.whatsappGreeting); },
      map: function () { return SP.isPlaceholder(CONFIG.mapUrl) ? null : CONFIG.mapUrl; },
      instagram: function () { return SP.isPlaceholder(CONFIG.social.instagram) ? null : CONFIG.social.instagram; },
      facebook: function () { return SP.isPlaceholder(CONFIG.social.facebook) ? null : CONFIG.social.facebook; },
      tiktok: function () { return SP.isPlaceholder(CONFIG.social.tiktok) ? null : CONFIG.social.tiktok; }
    };
    const external = { whatsapp: true, map: true, instagram: true, facebook: true, tiktok: true };

    document.querySelectorAll("[data-link]").forEach(function (el) {
      const type = el.getAttribute("data-link");
      if (links[type]) SP.setLink(el, links[type](), external[type]);
    });

    // Placeholder links do nothing when clicked (instead of jumping to the top of the page)
    document.addEventListener("click", function (e) {
      const link = e.target.closest("[data-unconfigured]");
      if (link) {
        e.preventDefault();
        console.info("[Solotone] This link is not configured yet. Edit config/config.js.");
      }
    });

    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ---------------------------------------------------------------------------
     NAVIGATION
     --------------------------------------------------------------------------- */
  function initNavigation() {
    const header = document.querySelector("[data-header]");
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector("[data-nav]");
    if (!header || !toggle || !nav) return;

    const label = toggle.querySelector("[data-nav-toggle-label]");
    const outside = document.querySelectorAll("main, footer, .mobile-book, .to-top");

    function setOpen(open) {
      header.classList.toggle("is-open", open);
      header.classList.remove("is-hidden");
      toggle.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "Close menu" : "Open menu";
      document.body.classList.toggle("is-locked", open);
      outside.forEach(function (el) { el.inert = open; });
    }

    toggle.addEventListener("click", function () {
      setOpen(!header.classList.contains("is-open"));
    });

    // Close after choosing a link
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    const desktop = window.matchMedia("(min-width: 1024px)");
    desktop.addEventListener("change", function (mq) { if (mq.matches) setOpen(false); });

    // Header background after leaving the top; hide on scroll down, show on scroll up
    let lastY = window.scrollY;
    let ticking = false;
    let keepVisibleUntil = 0;
    // After an in-page link (menu, "Book now", etc.) keep the header in view during the jump
    document.addEventListener("click", function (e) {
      const a = e.target.closest('a[href*="#"]');
      if (a) { keepVisibleUntil = Date.now() + 1500; header.classList.remove("is-hidden"); }
    });
    function onScroll() {
      const y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 24);
      if (Date.now() < keepVisibleUntil) { lastY = y; ticking = false; return; }
      if (!header.classList.contains("is-open") && !header.contains(document.activeElement)) {
        header.classList.toggle("is-hidden", y > 500 && y > lastY + 4);
        if (y < lastY - 4) header.classList.remove("is-hidden");
      }
      lastY = y;
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
    onScroll();
  }

  /* ---------------------------------------------------------------------------
     PROMOTION + COUNTDOWN
     --------------------------------------------------------------------------- */
  function initPromotion() {
    const live = SP.promo.isLive();
    const pct = SP.promo.discount() + "%";

    document.querySelectorAll("[data-promo]").forEach(function (el) { el.hidden = !live; });
    if (!live) return;

    document.querySelectorAll("[data-promo-discount]").forEach(function (el) { el.textContent = pct; });
    document.querySelectorAll("[data-promo-number]").forEach(function (el) { el.textContent = String(SP.promo.discount()); });
    initCountUp();
    document.querySelectorAll("[data-promo-name]").forEach(function (el) { el.textContent = promotion.name; });
    document.querySelectorAll("[data-promo-terms]").forEach(function (el) { el.textContent = promotion.terms || ""; });

    const end = SP.promo.endsAt();
    const full = document.querySelector("[data-countdown]");
    const compact = document.querySelector("[data-countdown-compact]");
    if (!end || (!full && !compact)) return;

    const pad = function (n) { return String(n).padStart(2, "0"); };
    let timer = null;

    function tick() {
      const ms = end - Date.now();
      if (ms <= 0) {
        clearInterval(timer);
        // Offer has ended while the page was open: hide it and refresh prices
        document.querySelectorAll("[data-promo]").forEach(function (el) { el.hidden = true; });
        document.dispatchEvent(new CustomEvent("sp:promo-ended"));
        return;
      }
      const s = Math.floor(ms / 1000);
      const parts = {
        days: Math.floor(s / 86400),
        hours: Math.floor((s % 86400) / 3600),
        minutes: Math.floor((s % 3600) / 60),
        seconds: s % 60
      };
      if (full) {
        Object.keys(parts).forEach(function (k) {
          const node = full.querySelector('[data-cd="' + k + '"]');
          if (!node) return;
          const value = pad(parts[k]);
          if (node.textContent !== value) {
            node.textContent = value;
            // restart the "tick" animation on the digit that changed
            node.classList.remove("is-ticking");
            void node.offsetWidth;
            node.classList.add("is-ticking");
          }
        });
        full.setAttribute("aria-label",
          "Offer ends in " + parts.days + " days, " + parts.hours + " hours and " + parts.minutes + " minutes");
      }
      if (compact) {
        compact.textContent = "Ends in " + parts.days + "d " + pad(parts.hours) + "h " + pad(parts.minutes) + "m";
      }
    }
    tick();
    timer = setInterval(tick, 1000);
  }

  /* The big promotion number counts up from 0 the first time it scrolls into view */
  function initCountUp() {
    const target = SP.promo.discount();
    document.querySelectorAll("[data-countup]").forEach(function (el) {
      el.textContent = String(target);
      if (reduceMotion || !("IntersectionObserver" in window)) return;
      el.textContent = "0";
      const io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const duration = 1400;
        (function frame(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) requestAnimationFrame(frame);
          else el.classList.add("is-done");
        })(start);
      }, { threshold: 0.4 });
      io.observe(el);
    });
  }

  /* ---------------------------------------------------------------------------
     SCROLL EFFECTS
     --------------------------------------------------------------------------- */
  function initReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  }

  function initBackToTop() {
    const btn = document.querySelector("[data-to-top]");
    const mobileBook = document.querySelector("[data-mobile-book]");
    const hero = document.querySelector(".hero");
    const footer = document.querySelector(".site-footer");

    if (btn) {
      let ticking = false;
      window.addEventListener("scroll", function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          btn.hidden = window.scrollY < 900;
          ticking = false;
        });
      }, { passive: true });
      btn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        const skip = document.querySelector(".brand");
        if (skip) skip.focus({ preventScroll: true });
      });
    }

    // Sticky "Book a shoot" on phones: visible after the hero, hidden over the footer
    if (mobileBook && hero && "IntersectionObserver" in window) {
      let pastHero = false;
      let atFooter = false;
      const update = function () { mobileBook.classList.toggle("is-visible", pastHero && !atFooter); };
      new IntersectionObserver(function (e) { pastHero = !e[0].isIntersecting; update(); }).observe(hero);
      if (footer) new IntersectionObserver(function (e) { atFooter = e[0].isIntersecting; update(); }).observe(footer);
    }
  }

  /* Home page: image preview that follows the pointer over the services list (desktop only) */
  function initIndexPreview() {
    const list = document.querySelector(".index-list");
    const preview = document.querySelector("[data-index-preview]");
    if (!list || !preview || reduceMotion) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const img = preview.querySelector("img");
    let x = 0, y = 0, raf = null;
    const move = function () {
      preview.style.transform = "translate3d(" + (x + 24) + "px," + (y - 120) + "px,0)";
      raf = null;
    };
    list.addEventListener("pointermove", function (e) {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(move);
    });
    list.querySelectorAll("[data-thumb]").forEach(function (item) {
      item.addEventListener("pointerenter", function () {
        const src = item.getAttribute("data-thumb");
        if (img.getAttribute("src") !== src) img.setAttribute("src", src);
        preview.classList.add("is-visible");
      });
    });
    list.addEventListener("pointerleave", function () { preview.classList.remove("is-visible"); });
  }

  /* ---------------------------------------------------------------------------
     CONTACT PAGE — quick message (composes a WhatsApp or email message)
     --------------------------------------------------------------------------- */
  function initQuickForm() {
    const form = document.querySelector("[data-quick-form]");
    if (!form || !SP.validation) return;
    const status = form.querySelector("[data-quick-status]");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const via = (e.submitter && e.submitter.value) || "whatsapp";
      const name = form.qName.value.trim();
      const topic = form.qTopic.value;
      const message = form.qMessage.value.trim();

      const errors = [];
      const nameError = SP.validation.rules.fullName(name);
      const msgError = message.length < 5 ? "Please write a short message (at least 5 characters)." : "";
      SP.validation.setFieldError(form, "qName", nameError);
      SP.validation.setFieldError(form, "qMessage", msgError);
      if (nameError) errors.push("qName");
      if (msgError) errors.push("qMessage");
      if (errors.length) {
        form.elements[errors[0]].focus();
        status.textContent = "";
        return;
      }

      const text = "Hello Solotone_photographie,\n\n" + message + "\n\nTopic: " + topic + "\nFrom: " + name;
      if (via === "whatsapp") {
        const url = SP.whatsappUrl(text);
        if (!url) { status.textContent = "WhatsApp isn't set up on this site yet. Please use email or phone instead."; return; }
        window.open(url, "_blank", "noopener");
        status.textContent = "WhatsApp opened in a new tab with your message. Press send there to deliver it.";
      } else {
        if (SP.isPlaceholder(CONFIG.email)) { status.textContent = "Email isn't set up on this site yet. Please use WhatsApp or phone instead."; return; }
        window.location.href = "mailto:" + CONFIG.email +
          "?subject=" + encodeURIComponent(topic + " — Solotone_photographie") +
          "&body=" + encodeURIComponent(text);
        status.textContent = "Your email app should open with the message ready to send.";
      }
    });
  }

  /* ---------------------------------------------------------------------------
     START
     --------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    bindConfig();
    initNavigation();
    initPromotion();
    initReveal();
    initBackToTop();
    initIndexPreview();
    initQuickForm();
    document.querySelectorAll(".img-frame img, .frame img").forEach(SP.watchImage);
  });
})();
