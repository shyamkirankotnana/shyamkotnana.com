/*
 * calc.js
 * Pure tax calculation functions (no DOM access).
 * Exports: window.TaxCalc with { computeNew, computeOld, breakEvenDeductions, formatINR }
 */
(function (root) {
  "use strict";

  var RULES = root.TAX_RULES_2026_27;

  // ---------- Helpers ----------
  function toNum(v) {
    var n = Number(v);
    return isFinite(n) && !isNaN(n) ? n : 0;
  }

  function roundRupee(x) {
    return Math.round(x);
  }

  function formatINR(x) {
    var n = roundRupee(x);
    var neg = n < 0;
    n = Math.abs(n);
    // en-IN grouping manual (so we don't rely on Intl variations)
    var s = String(n);
    var last3 = s.length > 3 ? s.slice(-3) : s;
    var rest = s.length > 3 ? s.slice(0, -3) : "";
    if (rest.length) {
      rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      s = rest + "," + last3;
    } else {
      s = last3;
    }
    return (neg ? "-" : "") + "₹" + s;
  }

  // Compute slab-wise tax given slabs array [{upto, rate}, ...] and taxable income.
  // Returns { tax, breakdown: [{from, to, rate, slabIncome, slabTax}] }
  function slabTaxWithBreakdown(slabs, income) {
    var breakdown = [];
    var tax = 0;
    var prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      var s = slabs[i];
      if (income <= prev) {
        breakdown.push({ from: prev, to: s.upto, rate: s.rate, slabIncome: 0, slabTax: 0 });
        prev = s.upto;
        continue;
      }
      var top = Math.min(income, s.upto);
      var amt = Math.max(0, top - prev);
      var t = amt * s.rate;
      tax += t;
      breakdown.push({ from: prev, to: s.upto, rate: s.rate, slabIncome: amt, slabTax: t });
      prev = s.upto;
      if (income <= s.upto) {
        // Still add remaining (zero-income) rows for display? Skip for brevity.
        break;
      }
    }
    return { tax: tax, breakdown: breakdown };
  }

  // Old regime slab tax: progressive on income above age-based exemption
  function oldSlabTax(taxable, age) {
    var ex;
    if (age === "below60") ex = RULES.oldRegime.exemption.below60;
    else if (age === "60to79") ex = RULES.oldRegime.exemption.senior60to79;
    else ex = RULES.oldRegime.exemption.superSenior80plus;

    var bp = RULES.oldRegime.bandBreakpoints;
    var rt = RULES.oldRegime.bandRates;

    // Build slabs dynamically per age so they look nice in the breakdown
    // Band 1: exemption -> p1 at 5%
    // Band 2: p1 -> p2 at 20%
    // Band 3: p2 -> inf at 30%
    var slabs = [
      { upto: ex, rate: 0 },
      { upto: Math.max(ex, bp.p1), rate: rt.r1 },
      { upto: Math.max(bp.p1, bp.p2), rate: rt.r2 },
      { upto: Infinity, rate: rt.r3 }
    ];
    // If exemption >= p1 (super senior 5L), the r1 band collapses - that's fine (slabIncome 0).
    return slabTaxWithBreakdown(slabs, taxable);
  }

  // Surcharge with threshold-wise marginal relief.
  // Iterates slabs in descending order; applies the highest band the income qualifies for.
  // Marginal relief: tax+surcharge <= (tax + surcharge at threshold) + (income - threshold),
  // where the surcharge at the threshold uses the next lower band's rate (0% at 50 lakh).
  // We apply MR for every threshold crossed (loop downward).
  function applySurcharge(baseTax, taxableIncome, regimeCfg, slabTaxFn) {
    var sch = regimeCfg.surcharge.slice().sort(function (a, b) { return b.over - a.over; });
    // Find applicable surcharge
    var surchargeRate = 0;
    var thresholdForMR = null;
    var rateAtThreshold = 0;
    for (var i = 0; i < sch.length; i++) {
      if (taxableIncome > sch[i].over) {
        surchargeRate = sch[i].rate;
        thresholdForMR = sch[i].over;
        // Income exactly at the threshold falls in the next lower band.
        rateAtThreshold = i + 1 < sch.length ? sch[i + 1].rate : 0;
        break;
      }
    }
    var surcharge = baseTax * surchargeRate;
    var marginalReliefApplied = 0;

    if (thresholdForMR !== null) {
      // tax at threshold (no surcharge at threshold since surcharge kicks in above it)
      var taxAtThreshold = slabTaxFn(thresholdForMR).tax;
      // After rebate: rebate would not apply at these high thresholds (>=50L) in either regime.
      // So we use raw slab tax at threshold. Surcharge at threshold = 0.
      // Cap = (tax + surcharge payable at the threshold) + income above the threshold.
      var capTotal = taxAtThreshold * (1 + rateAtThreshold) + (taxableIncome - thresholdForMR);
      var currentTotal = baseTax + surcharge;
      if (currentTotal > capTotal) {
        var newSurcharge = Math.max(0, capTotal - baseTax);
        marginalReliefApplied = surcharge - newSurcharge;
        surcharge = newSurcharge;
      }
    }

    return { surcharge: surcharge, surchargeRate: surchargeRate, marginalReliefSurcharge: marginalReliefApplied, surchargeThreshold: thresholdForMR };
  }

  // ---------- NEW REGIME ----------
  function computeNew(inputs) {
    var cfg = RULES.newRegime;
    var grossSalary = toNum(inputs.grossSalary);
    var otherIncome = toNum(inputs.otherIncome);
    var basicDa = toNum(inputs.basicDa);
    var employerNps = toNum(inputs.employerNps);

    // Standard deduction (only if there's salary income)
    var stdDed = grossSalary > 0 ? Math.min(cfg.standardDeductionSalary, grossSalary) : 0;

    // Employer NPS cap 14% of (basic+DA)
    var empNpsCap = basicDa * cfg.employerNpsPctOfBasicDa;
    var empNpsAllowed = Math.min(employerNps, empNpsCap);

    var grossTotalIncome = grossSalary + otherIncome;
    var deductions = stdDed + empNpsAllowed;
    var taxableIncome = Math.max(0, grossTotalIncome - deductions);

    // Slab tax
    var slab = slabTaxWithBreakdown(cfg.slabs, taxableIncome);
    var slabTax = slab.tax;

    // Rebate (full tax nil) for income <= 1200000
    var rebate = 0;
    var marginalReliefRebate = 0;
    var taxAfterRebate = slabTax;
    if (taxableIncome <= cfg.rebate.incomeLimit) {
      rebate = slabTax;
      taxAfterRebate = 0;
    } else {
      // Marginal relief: tax before cess <= income - 1200000
      var cap = Math.max(0, taxableIncome - cfg.rebateMarginalReliefBase);
      if (slabTax > cap) {
        marginalReliefRebate = slabTax - cap;
        taxAfterRebate = cap;
      }
    }

    // Surcharge (applied on taxAfterRebate)
    var slabTaxFnForThreshold = function (income) {
      return slabTaxWithBreakdown(cfg.slabs, income);
    };
    var sc = applySurcharge(taxAfterRebate, taxableIncome, cfg, slabTaxFnForThreshold);

    var taxPlusSurcharge = taxAfterRebate + sc.surcharge;
    var cess = taxPlusSurcharge * RULES.cess;
    var totalTax = roundRupee(taxPlusSurcharge + cess);

    return {
      regime: "new",
      grossSalary: grossSalary,
      otherIncome: otherIncome,
      grossTotalIncome: grossTotalIncome,
      deductionsApplied: [
        { label: "Standard deduction (salary)", amount: stdDed },
        { label: "Employer NPS (up to 14% of basic+DA)", amount: empNpsAllowed }
      ],
      totalDeductions: deductions,
      taxableIncome: taxableIncome,
      slabBreakdown: slab.breakdown,
      slabTax: slabTax,
      rebate: rebate,
      marginalReliefRebate: marginalReliefRebate,
      taxAfterRebate: taxAfterRebate,
      surchargeRate: sc.surchargeRate,
      surcharge: sc.surcharge,
      marginalReliefSurcharge: sc.marginalReliefSurcharge,
      cess: cess,
      totalTax: totalTax,
      monthlyTds: totalTax / 12,
      effectiveRate: grossTotalIncome > 0 ? (totalTax / grossTotalIncome) * 100 : 0
    };
  }

  // ---------- OLD REGIME ----------
  function computeOld(inputs) {
    var cfg = RULES.oldRegime;
    var age = inputs.age || "below60";
    var grossSalary = toNum(inputs.grossSalary);
    var otherIncome = toNum(inputs.otherIncome);
    var basicDa = toNum(inputs.basicDa);
    var hraReceived = toNum(inputs.hraReceived);
    var rentPaid = toNum(inputs.rentPaid);
    var metro = !!inputs.metro;

    // HRA exemption
    var hraExempt = 0;
    if (hraReceived > 0 && rentPaid > 0 && basicDa > 0) {
      var a = hraReceived;
      var b = Math.max(0, rentPaid - cfg.hra.rentMinusPctOfSalary * basicDa);
      var c = basicDa * (metro ? cfg.hra.metroPct : cfg.hra.nonMetroPct);
      hraExempt = Math.max(0, Math.min(a, b, c));
    }

    // Standard deduction
    var stdDed = grossSalary > 0 ? Math.min(cfg.standardDeductionSalary, grossSalary) : 0;

    // Professional tax
    var profTax = Math.min(toNum(inputs.professionalTax), cfg.professionalTaxMax);

    // Deductions (with caps)
    var sec80C = Math.min(toNum(inputs.sec80C), cfg.caps.sec80C);
    var sec80CCD1B = Math.min(toNum(inputs.sec80CCD1B), cfg.caps.sec80CCD1B);
    var employerNpsCap = basicDa * cfg.caps.employerNpsPctOfBasicDa;
    var employerNps = Math.min(toNum(inputs.employerNps), employerNpsCap);

    // 80D
    var selfSenior = (age === "60to79" || age === "80plus");
    var sec80DSelfCap = selfSenior ? cfg.caps.health80D_selfSenior : cfg.caps.health80D_selfNormal;
    var sec80DSelf = Math.min(toNum(inputs.sec80DSelf), sec80DSelfCap);
    var parentsSenior = !!inputs.parentsSenior;
    var sec80DParentsCap = parentsSenior ? cfg.caps.health80D_parentsSenior : cfg.caps.health80D_parentsNormal;
    var sec80DParents = Math.min(toNum(inputs.sec80DParents), sec80DParentsCap);

    var homeLoan = Math.min(toNum(inputs.homeLoanInterest), cfg.caps.homeLoanInterestSelfOccupied);

    // Savings interest: 80TTA (<60) or 80TTB (>=60)
    var savingsInterest = toNum(inputs.savingsInterest);
    var ttCap = selfSenior ? cfg.caps.savings80TTB : cfg.caps.savings80TTA;
    var savingsDed = Math.min(savingsInterest, ttCap);
    var ttLabel = selfSenior ? "80TTB (senior deposit interest)" : "80TTA (savings interest)";

    var otherDeductions = toNum(inputs.otherDeductions);

    // Compute gross and taxable
    var salaryAfterHra = Math.max(0, grossSalary - hraExempt);
    var grossTotalIncome = salaryAfterHra + otherIncome;
    var allDeductions = stdDed + profTax + sec80C + sec80CCD1B + employerNps +
      sec80DSelf + sec80DParents + homeLoan + savingsDed + otherDeductions;

    var taxableIncome = Math.max(0, grossTotalIncome - allDeductions);

    var slab = oldSlabTax(taxableIncome, age);
    var slabTax = slab.tax;

    // Rebate
    var rebate = 0;
    var taxAfterRebate = slabTax;
    if (taxableIncome <= cfg.rebate.incomeLimit) {
      rebate = Math.min(slabTax, cfg.rebate.maxAmount);
      taxAfterRebate = slabTax - rebate;
    }

    // Surcharge
    var slabTaxFnForThreshold = function (income) {
      return oldSlabTax(income, age);
    };
    var sc = applySurcharge(taxAfterRebate, taxableIncome, cfg, slabTaxFnForThreshold);

    var taxPlusSurcharge = taxAfterRebate + sc.surcharge;
    var cess = taxPlusSurcharge * RULES.cess;
    var totalTax = roundRupee(taxPlusSurcharge + cess);

    return {
      regime: "old",
      age: age,
      grossSalary: grossSalary,
      otherIncome: otherIncome,
      hraExempt: hraExempt,
      grossTotalIncome: grossTotalIncome,
      deductionsApplied: [
        { label: "HRA exemption", amount: hraExempt },
        { label: "Standard deduction (salary)", amount: stdDed },
        { label: "Professional tax", amount: profTax },
        { label: "80C (investments)", amount: sec80C },
        { label: "80CCD(1B) (additional NPS)", amount: sec80CCD1B },
        { label: "Employer NPS (10% of basic+DA)", amount: employerNps },
        { label: "80D (self/family)", amount: sec80DSelf },
        { label: "80D (parents)", amount: sec80DParents },
        { label: "Home loan interest (self-occupied)", amount: homeLoan },
        { label: ttLabel, amount: savingsDed },
        { label: "Other deductions", amount: otherDeductions }
      ],
      totalDeductions: allDeductions,
      taxableIncome: taxableIncome,
      slabBreakdown: slab.breakdown,
      slabTax: slabTax,
      rebate: rebate,
      marginalReliefRebate: 0,
      taxAfterRebate: taxAfterRebate,
      surchargeRate: sc.surchargeRate,
      surcharge: sc.surcharge,
      marginalReliefSurcharge: sc.marginalReliefSurcharge,
      cess: cess,
      totalTax: totalTax,
      monthlyTds: totalTax / 12,
      effectiveRate: grossTotalIncome > 0 ? (totalTax / grossTotalIncome) * 100 : 0
    };
  }

  // ---------- BREAK-EVEN ----------
  // Find extra "otherDeductions" that would make old regime total tax equal new regime total tax.
  // Numeric: bisection on [0, upperBound]. If no solution exists (old already <= new), return 0 or null.
  function breakEvenDeductions(inputs) {
    var newRes = computeNew(inputs);
    var targetTax = newRes.totalTax;

    function oldWith(extra) {
      var cloned = Object.assign({}, inputs);
      cloned.otherDeductions = toNum(inputs.otherDeductions) + extra;
      return computeOld(cloned).totalTax;
    }

    var currentOld = oldWith(0);
    if (currentOld <= targetTax) {
      // Old regime already at or better than new -> no additional deductions needed
      return { needed: 0, feasible: true, alreadyBetter: true, currentOldTax: currentOld, newTax: targetTax };
    }

    // Bisection: find extra deduction so that oldTax(extra) ~= targetTax.
    var lo = 0;
    var hi = toNum(inputs.grossSalary) + toNum(inputs.otherIncome) + 1000000;
    if (hi < 500000) hi = 1000000;
    // Try increasing hi until oldTax(hi) <= targetTax
    var safety = 0;
    while (oldWith(hi) > targetTax && safety < 30) {
      hi *= 2;
      safety++;
    }
    if (oldWith(hi) > targetTax) {
      return { needed: null, feasible: false, currentOldTax: currentOld, newTax: targetTax };
    }
    for (var i = 0; i < 60; i++) {
      var mid = (lo + hi) / 2;
      var v = oldWith(mid);
      if (v > targetTax) lo = mid; else hi = mid;
      if (Math.abs(hi - lo) < 1) break;
    }
    return { needed: Math.round(hi), feasible: true, alreadyBetter: false, currentOldTax: currentOld, newTax: targetTax };
  }

  root.TaxCalc = {
    computeNew: computeNew,
    computeOld: computeOld,
    breakEvenDeductions: breakEvenDeductions,
    formatINR: formatINR,
    _roundRupee: roundRupee
  };
})(typeof window !== "undefined" ? window : globalThis);
