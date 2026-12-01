/* calc.js — pure maths for Sample Size, Margin of Error & Quota Planner.
 * No DOM access. Export via a global namespace so the browser can use it
 * and the self-test can reuse the exact same functions.
 * MIT © 2026 Shyamkiran Kotnana
 */
(function (root) {
  "use strict";

  // Z values for 90, 95, 99 (two-sided)
  var Z = { 90: 1.644854, 95: 1.959964, 99: 2.575829 };

  function zFor(conf) {
    return Z[String(conf)] || Z[95];
  }

  // Sample size for proportion.
  // confidence: 90|95|99, moePct: ± percentage points (e.g. 5), pPct: expected proportion as percent (e.g. 50),
  // N: population size (number) or null/undefined/0 for infinite, deff: design effect (>=1 usual), incidencePct: optional 0<r<=100
  // Returns an object.
  function sampleSize(opts) {
    var conf = opts.confidence || 95;
    var z = zFor(conf);
    var p = (opts.pPct == null ? 50 : Number(opts.pPct)) / 100;
    var e = (opts.moePct == null ? 5 : Number(opts.moePct)) / 100;
    var deff = opts.deff == null ? 1 : Number(opts.deff);
    var N = opts.N == null || opts.N === "" || Number(opts.N) <= 0 ? null : Number(opts.N);
    var incidence = opts.incidencePct == null || opts.incidencePct === "" ? null : Number(opts.incidencePct) / 100;

    if (!isFinite(z) || !(p > 0 && p < 1) || !(e > 0 && e < 1) || !(deff > 0)) {
      return { error: "Please check confidence, p, margin of error and design effect." };
    }

    var n0 = (z * z * p * (1 - p)) / (e * e);
    var nEff = n0 * deff;
    var nUncorrected = nEff;
    var nCorrected = nEff;
    if (N != null && N > 0) {
      nCorrected = nEff / (1 + (nEff - 1) / N);
    }
    var n = Math.ceil(nCorrected);

    var contacts = null;
    if (incidence != null && incidence > 0 && incidence <= 1) {
      contacts = Math.ceil(n / incidence);
    }

    // Table across MOE values
    var moes = [3, 4, 5, 6, 7, 10];
    var table = moes.map(function (m) {
      var ee = m / 100;
      var n0t = (z * z * p * (1 - p)) / (ee * ee);
      var nEffT = n0t * deff;
      var nT = nEffT;
      if (N != null) nT = nEffT / (1 + (nEffT - 1) / N);
      return { moe: m, n: Math.ceil(nT) };
    });

    return {
      z: z,
      p: p,
      e: e,
      deff: deff,
      N: N,
      n0: n0,
      nEff: nEff,
      nUncorrected: Math.ceil(nUncorrected),
      nCorrected: Math.ceil(nCorrected),
      n: n,
      contacts: contacts,
      incidencePct: incidence == null ? null : incidence * 100,
      table: table
    };
  }

  // Margin of error from n
  // Returns MOE as a proportion (0..1) plus the ± percent points.
  function marginOfError(opts) {
    var conf = opts.confidence || 95;
    var z = zFor(conf);
    var p = (opts.pPct == null ? 50 : Number(opts.pPct)) / 100;
    var n = Number(opts.n);
    var deff = opts.deff == null ? 1 : Number(opts.deff);
    var N = opts.N == null || opts.N === "" || Number(opts.N) <= 0 ? null : Number(opts.N);

    if (!isFinite(z) || !(p > 0 && p < 1) || !(n > 0) || !(deff > 0)) {
      return { error: "Please check n, confidence, p and design effect." };
    }

    var moe = z * Math.sqrt((deff * p * (1 - p)) / n);
    var moeNoFPC = moe;
    if (N != null && N > 0 && n <= N) {
      moe = moe * Math.sqrt((N - n) / (N - 1));
    }
    var pct = moe * 100;
    return {
      z: z,
      p: p,
      n: n,
      deff: deff,
      N: N,
      moe: moe,
      moePct: pct,
      moePctNoFPC: moeNoFPC * 100,
      low: Math.max(0, p - moe) * 100,
      high: Math.min(1, p + moe) * 100
    };
  }

  // Largest remainder method.
  // shares: array of non-negative numbers (any scale). total: integer.
  // Returns array of integers summing to total.
  function largestRemainder(shares, total) {
    var n = shares.length;
    if (n === 0) return [];
    total = Math.max(0, Math.round(total));
    var sum = 0;
    for (var i = 0; i < n; i++) sum += Math.max(0, Number(shares[i]) || 0);
    if (sum <= 0) {
      // split equally
      var base = Math.floor(total / n);
      var rem = total - base * n;
      var out = new Array(n).fill(base);
      for (var j = 0; j < rem; j++) out[j] += 1;
      return out;
    }
    var exact = shares.map(function (s) { return (Math.max(0, Number(s) || 0) / sum) * total; });
    var floors = exact.map(function (x) { return Math.floor(x); });
    var allocated = floors.reduce(function (a, b) { return a + b; }, 0);
    var remainder = total - allocated;
    // Sort indices by fractional part desc; tie-break by original share desc, then index asc
    var order = exact.map(function (x, i) {
      return { i: i, frac: x - Math.floor(x), share: Math.max(0, Number(shares[i]) || 0) };
    });
    order.sort(function (a, b) {
      if (b.frac !== a.frac) return b.frac - a.frac;
      if (b.share !== a.share) return b.share - a.share;
      return a.i - b.i;
    });
    var result = floors.slice();
    for (var k = 0; k < remainder; k++) {
      result[order[k % n].i] += 1;
    }
    return result;
  }

  // Quota allocation.
  // total: integer, cells: [{label, share}], method: "proportional"|"equal"|"min-base", minBase: integer
  function allocateQuotas(total, cells, method, minBase) {
    total = Math.max(0, Math.round(Number(total) || 0));
    var n = cells.length;
    if (n === 0) return [];
    method = method || "proportional";
    minBase = Math.max(0, Math.round(Number(minBase) || 0));

    var shares = cells.map(function (c) { return Math.max(0, Number(c.share) || 0); });
    var alloc;

    if (method === "equal") {
      alloc = largestRemainder(shares.map(function () { return 1; }), total);
    } else if (method === "min-base") {
      var baseTotal = minBase * n;
      if (baseTotal >= total) {
        // not enough for everyone's base — distribute evenly
        alloc = largestRemainder(shares.map(function () { return 1; }), total);
      } else {
        var remaining = total - baseTotal;
        var prop = largestRemainder(shares, remaining);
        alloc = prop.map(function (x) { return x + minBase; });
      }
    } else {
      alloc = largestRemainder(shares, total);
    }

    return cells.map(function (c, i) {
      return { label: c.label, share: shares[i], n: alloc[i] };
    });
  }

  // Kish effective sample size.
  // rows: [{n, w}] — weight w applied to n_i respondents
  // n_eff = (sum n_i w_i)^2 / sum(n_i w_i^2)
  function kishEffective(rows) {
    var sumNW = 0, sumNW2 = 0, nTotal = 0;
    for (var i = 0; i < rows.length; i++) {
      var ni = Number(rows[i].n) || 0;
      var wi = Number(rows[i].w) || 0;
      sumNW += ni * wi;
      sumNW2 += ni * wi * wi;
      nTotal += ni;
    }
    var nEff = sumNW2 > 0 ? (sumNW * sumNW) / sumNW2 : 0;
    var deff = nEff > 0 ? nTotal / nEff : 0;
    return { nTotal: nTotal, nEff: nEff, deff: deff, sumNW: sumNW, sumNW2: sumNW2 };
  }

  // Interlock: for each row of allocation, split across cols by col shares using largest remainder.
  // rowAlloc: [{label, n, ...}], cols: [{label, share}]
  // Returns a 2D array: rows x cols of integers.
  function interlock(rowAlloc, cols) {
    var colShares = cols.map(function (c) { return Math.max(0, Number(c.share) || 0); });
    return rowAlloc.map(function (r) {
      return largestRemainder(colShares, r.n);
    });
  }

  // Convenience: run the self-test cases. Returns [{name, pass, got, expected}]
  function selfTest() {
    var results = [];
    function near(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 0.5 : tol); }

    // Sample size cases
    var s1 = sampleSize({ confidence: 95, moePct: 5, pPct: 50, N: null, deff: 1 });
    results.push({ name: "n: 95%, ±5, p=50, N=∞, deff=1 → 385", got: s1.n, expected: 385, pass: s1.n === 385 });

    var s2 = sampleSize({ confidence: 95, moePct: 5, pPct: 50, N: 10000, deff: 1 });
    results.push({ name: "n: 95%, ±5, p=50, N=10,000, deff=1 → 370", got: s2.n, expected: 370, pass: s2.n === 370 });

    var s3 = sampleSize({ confidence: 95, moePct: 5, pPct: 50, N: null, deff: 1.5 });
    results.push({ name: "n: 95%, ±5, p=50, N=∞, deff=1.5 → 577", got: s3.n, expected: 577, pass: s3.n === 577 });

    var s4 = sampleSize({ confidence: 95, moePct: 5, pPct: 50, N: 5000, deff: 1.5 });
    results.push({ name: "n: 95%, ±5, p=50, N=5,000, deff=1.5 → 517", got: s4.n, expected: 517, pass: s4.n === 517 });

    var s5 = sampleSize({ confidence: 90, moePct: 5, pPct: 50, N: null, deff: 1 });
    results.push({ name: "n: 90%, ±5, p=50 → 271", got: s5.n, expected: 271, pass: s5.n === 271 });

    var s6 = sampleSize({ confidence: 99, moePct: 3, pPct: 50, N: null, deff: 1 });
    results.push({ name: "n: 99%, ±3, p=50 → 1,844", got: s6.n, expected: 1844, pass: s6.n === 1844 });

    // MOE cases
    var m1 = marginOfError({ confidence: 95, pPct: 50, n: 400, deff: 1 });
    results.push({ name: "MOE: n=400, 95%, p=50 → ±4.90", got: Math.round(m1.moePct * 100) / 100, expected: 4.90, pass: near(m1.moePct, 4.90, 0.01) });

    var m2 = marginOfError({ confidence: 95, pPct: 50, n: 1000, deff: 1 });
    results.push({ name: "MOE: n=1000, 95%, p=50 → ±3.10", got: Math.round(m2.moePct * 100) / 100, expected: 3.10, pass: near(m2.moePct, 3.10, 0.01) });

    var m3 = marginOfError({ confidence: 95, pPct: 50, n: 400, deff: 1, N: 2000 });
    results.push({ name: "MOE: n=400, N=2000 → ±4.38", got: Math.round(m3.moePct * 100) / 100, expected: 4.38, pass: near(m3.moePct, 4.38, 0.01) });

    // Kish: 4 cells of 250 each, pop 40/30/20/10 → weights 1.6, 1.2, 0.8, 0.4
    var pops = [40, 30, 20, 10];
    var ns = [250, 250, 250, 250];
    var totN = 1000;
    var sampleShares = ns.map(function (x) { return (x / totN) * 100; });
    var weights = pops.map(function (p, i) { return p / sampleShares[i]; });
    results.push({ name: "Kish weights → 1.6, 1.2, 0.8, 0.4", got: weights.map(function (w) { return Math.round(w * 100) / 100; }).join(","), expected: "1.6,1.2,0.8,0.4", pass: near(weights[0], 1.6, 0.001) && near(weights[1], 1.2, 0.001) && near(weights[2], 0.8, 0.001) && near(weights[3], 0.4, 0.001) });

    var k = kishEffective(ns.map(function (nn, i) { return { n: nn, w: weights[i] }; }));
    results.push({ name: "Kish n_effective → 833.3", got: Math.round(k.nEff * 10) / 10, expected: 833.3, pass: near(k.nEff, 833.333, 0.1) });
    results.push({ name: "Kish design effect → 1.20", got: Math.round(k.deff * 100) / 100, expected: 1.20, pass: near(k.deff, 1.20, 0.01) });

    // Largest remainder: 10 across shares 1/1/1/1 → 3,3,2,2
    var lr = largestRemainder([1, 1, 1, 1], 10);
    results.push({ name: "LR [1,1,1,1]→10: sums to 10", got: lr.join(","), expected: "sum=10", pass: lr.reduce(function (a, b) { return a + b; }, 0) === 10 });

    return results;
  }

  var api = {
    Z: Z,
    zFor: zFor,
    sampleSize: sampleSize,
    marginOfError: marginOfError,
    largestRemainder: largestRemainder,
    allocateQuotas: allocateQuotas,
    kishEffective: kishEffective,
    interlock: interlock,
    selfTest: selfTest
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SSCalc = api;
})(typeof window !== "undefined" ? window : this);
