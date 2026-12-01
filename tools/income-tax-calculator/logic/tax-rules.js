/*
 * tax-rules.js
 * All slabs, limits and rates for the tool's tax year.
 * To update for a new year (e.g. after Budget 2027), change values in this file only.
 */
(function (root) {
  "use strict";

  var TAX_RULES = {
    // Tax year label (new terminology under Income-tax Act, 2025)
    taxYear: "2026-27",
    financialYear: "2026-27",
    label: "Tax Year 2026-27",
    lastUpdated: "Budget 2026",

    // ---------- NEW REGIME ----------
    newRegime: {
      // Slabs on total taxable income. "upto" means strict upper bound of the band.
      slabs: [
        { upto: 400000, rate: 0.00 },
        { upto: 800000, rate: 0.05 },
        { upto: 1200000, rate: 0.10 },
        { upto: 1600000, rate: 0.15 },
        { upto: 2000000, rate: 0.20 },
        { upto: 2400000, rate: 0.25 },
        { upto: Infinity, rate: 0.30 }
      ],
      standardDeductionSalary: 75000,
      employerNpsPctOfBasicDa: 0.14, // 14% cap for new regime
      // Full rebate up to this total taxable income (rebate value shown for context)
      rebate: { incomeLimit: 1200000, maxAmount: 60000 },
      // Marginal relief after rebate threshold: tax (before cess) <= income - 1200000
      rebateMarginalReliefBase: 1200000,
      // Surcharge thresholds (on tax)
      surcharge: [
        { over: 5000000, rate: 0.10 },
        { over: 10000000, rate: 0.15 },
        { over: 20000000, rate: 0.25 }
      ],
      surchargeCapRate: 0.25 // capped at 25% in new regime
    },

    // ---------- OLD REGIME ----------
    oldRegime: {
      // Basic exemption varies by age band
      exemption: {
        below60: 250000,
        senior60to79: 300000,
        superSenior80plus: 500000
      },
      // Progressive bands over exemption. Rates applied on income above exemption.
      // Logic: from exemption to 500000 -> 5%; 500001 to 1000000 -> 20%; above -> 30%.
      bandBreakpoints: { p1: 500000, p2: 1000000 },
      bandRates: { r1: 0.05, r2: 0.20, r3: 0.30 },

      standardDeductionSalary: 50000,
      professionalTaxMax: 2500,

      // Deduction caps
      caps: {
        sec80C: 150000,
        sec80CCD1B: 50000, // additional NPS
        employerNpsPctOfBasicDa: 0.10, // 10% cap in old regime
        health80D_selfNormal: 25000,
        health80D_selfSenior: 50000,
        health80D_parentsNormal: 25000,
        health80D_parentsSenior: 50000,
        homeLoanInterestSelfOccupied: 200000,
        savings80TTA: 10000, // under 60
        savings80TTB: 50000  // 60+
      },

      hra: {
        metroPct: 0.50,
        nonMetroPct: 0.40,
        rentMinusPctOfSalary: 0.10,
        metroCities: ["delhi", "mumbai", "kolkata", "chennai"]
      },

      // Rebate: if taxable income <= 500000, rebate up to 12500
      rebate: { incomeLimit: 500000, maxAmount: 12500 },

      // Surcharge thresholds (on tax)
      surcharge: [
        { over: 5000000, rate: 0.10 },
        { over: 10000000, rate: 0.15 },
        { over: 20000000, rate: 0.25 },
        { over: 50000000, rate: 0.37 }
      ],
      surchargeCapRate: 0.37
    },

    // ---------- COMMON ----------
    cess: 0.04 // Health & education cess on (tax + surcharge)
  };

  root.TAX_RULES_2026_27 = TAX_RULES;
})(typeof window !== "undefined" ? window : globalThis);
