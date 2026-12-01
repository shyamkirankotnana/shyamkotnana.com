/* crowd.js: the two pictures for the Sample Size Planner.
 * Crowd: your sample as a crowd of people in three.js (one figure per respondent, or per few
 * respondents for big samples). Change the margin of error and watch the crowd grow or shrink.
 * Falls back to a flat 2D crowd without WebGL or with reduced motion.
 * Range: the margin of error drawn as the likely range of the true value on a 0-100% line.
 * Classic script. Exposes window.Crowd and window.Range. MIT, Shyamkiran Kotnana. */
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var noGL = /[?&]nowebgl=1/.test(window.location.search);
  var MAX = 1500, SPACING = 0.74;
  var PALETTE = ["#5B2A86", "#3FA9F5", "#FF3D81", "#00C9A7", "#FFC93C", "#FF7A1A"];
  var fmt = function (x) { return Math.round(x).toLocaleString("en-IN"); };

  var host, caption, mode = null, wanted = 0;
  var three = null, flat = null;
  var shown = { f: 0, r: 1 };
  var tween = null;

  function webglOK() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  function spot(i) {
    var a = i * 2.399963229728653, r = SPACING * Math.sqrt(i + 0.5);
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  function colourOf(i) { return PALETTE[(i * 7 + (i >> 3)) % PALETTE.length]; }

  /* ---------- three.js crowd ---------- */
  function setup3D() {
    var T = window.THREE;
    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);
    var scene = new T.Scene();
    var camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 400);
    camera.position.set(30, 34, 30);
    camera.lookAt(0, 0, 0);
    scene.add(new T.HemisphereLight(0xfff3dc, 0x5b2a86, 0.95));
    var sun = new T.DirectionalLight(0xffffff, 0.55);
    sun.position.set(8, 20, 4);
    scene.add(sun);
    var ground = new T.Mesh(new T.CircleGeometry(1, 72), new T.MeshLambertMaterial({ color: 0xf2dfbd }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    var bodyGeo = new T.CylinderGeometry(0.24, 0.31, 0.78, 10);
    bodyGeo.translate(0, 0.39, 0);
    var headGeo = new T.SphereGeometry(0.2, 12, 10);
    headGeo.translate(0, 0.98, 0);
    var bodies = new T.InstancedMesh(bodyGeo, new T.MeshLambertMaterial(), MAX);
    var heads = new T.InstancedMesh(headGeo, new T.MeshLambertMaterial({ color: 0xffe0c2 }), MAX);
    var col = new T.Color();
    for (var i = 0; i < MAX; i++) bodies.setColorAt(i, col.set(colourOf(i)));
    bodies.instanceColor.needsUpdate = true;
    scene.add(bodies);
    scene.add(heads);
    three = { T: T, renderer: renderer, scene: scene, camera: camera, ground: ground, bodies: bodies, heads: heads, m: new T.Matrix4(), q: new T.Quaternion(), v: new T.Vector3(), s: new T.Vector3() };
    resize();
  }

  function draw3D() {
    var t = three, count = Math.ceil(Math.max(shown.f, 0));
    var lim = Math.min(MAX, Math.max(count, 1));
    for (var i = 0; i < lim; i++) {
      var k = Math.max(0, Math.min(1, shown.f - i));
      k = k * k * (3 - 2 * k);
      var p = spot(i);
      t.v.set(p[0], 0, p[1]);
      t.s.set(k, k, k);
      t.m.compose(t.v, t.q, t.s);
      t.bodies.setMatrixAt(i, t.m);
      t.heads.setMatrixAt(i, t.m);
    }
    t.bodies.count = t.heads.count = count;
    t.bodies.instanceMatrix.needsUpdate = true;
    t.heads.instanceMatrix.needsUpdate = true;
    var R = shown.r;
    t.ground.scale.set(R + 1.4, R + 1.4, 1);
    var w = host.clientWidth || 600, h = host.clientHeight || 300, aspect = w / h;
    var half = Math.max(R * 0.78 + 1.6, (R + 1.8) / aspect);
    t.camera.left = -half * aspect; t.camera.right = half * aspect;
    t.camera.top = half; t.camera.bottom = -half;
    t.camera.updateProjectionMatrix();
    t.renderer.render(t.scene, t.camera);
  }

  /* ---------- flat 2D crowd (no WebGL / reduced motion) ---------- */
  function setup2D() {
    var c = document.createElement("canvas");
    host.appendChild(c);
    flat = { c: c, ctx: c.getContext("2d") };
    resize();
  }
  function draw2D() {
    var c = flat.c, ctx = flat.ctx, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = c.width / dpr, h = c.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var count = Math.ceil(Math.max(shown.f, 0));
    var R = shown.r + 1.2, scale = Math.min(w, h) / 2 / R;
    ctx.fillStyle = "#F2DFBD";
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2, R * scale, R * scale * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    var dot = Math.max(1.6, Math.min(6, scale * 0.3));
    for (var i = 0; i < count; i++) {
      var k = Math.max(0, Math.min(1, shown.f - i));
      var p = spot(i);
      ctx.fillStyle = colourOf(i);
      ctx.beginPath(); ctx.arc(w / 2 + p[0] * scale, h / 2 + p[1] * scale * 0.92, dot * k, 0, Math.PI * 2); ctx.fill();
    }
  }

  function draw() { if (mode === "3d") draw3D(); else if (mode === "2d") draw2D(); }

  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    if (three) three.renderer.setSize(w, h, false);
    if (flat) { var dpr = Math.min(window.devicePixelRatio || 1, 2); flat.c.width = w * dpr; flat.c.height = h * dpr; }
    draw();
  }

  function init() {
    if (mode) return true;
    host = document.getElementById("ss-crowd");
    caption = document.getElementById("ss-crowd-caption");
    if (!host) return false;
    mode = window.THREE && webglOK() && !reduced && !noGL ? "3d" : "2d";
    try { if (mode === "3d") setup3D(); else setup2D(); }
    catch (e) { mode = "2d"; host.innerHTML = ""; three = null; setup2D(); }
    host.setAttribute("data-mode", mode);
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(host);
    else window.addEventListener("resize", resize);
    return true;
  }

  window.Crowd = {
    show: function (n) {
      if (!init()) return;
      wanted = Math.max(0, Math.round(n || 0));
      var per = Math.max(1, Math.ceil(wanted / MAX));
      var figs = Math.ceil(wanted / per);
      var targetR = SPACING * Math.sqrt(Math.max(figs, 1));
      if (caption) {
        caption.textContent = wanted
          ? fmt(wanted) + " completed interviews. " + (per === 1 ? "Each figure is one respondent." : "Each figure is " + per + " respondents.")
          : "";
      }
      if (tween) { tween.kill(); tween = null; }
      if (reduced || !window.gsap) { shown.f = figs; shown.r = targetR; draw(); return; }
      tween = window.gsap.to(shown, { f: figs, r: targetR, duration: Math.min(1.6, 0.5 + Math.abs(figs - shown.f) / 900), ease: "power2.out", onUpdate: draw });
    },
    mode: function () { init(); return mode; },
  };

  /* ---------- margin of error as a range on 0-100% ---------- */
  var NS = "http://www.w3.org/2000/svg";
  var rg = null, cur = null, rt = null;
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function t(x, y, s, anchor, cls, parent, fill) {
    var e = el("text", { x: x, y: y, "text-anchor": anchor || "middle", "class": cls || "lbl" }, parent);
    if (fill) e.setAttribute("style", "fill:" + fill);
    e.textContent = s;
    return e;
  }
  function drawRange(d) {
    var svg = rg.svg, W = rg.W;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var x0 = 20, x1 = W - 20, y = 96;
    var X = function (v) { return x0 + (v / 100) * (x1 - x0); };
    var step = W < 500 ? 25 : 10;
    for (var v = 0; v <= 100; v += step) {
      el("line", { x1: X(v), x2: X(v), y1: y - 4, y2: y + 4, stroke: "rgba(23,11,38,0.35)" }, svg);
      t(X(v), y + 24, v + "%", "middle", "rg-tick", svg, "#7A6E8A");
    }
    el("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: "rgba(23,11,38,0.35)", "stroke-width": 1.5 }, svg);
    el("rect", { x: X(d.low), y: y - 13, width: Math.max(2, X(d.high) - X(d.low)), height: 26, rx: 13, fill: "#00C9A7", "fill-opacity": 0.35, stroke: "#007A66", "stroke-width": 2 }, svg);
    el("line", { x1: X(d.p), x2: X(d.p), y1: y - 22, y2: y + 22, stroke: "#170B26", "stroke-width": 3 }, svg);
    var a = X(d.p) < x0 + 110 ? "start" : X(d.p) > x1 - 110 ? "end" : "middle";
    t(X(d.p), 30, "Survey says " + d.p.toFixed(1) + "%", a, "rg-main", svg);
    t(X(d.p), 52, "true value likely " + d.low.toFixed(1) + "% to " + d.high.toFixed(1) + "%", a, "rg-sub", svg, "#007A66");
  }
  window.Range = {
    show: function (p, moe, low, high) {
      var svg = document.getElementById("moe-range");
      if (!svg) return;
      if (!rg) {
        rg = { svg: svg, W: 600 };
        var fit = function () { var w = svg.parentNode.clientWidth || 600; rg.W = w < 520 ? 400 : 600; svg.setAttribute("viewBox", "0 0 " + rg.W + " 130"); if (cur) drawRange(cur); };
        fit();
        if ("ResizeObserver" in window) new ResizeObserver(fit).observe(svg.parentNode);
      }
      var target = { p: p, low: Math.max(0, low), high: Math.min(100, high) };
      if (rt) { rt.kill(); rt = null; }
      if (!cur || reduced || !window.gsap) { cur = target; drawRange(cur); return; }
      var from = { p: cur.p, low: cur.low, high: cur.high };
      cur = from;
      rt = window.gsap.to(from, { p: target.p, low: target.low, high: target.high, duration: 0.5, ease: "power2.out", onUpdate: function () { drawRange(from); } });
    },
  };
})();
