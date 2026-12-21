/* =============================================================================
   booking.js — pricing, promotion and the booking form
   - SP.pricing: every price and discount is calculated here from SERVICES and
     promotion in config.js. Visitors cannot type or change a discount.
   - SP.schedule: bookable dates and times from bookingSettings.
   - Price displays on the home page (cards, "from" prices, frame sizes).
   - Booking page: dynamic packages, live summary, validation, booking
     reference, email sending and the success / error modals.
   ============================================================================= */
(function () {
  "use strict";

  const SP = (window.SP = window.SP || {});

  /* ---------------------------------------------------------------------------
     PRICING
     --------------------------------------------------------------------------- */
  const pricing = {
    getService: function (key) {
      return Object.prototype.hasOwnProperty.call(SERVICES, key) ? SERVICES[key] : null;
    },

    getPackage: function (serviceKey, packageId) {
      const service = pricing.getService(serviceKey);
      if (!service) return null;
      return service.packages.find(function (p) { return p.id === packageId; }) || null;
    },

    /** The end-of-year discount applies only when the promotion is live, the service is listed and the package is eligible. */
    discountApplies: function (serviceKey, pkg) {
      return Boolean(
        pkg &&
        typeof pkg.price === "number" &&
        pkg.discountEligible === true &&
        SP.promo.isLive() &&
        promotion.eligibleServices.indexOf(serviceKey) !== -1 &&
        SP.promo.discount() > 0
      );
    },

    /**
     * Price breakdown for one package.
     * discountedPrice = originalPrice × (1 − discount / 100)   e.g. × 0.65 for 35%
     */
    calculate: function (serviceKey, packageId) {
      const pkg = pricing.getPackage(serviceKey, packageId);
      if (!pkg) return null;

      const isQuote = typeof pkg.price !== "number";
      const applies = pricing.discountApplies(serviceKey, pkg);
      const percent = applies ? SP.promo.discount() : 0;
      const original = isQuote ? null : pkg.price;
      const final = isQuote ? null : Math.round(original * (100 - percent) / 100);
      const discountAmount = isQuote ? 0 : original - final;

      return {
        isQuote: isQuote,
        discountApplied: applies,
        percent: percent,
        original: original,
        discountAmount: discountAmount,
        final: final,
        originalLabel: isQuote ? "Request quote" : SP.formatPrice(original),
        discountLabel: applies ? "−" + SP.formatPrice(discountAmount) + " (" + percent + "%)" : "None",
        finalLabel: isQuote ? "Quote on request" : SP.formatPrice(final)
      };
    },

    /** Lowest price after any discount, or null if every package is quoted. */
    startingPrice: function (serviceKey) {
      const service = pricing.getService(serviceKey);
      if (!service) return null;
      let lowest = null;
      service.packages.forEach(function (p) {
        const c = pricing.calculate(serviceKey, p.id);
        if (c && !c.isQuote && (lowest === null || c.final < lowest)) lowest = c.final;
      });
      return lowest;
    }
  };
  SP.pricing = pricing;

  /* ---------------------------------------------------------------------------
     SCHEDULE (dates & times)
     --------------------------------------------------------------------------- */
  const pad = function (n) { return String(n).padStart(2, "0"); };
  const toISO = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const schedule = {
    parse: function (iso) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
      if (!m) return null;
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      return toISO(d) === iso ? d : null; // rejects 2026-02-31 etc.
    },
    today: function () { const d = new Date(); d.setHours(0, 0, 0, 0); return d; },
    minDateISO: function () {
      const d = schedule.today();
      d.setDate(d.getDate() + Math.max(0, bookingSettings.minimumNoticeDays || 0));
      // move forward to the first open day
      for (let i = 0; i < 7 && bookingSettings.availableDays.indexOf(d.getDay()) === -1; i++) d.setDate(d.getDate() + 1);
      return toISO(d);
    },
    maxDateISO: function () {
      const d = schedule.today();
      d.setDate(d.getDate() + (bookingSettings.maximumAdvanceDays || 365));
      return toISO(d);
    },
    isOpenDay: function (iso) {
      const d = schedule.parse(iso);
      return Boolean(d) && bookingSettings.availableDays.indexOf(d.getDay()) !== -1;
    },
    weekdayName: function (iso) {
      const d = schedule.parse(iso);
      return d ? DAY_NAMES[d.getDay()] : "";
    },
    openDaysLabel: function () {
      const days = bookingSettings.availableDays.slice().sort();
      const contiguous = days.every(function (d, i) { return i === 0 || d === days[i - 1] + 1; });
      if (contiguous && days.length > 2) return DAY_NAMES[days[0]] + " to " + DAY_NAMES[days[days.length - 1]];
      return days.map(function (d) { return DAY_NAMES[d]; }).join(", ");
    },
    /** Start times from opening time up to (but not including) closing time. */
    timeSlots: function () {
      const toMin = function (t) { const p = t.split(":"); return Number(p[0]) * 60 + Number(p[1]); };
      const start = toMin(bookingSettings.openingTime);
      const end = toMin(bookingSettings.closingTime);
      const step = Math.max(15, bookingSettings.slotMinutes || 60);
      const slots = [];
      for (let m = start; m + step <= end; m += step) slots.push(pad(Math.floor(m / 60)) + ":" + pad(m % 60));
      return slots;
    }
  };
  SP.schedule = schedule;

  /** SP-YYYYMMDD-XXXX, using the browser's secure random generator. */
  function createReference() {
    const d = new Date();
    let n;
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      n = 1000 + (buf[0] % 9000);
    } else {
      n = 1000 + Math.floor(Math.random() * 9000);
    }
    return "SP-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + n;
  }
  SP.createReference = createReference;

  /* ---------------------------------------------------------------------------
     PRICE DISPLAYS (home page and pricing overview)
     --------------------------------------------------------------------------- */
  /* Store-style price: sale price, original crossed out, "Save ₦…" */
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function priceNode(calc) {
    const wrap = el("span", "store-price");
    if (!calc) return wrap;
    if (calc.isQuote) {
      wrap.appendChild(el("span", "store-price__now", "Request quote"));
      return wrap;
    }
    const now = el("span", "store-price__now");
    if (calc.discountApplied) now.appendChild(el("span", "visually-hidden", "Sale price "));
    now.appendChild(document.createTextNode(SP.formatPrice(calc.final)));
    wrap.appendChild(now);
    if (calc.discountApplied) {
      const was = el("s", "store-price__was");
      was.appendChild(el("span", "visually-hidden", "Original price "));
      was.appendChild(document.createTextNode(SP.formatPrice(calc.original)));
      wrap.appendChild(was);
      wrap.appendChild(el("span", "store-price__save", "Save " + SP.formatPrice(calc.discountAmount)));
    }
    return wrap;
  }

  function saleTag(percent, extraClass) {
    const tag = el("span", "sale-tag" + (extraClass ? " " + extraClass : ""));
    tag.setAttribute("aria-hidden", "true");
    tag.textContent = "−" + percent + "%";
    return tag;
  }

  function renderPriceDisplays() {
    // Package cards
    document.querySelectorAll("[data-service][data-package]").forEach(function (card) {
      const sKey = card.getAttribute("data-service");
      const pId = card.getAttribute("data-package");
      const pkg = pricing.getPackage(sKey, pId);
      const priceEl = card.querySelector("[data-price-display]");
      const typeEl = card.querySelector("[data-session-type]");
      if (!pkg) {
        console.warn("[Solotone] Card refers to a package that is not in config.js:", sKey, pId);
        return;
      }
      if (typeEl) typeEl.textContent = pkg.sessionType || "";
      const calc = pricing.calculate(sKey, pId);
      if (priceEl) {
        priceEl.textContent = "";
        priceEl.appendChild(priceNode(calc));
      }
      const media = card.querySelector(".pkg-card__media");
      const oldTag = media && media.querySelector(".sale-tag");
      if (oldTag) oldTag.remove();
      if (media && calc && calc.discountApplied) media.appendChild(saleTag(calc.percent, "sale-tag--corner"));
    });

    // "From ₦…" labels
    document.querySelectorAll("[data-price-from]").forEach(function (el) {
      const from = pricing.startingPrice(el.getAttribute("data-price-from"));
      el.textContent = from === null ? "Priced on request" : "From " + SP.formatPrice(from);
    });

    // Simple lists (e.g. frame sizes)
    document.querySelectorAll("[data-price-list]").forEach(function (list) {
      const sKey = list.getAttribute("data-price-list");
      const service = pricing.getService(sKey);
      list.textContent = "";
      if (!service) return;
      service.packages.forEach(function (p) {
        const c = pricing.calculate(sKey, p.id);
        const li = document.createElement("li");
        const name = document.createElement("span");
        name.textContent = p.name;
        const price = document.createElement("span");
        price.textContent = c.isQuote ? "Request quote" : SP.formatPrice(c.final);
        li.appendChild(name);
        li.appendChild(price);
        list.appendChild(li);
      });
    });

    // Promotion: sale cards for every eligible package
    const deals = document.querySelector("[data-promo-deals]");
    const eligible = [];
    promotion.eligibleServices.forEach(function (sKey) {
      const service = pricing.getService(sKey);
      if (!service) return;
      service.packages.forEach(function (p) {
        const c = pricing.calculate(sKey, p.id);
        if (c && c.discountApplied) eligible.push({ sKey: sKey, pkg: p, calc: c });
      });
    });

    if (deals) {
      deals.textContent = "";
      eligible.forEach(function (item) {
        const href = "booking.html?service=" + encodeURIComponent(item.sKey) + "&package=" + encodeURIComponent(item.pkg.id);
        const card = el("article", "deal");
        const media = el("a", "deal__media img-frame");
        media.href = href;
        media.setAttribute("tabindex", "-1");
        media.setAttribute("aria-hidden", "true");
        if (item.pkg.image) {
          const img = document.createElement("img");
          img.src = item.pkg.image;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          img.width = 600; img.height = 750;
          media.appendChild(img);
          SP.watchImage(img);
        }
        media.appendChild(saleTag(item.calc.percent, "sale-tag--corner"));
        card.appendChild(media);

        const body = el("div", "deal__body");
        body.appendChild(el("p", "deal__service", SERVICES[item.sKey].name));
        body.appendChild(el("h4", "deal__name", item.pkg.name));
        body.appendChild(priceNode(item.calc));
        const cta = el("a", "btn btn--champagne btn--small btn--block deal__cta", "Book this deal");
        cta.href = href;
        cta.appendChild(el("span", "visually-hidden", ": " + item.pkg.name));
        body.appendChild(cta);
        card.appendChild(body);
        deals.appendChild(card);
      });
    }

    // Promotion: headline example — the package with the biggest saving
    const example = document.querySelector("[data-promo-example]");
    if (example) {
      example.textContent = "";
      const best = eligible.slice().sort(function (a, b) { return b.calc.discountAmount - a.calc.discountAmount; })[0];
      if (best) {
        example.appendChild(el("p", "promo__example-name", best.pkg.name));
        example.appendChild(priceNode(best.calc));
      } else {
        example.hidden = true;
      }
    }

    // Full pricing overview (booking page)
    const overview = document.querySelector("[data-pricing-overview]");
    if (overview) {
      overview.textContent = "";
      Object.keys(SERVICES).forEach(function (sKey, i) {
        const service = SERVICES[sKey];
        const details = document.createElement("details");
        details.className = "pricing__group";
        if (i === 0) details.open = true;

        const summary = document.createElement("summary");
        const name = document.createElement("span");
        name.className = "pricing__name";
        name.textContent = service.name;
        const from = document.createElement("span");
        from.className = "pricing__from";
        const start = pricing.startingPrice(sKey);
        from.textContent = start === null ? "Priced on request" : "From " + SP.formatPrice(start);
        summary.appendChild(name);
        summary.appendChild(from);
        details.appendChild(summary);

        const ul = document.createElement("ul");
        ul.className = "pricing__rows";
        service.packages.forEach(function (p) {
          const li = document.createElement("li");
          const left = document.createElement("a");
          left.href = "booking.html?service=" + encodeURIComponent(sKey) + "&package=" + encodeURIComponent(p.id) + "#booking-form";
          left.textContent = p.name;
          const right = document.createElement("span");
          right.appendChild(priceNode(pricing.calculate(sKey, p.id)));
          li.appendChild(left);
          li.appendChild(right);
          if (p.sessionType) {
            const small = document.createElement("small");
            small.textContent = p.sessionType;
            li.appendChild(small);
          }
          ul.appendChild(li);
        });
        details.appendChild(ul);
        overview.appendChild(details);
      });
    }
  }

  /* ---------------------------------------------------------------------------
     BOOKING FORM
     --------------------------------------------------------------------------- */
  function initBookingForm(form) {
    const $ = function (sel) { return form.querySelector(sel); };
    const serviceSel = $("[data-service-select]");
    const packageSel = $("[data-package-select]");
    const packageHint = $("[data-package-hint]");
    const peopleField = $("[data-people-field]");
    const peopleInput = form.elements.people;
    const dateInput = form.elements.date;
    const dateHint = $("[data-date-hint]");
    const timeSel = $("[data-time-select]");
    const promoApplied = $("[data-promo-applied]");
    const alertEl = $("[data-form-alert]");
    const submitBtn = $("[data-submit]");
    const submitLabel = $("[data-submit-label]");
    const progressEl = $("[data-form-progress]");
    const charCount = $("[data-char-count]");

    const sum = function (key) { return document.querySelector('[data-sum="' + key + '"]'); };
    const discountRow = document.querySelector("[data-sum-discount-row]");
    const saveRow = document.querySelector("[data-sum-save-row]");
    const appliedWas = form.querySelector("[data-applied-was]");
    const appliedNow = form.querySelector("[data-applied-now]");
    const sumNote = document.querySelector("[data-sum-note]");
    const totalBar = document.querySelector("[data-total-bar]");
    const totalBarValue = document.querySelector("[data-total-bar-value]");
    const formTotal = form.querySelector("[data-form-total]");
    const formTotalValue = form.querySelector("[data-form-total-value]");

    let isSubmitting = false;
    let attempted = false;
    const sentSignatures = {}; // in memory only — blocks re-sending an identical request in this visit

    /* ---- Populate selects ---- */
    Object.keys(SERVICES).forEach(function (key) {
      serviceSel.appendChild(new Option(SERVICES[key].name, key));
    });

    schedule.timeSlots().forEach(function (t) {
      timeSel.appendChild(new Option(SP.formatTime(t), t));
    });

    dateInput.min = schedule.minDateISO();
    dateInput.max = schedule.maxDateISO();
    const minD = schedule.parse(dateInput.min);
    dateHint.textContent = "Earliest date: " + minD.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) +
      ". Open " + schedule.openDaysLabel() + ".";
    if (peopleInput) peopleInput.max = String(bookingSettings.maxPeople);

    function fillPackages(serviceKey, selectedId) {
      packageSel.textContent = "";
      const service = pricing.getService(serviceKey);
      if (!service) {
        packageSel.appendChild(new Option("Choose a service first", ""));
        packageSel.disabled = true;
        peopleField.hidden = true;
        return;
      }
      packageSel.appendChild(new Option("Choose a package", ""));
      service.packages.forEach(function (p) {
        const c = pricing.calculate(serviceKey, p.id);
        let label = p.name + " — " + (c.isQuote ? "Request quote" : SP.formatPrice(c.final));
        if (c.discountApplied) label += " (was " + SP.formatPrice(c.original) + ", −" + c.percent + "%)";
        packageSel.appendChild(new Option(label, p.id));
      });
      packageSel.disabled = false;
      if (selectedId && pricing.getPackage(serviceKey, selectedId)) packageSel.value = selectedId;
      else if (service.packages.length === 1) packageSel.value = service.packages[0].id;

      peopleField.hidden = !service.askPeople;
      if (!service.askPeople) peopleInput.value = "";
    }

    function updateSummary() {
      const sKey = serviceSel.value;
      const service = pricing.getService(sKey);
      const pkg = pricing.getPackage(sKey, packageSel.value);
      const calc = pkg ? pricing.calculate(sKey, pkg.id) : null;

      sum("service").textContent = service ? service.name : "—";
      sum("package").textContent = pkg ? pkg.name : "—";
      packageHint.textContent = pkg && pkg.sessionType ? pkg.sessionType : "";

      if (!calc) {
        sum("original").textContent = "—";
        sum("total").textContent = "—";
        discountRow.hidden = true;
        saveRow.hidden = true;
        sum("original").classList.remove("is-struck");
        promoApplied.hidden = true;
        sumNote.textContent = service ? "Choose a package to see your price." : "Choose a service and package to see your price.";
        if (totalBar) totalBar.hidden = true;
        if (formTotal) formTotal.hidden = true;
        return;
      }

      sum("original").textContent = calc.originalLabel;
      sum("total").textContent = calc.finalLabel;
      discountRow.hidden = !calc.discountApplied;
      saveRow.hidden = !calc.discountApplied;
      sum("original").classList.toggle("is-struck", calc.discountApplied);
      if (calc.discountApplied) {
        sum("discount").textContent = "−" + SP.formatPrice(calc.discountAmount);
        sum("save").textContent = SP.formatPrice(calc.discountAmount);
        appliedWas.textContent = SP.formatPrice(calc.original);
        appliedNow.textContent = SP.formatPrice(calc.final);
      }
      promoApplied.hidden = !calc.discountApplied;
      if (calc.discountApplied) {
        // replay the "applied" animation each time a discounted package is chosen
        promoApplied.classList.remove("is-new");
        void promoApplied.offsetWidth;
        promoApplied.classList.add("is-new");
      }

      if (calc.isQuote) sumNote.textContent = "This service is priced after a short conversation about your plans. The studio will send you a quote.";
      else if (calc.discountApplied) sumNote.textContent = promotion.name + " applied automatically. Prices in Naira.";
      else sumNote.textContent = "Prices in Naira. Final arrangements are confirmed by the studio.";

      if (totalBar) {
        totalBar.hidden = false;
        totalBarValue.textContent = calc.finalLabel;
      }
      if (formTotal) {
        formTotal.hidden = false;
        formTotalValue.textContent = calc.finalLabel;
        if (calc.discountApplied) {
          const was = document.createElement("s");
          was.className = "price-was";
          was.textContent = SP.formatPrice(calc.original);
          formTotalValue.prepend(was);
        }
      }
    }

    function collect() {
      const fd = new FormData(form);
      const get = function (k) { return String(fd.get(k) || "").trim(); };
      return {
        fullName: get("fullName").replace(/\s+/g, " "),
        email: get("email").toLowerCase(),
        phone: get("phone"),
        service: get("service"),
        package: get("package"),
        location: get("location") || "To Be Discussed",
        people: peopleField.hidden ? "" : get("people"),
        date: get("date"),
        time: get("time"),
        message: get("message"),
        promoCode: get("promoCode"),
        website: get("website") // honeypot
      };
    }

    function ctx() {
      const service = pricing.getService(serviceSel.value);
      return { askPeople: Boolean(service && service.askPeople) };
    }

    function validateOne(name) {
      if (!SP.validation || !SP.validation.rules[name]) return;
      const data = collect();
      const msg = SP.validation.rules[name](data[name], { service: data.service, askPeople: ctx().askPeople });
      SP.validation.setFieldError(form, name, msg);
    }

    function setLoading(on) {
      isSubmitting = on;
      submitBtn.disabled = on;
      submitBtn.classList.toggle("is-loading", on);
      submitBtn.setAttribute("aria-busy", String(on));
      submitLabel.textContent = on ? "Sending…" : "Send booking request";
    }

    /* ---- Events ---- */
    serviceSel.addEventListener("change", function () {
      fillPackages(serviceSel.value);
      updateSummary();
      if (attempted) { validateOne("service"); validateOne("package"); }
    });
    packageSel.addEventListener("change", function () {
      updateSummary();
      if (attempted) validateOne("package");
    });
    form.elements.message.addEventListener("input", function () {
      charCount.textContent = String(form.elements.message.value.length);
    });

    // Validate a field when the visitor leaves it (and live after the first submit)
    ["fullName", "email", "phone", "date", "time", "people"].forEach(function (name) {
      const el = form.elements[name];
      if (!el) return;
      el.addEventListener("blur", function () { if (el.value || attempted) validateOne(name); });
      el.addEventListener(el.tagName === "SELECT" || el.type === "date" ? "change" : "input", function () {
        if (attempted || el.getAttribute("aria-invalid") === "true") validateOne(name);
      });
    });

    /* ---- Promo code: accepted instantly while typing, declined when leaving the field ---- */
    const codeInput = form.elements.promoCode;
    const codeOk = form.querySelector('[data-success-for="promoCode"]');
    const codeRow = document.querySelector("[data-sum-code-row]");

    function updatePromoCode(final) {
      const raw = codeInput.value.trim();
      const match = raw ? SP.validation.matchPromoCode(raw) : null;
      const field = codeInput.closest(".field");

      codeOk.textContent = match ? "Promo code " + match + " accepted." : "";
      field.classList.toggle("is-valid", Boolean(match));
      codeRow.hidden = !match;
      if (match) sum("code").textContent = match;

      if (!raw || match) {
        SP.validation.setFieldError(form, "promoCode", "");
      } else if (final || codeInput.getAttribute("aria-invalid") === "true" || attempted) {
        SP.validation.setFieldError(form, "promoCode", SP.validation.rules.promoCode(raw));
      }
    }
    codeInput.addEventListener("input", function () { updatePromoCode(false); });
    codeInput.addEventListener("blur", function () { updatePromoCode(true); });
    form.addEventListener("reset", function () {
      setTimeout(function () { updatePromoCode(false); }, 0);
    });

    document.addEventListener("sp:promo-ended", function () {
      const keep = packageSel.value;
      fillPackages(serviceSel.value, keep);
      updateSummary();
      renderPriceDisplays();
    });

    /* ---- Pre-select from links such as booking.html?service=family&package=premium ---- */
    const params = new URLSearchParams(window.location.search);
    const qService = params.get("service");
    if (qService && pricing.getService(qService)) {
      serviceSel.value = qService;
      fillPackages(qService, params.get("package"));
    }
    updateSummary();

    /* ---- Submit ---- */
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (isSubmitting) return; // prevents double submission

      attempted = true;
      const data = collect();

      // Bots fill the hidden field; quietly stop.
      if (data.website) {
        console.warn("[Solotone] Submission blocked (spam check).");
        return;
      }

      const errors = SP.validation.validateBooking(form, data, ctx());
      SP.validation.showSummary(alertEl, errors);
      if (errors.length) {
        progressEl.textContent = "";
        const first = document.getElementById(errors[0].name);
        alertEl.scrollIntoView({ behavior: "smooth", block: "center" });
        if (first) first.focus({ preventScroll: true });
        return;
      }

      const signature = [data.email, data.service, data.package, data.date, data.time].join("|");
      if (sentSignatures[signature]) {
        alertEl.textContent = "";
        const p = document.createElement("p");
        p.textContent = "You've already sent this booking request (reference " + sentSignatures[signature] +
          "). To change it, contact the studio and quote your reference.";
        alertEl.appendChild(p);
        alertEl.hidden = false;
        alertEl.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      const service = pricing.getService(data.service);
      const pkg = pricing.getPackage(data.service, data.package);
      const calc = pricing.calculate(data.service, data.package); // recalculated from config, never from the page

      const booking = Object.assign({}, data, {
        reference: createReference(),
        serviceName: service.name,
        packageName: pkg.name,
        promoCode: data.promoCode ? SP.validation.matchPromoCode(data.promoCode) : "",
        dateLabel: SP.formatDate(data.date),
        timeLabel: SP.formatTime(data.time),
        pricing: calc
      });

      setLoading(true);
      progressEl.textContent = "Sending your booking request…";

      let result;
      try {
        result = await SP.email.sendBookingEmails(booking, function (msg) { progressEl.textContent = msg; });
      } catch (err) {
        console.error("[Solotone] Unexpected error while sending:", err && err.message);
        result = { studioSent: false, clientSent: false, reason: "studio-failed" };
      }

      setLoading(false);
      progressEl.textContent = "";

      if (result.studioSent) sentSignatures[signature] = booking.reference;

      if (result.studioSent && result.clientSent) {
        showSuccess(booking);
        form.reset();
        attempted = false;
        fillPackages("");
        charCount.textContent = "0";
        updateSummary();
        alertEl.hidden = true;
      } else {
        showError(booking, result);
      }
    });
  }

  /* ---------------------------------------------------------------------------
     MODALS
     --------------------------------------------------------------------------- */
  function openModal(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    const first = dialog.querySelector("a, button");
    if (first) first.focus();
  }

  document.addEventListener("click", function (e) {
    const closeBtn = e.target.closest("[data-modal-close]");
    if (closeBtn) {
      const dialog = closeBtn.closest("dialog");
      if (dialog) dialog.close ? dialog.close() : dialog.removeAttribute("open");
    }
  });

  function showSuccess(b) {
    const dialog = document.querySelector('[data-modal="success"]');
    if (!dialog) return;
    const set = function (key, value) {
      const el = dialog.querySelector('[data-success="' + key + '"]');
      if (el) el.textContent = value; // textContent: user input is never parsed as HTML
    };
    set("name", b.fullName);
    set("reference", b.reference);
    set("service", b.serviceName);
    set("package", b.packageName);
    set("date", b.dateLabel);
    set("time", b.timeLabel);
    set("price", b.pricing.isQuote ? "Quote on request" :
      b.pricing.finalLabel + (b.pricing.discountApplied ? " (" + b.pricing.percent + "% discount applied)" : ""));
    openModal(dialog);
  }

  function showError(b, result) {
    const dialog = document.querySelector('[data-modal="error"]');
    if (!dialog) return;
    const title = dialog.querySelector("[data-error-title]");
    const message = dialog.querySelector("[data-error-message]");
    dialog.querySelector("[data-error-ref]").textContent = b.reference;

    if (result.studioSent) {
      // The studio has the booking; only the client's confirmation email failed.
      title.textContent = "We couldn't complete the email confirmation";
      message.textContent = "Your booking information was received, but we were unable to complete the email confirmation. Please contact Solotone_photographie directly.";
    } else {
      // Nothing reached the studio — say so plainly.
      title.textContent = "Your booking request wasn't sent";
      message.textContent = "We couldn't deliver your booking request to Solotone_photographie, so the studio hasn't received it yet. " +
        "Please call or WhatsApp the studio to book. The WhatsApp button opens a message with your booking details filled in.";
    }

    const summary = [
      "Hello Solotone_photographie, I'd like to make a booking.",
      "",
      "Reference: " + b.reference,
      "Name: " + b.fullName,
      "Phone: " + b.phone,
      "Email: " + b.email,
      "Service: " + b.serviceName,
      "Package: " + b.packageName,
      "Date: " + b.dateLabel,
      "Time: " + b.timeLabel,
      "Location: " + b.location,
      "Price: " + b.pricing.finalLabel + (b.pricing.discountApplied ? " (" + b.pricing.percent + "% discount)" : "")
    ].join("\n");
    SP.setLink(dialog.querySelector("[data-error-whatsapp]"), SP.whatsappUrl(summary), true);
    SP.setLink(dialog.querySelector('[data-link="phone"]'), SP.phoneHref(), false);

    openModal(dialog);
  }

  /* ---------------------------------------------------------------------------
     START
     --------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderPriceDisplays();
    const form = document.querySelector("[data-booking-form]");
    if (form) {
      if (!SP.validation || !SP.email) {
        console.error("[Solotone] booking.html must load validation.js and email.js before booking.js.");
      }
      initBookingForm(form);
    }
  });
})();
