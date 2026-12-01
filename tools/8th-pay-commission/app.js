// app.js - DOM wiring, URL state, Indian number formatting, self-tests.
(function () {
  "use strict";

  const A = window.ASSUMPTIONS;
  const C = window.CALC;

  // --- Formatting helpers ---
  const inr = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });
  const num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  function money(n) { return inr.format(Math.round(n)); }
  function pct(n) { return (n >= 0 ? "+" : "") + n.toFixed(1) + "%"; }
  function monthLabel(ym) {
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
      month: "short", year: "numeric"
    });
  }

  // --- DOM refs ---
  const $ = function (id) { return document.getElementById(id); };
  const modeEl = $("mode"), basicEl = $("basic"), levelEl = $("level"),
    cityEl = $("city"), cityField = $("city-field"),
    factorPresetEl = $("factor-preset"), factorCustomField = $("factor-custom-field"),
    factorCustomEl = $("factor-custom"),
    newDaEl = $("newDa"), da2027El = $("da2027"),
    hraXEl = $("newHraX"), hraYEl = $("newHraY"), hraZEl = $("newHraZ"),
    implEl = $("impl"), incHraEl = $("incHra"),
    copyBtn = $("copy-btn"), shareBtn = $("share-btn"), resetBtn = $("reset-btn"),
    copyFlash = $("copy-flash"),
    kNewBasic = $("k-new-basic"), kMoInc = $("k-mo-inc"),
    kYrInc = $("k-yr-inc"), kArrears = $("k-arrears"),
    tSummary = $("t-summary"), tScenarios = $("t-scenarios"),
    minPayLine = $("min-pay-line"),
    arrearsByYear = $("arrears-by-year"),
    selftestBox = $("selftest-box");

  // Populate fitment presets.
  function fillPresets() {
    const opts = A.fitmentPresets
      .map(function (f) {
        const note = f === 2.57 ? " (7th CPC)" : (f === 3.83 ? " (staff demand)" : "");
        return '<option value="' + f + '">' + f.toFixed(2) + note + '</option>';
      })
      .join("");
    factorPresetEl.innerHTML = opts + '<option value="custom">Custom&hellip;</option>';
  }

  // --- Reading / writing state to form ---
  function readInputs() {
    const mode = modeEl.value;
    const basic = Math.max(0, Number(basicEl.value) || 0);
    const city = cityEl.value;
    let factor;
    if (factorPresetEl.value === "custom") {
      factor = Math.max(0.01, Number(factorCustomEl.value) || 1);
    } else {
      factor = Number(factorPresetEl.value) || 2.57;
    }
    return {
      mode: mode,
      basic: basic,
      level: levelEl.value,
      city: city,
      factor: factor,
      hraRates: A.currentHra,
      newHra: {
        X: Number(hraXEl.value) || 0,
        Y: Number(hraYEl.value) || 0,
        Z: Number(hraZEl.value) || 0
      },
      newDa: Number(newDaEl.value) || 0,
      da2027: Number(da2027El.value) || 0,
      implementationMonth: implEl.value || "2028-01",
      includeHra: !!incHraEl.checked
    };
  }

  function applyDefaults() {
    modeEl.value = A.defaults.mode;
    basicEl.value = A.defaults.basic;
    levelEl.value = A.defaults.level;
    cityEl.value = A.defaults.city;
    factorPresetEl.value = String(A.defaults.factor);
    factorCustomEl.value = A.defaults.factor;
    factorCustomField.hidden = true;
    newDaEl.value = A.defaultNewDa;
    da2027El.value = A.defaultDa2027;
    hraXEl.value = A.defaultNewHra.X;
    hraYEl.value = A.defaultNewHra.Y;
    hraZEl.value = A.defaultNewHra.Z;
    implEl.value = A.defaults.implementationMonth;
    incHraEl.checked = A.defaults.includeHra;
    toggleCity();
    toggleCustomFactor();
  }

  function toggleCity() {
    cityField.hidden = modeEl.value !== "employee";
  }
  function toggleCustomFactor() {
    factorCustomField.hidden = factorPresetEl.value !== "custom";
  }

  // --- URL state (share link) ---
  function writeUrl() {
    const i = readInputs();
    const q = new URLSearchParams();
    q.set("mode", i.mode);
    q.set("basic", i.basic);
    if (i.level) q.set("level", i.level);
    q.set("city", i.city);
    q.set("factor", i.factor);
    q.set("newDa", i.newDa);
    q.set("da2027", i.da2027);
    q.set("hX", i.newHra.X); q.set("hY", i.newHra.Y); q.set("hZ", i.newHra.Z);
    q.set("impl", i.implementationMonth);
    q.set("hraArr", i.includeHra ? "1" : "0");
    return location.pathname + "?" + q.toString();
  }
  function readUrl() {
    const q = new URLSearchParams(location.search);
    if (!q.toString()) return;
    if (q.has("mode")) modeEl.value = q.get("mode");
    if (q.has("basic")) basicEl.value = q.get("basic");
    if (q.has("level")) levelEl.value = q.get("level");
    if (q.has("city")) cityEl.value = q.get("city");
    if (q.has("factor")) {
      const f = Number(q.get("factor"));
      const preset = A.fitmentPresets.find(function (p) { return Math.abs(p - f) < 1e-6; });
      if (preset !== undefined) {
        factorPresetEl.value = String(preset);
      } else {
        factorPresetEl.value = "custom";
        factorCustomEl.value = f;
      }
    }
    if (q.has("newDa")) newDaEl.value = q.get("newDa");
    if (q.has("da2027")) da2027El.value = q.get("da2027");
    if (q.has("hX")) hraXEl.value = q.get("hX");
    if (q.has("hY")) hraYEl.value = q.get("hY");
    if (q.has("hZ")) hraZEl.value = q.get("hZ");
    if (q.has("impl")) implEl.value = q.get("impl");
    if (q.has("hraArr")) incHraEl.checked = q.get("hraArr") === "1";
    toggleCity();
    toggleCustomFactor();
  }

  // --- Rendering ---
  function render() {
    const i = readInputs();
    if (!i.basic || i.basic <= 0) {
      kNewBasic.textContent = "—";
      kMoInc.textContent = "—";
      kYrInc.textContent = "—";
      kArrears.textContent = "—";
      tSummary.innerHTML = '<tr><td colspan="3">Enter a basic pay to see results.</td></tr>';
      tScenarios.innerHTML = "";
      arrearsByYear.innerHTML = "";
      minPayLine.textContent = "";
      return;
    }
    const r = C.compute(i, A);

    kNewBasic.textContent = money(r.newBasic);
    kMoInc.textContent = money(r.diffMonthly) + " (" + pct(r.diffPct) + ")";
    kYrInc.textContent = money(r.diffAnnual);
    kArrears.textContent = money(r.arrears.total);

    // Summary table.
    const isEmp = i.mode === "employee";
    const curDaLabel = "DA @ " + r.currentDaPct + "%";
    const newDaLabel = "DA @ " + i.newDa + "%";
    const hraLabelCur = "HRA @ " + (A.currentHra[i.city] || 0) + "% (" + i.city + ")";
    const hraLabelNew = "HRA @ " + (i.newHra[i.city] || 0) + "% (" + i.city + ")";
    const rows = [
      ["Basic " + (isEmp ? "pay" : "pension"), r.currentGross.basic, r.newGross.basic],
      [isEmp ? curDaLabel : "DR @ " + r.currentDaPct + "%", r.currentGross.da, r.newGross.da]
    ];
    if (isEmp) rows.push([hraLabelCur, r.currentGross.hra, r.newGross.hra]);
    rows.push(["Monthly total", r.currentGross.total, r.newGross.total]);
    tSummary.innerHTML = rows.map(function (row, idx) {
      const bold = idx === rows.length - 1 ? ' style="font-weight:700"' : "";
      return "<tr" + bold + "><td>" + row[0] + "</td><td>" + money(row[1]) + "</td><td>" + money(row[2]) + "</td></tr>";
    }).join("");

    minPayLine.textContent =
      "New minimum pay (₹18,000 × " + i.factor.toFixed(2) + ") = " + money(r.newMinPay) + ".";

    // Scenarios.
    const scen = C.scenarios(i, A);
    tScenarios.innerHTML = scen.map(function (s) {
      const sel = Math.abs(s.factor - i.factor) < 1e-6 ? " class=\"highlight-row\"" : "";
      return "<tr" + sel + "><td>" + s.factor.toFixed(2) + "</td><td>" + money(s.newBasic) +
        "</td><td>" + money(s.newGross) + "</td><td>" + money(s.totalArrears) + "</td></tr>";
    }).join("");

    // Arrears by year.
    const years = Object.keys(r.arrears.byYear).sort();
    if (!years.length) {
      arrearsByYear.innerHTML = '<p class="hint">Implementation is on or before the effective date, so no arrears.</p>';
    } else {
      arrearsByYear.innerHTML = years.map(function (y, idx) {
        const rowsY = r.arrears.byYear[y];
        const yTotal = rowsY.reduce(function (a, b) { return a + b.arrear; }, 0);
        const tbl =
          '<div class="scroll-x"><table><thead><tr><th>Month</th><th>DA %</th><th>Old pay + DA</th><th>New pay + DA</th><th>Arrear</th></tr></thead><tbody>' +
          rowsY.map(function (rr) {
            return "<tr><td>" + monthLabel(rr.month) + "</td><td>" + rr.daPct + "%</td><td>" +
              money(rr.oldPay) + "</td><td>" + money(rr.newPay) + "</td><td>" + money(rr.arrear) + "</td></tr>";
          }).join("") + "</tbody></table></div>";
        const open = idx === 0 ? " open" : "";
        return '<details class="year-block"' + open + ' data-testid="year-block-' + y + '"><summary><span>' + y +
          '</span><span>' + money(yTotal) + '</span></summary>' + tbl + '</details>';
      }).join("");
    }
  }

  // --- Actions ---
  function copyResult() {
    const i = readInputs();
    const r = C.compute(i, A);
    const lines = [
      "8th Pay Commission estimate",
      "Mode: " + (i.mode === "employee" ? "Employee" : "Pensioner"),
      "Current basic: " + money(i.basic) + (i.mode === "employee" ? " | City: " + i.city : ""),
      "Fitment factor: " + i.factor.toFixed(2),
      "New basic: " + money(r.newBasic),
      "Current monthly gross: " + money(r.currentGross.total),
      "New monthly gross: " + money(r.newGross.total),
      "Monthly increase: " + money(r.diffMonthly) + " (" + pct(r.diffPct) + ")",
      "Annual increase: " + money(r.diffAnnual),
      "Implementation month: " + i.implementationMonth,
      "Total arrears (Jan 2026 to month before impl.): " + money(r.arrears.total),
      "HRA in arrears: " + (i.includeHra ? "yes" : "no"),
      "",
      "Source: shyamkotnana.com/tools/8th-pay-commission/ (estimates only)"
    ].join("\n");
    navigator.clipboard.writeText(lines).then(function () {
      copyFlash.textContent = "Copied";
      setTimeout(function () { copyFlash.textContent = ""; }, 1500);
    }).catch(function () {
      copyFlash.textContent = "Copy failed";
      setTimeout(function () { copyFlash.textContent = ""; }, 1500);
    });
  }

  function shareLink() {
    const url = location.origin + writeUrl();
    navigator.clipboard.writeText(url).then(function () {
      copyFlash.textContent = "Link copied";
      setTimeout(function () { copyFlash.textContent = ""; }, 1500);
    }).catch(function () {
      // Fallback: push to the address bar.
      history.replaceState(null, "", writeUrl());
      copyFlash.textContent = "Link in address bar";
      setTimeout(function () { copyFlash.textContent = ""; }, 1800);
    });
  }

  function reset() {
    applyDefaults();
    history.replaceState(null, "", location.pathname);
    render();
  }

  // --- Self-tests ---
  function approxEqual(a, b, tol) { return Math.abs(a - b) <= (tol || 1); }

  function runSelfTests() {
    const defaults = {
      hraRates: A.currentHra,
      newHra: A.defaultNewHra,
      newDa: 0,
      da2027: A.defaultDa2027,
      includeHra: false
    };
    const tests = [];

    // 1. Headline (impl Jan 2028, defaults).
    (function () {
      const r = C.compute(Object.assign({}, defaults, {
        mode: "employee", basic: 18000, factor: 2.57, city: "X",
        implementationMonth: "2028-01"
      }), A);
      tests.push({
        name: "18000 x 2.57, city X, impl 2028-01",
        checks: [
          ["new basic = 46260", r.newBasic === 46260],
          ["current gross = 34740 (DA 63%)", r.currentGross.total === 34740],
          ["new gross = 57362", r.newGross.total === 57362],
          ["new min pay = 46260", r.newMinPay === 46260],
          ["arrears = 4,09,320", r.arrears.total === 409320]
        ]
      });
    })();

    // 2. Impl Jan 2027, HRA excluded.
    (function () {
      const r = C.compute(Object.assign({}, defaults, {
        mode: "employee", basic: 18000, factor: 2.57, city: "X",
        implementationMonth: "2027-01"
      }), A);
      tests.push({
        name: "18000 x 2.57, impl 2027-01, HRA out",
        checks: [
          ["arrears = 2,06,280", r.arrears.total === 206280]
        ]
      });
    })();

    // 3. Basic 44900, factor 1.92.
    (function () {
      const r = C.compute(Object.assign({}, defaults, {
        mode: "employee", basic: 44900, factor: 1.92, city: "X",
        implementationMonth: "2028-01"
      }), A);
      tests.push({
        name: "44900 x 1.92",
        checks: [["new basic = 86208", r.newBasic === 86208]]
      });
    })();

    // 4. Pensioner 9000 x 2.57.
    (function () {
      const r = C.compute(Object.assign({}, defaults, {
        mode: "pensioner", basic: 9000, factor: 2.57, city: "X",
        implementationMonth: "2028-01"
      }), A);
      tests.push({
        name: "Pensioner 9000 x 2.57",
        checks: [["new basic pension = 23130", r.newBasic === 23130]]
      });
    })();

    // Collect results.
    let pass = 0, fail = 0;
    const lines = tests.map(function (t) {
      const inner = t.checks.map(function (c) {
        if (c[1]) { pass++; return "  PASS " + c[0]; }
        fail++; return "  FAIL " + c[0];
      }).join("\n");
      return t.name + "\n" + inner;
    }).join("\n\n");

    return { pass: pass, fail: fail, report: lines };
  }

  function maybeSelfTest() {
    const q = new URLSearchParams(location.search);
    if (q.get("selftest") !== "1") return;
    const res = runSelfTests();
    selftestBox.hidden = false;
    selftestBox.classList.toggle("pass", res.fail === 0);
    selftestBox.classList.toggle("fail", res.fail > 0);
    selftestBox.innerHTML =
      "<strong>Self-test: " + (res.fail === 0 ? "PASS" : "FAIL") +
      "</strong> &mdash; " + res.pass + " passed, " + res.fail + " failed.<pre style=\"white-space:pre-wrap;margin:8px 0 0\">" +
      res.report.replace(/</g, "&lt;") + "</pre>";
    console.log("[8th CPC self-test]\n" + res.report);
    console.log("[8th CPC self-test] " + (res.fail === 0 ? "ALL PASS" : res.fail + " FAILED"));
  }

  // --- Wire up events ---
  function wire() {
    const inputs = [modeEl, basicEl, levelEl, cityEl, factorPresetEl, factorCustomEl,
      newDaEl, da2027El, hraXEl, hraYEl, hraZEl, implEl, incHraEl];
    inputs.forEach(function (el) {
      el.addEventListener("input", onChange);
      el.addEventListener("change", onChange);
    });
    copyBtn.addEventListener("click", copyResult);
    shareBtn.addEventListener("click", shareLink);
    resetBtn.addEventListener("click", reset);
  }

  function onChange() {
    toggleCity();
    toggleCustomFactor();
    render();
    history.replaceState(null, "", writeUrl());
  }

  // --- Boot ---
  fillPresets();
  applyDefaults();
  readUrl();
  wire();
  render();
  maybeSelfTest();
})();
