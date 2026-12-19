/* ==========================================================================
   Shared Motion Layer — M K Mazrui & Associates and Tamal Consultants (v4)
   One script for both sister sites; each site styles the effects in its own css/motion.css.
   Loaded (deferred) after js/main.js on every page. Features only run where their elements exist.

   - No libraries, no inline styles in markup: works under the site's strict CSP.
   - Honours prefers-reduced-motion: the decorative effects simply don't start.
   - Each feature is isolated in its own try/catch; if any part fails, content
     stays fully visible (hidden states only exist under html.motion-ready).
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE_POINTER = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var HAS_IO = "IntersectionObserver" in window;

  if (!REDUCED && HAS_IO) root.classList.add("motion-ready");

  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* One shared observer helper: runs `fn(el)` once when el enters the viewport */
  function onceInView(els, fn, opts) {
    if (!els.length) return;
    if (!HAS_IO) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); }
      });
    }, opts || { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- M2 Split headings into masked words ---------- */
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          if (parts.length === 1 && !parts[0].trim()) return;
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
            var outer = document.createElement("span");
            var inner = document.createElement("span");
            outer.className = "w";
            inner.className = "w__i";
            inner.textContent = part;
            inner.style.setProperty("--i", i++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR" && child.tagName !== "SVG") {
          walk(child);
        }
      });
    })(el);
    el.classList.add("is-split");
  }

  function initHeadlines() {
    $all(".hero h1, .page-hero h1").forEach(splitWords);
    // Section headings only when they live inside a .reveal (that's what triggers them)
    $all(".section-head h2, .feature-split__inner h2, .cta-banner h2, .split__body h2, .service-block__intro h2, .sister-band h2").forEach(function (h) {
      if (h.closest(".reveal")) splitWords(h);
    });
  }

  /* ---------- M6 Icon stroke draw-on ---------- */
  var DRAW_SEL = [
    ".stats__icon", ".service-card__icon svg", ".mv-card__icon", ".client-tile__icon svg",
    ".engage__icon", ".service-block__icon svg", ".signature svg", ".badge-eyebrow svg",
    ".sector-card__icon svg", ".office-icon svg"
  ].join(",");

  function initIconDraw() {
    var svgs = $all(DRAW_SEL).filter(function (svg) { return !svg.querySelector("use"); });
    svgs.forEach(function (svg) {
      svg.classList.add("draw");
      $all("path, circle, rect, ellipse, line, polyline, polygon", svg).forEach(function (shape, n) {
        shape.setAttribute("pathLength", "1");
        shape.classList.add("dl");
        shape.style.setProperty("--di", n);
      });
    });
    onceInView(svgs, function (svg) {
      // Wait a frame so the dash state is painted before we transition it
      requestAnimationFrame(function () {
        svg.classList.add("is-drawing");
        var stagger = parseFloat(getComputedStyle(svg).getPropertyValue("--stagger")) || 0;
        var shapes = svg.querySelectorAll(".dl").length;
        window.setTimeout(function () { svg.classList.add("is-drawn"); }, stagger + 1700 + shapes * 90);
      });
    }, { threshold: 0.4 });
  }

  /* ---------- M5 Counters: 250+ / 20+ / Est. 2006 ---------- */
  function initCounters() {
    var els = $all(".stats__value, .portfolio-cta__figure").filter(function (el) { return /\d/.test(el.textContent); });
    els.forEach(function (el) {
      var text = el.textContent.trim();
      var m = text.match(/^(\D*)(\d+)(.*)$/);
      if (!m) return;
      var target = parseInt(m[2], 10);
      var from = target > 1900 ? target - 20 : 0;      // years count up through the decades, not from zero
      // Screen readers get the final value only; the ticking number is decorative
      var sr = document.createElement("span");
      sr.className = "visually-hidden";
      sr.textContent = text;
      var vis = document.createElement("span");
      vis.className = "count-up";
      vis.setAttribute("aria-hidden", "true");
      vis.textContent = text;
      el.textContent = "";
      el.appendChild(sr);
      el.appendChild(vis);
      el._count = { prefix: m[1], target: target, from: from, suffix: m[3], node: vis };
    });

    onceInView(els.filter(function (el) { return el._count; }), function (el) {
      var c = el._count;
      var dur = 1600;
      var t0 = null;
      function frame(t) {
        if (t0 === null) t0 = t;
        var p = clamp((t - t0) / dur, 0, 1);
        var eased = 1 - Math.pow(1 - p, 4);
        c.node.textContent = c.prefix + Math.round(c.from + (c.target - c.from) * eased) + c.suffix;
        if (p < 1) requestAnimationFrame(frame);
      }
      c.node.textContent = c.prefix + c.from + c.suffix;
      window.setTimeout(function () { requestAnimationFrame(frame); }, 250);
    }, { threshold: 0.6 });
  }

  /* ---------- M12 Give list items an index for cascading ---------- */
  function initCascades() {
    $all(".offerings ul, .client-tile ul, .client-list, .profile__creds, .career__list, .office-list, .compliance").forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (li, i) { li.style.setProperty("--i", i); });
    });
    // Mobile menu rows
    $all(".site-nav .nav > li, .site-nav .nav__extra").forEach(function (li, i) { li.style.setProperty("--mi", i); });
  }

  /* ---------- Section "in view" flags (feature split, CTA banner, profiles) ---------- */
  function initInView() {
    onceInView($all(".feature-split, .cta-banner, .profile"), function (el) { el.classList.add("in-view"); }, { threshold: 0.25 });
  }

  /* ---------- M8 Card spotlight that follows the cursor ---------- */
  function initSpotlight() {
    if (!FINE_POINTER) return;
    $all(".service-card, .client-tile, .profile, .mv-card, .engage__item, .office-card, .sector-card, .stats__item").forEach(function (card) {
      card.classList.add("spot");
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--sx", (e.clientX - r.left) + "px");
        card.style.setProperty("--sy", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- M3 Hero pointer parallax (desktop) ---------- */
  function initPointerParallax() {
    if (!FINE_POINTER) return;
    $all(".hero, .page-hero").forEach(function (hero) {
      var frame = hero.querySelector(".hero__media, .framed-media");
      if (!frame) return;
      var raf = null, mx = 0, my = 0;
      function apply() {
        raf = null;
        frame.style.setProperty("--mx", mx.toFixed(3));
        frame.style.setProperty("--my", my.toFixed(3));
      }
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        mx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        my = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
        if (!raf) raf = requestAnimationFrame(apply);
      });
      hero.addEventListener("pointerleave", function () {
        mx = 0; my = 0;
        if (!raf) raf = requestAnimationFrame(apply);
      });
    });
  }


  /* ---------- Services: oversized watermark numerals behind each block ---------- */
  function initWatermarks() {
    $all(".service-block__intro").forEach(function (intro) {
      var num = intro.querySelector(".service-block__num");
      var m = num ? num.textContent.match(/\d+/) : null;
      if (m) { intro.setAttribute("data-num", (m[0].length < 2 ? "0" : "") + m[0]); intro.classList.add("has-watermark"); }
    });
  }

  /* ---------- Photos below the hero unveil as they scroll into view ---------- */
  function initUnveil() {
    var frames = $all(".framed-media").filter(function (f) { return !f.closest(".hero, .page-hero"); });
    frames.forEach(function (f) { f.classList.add("unveil"); });
    onceInView(frames, function (f) {
      f.classList.add("is-unveiled");
      window.setTimeout(function () { f.classList.add("is-unveil-done"); }, 1500);
    }, { threshold: 0.25 });
  }

  /* ---------- Magnetic primary buttons (desktop): they lean gently toward the cursor ---------- */
  function initMagnetic() {
    if (!FINE_POINTER) return;
    $all(".btn--primary, .btn--navy, .btn--light").forEach(function (btn) {
      btn.classList.add("magnetic");
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18;
        var y = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px";
      });
      btn.addEventListener("pointerleave", function () { btn.style.translate = ""; });
    });
  }

  /* ---------- M1 / M7 / M11 / M14 One scroll loop for everything scroll-linked ---------- */
  function initScrollLinked() {
    var header = document.querySelector(".site-header");
    var bar = null;
    if (header) {
      var wrap = document.createElement("div");
      wrap.className = "scroll-progress";
      wrap.setAttribute("aria-hidden", "true");
      bar = document.createElement("span");
      wrap.appendChild(bar);
      header.appendChild(wrap);
    }

    // Back-to-top button with a progress ring
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "to-top";
    btn.setAttribute("aria-label", "Back to top");
    btn.innerHTML =
      '<svg class="to-top__ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
        '<circle class="ring-bg" cx="24" cy="24" r="22"/>' +
        '<circle class="ring-fg" cx="24" cy="24" r="22" pathLength="1"/>' +
      "</svg>" +
      '<svg class="to-top__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
    document.body.appendChild(btn);
    var ring = btn.querySelector(".ring-fg");
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
      var skip = document.querySelector(".brand");
      if (skip) skip.focus({ preventScroll: true });
    });

    var frames = $all(".framed-media").filter(function (f) { return !f.closest(".hero"); });
    var splits = $all(".feature-split");
    var timelines = $all(".timeline");

    // Services jump bar: each link fills as you read through its section
    var jumps = $all('.service-jump__list a[href^="#"]').map(function (a) {
      var target = null;
      try { target = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); } catch (e) {}
      if (!target) return null;
      var fill = document.createElement("i");
      fill.className = "jump-progress";
      fill.setAttribute("aria-hidden", "true");
      a.appendChild(fill);
      return { fill: fill, target: target };
    }).filter(Boolean);

    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      var max = Math.max(1, document.documentElement.scrollHeight - vh);
      var p = clamp(window.scrollY / max, 0, 1);

      if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if (ring) ring.style.strokeDashoffset = (1 - p).toFixed(4);
      btn.classList.toggle("is-shown", window.scrollY > Math.min(700, vh * 0.9));

      if (REDUCED) return;

      // -1 when an element sits at the bottom of the viewport, +1 at the top
      function travel(el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return null;
        return clamp(((r.top + r.height / 2) / vh - 0.5) * -2, -1, 1);
      }
      frames.concat(splits).forEach(function (el) {
        var t = travel(el);
        if (t !== null) el.style.setProperty("--py", t.toFixed(3));
      });

      jumps.forEach(function (j) {
        var r = j.target.getBoundingClientRect();
        var line = vh * 0.35;
        j.fill.style.transform = "scaleX(" + clamp((line - r.top) / r.height, 0, 1).toFixed(3) + ")";
      });

      timelines.forEach(function (tl) {
        var r = tl.getBoundingClientRect();
        var line = vh * 0.78;
        tl.style.setProperty("--tl", clamp((line - r.top) / r.height, 0, 1).toFixed(3));
        Array.prototype.forEach.call(tl.children, function (li) {
          if (li.getBoundingClientRect().top < line) li.classList.add("is-active");
        });
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("load", onScroll);
    update();
  }

  /* ---------- Run ---------- */
  function run() {
    var always = [initScrollLinked];                    // useful even with reduced motion
    var animated = [initHeadlines, initIconDraw, initCounters, initCascades, initInView, initSpotlight,
                    initPointerParallax, initWatermarks, initUnveil, initMagnetic];
    always.concat(root.classList.contains("motion-ready") ? animated : []).forEach(function (fn) {
      try { fn(); }
      catch (err) {
        console.error("[MKM motion] " + fn.name + " failed", err);
        if (fn === initHeadlines || fn === initIconDraw) root.classList.remove("motion-ready");
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
