/* =============================================================================
   gallery.js — gallery grid, category filters and full-screen lightbox
   Photos come from the GALLERY list in config/config.js.
     <div data-gallery="all">       full gallery with filters (gallery.html)
     <div data-gallery="featured">  photos marked featured: true (home page)
   ============================================================================= */
(function () {
  "use strict";

  const SP = (window.SP = window.SP || {});

  const LABELS = {
    all: "All", family: "Family", portrait: "Portrait", outdoor: "Outdoor", birthday: "Birthday",
    models: "Models", lifestyle: "Lifestyle", corporate: "Corporate", conference: "Conference",
    rebranding: "Rebranding", frames: "Frames"
  };
  const SHAPES = { portrait: [4, 5], tall: [2, 3], landscape: [3, 2], square: [1, 1] };

  let current = [];  // photos currently shown (after filtering) — the lightbox steps through these
  let index = 0;
  let opener = null; // element to return focus to when the lightbox closes

  /* ---------- Grid ----------
     Photos are placed left-to-right into the shortest column, so the reading
     order matches the order used by the lightbox (next / previous). */
  function columnCount() {
    if (window.matchMedia("(min-width: 1280px)").matches) return 4;
    if (window.matchMedia("(min-width: 768px)").matches) return 3;
    return 2;
  }

  function buildItem(photo, i) {
    const shape = SHAPES[photo.shape] ? photo.shape : "portrait";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "masonry__item is-entering";
    btn.setAttribute("data-shape", shape);
    btn.setAttribute("data-index", String(i));
    btn.setAttribute("aria-label", "View full screen: " + (photo.alt || LABELS[photo.category] || "photograph"));
    btn.style.animationDelay = Math.min(i * 40, 400) + "ms";

    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = Math.round(600 * SHAPES[shape][0] / SHAPES[shape][1]);
    img.height = 600;

    const label = document.createElement("span");
    label.className = "masonry__label";
    label.setAttribute("aria-hidden", "true");
    label.textContent = LABELS[photo.category] || photo.category;

    btn.appendChild(img);
    btn.appendChild(label);
    SP.watchImage(img);
    return btn;
  }

  function render(container, photos) {
    const count = columnCount();
    const cols = [];
    const heights = [];
    container.textContent = "";
    container.setAttribute("data-cols", String(count));
    for (let c = 0; c < count; c++) {
      const col = document.createElement("div");
      col.className = "masonry__col";
      cols.push(col);
      heights.push(0);
      container.appendChild(col);
    }
    photos.forEach(function (photo, i) {
      const shape = SHAPES[photo.shape] || SHAPES.portrait;
      // choose the shortest column (ties go left)
      let target = 0;
      for (let c = 1; c < count; c++) if (heights[c] < heights[target] - 0.01) target = c;
      cols[target].appendChild(buildItem(photo, i));
      heights[target] += shape[1] / shape[0];
    });
  }

  // Re-flow when the number of columns changes (e.g. rotating a tablet)
  const rendered = [];
  let lastCount = columnCount();
  window.addEventListener("resize", function () {
    const n = columnCount();
    if (n === lastCount) return;
    lastCount = n;
    rendered.forEach(function (r) { render(r.container, r.photos()); });
  });

  function initGrid(container) {
    const mode = container.getAttribute("data-gallery");
    const all = (typeof GALLERY !== "undefined" ? GALLERY : []).filter(function (p) { return p && p.src; });

    if (mode === "featured") {
      const featured = all.filter(function (p) { return p.featured; }).slice(0, 8);
      const list = featured.length ? featured : all.slice(0, 8);
      current = list;
      render(container, list);
      rendered.push({ container: container, photos: function () { return list; } });
      // the lightbox on the home page always steps through the featured list
      container.addEventListener("click", function () { current = list; }, true);
      container.addEventListener("click", onGridClick);
      return;
    }

    const filterBar = document.querySelector("[data-gallery-filters]");
    const countEl = document.querySelector("[data-gallery-count]");
    const emptyEl = document.querySelector("[data-gallery-empty]");
    const resetBtn = document.querySelector("[data-filter-reset]");

    function apply(category, updateUrl) {
      if (!LABELS[category]) category = "all";
      current = category === "all" ? all.slice() : all.filter(function (p) { return p.category === category; });
      render(container, current);

      if (filterBar) {
        filterBar.querySelectorAll("[data-filter]").forEach(function (b) {
          const on = b.getAttribute("data-filter") === category;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
      }
      if (emptyEl) emptyEl.hidden = current.length > 0;
      if (countEl) {
        const n = current.length;
        countEl.textContent = n === 0 ? "" :
          "Showing " + n + " " + (category === "all" ? "" : LABELS[category].toLowerCase() + " ") + (n === 1 ? "photograph" : "photographs");
      }
      if (updateUrl && window.history && window.history.replaceState) {
        const url = new URL(window.location.href);
        if (category === "all") url.searchParams.delete("category");
        else url.searchParams.set("category", category);
        window.history.replaceState(null, "", url);
      }
    }

    if (filterBar) {
      filterBar.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-filter]");
        if (btn) apply(btn.getAttribute("data-filter"), true);
      });
    }
    if (resetBtn) resetBtn.addEventListener("click", function () {
      apply("all", true);
      const first = filterBar && filterBar.querySelector('[data-filter="all"]');
      if (first) first.focus();
    });

    container.addEventListener("click", onGridClick);
    rendered.push({ container: container, photos: function () { return current; } });
    apply(new URLSearchParams(window.location.search).get("category") || "all", false);
  }

  function onGridClick(e) {
    const item = e.target.closest(".masonry__item");
    if (!item) return;
    opener = item;
    openLightbox(Number(item.getAttribute("data-index")));
  }

  /* ---------- Lightbox ---------- */
  const lb = {};

  function initLightbox() {
    lb.dialog = document.querySelector("[data-lightbox]");
    if (!lb.dialog) return;
    lb.img = lb.dialog.querySelector("[data-lightbox-img]");
    lb.category = lb.dialog.querySelector("[data-lightbox-category]");
    lb.alt = lb.dialog.querySelector("[data-lightbox-alt]");
    lb.count = lb.dialog.querySelector("[data-lightbox-count]");

    lb.dialog.querySelector("[data-lightbox-prev]").addEventListener("click", function () { step(-1); });
    lb.dialog.querySelector("[data-lightbox-next]").addEventListener("click", function () { step(1); });
    lb.dialog.querySelector("[data-lightbox-close]").addEventListener("click", closeLightbox);

    lb.dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    });

    // Click on the dark area (not the photo or a button) closes
    lb.dialog.addEventListener("click", function (e) {
      if (e.target === lb.dialog || e.target.classList.contains("lightbox__stage")) closeLightbox();
    });

    // Swipe left / right on touch screens
    let startX = null, startY = null;
    lb.dialog.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    lb.dialog.addEventListener("touchend", function (e) {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      startX = null;
    }, { passive: true });

    lb.dialog.addEventListener("close", function () {
      document.body.classList.remove("is-locked");
      if (opener && document.contains(opener)) opener.focus();
    });
  }

  function show(i) {
    if (!current.length) return;
    index = (i + current.length) % current.length;
    const photo = current[index];
    lb.img.classList.add("is-switching");
    const next = new Image();
    next.onload = next.onerror = function () {
      lb.img.src = photo.src;
      lb.img.alt = photo.alt || "";
      lb.img.classList.remove("is-switching");
    };
    next.src = photo.src;
    lb.category.textContent = LABELS[photo.category] || photo.category;
    lb.alt.textContent = photo.alt || "";
    lb.count.textContent = (index + 1) + " / " + current.length;

    // Preload neighbours so next / previous feel instant
    [index + 1, index - 1].forEach(function (n) {
      const p = current[(n + current.length) % current.length];
      if (p) { const pre = new Image(); pre.src = p.src; }
    });
  }

  function step(dir) { show(index + dir); }

  function openLightbox(i) {
    if (!lb.dialog) return;
    show(i);
    if (typeof lb.dialog.showModal === "function") lb.dialog.showModal();
    else lb.dialog.setAttribute("open", "");
    document.body.classList.add("is-locked");
    lb.dialog.querySelector("[data-lightbox-close]").focus();
  }

  function closeLightbox() {
    if (typeof lb.dialog.close === "function") lb.dialog.close();
    else { lb.dialog.removeAttribute("open"); lb.dialog.dispatchEvent(new Event("close")); }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLightbox();
    document.querySelectorAll("[data-gallery]").forEach(initGrid);
  });
})();
