// calc.js
// Pure calculation functions. No DOM access.
// Depends on window.ASSUMPTIONS for defaults when the caller omits inputs.

(function (global) {
  "use strict";

  function round(n) {
    // Round half away from zero to the nearest rupee.
    return Math.round(n);
  }

  // Compute the new basic given current basic and fitment factor.
  function newBasic(currentBasic, factor) {
    return round(currentBasic * factor);
  }

  // Monthly gross for the employee under 7th CPC.
  function currentGrossEmployee(basic, daPct, hraPct) {
    const da = basic * (daPct / 100);
    const hra = basic * (hraPct / 100);
    return { basic: basic, da: da, hra: hra, total: round(basic + da + hra) };
  }

  // Monthly gross for an employee under 8th CPC (projected).
  function newGrossEmployee(nBasic, newDaPct, newHraPct) {
    const da = nBasic * (newDaPct / 100);
    const hra = nBasic * (newHraPct / 100);
    return { basic: nBasic, da: da, hra: hra, total: round(nBasic + da + hra) };
  }

  // Monthly gross for a pensioner under 7th CPC (no HRA; DR = DA).
  function currentGrossPensioner(pension, drPct) {
    const dr = pension * (drPct / 100);
    return { basic: pension, da: dr, hra: 0, total: round(pension + dr) };
  }

  function newGrossPensioner(nPension, newDrPct) {
    const dr = nPension * (newDrPct / 100);
    return { basic: nPension, da: dr, hra: 0, total: round(nPension + dr) };
  }

  // Build the list of months to compute arrears for: from effectiveFrom
  // (Jan 2026) up to the month BEFORE implementationMonth. Inclusive start,
  // exclusive end.
  function monthRange(startYm, endYmExclusive) {
    const months = [];
    let [sy, sm] = startYm.split("-").map(Number);
    const [ey, em] = endYmExclusive.split("-").map(Number);
    while (sy < ey || (sy === ey && sm < em)) {
      months.push(
        sy.toString().padStart(4, "0") + "-" + sm.toString().padStart(2, "0")
      );
      sm++;
      if (sm > 12) { sm = 1; sy++; }
    }
    return months;
  }

  // Look up the DA percent that was actually paid in a given month.
  // Uses the schedule in assumptions; from Jan 2027 onwards falls back
  // to da2027 (user-editable).
  function daForMonth(ym, assumptions, da2027) {
    if (assumptions.daSchedule[ym] !== undefined) {
      return assumptions.daSchedule[ym];
    }
    const year = Number(ym.slice(0, 4));
    if (year >= 2027) return da2027;
    return 0;
  }

  // Compute arrears month by month.
  // inputs: {
  //   mode, basic, factor, city, includeHra, da2027,
  //   newDa, newHra: {X,Y,Z}, hraRates: {X,Y,Z}, implementationMonth
  // }
  // Returns { months: [...], total, byYear: {year: [...]} }
  function arrears(inputs, assumptions) {
    const months = monthRange(assumptions.effectiveFrom, inputs.implementationMonth);
    const nBasic = newBasic(inputs.basic, inputs.factor);
    const isEmp = inputs.mode === "employee";
    const oldHraPct = isEmp ? (inputs.hraRates[inputs.city] || 0) : 0;
    const newHraPct = isEmp ? (inputs.newHra[inputs.city] || 0) : 0;

    const rows = [];
    let total = 0;
    for (const ym of months) {
      const daPct = daForMonth(ym, assumptions, inputs.da2027);
      const oldBasic = inputs.basic;
      const oldDa = oldBasic * (daPct / 100);
      const oldHra = inputs.includeHra ? oldBasic * (oldHraPct / 100) : 0;
      const oldTotal = oldBasic + oldDa + oldHra;

      const newDa = nBasic * (inputs.newDa / 100);
      const newHra = inputs.includeHra ? nBasic * (newHraPct / 100) : 0;
      const newTotal = nBasic + newDa + newHra;

      const arrear = Math.max(0, round(newTotal - oldTotal));
      total += arrear;
      rows.push({
        month: ym,
        daPct: daPct,
        oldPay: round(oldTotal),
        newPay: round(newTotal),
        arrear: arrear
      });
    }

    const byYear = {};
    for (const r of rows) {
      const y = r.month.slice(0, 4);
      if (!byYear[y]) byYear[y] = [];
      byYear[y].push(r);
    }
    return { months: rows, total: total, byYear: byYear };
  }

  // Full headline numbers for the current inputs.
  function compute(inputs, assumptions) {
    const A = assumptions;
    const isEmp = inputs.mode === "employee";
    // "Current" DA for the headline is the latest approved rate in the
    // schedule (63% from Jul 2026), so the comparison matches today's pay slip.
    // Arrears still use the month-wise rates in daSchedule.
    const daKeys = Object.keys(A.daSchedule).sort();
    const currentDaPct = A.daSchedule[daKeys[daKeys.length - 1]];

    const nBasic = newBasic(inputs.basic, inputs.factor);
    const newMinPay = newBasic(A.minBasic7thCpc, inputs.factor);

    let curGross, newGross;
    if (isEmp) {
      curGross = currentGrossEmployee(
        inputs.basic, currentDaPct, inputs.hraRates[inputs.city] || 0
      );
      newGross = newGrossEmployee(
        nBasic, inputs.newDa, inputs.newHra[inputs.city] || 0
      );
    } else {
      curGross = currentGrossPensioner(inputs.basic, currentDaPct);
      newGross = newGrossPensioner(nBasic, inputs.newDa);
    }

    const diffMonthly = newGross.total - curGross.total;
    const diffPct = curGross.total > 0 ? (diffMonthly / curGross.total) * 100 : 0;
    const diffAnnual = diffMonthly * 12;

    const arr = arrears(inputs, assumptions);

    return {
      newBasic: nBasic,
      newMinPay: newMinPay,
      currentDaPct: currentDaPct,
      currentGross: curGross,
      newGross: newGross,
      diffMonthly: diffMonthly,
      diffPct: diffPct,
      diffAnnual: diffAnnual,
      arrears: arr
    };
  }

  // Scenario comparison: run compute() with every preset.
  function scenarios(inputs, assumptions) {
    return assumptions.fitmentPresets.map(function (f) {
      const r = compute(Object.assign({}, inputs, { factor: f }), assumptions);
      return {
        factor: f,
        newBasic: r.newBasic,
        newGross: r.newGross.total,
        totalArrears: r.arrears.total
      };
    });
  }

  global.CALC = {
    round: round,
    newBasic: newBasic,
    currentGrossEmployee: currentGrossEmployee,
    newGrossEmployee: newGrossEmployee,
    currentGrossPensioner: currentGrossPensioner,
    newGrossPensioner: newGrossPensioner,
    monthRange: monthRange,
    daForMonth: daForMonth,
    arrears: arrears,
    compute: compute,
    scenarios: scenarios
  };
})(window);
