/* ui.js — DOM wiring + game layer for the Significance Test Calculator
 * Uses SigStats from stats.js (unchanged). Classic script, no modules.
 * Author: Shyamkiran Kotnana · MIT
 *
 * Behaviour (defaults, validation messages, URL params, copy/share/reset,
 * self-test) matches the original app.js. The UI is new. */

(function () {
  "use strict";
  var S = window.SigStats;

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasAnime = function () { return typeof window.anime === "function"; };
  var hasGsap  = function () { return typeof window.gsap  !== "undefined"; };
  var hasLenis = function () { return typeof window.Lenis !== "undefined"; };

  var state = {
    mode: "prop",
    confidence: 0.95,
    cross: [
      { label: "A", n: 300, p: 45 },
      { label: "B", n: 280, p: 38 },
      { label: "C", n: 320, p: 52 },
    ],
    _lastSummary: "",
    _lastResult: null, // for meter
  };

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function fmt(x, d) { d = d == null ? 4 : d; return Number(x).toFixed(d); }
  function fmtPct(x, d) { d = d == null ? 1 : d; return Number(x * 100).toFixed(d) + "%"; }
  function fmtPp(x, d) { d = d == null ? 1 : d; return (x >= 0 ? "+" : "") + (x * 100).toFixed(d) + " pp"; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clampInt(v, min) {
    v = parseFloat(v);
    if (!isFinite(v)) return NaN;
    v = Math.floor(v);
    if (v < min) return NaN;
    return v;
  }
  function numOrNaN(v) {
    v = parseFloat(v);
    return isFinite(v) ? v : NaN;
  }

  // ---------- tabs ----------
  function selectTab(mode) {
    state.mode = mode;
    ["prop", "mean", "cross"].forEach(function (m) {
      var tab = $("tab-" + m);
      var panel = $("panel-" + m);
      var on = m === mode;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.setAttribute("tabindex", on ? "0" : "-1");
      panel.hidden = !on;
    });
    recalc();
  }

  // ---------- Two proportions ----------
  function readProp() {
    var n1 = clampInt($("p-n1").value, 2);
    var p1 = numOrNaN($("p-p1").value);
    var n2 = clampInt($("p-n2").value, 2);
    var p2 = numOrNaN($("p-p2").value);
    var errs = [];
    if (!isFinite(n1)) errs.push("Base n₁ must be an integer ≥ 2.");
    if (!isFinite(n2)) errs.push("Base n₂ must be an integer ≥ 2.");
    if (!(p1 >= 0 && p1 <= 100)) errs.push("% for group 1 must be between 0 and 100.");
    if (!(p2 >= 0 && p2 <= 100)) errs.push("% for group 2 must be between 0 and 100.");
    return { n1: n1, p1: p1, n2: n2, p2: p2, errs: errs };
  }

  function renderProp() {
    var inp = readProp();
    var err = $("p-err");
    if (inp.errs.length) {
      err.textContent = inp.errs.join(" ");
      emptyResults();
      stampClear();
      setMeter(null, false);
      return;
    }
    err.textContent = "";
    var res = S.twoProportionTest(inp.n1, inp.p1 / 100, inp.n2, inp.p2 / 100, state.confidence);
    var confLabel = Math.round(state.confidence * 100) + "%";
    var sigBadge = res.significant
      ? '<span class="badge sig">Significant at ' + confLabel + "</span>"
      : '<span class="badge nsig">Not significant at ' + confLabel + "</span>";

    var html =
      "<h3>Two proportions result</h3>" +
      '<dl class="result-grid">' +
      "<dt>Difference (p₁ − p₂)</dt><dd>" + fmtPp(res.diff) + "</dd>" +
      "<dt>z</dt><dd>" + fmt(res.z, 4) + "</dd>" +
      "<dt>Two-tailed p-value</dt><dd>" + fmt(res.pValue, 4) + "</dd>" +
      "<dt>Pooled SE</dt><dd>" + fmt(res.sePooled, 5) + "</dd>" +
      "<dt>Unpooled SE</dt><dd>" + fmt(res.seUnpooled, 5) + "</dd>" +
      "<dt>" + confLabel + " CI of difference</dt><dd>" +
      fmtPp(res.ciLow) + " to " + fmtPp(res.ciHigh) + "</dd>" +
      "<dt>Significance</dt><dd>" + sigBadge + "</dd>" +
      "</dl>";
    if (res.smallBase) {
      html += '<div class="warn-box">Warning: at least one group has n·p or n·(1−p) below 5. The normal approximation may be unreliable; consider Fisher\'s exact test.</div>';
    }
    $("results").classList.remove("empty");
    $("results").innerHTML = html;
    state._lastSummary = propSummary(inp, res, confLabel);

    state._lastResult = { kind: "prop", p: res.pValue, sig: res.significant, diff: res.diff, conf: confLabel };
    setMeter(res.pValue, res.significant);
    showStamp(res.significant);
    tickNumbers(".result-grid dd");
    updateMobileBar(res.significant, "Prop · diff " + fmtPp(res.diff) + " · p=" + fmt(res.pValue, 4));
  }

  function propSummary(inp, res, confLabel) {
    return (
      "Two proportions (" + confLabel + " confidence)\n" +
      "Group 1: n=" + inp.n1 + ", p=" + inp.p1 + "%\n" +
      "Group 2: n=" + inp.n2 + ", p=" + inp.p2 + "%\n" +
      "Difference: " + fmtPp(res.diff) + "\n" +
      "z = " + fmt(res.z, 4) + ", p = " + fmt(res.pValue, 4) + "\n" +
      "CI of difference: " + fmtPp(res.ciLow) + " to " + fmtPp(res.ciHigh) + "\n" +
      "Result: " + (res.significant ? "Significant" : "Not significant") + " at " + confLabel
    );
  }

  // ---------- Two means ----------
  function readMean() {
    var n1 = clampInt($("m-n1").value, 2);
    var m1 = numOrNaN($("m-m1").value);
    var s1 = numOrNaN($("m-s1").value);
    var n2 = clampInt($("m-n2").value, 2);
    var m2 = numOrNaN($("m-m2").value);
    var s2 = numOrNaN($("m-s2").value);
    var errs = [];
    if (!isFinite(n1)) errs.push("Base n₁ must be an integer ≥ 2.");
    if (!isFinite(n2)) errs.push("Base n₂ must be an integer ≥ 2.");
    if (!isFinite(m1)) errs.push("Mean 1 is required.");
    if (!isFinite(m2)) errs.push("Mean 2 is required.");
    if (!(s1 > 0)) errs.push("SD 1 must be greater than 0.");
    if (!(s2 > 0)) errs.push("SD 2 must be greater than 0.");
    return { n1: n1, m1: m1, s1: s1, n2: n2, m2: m2, s2: s2, errs: errs };
  }

  function renderMean() {
    var inp = readMean();
    var err = $("m-err");
    if (inp.errs.length) {
      err.textContent = inp.errs.join(" ");
      emptyResults();
      stampClear();
      setMeter(null, false);
      return;
    }
    err.textContent = "";
    var res = S.welchTTest(inp.n1, inp.m1, inp.s1, inp.n2, inp.m2, inp.s2, state.confidence);
    var confLabel = Math.round(state.confidence * 100) + "%";
    var sigBadge = res.significant
      ? '<span class="badge sig">Significant at ' + confLabel + "</span>"
      : '<span class="badge nsig">Not significant at ' + confLabel + "</span>";

    var html =
      "<h3>Two means result (Welch)</h3>" +
      '<dl class="result-grid">' +
      "<dt>Difference (m₁ − m₂)</dt><dd>" + fmt(res.diff, 4) + "</dd>" +
      "<dt>t</dt><dd>" + fmt(res.t, 4) + "</dd>" +
      "<dt>df (Welch–Satterthwaite)</dt><dd>" + fmt(res.df, 2) + "</dd>" +
      "<dt>Two-tailed p-value</dt><dd>" + fmt(res.pValue, 4) + "</dd>" +
      "<dt>SE of difference</dt><dd>" + fmt(res.se, 5) + "</dd>" +
      "<dt>" + confLabel + " CI of difference</dt><dd>" + fmt(res.ciLow, 4) + " to " + fmt(res.ciHigh, 4) + "</dd>" +
      "<dt>Significance</dt><dd>" + sigBadge + "</dd>" +
      "</dl>";
    $("results").classList.remove("empty");
    $("results").innerHTML = html;
    state._lastSummary =
      "Two means (Welch, " + confLabel + " confidence)\n" +
      "Group 1: n=" + inp.n1 + ", mean=" + inp.m1 + ", SD=" + inp.s1 + "\n" +
      "Group 2: n=" + inp.n2 + ", mean=" + inp.m2 + ", SD=" + inp.s2 + "\n" +
      "Difference: " + fmt(res.diff, 4) + "\n" +
      "t = " + fmt(res.t, 4) + ", df = " + fmt(res.df, 2) + ", p = " + fmt(res.pValue, 4) + "\n" +
      "CI of difference: " + fmt(res.ciLow, 4) + " to " + fmt(res.ciHigh, 4) + "\n" +
      "Result: " + (res.significant ? "Significant" : "Not significant") + " at " + confLabel;

    state._lastResult = { kind: "mean", p: res.pValue, sig: res.significant, diff: res.diff, conf: confLabel };
    setMeter(res.pValue, res.significant);
    showStamp(res.significant);
    tickNumbers(".result-grid dd");
    updateMobileBar(res.significant, "Mean · Δ=" + fmt(res.diff, 3) + " · p=" + fmt(res.pValue, 4));
  }

  // ---------- Crosstab ----------
  function defaultLabel(i) {
    return String.fromCharCode(65 + i);
  }
  function renderCrossRows() {
    var host = $("cross-rows");
    host.innerHTML = "";
    state.cross.forEach(function (col, idx) {
      var row = document.createElement("div");
      row.className = "cross-row";
      row.innerHTML =
        '<div><label>Label</label><input type="text" maxlength="4" data-idx="' + idx +
        '" data-field="label" value="' + esc(col.label) + '" aria-label="Column ' + (idx + 1) + ' label" data-testid="cross-label-' + idx + '"></div>' +
        '<div><label>Base n</label><input type="number" inputmode="decimal" min="2" step="1" data-idx="' +
        idx + '" data-field="n" value="' + col.n + '" aria-label="Column ' + (idx + 1) + ' base" data-testid="cross-n-' + idx + '"></div>' +
        '<div><label>%</label><input type="number" inputmode="decimal" min="0" max="100" step="0.1" data-idx="' +
        idx + '" data-field="p" value="' + col.p + '" aria-label="Column ' + (idx + 1) + ' percent" data-testid="cross-p-' + idx + '"></div>' +
        '<button type="button" class="remove" data-remove="' + idx + '" aria-label="Remove column ' + (idx + 1) + '" title="Remove column" data-testid="cross-remove-' + idx + '">×</button>';
      host.appendChild(row);
    });

    host.querySelectorAll("input").forEach(function (el) {
      el.addEventListener("input", onCrossInput);
    });
    host.querySelectorAll("button.remove").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-remove"), 10);
        if (state.cross.length <= 2) return;
        state.cross.splice(idx, 1);
        renderCrossRows();
        recalc();
      });
    });
  }

  function onCrossInput(e) {
    var idx = parseInt(e.target.getAttribute("data-idx"), 10);
    var field = e.target.getAttribute("data-field");
    var val = e.target.value;
    if (field === "label") state.cross[idx].label = val.slice(0, 4) || defaultLabel(idx);
    else if (field === "n") state.cross[idx].n = val === "" ? NaN : parseFloat(val);
    else if (field === "p") state.cross[idx].p = val === "" ? NaN : parseFloat(val);
    recalc();
  }

  function addCrossColumn() {
    if (state.cross.length >= 10) return;
    state.cross.push({ label: defaultLabel(state.cross.length), n: 300, p: 40 });
    renderCrossRows();
    recalc();
  }

  function readCross() {
    var errs = [];
    var cleaned = [];
    state.cross.forEach(function (c, idx) {
      var n = clampInt(c.n, 2);
      var p = numOrNaN(c.p);
      if (!isFinite(n)) errs.push("Column " + (idx + 1) + ": base must be an integer ≥ 2.");
      if (!(p >= 0 && p <= 100)) errs.push("Column " + (idx + 1) + ": % must be between 0 and 100.");
      cleaned.push({ label: c.label || defaultLabel(idx), n: n, p: isFinite(p) ? p / 100 : NaN });
    });
    if (state.cross.length < 2) errs.push("Need at least 2 columns.");
    if (state.cross.length > 10) errs.push("Maximum 10 columns.");
    return { cols: cleaned, errs: errs };
  }

  function renderCross() {
    var inp = readCross();
    var err = $("c-err");
    if (inp.errs.length) {
      err.textContent = inp.errs.join(" ");
      emptyResults();
      stampClear();
      setMeter(null, false);
      return;
    }
    err.textContent = "";
    var out = S.crosstabPairwise(inp.cols);

    var tbl =
      '<table class="cross-table"><thead><tr>' +
      "<th>Column</th><th>Base n</th><th>%</th><th>Higher than</th>" +
      "</tr></thead><tbody>";
    inp.cols.forEach(function (c, i) {
      var upper = out.letters[i].upper.join(" ");
      var lower = out.letters[i].lower.join(" ");
      var cell = "";
      if (upper) cell += '<span class="sig-letters-up">' + esc(upper) + "</span>";
      if (upper && lower) cell += " ";
      if (lower) cell += '<span class="sig-letters-lo">' + esc(lower) + "</span>";
      if (!upper && !lower) cell = '<span class="sig-letters-lo">—</span>';
      tbl +=
        "<tr><td><strong>" + esc(c.label) + "</strong></td>" +
        "<td>" + c.n + "</td><td>" + fmt(c.p * 100, 1) + "%</td>" +
        "<td>" + cell + "</td></tr>";
    });
    tbl += "</tbody></table>";

    var pairsHtml = "";
    var sigPairs = out.pairs.filter(function (p) { return p.sig90; });
    if (sigPairs.length) {
      pairsHtml = "<h4>Significant pairs</h4><ul class=\"pairlist\">";
      sigPairs.forEach(function (p) {
        var higher = p.diff > 0 ? p.labelI : p.labelJ;
        var lower = p.diff > 0 ? p.labelJ : p.labelI;
        var at = p.sig95 ? "95%" : "90%";
        pairsHtml +=
          "<li><strong>" + esc(higher) + "</strong> is higher than <strong>" + esc(lower) + "</strong> by " +
          fmtPp(Math.abs(p.diff)) + " (z = " + fmt(Math.abs(p.z), 3) + ", p = " + fmt(p.pValue, 4) + ") — significant at " + at + ".</li>";
      });
      pairsHtml += "</ul>";
    } else {
      pairsHtml = '<p class="hint" style="margin-top:0.75rem">No pair reaches 90% significance.</p>';
    }

    $("results").classList.remove("empty");
    $("results").innerHTML =
      "<h3>Crosstab row result</h3>" +
      '<p class="hint">UPPERCASE = significant at 95%; lowercase = significant at 90%.</p>' +
      tbl + pairsHtml;

    // plain text summary
    var lines = ["Crosstab row — pairwise sig letters"];
    inp.cols.forEach(function (c, i) {
      var up = out.letters[i].upper.join(" ");
      var lo = out.letters[i].lower.join(" ");
      var flag = (up || lo) ? " (" + [up, lo].filter(Boolean).join(" / ") + ")" : "";
      lines.push(c.label + ": n=" + c.n + ", " + fmt(c.p * 100, 1) + "%" + flag);
    });
    sigPairs.forEach(function (p) {
      var higher = p.diff > 0 ? p.labelI : p.labelJ;
      var lower = p.diff > 0 ? p.labelJ : p.labelI;
      lines.push(higher + " > " + lower + " by " + fmtPp(Math.abs(p.diff)) +
        " (z=" + fmt(p.z, 3) + ", p=" + fmt(p.pValue, 4) + ", " + (p.sig95 ? "95%" : "90%") + ")");
    });
    state._lastSummary = lines.join("\n");

    // Meter: smallest p across all pairs drives the dial. Sig = any sig95.
    var minP = 1;
    var anySig = false;
    out.pairs.forEach(function (p) {
      if (p.pValue < minP) minP = p.pValue;
      if (p.sig95) anySig = true;
    });
    state._lastResult = { kind: "cross", p: minP, sig: anySig, conf: Math.round(state.confidence * 100) + "%" };
    setMeter(minP, anySig);
    showStamp(anySig);
    // sticker pop for letters
    popStickers();
    updateMobileBar(anySig, "Crosstab · " + sigPairs.length + " sig pair" + (sigPairs.length === 1 ? "" : "s"));
  }

  // ---------- empty helper ----------
  function emptyResults() {
    var r = $("results");
    r.innerHTML = '<span class="empty">Fix the inputs above to see results.</span>';
    r.classList.add("empty");
  }

  // ---------- Meter ----------
  function setMeter(p, isSig) {
    var fill = $("meter-fill");
    var marker = $("meter-marker");
    var label = $("meter-value");
    if (p == null || !isFinite(p)) {
      marker.style.left = "0%";
      fill.style.width = "0%";
      label.textContent = "—";
      return;
    }
    // Map p-value to a 0..100% meter from same-same (p near 1) to clearly different (p near 0).
    // Use pct = (1 - p)^2 so small p-values push very close to 100.
    var ratio = Math.max(0, Math.min(1, 1 - p));
    var pct = Math.round(Math.pow(ratio, 1.6) * 100);
    marker.style.left = pct + "%";
    fill.style.width = pct + "%";
    var txt;
    if (isSig)       txt = "Clearly different · p = " + fmt(p, 4);
    else if (p < 0.2) txt = "Leaning different · p = " + fmt(p, 4);
    else              txt = "Same-same · p = " + fmt(p, 4);
    label.textContent = txt;
  }

  // ---------- Stamp ----------
  function stampClear() {
    var st = $("stamp");
    st.className = "stamp";
    st.textContent = "";
  }
  function showStamp(isSig) {
    var st = $("stamp");
    st.textContent = isSig ? "SIGNIFICANT!" : "NOT SIGNIFICANT";
    st.className = "stamp " + (isSig ? "sig" : "nsig");
    // force reflow and animate
    void st.offsetWidth;
    if (!reduced && hasAnime()) {
      window.anime.remove(st);
      window.anime({
        targets: st,
        opacity: [0, 0.95],
        scale: [2, 1],
        rotate: isSig ? [-20, -8] : [8, 2],
        duration: 450,
        easing: "easeOutBack",
      });
      st.classList.add("show");
      if (isSig) confettiBurst();
    } else {
      st.classList.add("show");
      st.style.opacity = 0.92;
      st.style.transform = isSig ? "rotate(-8deg) scale(1)" : "rotate(2deg) scale(1)";
    }
  }

  // ---------- Sticker pop for cross letters ----------
  function popStickers() {
    if (reduced || !hasAnime()) return;
    var els = document.querySelectorAll(".sig-letters-up, .sig-letters-lo");
    if (!els.length) return;
    window.anime({
      targets: els,
      scale: [0.3, 1],
      opacity: [0, 1],
      delay: window.anime.stagger(40),
      duration: 400,
      easing: "easeOutBack",
    });
  }

  // ---------- Number ticking ----------
  function tickNumbers(sel) {
    if (reduced || !hasAnime()) return;
    var dds = document.querySelectorAll(sel);
    dds.forEach(function (dd) {
      var raw = dd.textContent;
      // Match leading sign/number (e.g. "+10.0 pp", "2.0410", "-0.0123")
      var m = raw.match(/^([+\-]?\d+(?:\.\d+)?)/);
      if (!m) return;
      var end = parseFloat(m[1]);
      if (!isFinite(end)) return;
      var rest = raw.slice(m[1].length);
      var obj = { v: 0 };
      var decimals = (m[1].split(".")[1] || "").length;
      window.anime({
        targets: obj,
        v: end,
        round: decimals === 0 ? 1 : null,
        duration: 500,
        easing: "easeOutCubic",
        update: function () {
          var val = decimals ? obj.v.toFixed(decimals) : String(Math.round(obj.v));
          if (end > 0 && raw.charAt(0) === "+") val = "+" + val.replace(/^-/, "");
          dd.textContent = val + rest;
        },
      });
    });
  }

  // ---------- Confetti ----------
  function confettiBurst() {
    if (reduced) return;
    var canvas = $("confetti");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width = window.innerWidth;
    var h = canvas.height = window.innerHeight;
    var pieces = [];
    var colors = ["#FF3D81", "#FF7A1A", "#FFC93C", "#00C9A7", "#3FA9F5", "#5B2A86"];
    var N = 80;
    for (var i = 0; i < N; i++) {
      pieces.push({
        x: w / 2 + (Math.random() - 0.5) * 80,
        y: h / 2 - 60 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 10,
        vy: Math.random() * -14 - 4,
        g: 0.5 + Math.random() * 0.3,
        s: 6 + Math.random() * 8,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        c: colors[Math.floor(Math.random() * colors.length)],
        life: 90 + Math.random() * 30,
      });
    }
    var t = 0;
    function step() {
      t++;
      ctx.clearRect(0, 0, w, h);
      var alive = 0;
      pieces.forEach(function (p) {
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (t < p.life && p.y < h + 40) {
          alive++;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.r);
          ctx.fillStyle = p.c;
          ctx.strokeStyle = "#170B26";
          ctx.lineWidth = 2;
          ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
          ctx.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
          ctx.restore();
        }
      });
      if (alive > 0 && t < 160) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, w, h);
    }
    requestAnimationFrame(step);
  }

  // ---------- Mobile sticky bar ----------
  function updateMobileBar(isSig, text) {
    var dot = $("mb-dot");
    var txt = $("mb-text");
    if (!dot || !txt) return;
    dot.className = "mb-dot " + (isSig ? "sig" : "nsig");
    txt.textContent = (isSig ? "SIG · " : "Not sig · ") + text;
  }

  // ---------- recalc dispatcher ----------
  function recalc() {
    if (state.mode === "prop") renderProp();
    else if (state.mode === "mean") renderMean();
    else renderCross();
  }

  // ---------- share link encoding ----------
  function encodeState() {
    var q = new URLSearchParams();
    q.set("m", state.mode);
    q.set("c", String(state.confidence));
    if (state.mode === "prop") {
      q.set("n1", $("p-n1").value);
      q.set("p1", $("p-p1").value);
      q.set("n2", $("p-n2").value);
      q.set("p2", $("p-p2").value);
    } else if (state.mode === "mean") {
      q.set("n1", $("m-n1").value);
      q.set("m1", $("m-m1").value);
      q.set("s1", $("m-s1").value);
      q.set("n2", $("m-n2").value);
      q.set("m2", $("m-m2").value);
      q.set("s2", $("m-s2").value);
    } else {
      var cols = state.cross.map(function (c) {
        return encodeURIComponent(c.label) + ":" + c.n + ":" + c.p;
      }).join("|");
      q.set("cols", cols);
    }
    return q.toString();
  }

  function restoreFromUrl() {
    var q = new URLSearchParams(window.location.search);
    if (!q.has("m") && !q.has("cols") && !q.get("selftest")) return;
    var m = q.get("m") || "prop";
    if (!/^(prop|mean|cross)$/.test(m)) m = "prop";
    var c = parseFloat(q.get("c"));
    if ([0.90, 0.95, 0.99].indexOf(c) >= 0) {
      state.confidence = c;
      $("confidence").value = String(c);
    }
    if (m === "prop") {
      if (q.has("n1")) $("p-n1").value = q.get("n1");
      if (q.has("p1")) $("p-p1").value = q.get("p1");
      if (q.has("n2")) $("p-n2").value = q.get("n2");
      if (q.has("p2")) $("p-p2").value = q.get("p2");
    } else if (m === "mean") {
      if (q.has("n1")) $("m-n1").value = q.get("n1");
      if (q.has("m1")) $("m-m1").value = q.get("m1");
      if (q.has("s1")) $("m-s1").value = q.get("s1");
      if (q.has("n2")) $("m-n2").value = q.get("n2");
      if (q.has("m2")) $("m-m2").value = q.get("m2");
      if (q.has("s2")) $("m-s2").value = q.get("s2");
    } else {
      var raw = q.get("cols");
      if (raw) {
        var parsed = raw.split("|").map(function (chunk) {
          var parts = chunk.split(":");
          return {
            label: decodeURIComponent(parts[0] || "A").slice(0, 4),
            n: parseFloat(parts[1]),
            p: parseFloat(parts[2]),
          };
        }).filter(function (c) {
          return c.label && isFinite(c.n) && isFinite(c.p);
        });
        if (parsed.length >= 2 && parsed.length <= 10) state.cross = parsed;
      }
    }
    selectTab(m);
    if (m === "cross") renderCrossRows();
  }

  // ---------- events ----------
  function attachEvents() {
    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectTab(btn.getAttribute("data-mode"));
        if (!reduced && hasAnime()) {
          window.anime({ targets: btn, scale: [0.94, 1], duration: 220, easing: "easeOutBack" });
        }
      });
    });

    $("confidence").addEventListener("change", function () {
      state.confidence = parseFloat($("confidence").value);
      recalc();
    });

    ["p-n1", "p-p1", "p-n2", "p-p2"].forEach(function (id) {
      $(id).addEventListener("input", recalc);
    });
    ["m-n1", "m-m1", "m-s1", "m-n2", "m-m2", "m-s2"].forEach(function (id) {
      $(id).addEventListener("input", recalc);
    });

    $("cross-add").addEventListener("click", addCrossColumn);

    $("btn-copy").addEventListener("click", function () {
      var txt = state._lastSummary || "";
      if (!txt) return;
      var fallback = function () {
        var ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(fallback);
      } else {
        fallback();
      }
      $("btn-copy").textContent = "Copied ✓";
      setTimeout(function () { $("btn-copy").textContent = "Copy result"; }, 1400);
    });

    $("btn-share").addEventListener("click", function () {
      var url = window.location.origin + window.location.pathname + "?" + encodeState();
      var fallback = function () {
        var ta = document.createElement("textarea");
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).catch(fallback);
      } else {
        fallback();
      }
      history.replaceState(null, "", "?" + encodeState());
      $("btn-share").textContent = "Link copied ✓";
      setTimeout(function () { $("btn-share").textContent = "Share link"; }, 1600);
    });

    $("btn-reset").addEventListener("click", function () {
      $("p-n1").value = 200; $("p-p1").value = 45; $("p-n2").value = 200; $("p-p2").value = 35;
      $("m-n1").value = 50;  $("m-m1").value = 7.2; $("m-s1").value = 1.5;
      $("m-n2").value = 60;  $("m-m2").value = 6.6; $("m-s2").value = 1.8;
      $("confidence").value = "0.95";
      state.confidence = 0.95;
      state.cross = [
        { label: "A", n: 300, p: 45 },
        { label: "B", n: 280, p: 38 },
        { label: "C", n: 320, p: 52 },
      ];
      renderCrossRows();
      history.replaceState(null, "", window.location.pathname);
      selectTab("prop");
    });

    // Mobile bar: tap to scroll to results
    var mbtn = $("mobile-bar-toggle");
    if (mbtn) {
      mbtn.addEventListener("click", function () {
        var r = $("results");
        if (r) r.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      });
    }
  }

  // ---------- self-test ----------
  function runSelfTest() {
    var box = $("selftest");
    box.hidden = false;
    var r = S.selfTest();
    var total = r.results.length;
    var passed = r.results.filter(function (x) { return x.pass; }).length;
    var lines = [];
    if (r.pass) {
      lines.push("SELFTEST PASS " + passed + "/" + total);
    } else {
      lines.push("SELFTEST FAIL " + (total - passed) + "/" + total);
    }
    lines.push("");
    r.results.forEach(function (item) {
      lines.push(
        (item.pass ? "  ✓ " : "  ✗ ") + item.name +
        "  got=" + (typeof item.got === "number" ? item.got.toFixed(4) : item.got) +
        "  expected≈" + item.expected +
        (item.tol != null ? "  tol=" + item.tol : "")
      );
    });
    box.textContent = lines.join("\n");
    box.classList.toggle("pass", r.pass);
    box.classList.toggle("fail", !r.pass);
    if (window.console) {
      if (r.pass) console.log("SELFTEST PASS " + passed + "/" + total, r);
      else console.error("SELFTEST FAIL " + (total - passed) + "/" + total, r);
    }
  }

  // ---------- GSAP + Lenis setup ----------
  function initMotion() {
    if (reduced) return;
    try {
      if (hasLenis() && hasGsap()) {
        var lenis = new window.Lenis({ duration: 1.1, smoothWheel: true, smoothTouch: false });
        window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
        window.gsap.ticker.lagSmoothing(0);
      }
      if (hasGsap() && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        // Parallax decorative layers
        window.gsap.to(".sun", { y: -40, ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".palm-l", { y: -20, ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".palm-r", { y: -30, ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".cloud-1", { x: 60, ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom top", scrub: true } });
        window.gsap.to(".cloud-2", { x: -80, ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom top", scrub: true } });

        // Section reveals
        window.gsap.utils.toArray(".card").forEach(function (card) {
          window.gsap.from(card, {
            y: 40,
            opacity: 0,
            duration: 0.7,
            ease: "power2.out",
            scrollTrigger: { trigger: card, start: "top 85%" },
          });
        });

        // Pinned storytelling: keep the first .prose section pinned briefly
        var firstProse = document.querySelector(".prose");
        if (firstProse) {
          window.gsap.to(firstProse, {
            backgroundColor: "#FFF3DC",
            scrollTrigger: { trigger: firstProse, start: "top 20%", end: "+=300", pin: false, scrub: true },
          });
        }
      }

      if (hasAnime()) {
        // Hero sticker reveal
        window.anime({
          targets: ".eyebrow.sticker",
          scale: [0.6, 1], rotate: [-10, -3], opacity: [0, 1],
          duration: 700, easing: "easeOutBack",
        });
        window.anime({
          targets: ".display",
          translateY: [20, 0], opacity: [0, 1],
          duration: 900, easing: "easeOutCubic",
        });
      }
    } catch (e) {
      // CDN failure or script error: keep the page functional without motion.
      if (window.console) console.warn("Motion disabled:", e);
    }
  }

  // ---------- init ----------
  function init() {
    renderCrossRows();
    attachEvents();
    restoreFromUrl();
    recalc();
    var q = new URLSearchParams(window.location.search);
    if (q.get("selftest") === "1") runSelfTest();
    // Motion runs after a short delay so CDN scripts can load (they are deferred).
    setTimeout(initMotion, 50);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
