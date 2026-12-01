/* stats.js — pure maths for the Significance Test Calculator
 * No DOM access. All functions are deterministic and side-effect free.
 * Author: Shyamkiran Kotnana · MIT */

(function (root) {
  "use strict";

  // ---------- error function (Abramowitz & Stegun 7.1.26) ----------
  function erf(x) {
    var sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    var a1 = 0.254829592,
      a2 = -0.284496736,
      a3 = 1.421413741,
      a4 = -1.453152027,
      a5 = 1.061405429,
      p = 0.3275911;
    var t = 1 / (1 + p * x);
    var y =
      1 -
      ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return sign * y;
  }

  // Standard normal CDF
  function normCdf(z) {
    return 0.5 * (1 + erf(z / Math.SQRT2));
  }

  // Two-tailed p-value from a z-score
  function twoTailedP_z(z) {
    return 2 * (1 - normCdf(Math.abs(z)));
  }

  // Inverse normal CDF (Beasley–Springer–Moro). Good to ~1e-9.
  function normInv(p) {
    if (p <= 0 || p >= 1) {
      if (p === 0) return -Infinity;
      if (p === 1) return Infinity;
      return NaN;
    }
    var a = [
      -3.969683028665376e1,
      2.209460984245205e2,
      -2.759285104469687e2,
      1.38357751867269e2,
      -3.066479806614716e1,
      2.506628277459239,
    ];
    var b = [
      -5.447609879822406e1,
      1.615858368580409e2,
      -1.556989798598866e2,
      6.680131188771972e1,
      -1.328068155288572e1,
    ];
    var c = [
      -7.784894002430293e-3,
      -3.223964580411365e-1,
      -2.400758277161838,
      -2.549732539343734,
      4.374664141464968,
      2.938163982698783,
    ];
    var d = [
      7.784695709041462e-3,
      3.224671290700398e-1,
      2.445134137142996,
      3.754408661907416,
    ];
    var pLow = 0.02425,
      pHigh = 1 - pLow;
    var q, r;
    if (p < pLow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (
        (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
      );
    } else if (p <= pHigh) {
      q = p - 0.5;
      r = q * q;
      return (
        ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r +
          a[5]) *
          q) /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
      );
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return (
        -(
          ((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q +
          c[5]
        ) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
      );
    }
  }

  // z critical value (two-sided) at confidence level (0.90, 0.95, 0.99)
  function zCrit(confidence) {
    var alpha = 1 - confidence;
    return normInv(1 - alpha / 2);
  }

  // ---------- log-gamma (Lanczos) ----------
  function logGamma(x) {
    var g = 7;
    var c = [
      0.99999999999980993,
      676.5203681218851,
      -1259.1392167224028,
      771.32342877765313,
      -176.61502916214059,
      12.507343278686905,
      -0.13857109526572012,
      9.9843695780195716e-6,
      1.5056327351493116e-7,
    ];
    if (x < 0.5) {
      return (
        Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x)
      );
    }
    x -= 1;
    var a = c[0];
    var t = x + g + 0.5;
    for (var i = 1; i < g + 2; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  // ---------- regularized incomplete beta (Numerical Recipes, Lentz) ----------
  function betacf(a, b, x) {
    var MAXIT = 200;
    var EPS = 3e-15;
    var FPMIN = 1e-300;
    var qab = a + b,
      qap = a + 1,
      qam = a - 1;
    var c = 1;
    var d = 1 - (qab * x) / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= MAXIT; m++) {
      var m2 = 2 * m;
      var aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      var del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }

  function regIncBeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(
      logGamma(a + b) -
        logGamma(a) -
        logGamma(b) +
        a * Math.log(x) +
        b * Math.log(1 - x)
    );
    if (x < (a + 1) / (a + b + 2)) {
      return (bt * betacf(a, b, x)) / a;
    } else {
      return 1 - (bt * betacf(b, a, 1 - x)) / b;
    }
  }

  // Student-t CDF via regularized incomplete beta
  function tCdf(t, df) {
    var x = df / (df + t * t);
    var ib = regIncBeta(df / 2, 0.5, x);
    if (t >= 0) return 1 - 0.5 * ib;
    return 0.5 * ib;
  }

  // Two-tailed p-value from t and df
  function twoTailedP_t(t, df) {
    return regIncBeta(df / 2, 0.5, df / (df + t * t));
  }

  // Inverse t (two-sided critical). Bisection on tCdf.
  function tCrit(confidence, df) {
    var alpha = 1 - confidence;
    var target = 1 - alpha / 2; // upper tail
    var lo = 0,
      hi = 50;
    for (var i = 0; i < 100; i++) {
      var mid = (lo + hi) / 2;
      var cdf = tCdf(mid, df);
      if (cdf < target) lo = mid;
      else hi = mid;
      if (hi - lo < 1e-9) break;
    }
    return (lo + hi) / 2;
  }

  // ---------- Two-proportion z-test ----------
  // Inputs: n1, p1 in [0,1], n2, p2 in [0,1], confidence in (0,1)
  function twoProportionTest(n1, p1, n2, p2, confidence) {
    var x1 = p1 * n1;
    var x2 = p2 * n2;
    var pPool = (x1 + x2) / (n1 + n2);
    var sePool = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
    var diff = p1 - p2;
    var z = sePool > 0 ? diff / sePool : 0;
    var pVal = twoTailedP_z(z);
    var seUnp = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
    var zc = zCrit(confidence);
    var ciLow = diff - zc * seUnp;
    var ciHigh = diff + zc * seUnp;
    var significant = pVal < 1 - confidence;
    var smallBase =
      n1 * p1 < 5 ||
      n1 * (1 - p1) < 5 ||
      n2 * p2 < 5 ||
      n2 * (1 - p2) < 5;
    return {
      diff: diff,
      z: z,
      pValue: pVal,
      sePooled: sePool,
      seUnpooled: seUnp,
      ciLow: ciLow,
      ciHigh: ciHigh,
      zCrit: zc,
      significant: significant,
      smallBase: smallBase,
      pPooled: pPool,
    };
  }

  // ---------- Welch's t-test (two means, unequal variances) ----------
  function welchTTest(n1, m1, s1, n2, m2, s2, confidence) {
    var v1 = (s1 * s1) / n1;
    var v2 = (s2 * s2) / n2;
    var se = Math.sqrt(v1 + v2);
    var diff = m1 - m2;
    var t = se > 0 ? diff / se : 0;
    var df =
      Math.pow(v1 + v2, 2) /
      ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
    var pVal = twoTailedP_t(t, df);
    var tc = tCrit(confidence, df);
    var ciLow = diff - tc * se;
    var ciHigh = diff + tc * se;
    var significant = pVal < 1 - confidence;
    return {
      diff: diff,
      t: t,
      df: df,
      pValue: pVal,
      se: se,
      ciLow: ciLow,
      ciHigh: ciHigh,
      tCrit: tc,
      significant: significant,
    };
  }

  // ---------- Crosstab: all pairwise two-proportion tests ----------
  // columns: [{label, n, p (in [0,1])}, ...]
  // Returns: matrix letters[i] = {upper: ["A","B"], lower: ["c"]} where column i
  //   is significantly HIGHER than those columns at 95% / 90%.
  function crosstabPairwise(columns) {
    var k = columns.length;
    var pairs = [];
    var letters = [];
    for (var i = 0; i < k; i++) letters.push({ upper: [], lower: [] });

    for (var i = 0; i < k; i++) {
      for (var j = i + 1; j < k; j++) {
        var a = columns[i],
          b = columns[j];
        var r95 = twoProportionTest(a.n, a.p, b.n, b.p, 0.95);
        var r90 = twoProportionTest(a.n, a.p, b.n, b.p, 0.90);
        pairs.push({
          i: i,
          j: j,
          labelI: a.label,
          labelJ: b.label,
          diff: r95.diff,
          z: r95.z,
          pValue: r95.pValue,
          sig95: r95.significant,
          sig90: r90.significant,
        });
        // i vs j
        if (r95.significant) {
          if (a.p > b.p) letters[i].upper.push(b.label.toUpperCase());
          else letters[j].upper.push(a.label.toUpperCase());
        } else if (r90.significant) {
          if (a.p > b.p) letters[i].lower.push(b.label.toLowerCase());
          else letters[j].lower.push(a.label.toLowerCase());
        }
      }
    }
    return { letters: letters, pairs: pairs };
  }

  // ---------- Self-test suite ----------
  function selfTest() {
    var results = [];
    function near(a, b, tol, msg) {
      var ok = Math.abs(a - b) <= tol;
      results.push({ name: msg, pass: ok, got: a, expected: b, tol: tol });
    }
    // Test 1: proportions 200/45% vs 200/35%
    var r1 = twoProportionTest(200, 0.45, 200, 0.35, 0.95);
    near(r1.z, 2.041, 0.001, "T1 z (expect 2.041)");
    near(r1.pValue, 0.0412, 0.001, "T1 p (expect 0.0412)");
    near(r1.ciLow * 100, 0.4, 0.2, "T1 CI low (expect +0.4 pp)");
    near(r1.ciHigh * 100, 19.6, 0.2, "T1 CI high (expect +19.6 pp)");
    results.push({
      name: "T1 significant at 95%",
      pass: r1.significant === true,
      got: r1.significant,
      expected: true,
    });

    // Test 2: 150/62% vs 180/55%
    var r2 = twoProportionTest(150, 0.62, 180, 0.55, 0.95);
    near(r2.z, 1.284, 0.001, "T2 z (expect 1.284)");
    near(r2.pValue, 0.1993, 0.001, "T2 p (expect 0.1993)");
    results.push({
      name: "T2 not significant at 95%",
      pass: r2.significant === false,
      got: r2.significant,
      expected: false,
    });

    // Test 3: means 50/7.2/1.5 vs 60/6.6/1.8
    var r3 = welchTTest(50, 7.2, 1.5, 60, 6.6, 1.8, 0.95);
    near(r3.t, 1.907, 0.002, "T3 t (expect 1.907)");
    near(r3.df, 108.0, 0.2, "T3 df (expect 108.0)");
    near(r3.pValue, 0.0592, 0.001, "T3 p (expect 0.0592)");

    // Test 4: means 120/3.9/0.9 vs 100/3.7/1.1
    var r4 = welchTTest(120, 3.9, 0.9, 100, 3.7, 1.1, 0.95);
    near(r4.t, 1.457, 0.002, "T4 t (expect 1.457)");
    near(r4.df, 190.85, 0.2, "T4 df (expect 190.85)");
    near(r4.pValue, 0.1468, 0.001, "T4 p (expect 0.1468)");

    var allPass = results.every(function (r) {
      return r.pass;
    });
    return { pass: allPass, results: results };
  }

  var api = {
    erf: erf,
    normCdf: normCdf,
    normInv: normInv,
    zCrit: zCrit,
    tCdf: tCdf,
    tCrit: tCrit,
    regIncBeta: regIncBeta,
    logGamma: logGamma,
    twoTailedP_z: twoTailedP_z,
    twoTailedP_t: twoTailedP_t,
    twoProportionTest: twoProportionTest,
    welchTTest: welchTTest,
    crosstabPairwise: crosstabPairwise,
    selfTest: selfTest,
  };

  root.SigStats = api;
})(typeof window !== "undefined" ? window : this);
