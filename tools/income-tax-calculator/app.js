/*
 * app.js
 * DOM wiring: read inputs -> compute -> render results -> handle actions and URL state.
 */
(function () {
  "use strict";

  var fINR = window.TaxCalc.formatINR;

  var INPUT_FIELDS = [
    "age", "grossSalary", "basicDa", "hraReceived", "rentPaid", "metro",
    "otherIncome", "employerNps", "professionalTax",
    "sec80C", "sec80CCD1B", "sec80DSelf", "sec80DParents", "parentsSenior",
    "homeLoanInterest", "savingsInterest", "otherDeductions"
  ];

  function $(id) { return document.getElementById(id); }

  function readInputs() {
    var inputs = {};
    INPUT_FIELDS.forEach(function (k) {
      var el = $(k);
      if (!el) return;
      if (el.type === "checkbox") inputs[k] = el.checked;
      else if (el.tagName === "SELECT") inputs[k] = el.value;
      else inputs[k] = el.value === "" ? 0 : Number(el.value);
    });
    return inputs;
  }

  function writeInputs(obj) {
    INPUT_FIELDS.forEach(function (k) {
      if (!(k in obj)) return;
      var el = $(k);
      if (!el) return;
      var v = obj[k];
      if (el.type === "checkbox") el.checked = (v === true || v === "true" || v === "1");
      else el.value = v;
    });
  }

  function slabRateLabel(rate) {
    return (rate * 100).toFixed(0) + "%";
  }

  function rangeLabel(from, to) {
    if (to === Infinity) return "Above " + fINR(from);
    return fINR(from) + " – " + fINR(to);
  }

  function renderCard(res, title, badge) {
    var monthly = res.totalTax / 12;
    var html = "";
    html += '<h3>' + title + ' <span class="badge">' + badge + '</span></h3>';

    html += '<div class="kv"><span>Gross total income</span><span>' + fINR(res.grossTotalIncome) + '</span></div>';

    // Deductions list (skip zeros to keep it tidy)
    res.deductionsApplied.forEach(function (d) {
      if (d.amount > 0) {
        html += '<div class="kv subtle"><span>- ' + d.label + '</span><span>' + fINR(d.amount) + '</span></div>';
      }
    });
    html += '<div class="kv"><span>Total deductions</span><span>-' + fINR(res.totalDeductions) + '</span></div>';
    html += '<div class="kv"><span>Taxable income</span><span>' + fINR(res.taxableIncome) + '</span></div>';

    // Slab-wise table (expandable)
    html += '<details><summary>Slab-wise tax</summary>';
    html += '<table><thead><tr><th>Band</th><th class="num">Rate</th><th class="num">Taxed amount</th><th class="num">Tax</th></tr></thead><tbody>';
    res.slabBreakdown.forEach(function (b) {
      html += '<tr><td>' + rangeLabel(b.from, b.to) + '</td>' +
        '<td class="num">' + slabRateLabel(b.rate) + '</td>' +
        '<td class="num">' + fINR(b.slabIncome) + '</td>' +
        '<td class="num">' + fINR(b.slabTax) + '</td></tr>';
    });
    html += '</tbody></table></details>';

    html += '<div class="kv"><span>Tax before rebate</span><span>' + fINR(res.slabTax) + '</span></div>';
    if (res.rebate > 0) {
      html += '<div class="kv"><span>Rebate</span><span>-' + fINR(res.rebate) + '</span></div>';
    }
    if (res.marginalReliefRebate > 0) {
      html += '<div class="kv"><span>Marginal relief (rebate)</span><span>-' + fINR(res.marginalReliefRebate) + '</span></div>';
    }
    html += '<div class="kv"><span>Tax after rebate</span><span>' + fINR(res.taxAfterRebate) + '</span></div>';
    if (res.surcharge > 0 || res.surchargeRate > 0) {
      html += '<div class="kv"><span>Surcharge (' + (res.surchargeRate * 100).toFixed(0) + '%)</span><span>' + fINR(res.surcharge) + '</span></div>';
    }
    if (res.marginalReliefSurcharge > 0) {
      html += '<div class="kv"><span>Marginal relief (surcharge)</span><span>-' + fINR(res.marginalReliefSurcharge) + '</span></div>';
    }
    html += '<div class="kv"><span>Health & education cess (4%)</span><span>' + fINR(res.cess) + '</span></div>';
    html += '<div class="kv total"><span>Total tax</span><span>' + fINR(res.totalTax) + '</span></div>';
    html += '<div class="kv subtle"><span>Monthly TDS (approx.)</span><span>' + fINR(monthly) + '</span></div>';
    html += '<div class="kv subtle"><span>Effective tax rate</span><span>' + res.effectiveRate.toFixed(2) + '%</span></div>';

    return html;
  }

  function recalc() {
    var inputs = readInputs();
    var newRes = window.TaxCalc.computeNew(inputs);
    var oldRes = window.TaxCalc.computeOld(inputs);

    $("new-card").innerHTML = renderCard(newRes, "New Regime", "Default");
    $("old-card").innerHTML = renderCard(oldRes, "Old Regime", "With deductions");

    // Verdict
    var diff = oldRes.totalTax - newRes.totalTax;
    var verdict;
    if (diff > 0) {
      verdict = "New regime saves you " + fINR(diff) + " a year.";
    } else if (diff < 0) {
      verdict = "Old regime saves you " + fINR(-diff) + " a year.";
    } else {
      verdict = "Both regimes give the same tax.";
    }
    $("verdict").textContent = verdict;

    // Break-even
    var be = window.TaxCalc.breakEvenDeductions(inputs);
    var beText;
    if (be.alreadyBetter) {
      beText = "Old regime is already equal to or better than new regime. No extra deductions needed.";
    } else if (!be.feasible) {
      beText = "At this income level the new regime wins no matter how many deductions you add.";
    } else {
      beText = "To match the new regime in the old regime, you would need about " +
        fINR(be.needed) + " more in old-regime deductions (on top of what you already entered).";
    }
    $("breakeven").textContent = beText;

    // Save to URL (debounced via timeout)
    scheduleUrlUpdate(inputs);

    return { newRes: newRes, oldRes: oldRes };
  }

  // ---------- URL state ----------
  var urlTimer = null;
  function scheduleUrlUpdate(inputs) {
    if (urlTimer) clearTimeout(urlTimer);
    urlTimer = setTimeout(function () { writeUrl(inputs); }, 400);
  }
  function writeUrl(inputs) {
    try {
      var params = new URLSearchParams();
      Object.keys(inputs).forEach(function (k) {
        var v = inputs[k];
        if (v === "" || v === 0 || v === false || v === null || v === undefined) return;
        params.set(k, String(v));
      });
      var qs = params.toString();
      var url = window.location.pathname + (qs ? "?" + qs : "");
      window.history.replaceState(null, "", url);
    } catch (e) { /* ignore */ }
  }
  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    if (!params.toString()) return null;
    var obj = {};
    params.forEach(function (v, k) { obj[k] = v; });
    return obj;
  }

  // ---------- Actions ----------
  function copyResult() {
    var inputs = readInputs();
    var n = window.TaxCalc.computeNew(inputs);
    var o = window.TaxCalc.computeOld(inputs);
    var lines = [
      "Income Tax Calculator — Tax Year 2026-27",
      "Age band: " + inputs.age,
      "Gross salary: " + fINR(inputs.grossSalary),
      "Other income: " + fINR(inputs.otherIncome),
      "",
      "NEW regime:",
      "  Taxable income: " + fINR(n.taxableIncome),
      "  Total tax: " + fINR(n.totalTax),
      "  Monthly TDS: " + fINR(n.totalTax / 12),
      "  Effective rate: " + n.effectiveRate.toFixed(2) + "%",
      "",
      "OLD regime:",
      "  Taxable income: " + fINR(o.taxableIncome),
      "  Total tax: " + fINR(o.totalTax),
      "  Monthly TDS: " + fINR(o.totalTax / 12),
      "  Effective rate: " + o.effectiveRate.toFixed(2) + "%",
      "",
      $("verdict").textContent,
      "",
      "Source: https://shyamkotnana.com/tools/income-tax-calculator/"
    ];
    var text = lines.join("\n");
    navigator.clipboard && navigator.clipboard.writeText(text).then(function () {
      flash("Copied to clipboard.");
    }, function () {
      flash("Could not copy. Select and copy manually.");
    });
  }

  function shareLink() {
    var inputs = readInputs();
    writeUrl(inputs);
    var url = window.location.href;
    navigator.clipboard && navigator.clipboard.writeText(url).then(function () {
      flash("Link copied to clipboard.");
    }, function () {
      flash("Could not copy link.");
    });
  }

  function resetAll() {
    var defaults = {
      age: "below60", grossSalary: 0, basicDa: 0, hraReceived: 0, rentPaid: 0, metro: false,
      otherIncome: 0, employerNps: 0, professionalTax: 0,
      sec80C: 0, sec80CCD1B: 0, sec80DSelf: 0, sec80DParents: 0, parentsSenior: false,
      homeLoanInterest: 0, savingsInterest: 0, otherDeductions: 0
    };
    writeInputs(defaults);
    window.history.replaceState(null, "", window.location.pathname);
    recalc();
    flash("Reset.");
  }

  var flashTimer = null;
  function flash(msg) {
    var el = $("flash");
    if (!el) return;
    el.textContent = msg;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.textContent = ""; }, 2500);
  }

  // ---------- Self-test ----------
  function runSelfTests() {
    var cases = [
      {
        name: "New, salary 12,75,000 -> total 0",
        inputs: { grossSalary: 1275000 },
        expect: { regime: "new", totalTax: 0, taxableIncome: 1200000 }
      },
      {
        name: "New, salary 13,00,000 -> total 26,000",
        inputs: { grossSalary: 1300000 },
        expect: { regime: "new", totalTax: 26000, taxableIncome: 1225000, slabTax: 63750 }
      },
      {
        name: "New, salary 20,00,000 -> total 1,92,400",
        inputs: { grossSalary: 2000000 },
        expect: { regime: "new", totalTax: 192400, taxableIncome: 1925000, slabTax: 185000 }
      },
      {
        name: "Old, below 60, 20,00,000 + 80C 1.5L + 80D 25K -> total 3,58,800",
        inputs: { age: "below60", grossSalary: 2000000, sec80C: 150000, sec80DSelf: 25000 },
        expect: { regime: "old", totalTax: 358800, taxableIncome: 1775000, slabTax: 345000 }
      },
      {
        name: "New, salary 60,00,000 -> total 15,52,980",
        inputs: { grossSalary: 6000000 },
        expect: { regime: "new", totalTax: 1552980, taxableIncome: 5925000, slabTax: 1357500, surcharge: 135750 }
      },
      {
        name: "New, taxable 50,10,000 via other income -> total 11,33,600",
        inputs: { grossSalary: 0, otherIncome: 5010000 },
        expect: { regime: "new", totalTax: 1133600, taxableIncome: 5010000, slabTax: 1083000, surcharge: 7000 }
      },
      {
        name: "Old, below 60, taxable 5,00,000 -> total 0",
        inputs: { age: "below60", grossSalary: 0, otherIncome: 500000 },
        expect: { regime: "old", totalTax: 0, taxableIncome: 500000 }
      },
      {
        name: "Old, below 60, taxable 5,50,000 -> total 23,400",
        inputs: { age: "below60", grossSalary: 0, otherIncome: 550000 },
        expect: { regime: "old", totalTax: 23400, taxableIncome: 550000 }
      },
      {
        name: "New, taxable 1,00,50,000 -> marginal relief at 1 crore -> total 30,03,520",
        inputs: { grossSalary: 0, otherIncome: 10050000 },
        expect: { regime: "new", totalTax: 3003520, taxableIncome: 10050000, slabTax: 2595000, surcharge: 293000 }
      },
      {
        name: "Old, below 60, taxable 5,20,00,000 -> marginal relief at 5 crore -> total 2,13,36,250",
        inputs: { age: "below60", grossSalary: 0, otherIncome: 52000000 },
        expect: { regime: "old", totalTax: 21336250, taxableIncome: 52000000, slabTax: 15412500, surcharge: 5103125 }
      }
    ];

    var results = [];
    cases.forEach(function (c) {
      var fn = c.expect.regime === "new" ? window.TaxCalc.computeNew : window.TaxCalc.computeOld;
      var r = fn(c.inputs);
      var checks = [];
      Object.keys(c.expect).forEach(function (k) {
        if (k === "regime") return;
        var exp = c.expect[k];
        var got = r[k];
        var ok;
        if (typeof exp === "number") {
          ok = Math.abs(got - exp) < 1;
        } else ok = got === exp;
        checks.push({ key: k, expected: exp, got: got, ok: ok });
      });
      var pass = checks.every(function (c) { return c.ok; });
      results.push({ name: c.name, pass: pass, checks: checks });
    });

    return results;
  }

  function renderSelfTests(results) {
    var container = $("selftest");
    if (!container) return;
    container.style.display = "block";
    var html = "<strong>Self-test results</strong><br><br>";
    var passCount = 0;
    results.forEach(function (r) {
      if (r.pass) passCount++;
      html += (r.pass ? '<span class="pass">PASS</span>' : '<span class="fail">FAIL</span>') + " — " + r.name + "<br>";
      if (!r.pass) {
        r.checks.forEach(function (c) {
          if (!c.ok) {
            html += '&nbsp;&nbsp;&nbsp;&nbsp;' + c.key + ": expected " + c.expected + ", got " + c.got + "<br>";
          }
        });
      }
    });
    html += "<br><strong>" + passCount + " / " + results.length + " passed</strong>";
    container.innerHTML = html;

    // Also log
    console.log("Income Tax Calculator — Self-test:");
    results.forEach(function (r) {
      console.log((r.pass ? "PASS" : "FAIL") + " — " + r.name);
      if (!r.pass) console.log("  failing checks:", r.checks.filter(function (c) { return !c.ok; }));
    });
    console.log(passCount + " / " + results.length + " passed");
  }

  // ---------- Init ----------
  function init() {
    // Restore from URL if any
    var urlState = readUrl();
    if (urlState) writeInputs(urlState);

    // Listen on all inputs
    INPUT_FIELDS.forEach(function (k) {
      var el = $(k);
      if (!el) return;
      el.addEventListener("input", recalc);
      el.addEventListener("change", recalc);
    });

    $("copy-btn").addEventListener("click", copyResult);
    $("share-btn").addEventListener("click", shareLink);
    $("reset-btn").addEventListener("click", resetAll);

    recalc();

    // Self-test
    if (window.location.search.indexOf("selftest=1") !== -1) {
      renderSelfTests(runSelfTests());
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
