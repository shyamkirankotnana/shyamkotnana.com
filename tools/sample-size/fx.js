/* fx.js — playful motion helpers (Lenis + GSAP + anime.js).
 * All animations are optional: the page works without them.
 * MIT © 2026 Shyamkiran Kotnana
 */
(function (root) {
  "use strict";

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var FX = {
    reduced: reduced,
    hasAnime: function () { return typeof window.anime === "function"; },
    hasGSAP: function () { return typeof window.gsap !== "undefined"; },
    hasLenis: function () { return typeof window.Lenis !== "undefined"; }
  };

  // Lenis smooth scroll, driven by GSAP ticker
  function initScroll() {
    if (reduced) return;
    if (!FX.hasLenis() || !FX.hasGSAP()) return;
    try {
      var lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
      FX.lenis = lenis;
    } catch (e) { /* no-op */ }
  }

  // ScrollTrigger reveals for comic panels and stickers
  function initReveals() {
    if (reduced) return;
    if (!FX.hasGSAP() || !window.ScrollTrigger) return;
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.utils.toArray(".comic").forEach(function (el, i) {
        window.gsap.from(el, {
          opacity: 0, y: 40, rotate: (i % 2 === 0 ? -1.5 : 1.5), duration: .7, ease: "back.out(1.6)",
          scrollTrigger: { trigger: el, start: "top 85%" }
        });
      });
      window.gsap.utils.toArray(".tool-chip").forEach(function (el, i) {
        window.gsap.from(el, {
          opacity: 0, y: 20, scale: .8, duration: .45, delay: i * 0.05, ease: "back.out(2)",
          scrollTrigger: { trigger: el, start: "top 90%" }
        });
      });
      // Parallax: sun + palms
      var sun = document.querySelector(".scene__sun");
      var palms = document.querySelector(".scene__palms");
      if (sun) window.gsap.to(sun, { y: -120, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom top", scrub: true } });
      if (palms) window.gsap.to(palms, { y: 40, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom top", scrub: true } });
      // Cloud drift
      window.gsap.to(".scene__cloud--1", { x: "+=80", duration: 18, repeat: -1, yoyo: true, ease: "sine.inOut" });
      window.gsap.to(".scene__cloud--2", { x: "-=70", duration: 22, repeat: -1, yoyo: true, ease: "sine.inOut" });
    } catch (e) { /* no-op */ }
  }

  // Button squash on press
  function initButtonSquash() {
    if (reduced || !FX.hasAnime()) return;
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".btn, .tab");
      if (!btn) return;
      window.anime.remove(btn);
      window.anime({
        targets: btn,
        scale: [{ value: 0.94, duration: 90, easing: "easeOutQuad" }, { value: 1, duration: 260, easing: "easeOutElastic(1,.5)" }]
      });
    });
  }

  // Count up a number inside an element from current to target
  FX.tickTo = function (el, target, opts) {
    if (!el) return;
    target = Number(target) || 0;
    if (reduced || !FX.hasAnime()) {
      el.textContent = Number(target).toLocaleString("en-IN");
      return;
    }
    var from = Number(String(el.textContent).replace(/[^0-9.-]/g, "")) || 0;
    var obj = { v: from };
    window.anime.remove(obj);
    window.anime({
      targets: obj,
      v: target,
      duration: (opts && opts.duration) || 600,
      easing: "easeOutCubic",
      round: 1,
      update: function () { el.textContent = Math.round(obj.v).toLocaleString("en-IN"); },
      complete: function () { el.textContent = Math.round(target).toLocaleString("en-IN"); }
    });
  };

  // Pop stickers in with stagger
  FX.popIn = function (nodes) {
    if (!nodes || !nodes.length) return;
    if (reduced || !FX.hasAnime()) {
      Array.prototype.forEach.call(nodes, function (n) { n.style.opacity = 1; n.style.transform = "none"; });
      return;
    }
    window.anime.remove(nodes);
    window.anime({
      targets: nodes,
      opacity: [0, 1],
      translateY: [8, 0],
      scale: [0.7, 1],
      delay: window.anime.stagger(4),
      duration: 400,
      easing: "easeOutBack"
    });
  };

  // Confetti burst (small, from a point)
  FX.confetti = function (x, y) {
    if (reduced || !FX.hasAnime()) return;
    var colours = ["#FF3D81", "#FF7A1A", "#FFC93C", "#00C9A7", "#3FA9F5", "#5B2A86"];
    var pieces = [];
    for (var i = 0; i < 24; i++) {
      var p = document.createElement("div");
      p.className = "confetti";
      p.style.background = colours[i % colours.length];
      p.style.left = x + "px"; p.style.top = y + "px";
      document.body.appendChild(p); pieces.push(p);
    }
    window.anime({
      targets: pieces,
      translateX: function () { return window.anime.random(-160, 160); },
      translateY: function () { return window.anime.random(-220, -40); },
      rotate: function () { return window.anime.random(-360, 360); },
      opacity: [{ value: 1, duration: 0 }, { value: 0, duration: 800, delay: 200 }],
      duration: 900,
      easing: "easeOutCubic",
      complete: function () { pieces.forEach(function (p) { p.remove(); }); }
    });
  };

  // Stamp slam (grow + rotate a stamp element)
  FX.stampSlam = function (el) {
    if (!el || reduced || !FX.hasAnime()) return;
    window.anime.remove(el);
    window.anime({
      targets: el,
      scale: [{ value: 1.3, duration: 90 }, { value: 1, duration: 300, easing: "easeOutElastic(1,.5)" }],
      rotate: [{ value: -8, duration: 90 }, { value: -3, duration: 300 }]
    });
  };

  function boot() {
    initScroll();
    initReveals();
    initButtonSquash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  root.FX = FX;
})(window);
