/* ==========================================================================
   Tamal Consultants — Shared Script
   3-bar rising wave transition · mobile menu · active nav highlighting · sticky header ·
   staggered scroll reveal · services scroll-spy · contact form · footer year
   ========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js");

  /* ---------- Active page highlighting ---------- */
  function highlightActiveNav() {
    var path = window.location.pathname.split("/").pop() || "index.html";
    if (path === "" || path === "/") path = "index.html";

    document.querySelectorAll(".nav a:not(.btn)").forEach(function (link) {
      var target = (link.getAttribute("href") || "").split("#")[0];
      var isActive = target === path;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  /* ---------- Mobile menu ---------- */
  function initMenu() {
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    var header = document.querySelector(".site-header");

    function setOpen(open) {
      if (open && header) {
        // Floating drawer opens 8px under the glass header bar (the utility bar above it may be visible)
        var bar = header.querySelector(".wrap") || header;
        nav.style.setProperty("--nav-top", Math.round(bar.getBoundingClientRect().bottom + 8) + "px");
      }
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.matchMedia("(min-width: 1081px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* ---------- Header shadow once page scrolls ---------- */
  function initHeader() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var ticking = false;

    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  var REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 3-bar rising wave transition (#page-transition) ---------- */
  /*
   * Inspired by the three rising bars in the Tamal logo.
   * Enter: three ocean columns (sky top edge) cover the page with the white Tamal logo pill centred.
   *        After a 120ms hold the pill scales + fades out and the columns slide up
   *        (translateY(0) -> -100%, 520ms) with a 65ms stagger: column 1, then 2, then 3.
   *        This runs purely in CSS (style.css 22a), so it clears even if this script never runs.
   * Leave: same-origin .html link clicks make the columns rise from below into place
   *        (300ms each, same 65ms stagger), pop the pill in, then navigate.
   *        tel:, mailto:, target=_blank (e.g. the live MKM site), external and #anchor links are untouched.
   * Back/Forward: pageshow clears the overlay immediately so it can never stay down.
   */
  var LEAVE_MS = 300 + 65 * 2 + 20;   // last column is in place at 430ms; navigate right after

  function initPageTransition() {
    var curtain = document.getElementById("page-transition");
    if (!curtain) return;

    function hide() {
      curtain.classList.remove("is-leaving");
      curtain.classList.add("is-done");
    }

    // Once the last column has cleared, switch the layer off entirely.
    curtain.addEventListener("animationend", function (e) {
      if (e.target === curtain && !curtain.classList.contains("is-leaving")) hide();
    });
    window.setTimeout(function () {             // safety net if animationend never fires
      if (!curtain.classList.contains("is-leaving")) hide();
    }, 1400);

    // Back/Forward (bfcache restore or history navigation): hide the curtain immediately.
    // A normal first load is left to the CSS wave so the entrance isn't cut short.
    window.addEventListener("pageshow", function (e) {
      var navEntry = window.performance && performance.getEntriesByType
        ? performance.getEntriesByType("navigation")[0] : null;
      if (e.persisted || (navEntry && navEntry.type === "back_forward")) hide();
    });

    if (REDUCED_MOTION.matches) { hide(); return; }

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      var link = e.target.closest("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if ((link.getAttribute("target") || "").toLowerCase() === "_blank") return;

      var raw = link.getAttribute("href");
      if (!raw || raw.charAt(0) === "#" || /^(tel|mailto|sms|javascript):/i.test(raw)) return;

      var url;
      try { url = new URL(link.href, window.location.href); } catch (err) { return; }

      if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;   // external
      if (!/\.html?$/i.test(url.pathname)) return;                                                   // only site pages
      if (url.pathname === window.location.pathname && url.hash) return;                             // same-page #anchor

      e.preventDefault();
      curtain.classList.remove("is-done");
      void curtain.offsetWidth;                 // restart the column animations cleanly
      curtain.classList.add("is-leaving");
      window.setTimeout(function () { window.location.href = url.href; }, LEAVE_MS);
    });
  }

  /* ---------- Scroll reveal: scale-and-rise, left-to-right stagger for grids ---------- */
  var STAGGER_MS = 70;
  var STAGGER_DURATION_MS = 650;   // matches the 0.65s .reveal-stagger transition in style.css

  function initReveal() {
    var items = document.querySelectorAll(".reveal, .reveal-stagger");
    if (!items.length) return;

    // Each grid child gets its own delay: 0, 70, 140, 210… ms in DOM (left-to-right) order.
    document.querySelectorAll(".reveal-stagger").forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, i) {
        child.style.setProperty("--stagger", (i * STAGGER_MS) + "ms");
      });
    });

    function show(el) {
      el.classList.add("is-visible");
      if (el.classList.contains("reveal-stagger")) {
        // After the last item lands, hand transitions back to the hover system.
        var total = STAGGER_DURATION_MS + (el.children.length - 1) * STAGGER_MS + 60;
        window.setTimeout(function () { el.classList.add("is-settled"); }, total);
      }
    }

    if (!("IntersectionObserver" in window) || REDUCED_MOTION.matches) {
      items.forEach(show);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- Services jump-bar scroll-spy (services.html) ---------- */
  function initScrollSpy() {
    var links = document.querySelectorAll('.service-jump__list a[href^="#"]');
    if (!links.length) return;

    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

    function setCurrent(id) {
      links.forEach(function (a) {
        var on = a === byId[id];
        a.classList.toggle("is-current", on);
        if (on) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); }
      });
    }

    var sections = Object.keys(byId)
      .map(function (id) { return document.getElementById(id); })
      .filter(Boolean);
    var bar = document.querySelector(".service-jump");
    var header = document.querySelector(".site-header");
    var ticking = false;

    // Current = the last section whose top has passed a line just below the sticky bars.
    function update() {
      ticking = false;
      var headerBottom = header ? header.getBoundingClientRect().bottom : 0;
      var barRect = bar ? bar.getBoundingClientRect() : null;
      // Use where the jump bar sits once stuck (not its in-flow position near the top of the page).
      var barBottom = barRect ? Math.min(barRect.bottom, headerBottom + barRect.height) : headerBottom;
      var line = Math.max(headerBottom, barBottom) + 140;
      var current = null;
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s.id; });
      // At the very bottom of the page, the last section wins even if it is short.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        var last = sections[sections.length - 1];
        if (last && last.getBoundingClientRect().top < window.innerHeight) current = last.id;
      }
      setCurrent(current);
    }

    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  }

  /* ---------- Consultation form (contact.html) ---------- */
  /*
   * EMAIL DELIVERY — plug in a form service here.
   * ------------------------------------------------
   * Option A — Formspree (https://formspree.io):
   *   1. Create a form; copy its endpoint, e.g. https://formspree.io/f/abcdwxyz
   *   2. Paste it into FORM_ENDPOINT below.
   *
   * Option B — Web3Forms (https://web3forms.com):
   *   1. Get an access key for the firm's inbox.
   *   2. Set FORM_ENDPOINT = "https://api.web3forms.com/submit"
   *   3. Add to the form in contact.html:
   *        <input type="hidden" name="access_key" value="YOUR-ACCESS-KEY">
   *
   * While FORM_ENDPOINT is empty, the form validates and shows the
   * confirmation message but does not send anything.
   */
  var FORM_ENDPOINT = "";

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\+?[\d\s()-]{9,20}$/;

  function validateField(field) {
    var wrap = field.closest(".field");
    var errorEl = wrap ? wrap.querySelector(".field__error") : null;
    var value = field.value.trim();
    var message = "";

    if (field.required && !value) {
      message = field.dataset.required || "This field is required.";
    } else if (value && field.type === "email" && !EMAIL_RE.test(value)) {
      message = "Please enter a valid email address.";
    } else if (value && field.type === "tel" && !PHONE_RE.test(value)) {
      message = "Please enter a valid phone number, e.g. +254 722 000000.";
    } else if (value && field.tagName === "TEXTAREA" && value.length < 10) {
      message = "Please tell us a little more (at least 10 characters).";
    }

    if (wrap) wrap.classList.toggle("has-error", Boolean(message));
    if (errorEl) errorEl.textContent = message;
    field.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function initContactForm() {
    var form = document.getElementById("consultation-form");
    if (!form) return;

    var success = document.getElementById("form-success");
    var errorBox = document.getElementById("form-error");
    var submitBtn = form.querySelector('button[type="submit"]');
    var fields = form.querySelectorAll("input:not([type=hidden]), select, textarea");

    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        if (field.value.trim() || field.closest(".field.has-error")) validateField(field);
      });
      field.addEventListener("input", function () {
        if (field.closest(".field.has-error")) validateField(field);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (success) success.hidden = true;
      if (errorBox) errorBox.hidden = true;

      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!validateField(field) && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var label = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";

      var request = FORM_ENDPOINT
        ? fetch(FORM_ENDPOINT, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: new FormData(form)
          }).then(function (res) {
            if (!res.ok) throw new Error("Request failed: " + res.status);
          })
        : Promise.resolve();

      request
        .then(function () {
          form.reset();
          fields.forEach(function (f) { f.removeAttribute("aria-invalid"); });
          if (success) {
            success.hidden = false;
            success.focus();
          }
        })
        .catch(function () {
          if (errorBox) {
            errorBox.textContent = "Sorry, your inquiry could not be sent. Please call us on +254 722 412151 / +254 723 938010 or email mkm@tamalconsultants.com.";
            errorBox.hidden = false;
          }
        })
        .then(function () {
          submitBtn.disabled = false;
          submitBtn.innerHTML = label;
        });
    });
  }

  /* ---------- Footer year ---------- */
  function setYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach(function (el) {
      if (Number(year) > 2026) el.textContent = year;
    });
  }

  /* ---------- Years in business ([data-years-since="2008"]) ---------- */
  /* The number in the HTML stays as the no-JavaScript fallback. */
  function setYearsSince() {
    var now = new Date().getFullYear();
    document.querySelectorAll("[data-years-since]").forEach(function (el) {
      var since = parseInt(el.getAttribute("data-years-since"), 10);
      if (since && now > since) el.textContent = String(now - since);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    highlightActiveNav();
    initMenu();
    initHeader();
    initPageTransition();
    initReveal();
    initScrollSpy();
    initContactForm();
    setYear();
    setYearsSince();
  });
})();
