/* ui.js — DOM wiring for the Sunset Arcade edition.
 * Mirrors every input, output, URL param, copy/share/reset, CSV export
 * and self-test from the original app.js, adds playful feedback.
 * Pure vanilla JS. Reads window.SSCalc (from calc.js).
 * MIT © 2026 Shyamkiran Kotnana
 */
(function () {
  "use strict";
  var C = window.SSCalc;
  var FX = window.FX || {};

  var $ = function (id) { return document.getElementById(id); };
  var fmtN = function (x) {
    if (x == null || !isFinite(x)) return "—";
    return Number(x).toLocaleString("en-IN");
  };
  var fmt2 = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
  var fmt1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  function escapeAttr(s) { return String(s).replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function escapeHTML(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ---------- Tabs ----------
  var tabs = document.querySelectorAll('.tab');
  var panels = { sample: $("panel-sample"), moe: $("panel-moe"), quota: $("panel-quota") };
  var activeTab = "sample";
  function activate(name) {
    activeTab = name;
    tabs.forEach(function (t) {
      var on = t.id === "tab-" + name;
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    Object.keys(panels).forEach(function (k) {
      panels[k].classList.toggle("active", k === name);
    });
    try { history.replaceState(null, "", setQuery({ tab: name })); } catch (e) {}
    updateStickybar();
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { activate(t.id.replace("tab-", "")); });
  });

  // ---------- URL state ----------
  function readQuery() {
    var out = {};
    var q = (location.search || "").replace(/^\?/, "");
    if (!q) return out;
    q.split("&").forEach(function (pair) {
      if (!pair) return;
      var kv = pair.split("=");
      var k = decodeURIComponent(kv[0] || "");
      var v = decodeURIComponent((kv[1] || "").replace(/\+/g, " "));
      out[k] = v;
    });
    return out;
  }
  function setQuery(obj) {
    var cur = readQuery();
    Object.keys(obj).forEach(function (k) {
      if (obj[k] == null || obj[k] === "") delete cur[k]; else cur[k] = obj[k];
    });
    var parts = [];
    Object.keys(cur).forEach(function (k) {
      parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(cur[k]));
    });
    return location.pathname + (parts.length ? "?" + parts.join("&") : "");
  }

  // ---------- Copy helper ----------
  function copyText(text, btn) {
    var fallback = function () {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.top = "-9999px";
        document.body.appendChild(ta); ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        flash(btn, "Copied");
      } catch (e) { flash(btn, "Press Ctrl+C"); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(btn, "Copied"); burstFrom(btn); }).catch(fallback);
    } else { fallback(); burstFrom(btn); }
  }
  function flash(btn, msg) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = msg;
    setTimeout(function () { btn.textContent = old; }, 1200);
  }
  function burstFrom(el) {
    if (!el || !FX.confetti) return;
    var r = el.getBoundingClientRect();
    FX.confetti(r.left + r.width / 2, r.top + r.height / 2);
  }

  // ==================================================
  // TAB 1 — Sample size
  // ==================================================
  var ssInputs = ["ss-conf", "ss-moe", "ss-p", "ss-N", "ss-deff", "ss-inc"];

  function readSS() {
    return {
      confidence: Number($("ss-conf").value),
      moePct: Number($("ss-moe").value),
      pPct: Number($("ss-p").value),
      N: $("ss-N").value.trim() === "" ? null : Number($("ss-N").value),
      deff: Number($("ss-deff").value),
      incidencePct: $("ss-inc").value.trim() === "" ? null : Number($("ss-inc").value)
    };
  }

  function renderSS() {
    var opts = readSS();
    var r = C.sampleSize(opts);
    var box = $("ss-result");
    var tbody = $("ss-table").querySelector("tbody");
    tbody.innerHTML = "";
    if (r.error) {
      box.innerHTML = '<div class="alert err">' + r.error + "</div>";
      $("ss-crowd").innerHTML = "";
      updateStickybar();
      return;
    }
    var parts = [];
    parts.push('<div class="label">Required completes</div>');
    parts.push('<div class="big" id="ss-big" data-testid="ss-n">' + fmtN(r.n) + '</div>');
    var meta = [];
    meta.push("at " + opts.confidence + "% confidence");
    meta.push("±" + fmt1(opts.moePct) + "% MOE");
    meta.push("p = " + fmt1(opts.pPct) + "%");
    if (opts.N) meta.push("N = " + fmtN(opts.N));
    meta.push("design effect = " + fmt1(opts.deff));
    parts.push('<div class="muted" style="margin-top:4px">' + meta.join(" · ") + "</div>");

    parts.push('<dl class="kv">');
    parts.push("<dt>Base n₀ (simple random)</dt><dd>" + fmtN(Math.ceil(r.n0)) + "</dd>");
    parts.push("<dt>After design effect</dt><dd>" + fmtN(Math.ceil(r.nEff)) + "</dd>");
    if (opts.N) parts.push("<dt>After finite population correction</dt><dd>" + fmtN(r.nCorrected) + "</dd>");
    if (r.contacts != null) {
      parts.push("<dt>Contacts/invites needed</dt><dd data-testid=\"ss-contacts\">" + fmtN(r.contacts) + " at " + fmt1(r.incidencePct) + "% incidence</dd>");
    }
    parts.push("</dl>");
    box.innerHTML = parts.join("");

    r.table.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>±" + row.moe + "%</td><td>" + fmtN(row.n) + "</td>";
      tbody.appendChild(tr);
    });

    // Tick the big number
    var bigEl = $("ss-big");
    if (FX.tickTo && bigEl) {
      bigEl.textContent = "0";
      FX.tickTo(bigEl, r.n, { duration: 650 });
    }

    renderCrowd(r.n);
    updateStickybar();
  }

  // One icon per ~N/120 respondents (cap ~120 icons)
  function renderCrowd(n) {
    var crowd = $("ss-crowd");
    if (!crowd) return;
    crowd.innerHTML = "";
    if (!n || n <= 0) return;
    var MAX = 120;
    var step = Math.max(1, Math.ceil(n / MAX));
    var count = Math.min(MAX, Math.ceil(n / step));
    var classes = ["", "c-f", "c-l", "c-s", "c-g", "c-m"];
    var nodes = [];
    for (var i = 0; i < count; i++) {
      var d = document.createElement("div");
      d.className = "crowd__p " + classes[i % classes.length];
      d.title = "~" + step + " respondents";
      crowd.appendChild(d);
      nodes.push(d);
    }
    if (FX.popIn) FX.popIn(nodes);
    else nodes.forEach(function (n) { n.style.opacity = 1; n.style.transform = "none"; });
  }

  function syncSSFromQuery(q) {
    if (q["ss-conf"]) $("ss-conf").value = q["ss-conf"];
    if (q["ss-moe"]) $("ss-moe").value = q["ss-moe"];
    if (q["ss-p"]) $("ss-p").value = q["ss-p"];
    if (q["ss-N"] != null) $("ss-N").value = q["ss-N"];
    if (q["ss-deff"]) $("ss-deff").value = q["ss-deff"];
    if (q["ss-inc"] != null) $("ss-inc").value = q["ss-inc"];
  }

  ssInputs.forEach(function (id) {
    var el = $(id);
    el.addEventListener("input", function () {
      renderSS();
      try { history.replaceState(null, "", setQuery(ssQueryObj())); } catch (e) {}
    });
    el.addEventListener("change", renderSS);
  });

  function ssQueryObj() {
    return {
      tab: "sample",
      "ss-conf": $("ss-conf").value,
      "ss-moe": $("ss-moe").value,
      "ss-p": $("ss-p").value,
      "ss-N": $("ss-N").value,
      "ss-deff": $("ss-deff").value,
      "ss-inc": $("ss-inc").value
    };
  }

  $("ss-copy").addEventListener("click", function () {
    var opts = readSS();
    var r = C.sampleSize(opts);
    if (r.error) return;
    var lines = [];
    lines.push("Sample size: " + r.n + " completes");
    lines.push("Confidence: " + opts.confidence + "%  |  MOE: ±" + fmt1(opts.moePct) + "%  |  p: " + fmt1(opts.pPct) + "%");
    if (opts.N) lines.push("Population: " + fmtN(opts.N));
    lines.push("Design effect: " + fmt1(opts.deff));
    if (r.contacts != null) lines.push("Contacts needed: " + fmtN(r.contacts) + " at " + fmt1(r.incidencePct) + "% incidence");
    copyText(lines.join("\n"), this);
  });
  $("ss-share").addEventListener("click", function () {
    var url = location.origin + setQuery(ssQueryObj());
    copyText(url, this);
  });
  $("ss-reset").addEventListener("click", function () {
    $("ss-conf").value = "95"; $("ss-moe").value = "5"; $("ss-p").value = "50";
    $("ss-N").value = ""; $("ss-deff").value = "1.0"; $("ss-inc").value = "";
    renderSS();
    history.replaceState(null, "", location.pathname);
  });

  // ==================================================
  // TAB 2 — Margin of error (with archery target)
  // ==================================================
  var moeInputs = ["moe-n", "moe-conf", "moe-p", "moe-N", "moe-deff"];

  function readMOE() {
    return {
      n: Number($("moe-n").value),
      confidence: Number($("moe-conf").value),
      pPct: Number($("moe-p").value),
      N: $("moe-N").value.trim() === "" ? null : Number($("moe-N").value),
      deff: Number($("moe-deff").value)
    };
  }

  function renderMOE() {
    var opts = readMOE();
    var r = C.marginOfError(opts);
    var box = $("moe-result");
    if (r.error) { box.innerHTML = '<div class="alert err">' + r.error + "</div>"; updateStickybar(); return; }
    var parts = [];
    parts.push('<div class="label">Margin of error</div>');
    parts.push('<div class="big" id="moe-big" data-testid="moe-value">±' + fmt2(r.moePct) + ' pp</div>');
    var meta = [];
    meta.push("n = " + fmtN(opts.n));
    meta.push(opts.confidence + "% confidence");
    meta.push("p = " + fmt1(opts.pPct) + "%");
    if (opts.N) meta.push("N = " + fmtN(opts.N));
    if (opts.deff !== 1) meta.push("design effect = " + fmt1(opts.deff));
    parts.push('<div class="muted" style="margin-top:4px">' + meta.join(" · ") + "</div>");
    parts.push('<dl class="kv">');
    parts.push("<dt>Range for p = " + fmt1(opts.pPct) + "%</dt><dd>" + fmt2(r.low) + "% to " + fmt2(r.high) + "%</dd>");
    if (opts.N) parts.push("<dt>Without finite population correction</dt><dd>±" + fmt2(r.moePctNoFPC) + " pp</dd>");
    parts.push("</dl>");
    box.innerHTML = parts.join("");

    // Target: rings shrink as moePct shrinks. Arrow moves towards bullseye.
    // moePct range: ~0.3 (near perfect) to ~15 (very loose)
    var moe = r.moePct || 0.1;
    // Scale ring radii. Baseline: ring-4 starts at 130, ring-1 at 38.
    var scale = Math.min(1.1, Math.max(0.35, moe / 5)); // at ±5 pp -> 1.0
    function sr(id, base) { var c = $(id); if (c) c.setAttribute("r", String(Math.round(base * scale))); }
    sr("ring-4", 130); sr("ring-3", 100); sr("ring-2", 70); sr("ring-1", 38);
    // Arrow: closer to center when moe is small, confidence is high.
    var dist = Math.min(120, Math.max(8, moe * 10));
    var arrow = $("arrow");
    if (arrow) {
      // Position arrow at angle 45deg from centre (160,160)
      var ang = -45 * Math.PI / 180;
      var cx = 160 + Math.cos(ang) * dist;
      var cy = 160 + Math.sin(ang) * dist;
      arrow.setAttribute("transform", "translate(" + cx + "," + cy + ") rotate(45)");
    }

    updateStickybar();
  }

  moeInputs.forEach(function (id) {
    $(id).addEventListener("input", function () {
      renderMOE();
      try { history.replaceState(null, "", setQuery(moeQueryObj())); } catch (e) {}
    });
    $(id).addEventListener("change", renderMOE);
  });
  function moeQueryObj() {
    return {
      tab: "moe",
      "moe-n": $("moe-n").value,
      "moe-conf": $("moe-conf").value,
      "moe-p": $("moe-p").value,
      "moe-N": $("moe-N").value,
      "moe-deff": $("moe-deff").value
    };
  }
  function syncMOEFromQuery(q) {
    if (q["moe-n"]) $("moe-n").value = q["moe-n"];
    if (q["moe-conf"]) $("moe-conf").value = q["moe-conf"];
    if (q["moe-p"]) $("moe-p").value = q["moe-p"];
    if (q["moe-N"] != null) $("moe-N").value = q["moe-N"];
    if (q["moe-deff"]) $("moe-deff").value = q["moe-deff"];
  }
  $("moe-copy").addEventListener("click", function () {
    var opts = readMOE();
    var r = C.marginOfError(opts);
    if (r.error) return;
    var lines = [];
    lines.push("Margin of error: ±" + fmt2(r.moePct) + " pp");
    lines.push("n = " + fmtN(opts.n) + "  |  " + opts.confidence + "% conf  |  p = " + fmt1(opts.pPct) + "%");
    if (opts.N) lines.push("Population: " + fmtN(opts.N));
    if (opts.deff !== 1) lines.push("Design effect: " + fmt1(opts.deff));
    lines.push("Range: " + fmt2(r.low) + "% to " + fmt2(r.high) + "%");
    copyText(lines.join("\n"), this);
  });
  $("moe-share").addEventListener("click", function () {
    copyText(location.origin + setQuery(moeQueryObj()), this);
  });
  $("moe-reset").addEventListener("click", function () {
    $("moe-n").value = "400"; $("moe-conf").value = "95"; $("moe-p").value = "50";
    $("moe-N").value = ""; $("moe-deff").value = "1.0";
    renderMOE();
    history.replaceState(null, "", location.pathname);
  });

  // ==================================================
  // TAB 3 — Quota planner
  // ==================================================
  var defaultCells = [
    { label: "Mumbai", share: 25 },
    { label: "Delhi NCR", share: 25 },
    { label: "Bengaluru", share: 25 },
    { label: "Chennai", share: 25 }
  ];
  var defaultCols = [
    { label: "NCCS A", share: 30 },
    { label: "NCCS B", share: 40 },
    { label: "NCCS C", share: 30 }
  ];
  var cells = defaultCells.map(function (c) { return { label: c.label, share: c.share }; });
  var cols = defaultCols.map(function (c) { return { label: c.label, share: c.share }; });

  function renderRows(container, data, onChange) {
    container.innerHTML = "";
    data.forEach(function (row, i) {
      var div = document.createElement("div");
      div.className = "row";
      div.innerHTML =
        '<input type="text" aria-label="Cell label" placeholder="Label" value="' + escapeAttr(row.label) + '" data-i="' + i + '" data-k="label" />' +
        '<input type="number" inputmode="decimal" aria-label="Share (%)" min="0" step="0.1" value="' + row.share + '" data-i="' + i + '" data-k="share" />' +
        '<button type="button" class="remove" aria-label="Remove row" data-remove="' + i + '">×</button>';
      container.appendChild(div);
    });
    Array.prototype.forEach.call(container.querySelectorAll("input"), function (inp) {
      inp.addEventListener("input", function () {
        var i = +inp.dataset.i;
        var k = inp.dataset.k;
        if (k === "share") data[i].share = Number(inp.value) || 0;
        else data[i].label = inp.value;
        onChange();
      });
    });
    Array.prototype.forEach.call(container.querySelectorAll("button.remove"), function (btn) {
      btn.addEventListener("click", function () {
        var i = +btn.dataset.remove;
        if (data.length <= 1) return;
        data.splice(i, 1);
        renderRows(container, data, onChange);
        onChange();
      });
    });
    // Pop-in sticker feedback
    if (FX.popIn) FX.popIn(container.querySelectorAll(".row"));
  }

  function sumShares(arr) { return arr.reduce(function (a, b) { return a + (Number(b.share) || 0); }, 0); }

  function renderShareAlert(targetId, arr, normaliseId) {
    var sum = sumShares(arr);
    var box = $(targetId);
    if (Math.abs(sum - 100) < 0.05) {
      box.innerHTML = '<div class="alert ok">Shares add to 100%. ✓</div>';
      return;
    }
    box.innerHTML = '<div class="alert warn">Shares add to ' + fmt2(sum) + '%. <button class="btn btn--small" type="button" data-normalise="' + normaliseId + '">Normalise</button></div>';
    var btn = box.querySelector("[data-normalise]");
    if (btn) btn.addEventListener("click", function () { $(normaliseId).click(); });
  }

  function renderQuota() {
    var total = Math.max(0, Math.round(Number($("q-total").value) || 0));
    var method = $("q-method").value;
    var minBase = Math.max(0, Math.round(Number($("q-minbase").value) || 0));
    var conf = Number($("q-conf").value);
    var z = C.zFor(conf);

    $("q-minbase-field").style.opacity = method === "min-base" ? "1" : "0.5";

    renderShareAlert("q-share-alert", cells, "q-normalise");

    var alloc = C.allocateQuotas(total, cells, method, minBase);
    var sumAlloc = alloc.reduce(function (a, b) { return a + b.n; }, 0);
    var tbody = $("q-table").querySelector("tbody");
    tbody.innerHTML = "";

    var popSum = sumShares(cells) || 1;
    var rowsForKish = [];
    alloc.forEach(function (a) {
      var popShare = (a.share / popSum) * 100;
      var sampleShare = sumAlloc > 0 ? (a.n / sumAlloc) * 100 : 0;
      var weight = sampleShare > 0 ? popShare / sampleShare : 0;
      var moe = a.n > 0 ? z * Math.sqrt(0.25 / a.n) * 100 : 0;
      rowsForKish.push({ n: a.n, w: weight });
      var tr = document.createElement("tr");
      if (a.n > 0 && a.n < 50) tr.className = "warn-row";
      tr.innerHTML =
        "<td>" + escapeHTML(a.label || "—") + (a.n > 0 && a.n < 50 ? ' <small class="muted">too small to read</small>' : "") + "</td>" +
        "<td>" + fmt2(popShare) + "%</td>" +
        "<td>" + fmtN(a.n) + "</td>" +
        "<td>" + fmt2(sampleShare) + "%</td>" +
        "<td>±" + fmt2(moe) + "%</td>" +
        "<td>" + fmt2(weight) + "</td>";
      tbody.appendChild(tr);
    });

    var kish = C.kishEffective(rowsForKish);

    var box = $("q-result");
    var parts = [];
    parts.push('<div class="label">Plan summary</div>');
    parts.push('<div class="big" id="q-big" data-testid="q-sum">' + fmtN(sumAlloc) + ' total</div>');
    parts.push('<dl class="kv">');
    parts.push("<dt>Cells</dt><dd>" + alloc.length + "</dd>");
    parts.push("<dt>Smallest cell</dt><dd>" + fmtN(Math.min.apply(null, alloc.map(function (a) { return a.n; }))) + "</dd>");
    parts.push("<dt>Effective sample (Kish)</dt><dd data-testid=\"q-neff\">" + fmt1(kish.nEff) + "</dd>");
    parts.push("<dt>Implied design effect from weighting</dt><dd data-testid=\"q-deff\">" + fmt2(kish.deff) + "</dd>");
    parts.push("</dl>");
    if (sumAlloc !== total) {
      parts.push('<div class="alert warn">Rounded allocation sums to ' + fmtN(sumAlloc) + " vs requested " + fmtN(total) + ". Check shares.</div>");
    }
    box.innerHTML = parts.join("");

    var bigEl = $("q-big");
    if (FX.tickTo && bigEl) {
      bigEl.textContent = "0 total";
      var target = sumAlloc;
      // custom tick preserving " total" suffix
      if (window.anime && !(FX.reduced)) {
        var obj = { v: 0 };
        window.anime.remove(obj);
        window.anime({
          targets: obj, v: target, duration: 650, easing: "easeOutCubic", round: 1,
          update: function () { bigEl.textContent = Math.round(obj.v).toLocaleString("en-IN") + " total"; },
          complete: function () { bigEl.textContent = target.toLocaleString("en-IN") + " total"; }
        });
      } else {
        bigEl.textContent = target.toLocaleString("en-IN") + " total";
      }
    }

    // Interlock
    var interlockOn = $("q-interlock").checked;
    $("q-cols-wrap").hidden = !interlockOn;
    $("q-grid-wrap").hidden = !interlockOn;
    if (interlockOn) {
      renderShareAlert("q-col-share-alert", cols, "q-col-normalise");
      var grid = C.interlock(alloc, cols);
      var thead = $("q-grid").querySelector("thead tr");
      thead.innerHTML = "<th>Cell</th>" + cols.map(function (c) { return "<th>" + escapeHTML(c.label || "—") + "</th>"; }).join("") + "<th>Total</th>";
      var tb = $("q-grid").querySelector("tbody");
      tb.innerHTML = "";
      alloc.forEach(function (a, i) {
        var row = grid[i];
        var sum = row.reduce(function (x, y) { return x + y; }, 0);
        var tr = document.createElement("tr");
        tr.innerHTML = "<td>" + escapeHTML(a.label || "—") + "</td>" +
          row.map(function (v) { return "<td>" + fmtN(v) + "</td>"; }).join("") +
          "<td><strong>" + fmtN(sum) + "</strong></td>";
        tb.appendChild(tr);
      });
    }

    try { history.replaceState(null, "", setQuery(qQueryObj())); } catch (e) {}
    updateStickybar();
  }

  function qQueryObj() {
    return {
      tab: "quota",
      "q-total": $("q-total").value,
      "q-method": $("q-method").value,
      "q-minbase": $("q-minbase").value,
      "q-conf": $("q-conf").value,
      "q-cells": encodeCells(cells),
      "q-interlock": $("q-interlock").checked ? "1" : "",
      "q-cols": $("q-interlock").checked ? encodeCells(cols) : ""
    };
  }
  function encodeCells(arr) {
    return arr.map(function (c) { return (c.label || "").replace(/\|/g, "/").replace(/;/g, ",") + "|" + (Number(c.share) || 0); }).join(";");
  }
  function decodeCells(str) {
    if (!str) return [];
    return str.split(";").map(function (p) {
      var ix = p.lastIndexOf("|");
      if (ix < 0) return { label: p, share: 0 };
      return { label: p.slice(0, ix), share: Number(p.slice(ix + 1)) || 0 };
    });
  }

  function syncQuotaFromQuery(q) {
    if (q["q-total"]) $("q-total").value = q["q-total"];
    if (q["q-method"]) $("q-method").value = q["q-method"];
    if (q["q-minbase"]) $("q-minbase").value = q["q-minbase"];
    if (q["q-conf"]) $("q-conf").value = q["q-conf"];
    if (q["q-cells"]) {
      var parsed = decodeCells(q["q-cells"]);
      if (parsed.length) cells = parsed;
    }
    if (q["q-interlock"] === "1") $("q-interlock").checked = true;
    if (q["q-cols"]) {
      var parsedC = decodeCells(q["q-cols"]);
      if (parsedC.length) cols = parsedC;
    }
  }

  ["q-total", "q-method", "q-minbase", "q-conf"].forEach(function (id) {
    $(id).addEventListener("input", renderQuota);
    $(id).addEventListener("change", renderQuota);
  });
  $("q-interlock").addEventListener("change", function () {
    if ($("q-interlock").checked && cols.length === 0) cols = defaultCols.slice();
    renderCols();
    renderQuota();
  });

  function renderCells() { renderRows($("q-cells"), cells, renderQuota); }
  function renderCols() { renderRows($("q-cols"), cols, renderQuota); }

  $("q-add").addEventListener("click", function () {
    cells.push({ label: "New cell", share: 0 });
    renderCells(); renderQuota();
  });
  $("q-normalise").addEventListener("click", function () {
    var sum = sumShares(cells);
    if (sum <= 0) return;
    cells.forEach(function (c) { c.share = Math.round(((c.share / sum) * 100) * 100) / 100; });
    renderCells(); renderQuota();
  });
  $("q-col-add").addEventListener("click", function () {
    cols.push({ label: "New column", share: 0 });
    renderCols(); renderQuota();
  });
  $("q-col-normalise").addEventListener("click", function () {
    var sum = sumShares(cols);
    if (sum <= 0) return;
    cols.forEach(function (c) { c.share = Math.round(((c.share / sum) * 100) * 100) / 100; });
    renderCols(); renderQuota();
  });

  $("q-copy").addEventListener("click", function () {
    var total = Math.round(Number($("q-total").value) || 0);
    var method = $("q-method").value;
    var alloc = C.allocateQuotas(total, cells, method, Number($("q-minbase").value) || 0);
    var popSum = sumShares(cells) || 1;
    var lines = ["Quota plan (total " + fmtN(total) + ", " + method + ")"];
    alloc.forEach(function (a) {
      var moe = a.n > 0 ? C.zFor(Number($("q-conf").value)) * Math.sqrt(0.25 / a.n) * 100 : 0;
      lines.push("  " + (a.label || "—") + ": " + fmtN(a.n) + " (pop " + fmt2((a.share / popSum) * 100) + "%, MOE ±" + fmt2(moe) + "%)");
    });
    copyText(lines.join("\n"), this);
  });
  $("q-share").addEventListener("click", function () {
    copyText(location.origin + setQuery(qQueryObj()), this);
  });
  $("q-reset").addEventListener("click", function () {
    cells = defaultCells.map(function (c) { return { label: c.label, share: c.share }; });
    cols = defaultCols.map(function (c) { return { label: c.label, share: c.share }; });
    $("q-total").value = "1000"; $("q-method").value = "proportional"; $("q-minbase").value = "100"; $("q-conf").value = "95";
    $("q-interlock").checked = false;
    renderCells(); renderCols(); renderQuota();
    history.replaceState(null, "", location.pathname);
  });

  $("q-csv").addEventListener("click", function () {
    var total = Math.round(Number($("q-total").value) || 0);
    var method = $("q-method").value;
    var alloc = C.allocateQuotas(total, cells, method, Number($("q-minbase").value) || 0);
    var sumAlloc = alloc.reduce(function (a, b) { return a + b.n; }, 0);
    var popSum = sumShares(cells) || 1;
    var z = C.zFor(Number($("q-conf").value));
    var rows = [];
    rows.push(["Cell", "Population share %", "Planned n", "Sample share %", "MOE (±%)", "Weight"].join(","));
    alloc.forEach(function (a) {
      var popShare = (a.share / popSum) * 100;
      var sampleShare = sumAlloc > 0 ? (a.n / sumAlloc) * 100 : 0;
      var weight = sampleShare > 0 ? popShare / sampleShare : 0;
      var moe = a.n > 0 ? z * Math.sqrt(0.25 / a.n) * 100 : 0;
      rows.push([csvEsc(a.label), fmt2(popShare), a.n, fmt2(sampleShare), fmt2(moe), fmt2(weight)].join(","));
    });
    if ($("q-interlock").checked) {
      rows.push("");
      rows.push("Interlocked grid");
      rows.push(["Cell"].concat(cols.map(function (c) { return csvEsc(c.label); })).concat(["Total"]).join(","));
      var grid = C.interlock(alloc, cols);
      alloc.forEach(function (a, i) {
        var row = grid[i];
        var sum = row.reduce(function (x, y) { return x + y; }, 0);
        rows.push([csvEsc(a.label)].concat(row).concat([sum]).join(","));
      });
    }
    var csv = rows.join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "quota-plan.csv";
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 0);
    burstFrom(this);
  });
  function csvEsc(s) {
    s = String(s == null ? "" : s);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  // ==================================================
  // STICKY BAR — mobile only, mirrors active tab result
  // ==================================================
  function updateStickybar() {
    var bar = $("stickybar");
    if (!bar) return;
    var label = $("stickybar-label");
    var value = $("stickybar-value");
    var body = $("stickybar-body");
    if (activeTab === "sample") {
      var r = C.sampleSize(readSS());
      if (r.error) { label.textContent = "N"; value.textContent = "—"; body.textContent = r.error; return; }
      label.textContent = "COMPLETES";
      value.textContent = fmtN(r.n);
      body.textContent = r.contacts != null
        ? "Invites: " + fmtN(r.contacts) + " at " + fmt1(r.incidencePct) + "% incidence"
        : "Tap the tabs above to switch calculators.";
    } else if (activeTab === "moe") {
      var m = C.marginOfError(readMOE());
      if (m.error) { label.textContent = "MOE"; value.textContent = "—"; body.textContent = m.error; return; }
      label.textContent = "MOE";
      value.textContent = "±" + fmt2(m.moePct) + " pp";
      body.textContent = "Range: " + fmt2(m.low) + "% to " + fmt2(m.high) + "%";
    } else {
      var tot = Math.max(0, Math.round(Number($("q-total").value) || 0));
      label.textContent = "PLAN";
      value.textContent = fmtN(tot);
      body.textContent = cells.length + " cells allocated.";
    }
  }
  var sbToggle = $("stickybar-toggle");
  if (sbToggle) {
    sbToggle.addEventListener("click", function () {
      var bar = $("stickybar");
      var on = !bar.classList.contains("is-open");
      bar.classList.toggle("is-open", on);
      sbToggle.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  // ==================================================
  // Boot
  // ==================================================
  function boot() {
    var q = readQuery();
    syncSSFromQuery(q);
    syncMOEFromQuery(q);
    syncQuotaFromQuery(q);
    if (q.tab && panels[q.tab]) activate(q.tab);
    renderSS();
    renderMOE();
    renderCells();
    renderCols();
    renderQuota();
    updateStickybar();

    if (q.selftest === "1") runSelfTest();
  }

  function runSelfTest() {
    var wrap = $("selftest-wrap");
    var box = $("selftest");
    wrap.hidden = false;
    var results = C.selfTest();
    var passed = 0, failed = 0;
    var lines = [];
    results.forEach(function (r) {
      if (r.pass) passed++; else failed++;
      var cls = r.pass ? "pass" : "fail";
      var tag = r.pass ? "PASS" : "FAIL";
      lines.push('<div class="' + cls + '">[' + tag + '] ' + escapeHTML(r.name) + ' — got ' + escapeHTML(String(r.got)) + ' (expected ' + escapeHTML(String(r.expected)) + ')</div>');
      try { console.log("[selftest] " + tag + " " + r.name + " got=" + r.got + " expected=" + r.expected); } catch (e) {}
    });
    var total = results.length;
    var headline = failed === 0
      ? "SELFTEST PASS " + passed + "/" + total
      : "SELFTEST FAIL " + failed + "/" + total + " (passed " + passed + "/" + total + ")";
    var head = '<div><strong>' + headline + '</strong></div>';
    box.innerHTML = head + lines.join("");
    try { console.log("[selftest] " + headline); } catch (e) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
