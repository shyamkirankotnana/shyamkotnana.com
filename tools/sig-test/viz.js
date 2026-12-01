/* viz.js: the evidence board for the Significance Test Calculator.
 * Draws one chart that explains the result and writes the verdict as a sentence.
 * Two groups: each estimate as a bell curve (its sampling distribution) plus the
 * difference with its confidence interval against zero. Crosstab: bars with
 * confidence whiskers and sig letters. GSAP tweens between states when present.
 * Classic script. Exposes window.SigViz. MIT, Shyamkiran Kotnana. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var W = 640, H = 300, last = null;
  var C1 = "#FF3D81", C1D = "#C21857", C2 = "#3FA9F5", C2D = "#1872B8";
  var INK = "#170B26", INK2 = "#4A3D5C", INK3 = "#7A6E8A", REAL = "#00C9A7", REALD = "#007A66", BAR = "#5B2A86";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var svg, layer, verdictTag, verdictText, verdictNote, caption;
  var kind = null, cur = null, tween = null;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(x, y, s, cls, anchor, parent, fill) {
    var t = el("text", { x: x, y: y, "class": cls || "lbl", "text-anchor": anchor || "start" }, parent);
    if (fill) t.setAttribute("style", "fill:" + fill);
    t.textContent = s;
    return t;
  }
  function niceStep(span, target) {
    var raw = span / (target || 5);
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var f = raw / mag;
    return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
  }
  function fmtNum(x, d) { return Number(x).toFixed(d); }
  function fmtP(p) { return p < 0.001 ? "p < 0.001" : "p = " + p.toFixed(3); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function ensure() {
    if (svg) return true;
    svg = document.getElementById("chart");
    verdictTag = document.getElementById("verdict-tag");
    verdictText = document.getElementById("verdict-text");
    verdictNote = document.getElementById("verdict-note");
    caption = document.getElementById("chart-caption");
    if (!svg) return false;
    layer = el("g", {}, svg);
    size();
    var t = null;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(function () { var w = W; size(); if (w !== W && last) { cur = null; last(); } }, 150);
    });
    return true;
  }
  // Narrow screens get a narrower drawing so its words stay readable.
  function size() {
    var w = svg.parentNode.clientWidth || 640;
    W = w < 520 ? 400 : 640;
    H = w < 520 ? 290 : 300;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  }

  function animateTo(target, draw) {
    if (tween) { tween.kill(); tween = null; }
    var canTween = !reduced && window.gsap && cur && cur.kind === target.kind && cur.keys === target.keys;
    if (!canTween) { cur = clone(target); draw(cur); return; }
    var from = cur;
    var obj = { t: 0 };
    tween = window.gsap.to(obj, {
      t: 1, duration: 0.55, ease: "power2.out",
      onUpdate: function () { cur = mix(from, target, obj.t); draw(cur); },
      onComplete: function () { cur = clone(target); draw(cur); },
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function mix(a, b, t) {
    if (typeof b === "number") return typeof a === "number" ? a + (b - a) * t : b;
    if (Array.isArray(b)) return b.map(function (v, i) { return mix(a && a[i], v, t); });
    if (b && typeof b === "object") { var o = {}; for (var k in b) o[k] = mix(a ? a[k] : undefined, b[k], t); return o; }
    return b;
  }

  /* ---------- two groups: bell curves + difference strip ---------- */
  function pdf(x, m, s) { var z = (x - m) / s; return Math.exp(-0.5 * z * z) / s; }

  function drawTwo(d) {
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    var x0 = 44, x1 = W - 30, base = 176, peak = 46;
    var X = function (v) { return x0 + (v - d.xlo) / (d.xhi - d.xlo) * (x1 - x0); };
    var maxPdf = Math.max(1 / d.s1, 1 / d.s2);
    var Y = function (p) { return base - (base - peak) * (p / maxPdf); };

    // axis + ticks
    var ax = el("g", { "class": "axis" }, layer);
    el("line", { x1: x0, x2: x1, y1: base, y2: base, "stroke-width": 1.5 }, ax);
    var step = niceStep(d.xhi - d.xlo, W < 500 ? 4 : 6);
    for (var v = Math.ceil(d.xlo / step) * step; v <= d.xhi + 1e-9; v += step) {
      el("line", { x1: X(v), x2: X(v), y1: base, y2: base + 5 }, ax);
      txt(X(v), base + 19, fmtNum(v, step < 1 ? (step < 0.1 ? 2 : 1) : 0) + d.unit, "lbl", "middle", ax);
    }

    // curves
    [[d.m1, d.s1, C1, "g1"], [d.m2, d.s2, C2, "g2"]].forEach(function (g) {
      var path = "M" + X(d.xlo) + " " + base;
      for (var i = 0; i <= 140; i++) {
        var xv = d.xlo + (d.xhi - d.xlo) * i / 140;
        path += "L" + X(xv).toFixed(1) + " " + Y(pdf(xv, g[0], g[1])).toFixed(1);
      }
      path += "L" + X(d.xhi) + " " + base + "Z";
      el("path", { d: path, fill: g[2], "fill-opacity": 0.18, stroke: g[2], "stroke-width": 2.5, "stroke-linejoin": "round" }, layer);
    });
    // mean markers + labels (the lower one leans left, the higher one right)
    var lowFirst = d.m1 <= d.m2;
    [[d.m1, d.s1, C1D, d.label1, lowFirst], [d.m2, d.s2, C2D, d.label2, !lowFirst]].forEach(function (g) {
      var top = Y(pdf(g[0], g[0], g[1]));
      el("line", { x1: X(g[0]), x2: X(g[0]), y1: base, y2: top, stroke: g[2], "stroke-width": 1.5, "stroke-dasharray": "4 3" }, layer);
      var lx = g[4] ? X(g[0]) - 6 : X(g[0]) + 6;
      txt(lx, Math.max(16, top - 8), g[3], "lbl-strong", g[4] ? "end" : "start", layer, g[2]);
    });

    // difference strip
    var sy = 254, dx0 = W < 500 ? 104 : 140, dx1 = x1;
    var D = function (v) { return dx0 + (v - d.dlo) / (d.dhi - d.dlo) * (dx1 - dx0); };
    txt(x0, sy + 5, "Difference", "lbl-strong", "start", layer);
    el("line", { x1: dx0, x2: dx1, y1: sy, y2: sy, stroke: "rgba(23,11,38,0.14)", "stroke-width": 1 }, layer);
    el("line", { x1: D(0), x2: D(0), y1: sy - 16, y2: sy + 16, stroke: INK, "stroke-width": 1.5, "stroke-dasharray": "3 3" }, layer);
    txt(D(0), sy + 30, "no gap", "lbl", "middle", layer, INK3);
    var col = d.sig ? REAL : INK3, colD = d.sig ? REALD : INK2;
    el("line", { x1: D(d.lo), x2: D(d.hi), y1: sy, y2: sy, stroke: col, "stroke-width": 8, "stroke-linecap": "round" }, layer);
    el("circle", { cx: D(d.diff), cy: sy, r: 7, fill: "#fff", stroke: colD, "stroke-width": 3 }, layer);
    var lbl = W < 500 ? d.diffShort : d.diffLabel;
    var mid = D(d.diff);
    var anchor = mid > dx1 - 120 ? "end" : mid < dx0 + 120 ? "start" : "middle";
    txt(mid, sy - 16, lbl, "lbl-strong", anchor, layer, colD);
  }

  function twoGroups(o) {
    if (!ensure()) return;
    var xlo = Math.min(o.m1 - 4 * o.s1, o.m2 - 4 * o.s2);
    var xhi = Math.max(o.m1 + 4 * o.s1, o.m2 + 4 * o.s2);
    if (o.unit === "%") { xlo = Math.max(0, xlo); xhi = Math.min(100, xhi); }
    if (xhi - xlo < 1e-9) { xhi = xlo + 1; }
    var dlo = Math.min(o.lo, 0), dhi = Math.max(o.hi, 0), pad = (dhi - dlo) * 0.12 || 1;
    var target = {
      kind: "two", keys: "two", unit: o.unit, m1: o.m1, s1: Math.max(o.s1, 1e-9), m2: o.m2, s2: Math.max(o.s2, 1e-9),
      xlo: xlo, xhi: xhi, dlo: dlo - pad, dhi: dhi + pad, lo: o.lo, hi: o.hi, diff: o.diff, sig: o.sig,
      label1: o.label1, label2: o.label2, diffLabel: o.diffLabel, diffShort: o.diffShort,
    };
    if (kind !== "two") { cur = null; kind = "two"; }
    animateTo(target, drawTwo);
  }

  /* ---------- crosstab: bars + whiskers + letters ---------- */
  function drawCross(d) {
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    var x0 = 48, x1 = W - 20, base = 236, topY = 40;
    var Y = function (v) { return base - (v / d.ymax) * (base - topY); };
    var ax = el("g", { "class": "axis" }, layer);
    var step = niceStep(d.ymax, 5);
    for (var v = 0; v <= d.ymax + 1e-9; v += step) {
      el("line", { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: v === 0 ? "rgba(23,11,38,0.4)" : "rgba(23,11,38,0.08)" }, ax);
      txt(x0 - 8, Y(v) + 4, fmtNum(v, 0) + "%", "lbl", "end", ax);
    }
    var k = d.cols.length, band = (x1 - x0) / k, bw = Math.min(58, band * 0.56);
    d.cols.forEach(function (c, i) {
      var cx = x0 + band * (i + 0.5);
      var fill = c.win95 ? REAL : c.win90 ? "#FFC93C" : BAR;
      el("rect", { x: cx - bw / 2, y: Y(c.p), width: bw, height: Math.max(0, base - Y(c.p)), rx: 4, fill: fill, "fill-opacity": c.win95 || c.win90 ? 0.9 : 0.75, stroke: INK, "stroke-width": 1.5 }, layer);
      el("line", { x1: cx, x2: cx, y1: Y(c.hi), y2: Y(c.lo), stroke: INK, "stroke-width": 1.5 }, layer);
      el("line", { x1: cx - 7, x2: cx + 7, y1: Y(c.hi), y2: Y(c.hi), stroke: INK, "stroke-width": 1.5 }, layer);
      el("line", { x1: cx - 7, x2: cx + 7, y1: Y(c.lo), y2: Y(c.lo), stroke: INK, "stroke-width": 1.5 }, layer);
      txt(cx, Y(c.hi) - 22, fmtNum(c.p, 1) + "%", "lbl-strong", "middle", layer);
      if (c.letters) txt(cx, Y(c.hi) - 7, c.letters, "lbl", "middle", layer, REALD);
      txt(cx, base + 18, c.label, "lbl-strong", "middle", layer);
      if (band >= 48) txt(cx, base + 34, "n=" + c.n, "lbl", "middle", layer, INK3);
    });
  }

  function crossChart(o) {
    if (!ensure()) return;
    var maxHi = 0;
    o.cols.forEach(function (c) { if (c.hi > maxHi) maxHi = c.hi; });
    var ymax = Math.min(100, Math.ceil(maxHi * 1.18 / 10) * 10) || 10;
    var target = { kind: "cross", keys: "cross" + o.cols.length, ymax: ymax, cols: o.cols };
    if (kind !== "cross") { cur = null; kind = "cross"; }
    animateTo(target, drawCross);
  }

  function setVerdict(sig, tag, html, note) {
    if (!ensure()) return;
    verdictTag.textContent = tag;
    verdictTag.className = "verdict-tag " + (sig ? "is-sig" : "is-nsig");
    verdictText.innerHTML = html;
    verdictNote.textContent = note || "";
    verdictNote.hidden = !note;
    if (!reduced && window.gsap) window.gsap.fromTo(verdictTag, { scale: 0.9, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(2)" });
  }

  var api = {
    prop: function (inp, res, conf) {
      last = function () { api.prop(inp, res, conf); };
      var p1 = inp.p1, p2 = inp.p2, conf100 = Math.round(conf * 100);
      var s1 = Math.sqrt((p1 / 100) * (1 - p1 / 100) / inp.n1) * 100;
      var s2 = Math.sqrt((p2 / 100) * (1 - p2 / 100) / inp.n2) * 100;
      var gap = Math.abs(res.diff * 100);
      twoGroups({
        unit: "%", m1: p1, s1: s1, m2: p2, s2: s2, diff: res.diff * 100, lo: res.ciLow * 100, hi: res.ciHigh * 100, sig: res.significant,
        label1: "Group 1 · " + fmtNum(p1, 1) + "%", label2: "Group 2 · " + fmtNum(p2, 1) + "%",
        diffLabel: (res.diff >= 0 ? "+" : "−") + fmtNum(gap, 1) + " pts · " + conf100 + "% range " + fmtNum(res.ciLow * 100, 1) + " to " + fmtNum(res.ciHigh * 100, 1),
        diffShort: (res.diff >= 0 ? "+" : "−") + fmtNum(gap, 1) + " pts (" + fmtNum(res.ciLow * 100, 1) + " to " + fmtNum(res.ciHigh * 100, 1) + ")",
      });
      caption.textContent = "Curves: where each group's true % probably sits. Bar: the likely range of the gap; it shows a real difference when it stays clear of “no gap”.";
      var hiG = p1 >= p2 ? ["Group 1", p1, "c1"] : ["Group 2", p2, "c2"], loG = p1 >= p2 ? ["Group 2", p2, "c2"] : ["Group 1", p1, "c1"];
      var head = gap === 0
        ? "Both groups score <b>" + fmtNum(p1, 1) + "%</b>, so there is no gap to test."
        : '<b class="' + hiG[2] + '">' + hiG[0] + " (" + fmtNum(hiG[1], 1) + "%)</b> is <b>" + fmtNum(gap, 1) + " points higher</b> than " + '<b class="' + loG[2] + '">' + loG[0] + " (" + fmtNum(loG[1], 1) + "%)</b>. ";
      if (gap !== 0) head += res.significant
        ? "At " + conf100 + "% confidence that gap is real (" + fmtP(res.pValue) + ")."
        : "At " + conf100 + "% confidence that gap could be chance (" + fmtP(res.pValue) + ").";
      var note = "";
      if (gap !== 0 && !res.significant) {
        var pbar = (p1 + p2) / 200, zc = window.SigStats.zCrit(conf);
        var need = Math.ceil(2 * pbar * (1 - pbar) * Math.pow(zc / (gap / 100), 2));
        if (isFinite(need) && need > 0) note = "With about " + need.toLocaleString("en-IN") + " people in each group, a " + fmtNum(gap, 1) + "-point gap would pass at " + conf100 + "%.";
      } else if (res.significant) {
        note = "The likely range of the gap, " + fmtNum(res.ciLow * 100, 1) + " to " + fmtNum(res.ciHigh * 100, 1) + " points, stays clear of zero.";
      }
      setVerdict(res.significant, res.significant ? "REAL DIFFERENCE" : "COULD BE CHANCE", head, note);
    },
    mean: function (inp, res, conf) {
      last = function () { api.mean(inp, res, conf); };
      var conf100 = Math.round(conf * 100);
      var s1 = inp.s1 / Math.sqrt(inp.n1), s2 = inp.s2 / Math.sqrt(inp.n2);
      twoGroups({
        unit: "", m1: inp.m1, s1: s1, m2: inp.m2, s2: s2, diff: res.diff, lo: res.ciLow, hi: res.ciHigh, sig: res.significant,
        label1: "Group 1 · " + fmtNum(inp.m1, 2), label2: "Group 2 · " + fmtNum(inp.m2, 2),
        diffLabel: (res.diff >= 0 ? "+" : "−") + fmtNum(Math.abs(res.diff), 2) + " · " + conf100 + "% range " + fmtNum(res.ciLow, 2) + " to " + fmtNum(res.ciHigh, 2),
        diffShort: (res.diff >= 0 ? "+" : "−") + fmtNum(Math.abs(res.diff), 2) + " (" + fmtNum(res.ciLow, 2) + " to " + fmtNum(res.ciHigh, 2) + ")",
      });
      caption.textContent = "Curves: where each group's true mean probably sits. Bar: the likely range of the gap; it shows a real difference when it stays clear of “no gap”.";
      var gap = Math.abs(res.diff);
      var hiFirst = inp.m1 >= inp.m2;
      var head = gap === 0
        ? "Both groups average <b>" + fmtNum(inp.m1, 2) + "</b>, so there is no gap to test."
        : '<b class="c1">Group 1</b> averages <b>' + fmtNum(inp.m1, 2) + '</b> and <b class="c2">Group 2</b> averages <b>' + fmtNum(inp.m2, 2) + "</b>, a gap of <b>" + fmtNum(gap, 2) + "</b> in favour of " + (hiFirst ? '<b class="c1">Group 1</b>' : '<b class="c2">Group 2</b>') + ". " +
          (res.significant ? "At " + conf100 + "% confidence that gap is real (" + fmtP(res.pValue) + ")." : "At " + conf100 + "% confidence that gap could be chance (" + fmtP(res.pValue) + ").");
      var note = gap === 0 ? "" : "The likely range of the gap, " + fmtNum(res.ciLow, 2) + " to " + fmtNum(res.ciHigh, 2) + ", " + (res.significant ? "stays clear of zero." : "includes zero.");
      setVerdict(res.significant, res.significant ? "REAL DIFFERENCE" : "COULD BE CHANCE", head, note);
    },
    cross: function (inp, out) {
      last = function () { api.cross(inp, out); };
      var cols = inp.cols.map(function (c, i) {
        var se = Math.sqrt(c.p * (1 - c.p) / c.n) * 100;
        var up = out.letters[i].upper.join(""), lo = out.letters[i].lower.join("");
        return { label: c.label, n: c.n, p: c.p * 100, lo: Math.max(0, c.p * 100 - 1.96 * se), hi: Math.min(100, c.p * 100 + 1.96 * se), letters: [up, lo].filter(Boolean).join(" "), win95: !!up, win90: !up && !!lo };
      });
      crossChart({ cols: cols });
      caption.textContent = "Bars: each column's %, with whiskers for its 95% range. Letters above a bar name the columns it beats: CAPITALS at 95%, small letters at 90%.";
      var wins = [];
      inp.cols.forEach(function (c, i) {
        var up = out.letters[i].upper, lo = out.letters[i].lower;
        if (up.length) wins.push("<b>" + esc(c.label) + "</b> is higher than " + up.map(esc).join(", ") + " at 95%" + (lo.length ? " and than " + lo.map(function (s) { return esc(s.toUpperCase()); }).join(", ") + " at 90%" : ""));
        else if (lo.length) wins.push("<b>" + esc(c.label) + "</b> is higher than " + lo.map(function (s) { return esc(s.toUpperCase()); }).join(", ") + " at 90% only");
      });
      var any95 = out.pairs.some(function (p) { return p.sig95; });
      var html = wins.length ? wins.join("; ") + "." : "No column is significantly higher than another, even at 90% confidence.";
      var n = out.pairs.length, s = out.pairs.filter(function (p) { return p.sig90; }).length;
      setVerdict(any95, any95 ? "REAL DIFFERENCES" : s ? "WEAK DIFFERENCES" : "NO REAL DIFFERENCE", html, s + " of " + n + " pairs differ at 90% or more.");
    },
    clear: function () {
      if (!ensure()) return;
      last = null;
      if (tween) { tween.kill(); tween = null; }
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      cur = null; kind = null;
      txt(W / 2, H / 2, "Fix the inputs to see the chart", "lbl", "middle", layer, INK3);
      setVerdict(false, "WAITING", "Fix the highlighted inputs to see the answer.", "");
    },
  };
  window.SigViz = api;
})();

/* Phones: a sticky result bar while the evidence board is scrolled out of view. */
(function () {
  "use strict";
  function init() {
    var bar = document.getElementById("mobile-bar"), board = document.getElementById("board"), bench = document.getElementById("bench");
    if (!bar || !board || !bench || !("IntersectionObserver" in window)) return;
    var boardIn = true, benchIn = true;
    var sync = function () { bar.classList.toggle("show", benchIn && !boardIn); };
    new IntersectionObserver(function (e) { boardIn = e[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(board);
    new IntersectionObserver(function (e) { benchIn = e[0].isIntersecting; sync(); }).observe(bench);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
