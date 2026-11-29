(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initTheme() {
    var root = document.documentElement;
    var icon = $("tema");
    var btn = $("theme-toggle");
    if (!btn) return;

    if (icon) icon.className = "fa-regular fa-moon";

    function setTheme(t) {
      if (t === "dark") root.setAttribute("data-theme", "dark");
      else root.removeAttribute("data-theme");
    }

    var saved = null;
    try { saved = localStorage.getItem("tema"); } catch (e) {}
    setTheme(saved === "dark" ? "dark" : "light");

    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      setTheme(next);
      try { localStorage.setItem("tema", next); } catch (e) {}
    });

    window.addEventListener("storage", function (e) {
      if (e.key === "tema") setTheme(e.newValue === "dark" ? "dark" : "light");
    });
  }

  function initHero() {
    var bg = $("csbBg");
    var wrap = $("csbWrap");
    var logo = $("csbLogo");
    var hero = document.querySelector(".csb-hero");
    if (!bg || !wrap || !logo || !hero) return;

    var snd = $("csbSound");
    if (snd) {
      snd.addEventListener("click", function () {
        bg.muted = !bg.muted;
        snd.classList.toggle("unmuted", !bg.muted);
      });
    }

    var p = bg.play();
    if (p && p.catch) {
      p.catch(function () {
        var start = function () { bg.play(); };
        document.addEventListener("click", start, { once: true });
        document.addEventListener("touchstart", start, { once: true });
      });
    }

    var MAX = 10, DEPTH = 9, STEP = 2;
    var face = logo.querySelector(".face");
    if (face) {
      for (var i = DEPTH; i >= 1; i--) {
        var d = face.cloneNode();
        d.className = "depth";
        d.alt = "";
        d.setAttribute("aria-hidden", "true");
        d.style.transform = "translateZ(" + -i * STEP + "px)";
        logo.insertBefore(d, face);
      }
    }

    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;

    function frame() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      logo.style.transform = "rotateX(" + cy + "deg) rotateY(" + cx + "deg)";
      logo.style.setProperty("--gx", 50 + cx * 2.5 + "%");
      logo.style.setProperty("--gy", 30 - cy * 2.5 + "%");
      raf = Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01
        ? requestAnimationFrame(frame)
        : null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    function move(e) {
      if (reduceMotion) return;
      var r = wrap.getBoundingClientRect();
      tx = (((e.clientX - r.left) / r.width) * 2 - 1) * MAX;
      ty = -(((e.clientY - r.top) / r.height) * 2 - 1) * MAX;
      kick();
    }
    wrap.addEventListener("pointermove", move);
    wrap.addEventListener("pointerdown", move);
    wrap.addEventListener("pointerleave", function () { tx = ty = 0; kick(); });

    function fitHero() {
      var top = hero.getBoundingClientRect().top + window.pageYOffset;
      document.documentElement.style.setProperty("--cap-h", top + "px");
    }
    fitHero();
    window.addEventListener("load", fitHero);
    window.addEventListener("resize", fitHero);
    window.addEventListener("orientationchange", fitHero);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHero);
    var capEl = $("cap");
    if (capEl && window.ResizeObserver) new ResizeObserver(fitHero).observe(capEl);
  }

  var lenis = null;

  function easeOutQuart(x) { return 1 - Math.pow(1 - x, 4); }

  function initScroll() {
    try {
      if (window.Lenis && !reduceMotion) {
        lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
        window.lenis = lenis;
        var loop = function (t) { lenis.raf(t); requestAnimationFrame(loop); };
        requestAnimationFrame(loop);

        document.querySelectorAll('a[href^="#"]').forEach(function (a) {
          a.addEventListener("click", function (e) {
            var href = a.getAttribute("href");
            if (!href || href === "#") return;
            var t = document.querySelector(href);
            if (!t) return;
            e.preventDefault();
            lenis.scrollTo(t, { duration: 1.5, easing: easeOutQuart, offset: -80 });
          });
        });
      }
    } catch (err) {}

    var logo = $("logoBeius");
    if (logo) {
      logo.addEventListener("click", function () {
        if (lenis) lenis.scrollTo(0, { duration: 1.6, easing: easeOutQuart });
        else window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function initLightbox() {
    var lb = $("lightbox");
    var big = $("pozaMare");
    if (!lb || !big) return;

    function close() { lb.classList.remove("open"); }
    window.inchide = close;

    var prev = $("lbPrev");
    var next = $("lbNext");
    var closeBtn = $("lbClose");
    var cnt = $("lbCount");

    if (prev && next) {
      var group = [], idx = 0;

      var show = function (i) {
        idx = (i + group.length) % group.length;
        big.src = group[idx].src;
        big.alt = group[idx].alt;
        if (cnt) cnt.textContent = (idx + 1) + " / " + group.length;
      };

      document.querySelectorAll(".grid").forEach(function (g) {
        var imgs = Array.prototype.slice.call(g.querySelectorAll("img"));
        imgs.forEach(function (img, i) {
          img.addEventListener("click", function () {
            group = imgs;
            show(i);
            lb.classList.add("open");
          });
        });
      });

      prev.addEventListener("click", function (e) { e.stopPropagation(); show(idx - 1); });
      next.addEventListener("click", function (e) { e.stopPropagation(); show(idx + 1); });
      if (closeBtn) closeBtn.addEventListener("click", close);
      lb.addEventListener("click", function (e) { if (e.target === lb) close(); });

      document.addEventListener("keydown", function (e) {
        if (!lb.classList.contains("open")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowLeft") show(idx - 1);
        if (e.key === "ArrowRight") show(idx + 1);
      });

      var x0 = null;
      lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener("touchend", function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
        x0 = null;
      });
    } else {
      document.querySelectorAll("#echipa, #stadion, #pozele img").forEach(function (img) {
        img.addEventListener("click", function () {
          big.src = img.src;
          big.alt = img.alt;
          lb.classList.add("open");
        });
      });
      lb.addEventListener("click", close);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    }
  }

  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!els.length) return;

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (x) {
          if (x.isIntersecting) {
            x.target.classList.add("in");
            io.unobserve(x.target);
          }
        });
      }, { threshold: 0.08 });
      els.forEach(function (el) { io.observe(el); });
    } else {
      els.forEach(function (el) { el.classList.add("in"); });
    }
  }

  function init() {
    initTheme();
    initHero();
    initScroll();
    initLightbox();
    initReveal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
