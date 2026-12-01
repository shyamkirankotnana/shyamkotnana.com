# Significance Test Calculator for Survey Crosstabs

A free, static, in-browser calculator for market researchers. No server, no
tracking, no dependencies: plain HTML, CSS and vanilla JavaScript.

## What it does

Three modes:

1. **Two proportions** — two-tailed z-test with the *pooled* standard error.
   Also reports the confidence interval of the difference using the *unpooled*
   standard error.
2. **Two means** — Welch's t-test (unequal variances) with Welch–Satterthwaite
   degrees of freedom.
3. **Crosstab row (sig letters)** — 2 to 10 columns; runs all pairwise
   two-proportion z-tests and prints "banner table" sig letters: UPPERCASE for
   95% significance, lowercase for 90%.

Supports 90 / 95 / 99% confidence levels. Live recalculation, shareable link
that encodes the inputs in the query string, copy-as-plain-text,
keyboard-accessible, dark mode via `prefers-color-scheme`.

## Formulas

**Two proportions.**

```
p       = (x1 + x2) / (n1 + n2)            x_i = n_i · p_i
SE_pool = sqrt( p (1 − p) (1/n1 + 1/n2) )
z       = (p1 − p2) / SE_pool
p-value = 2 · (1 − Φ(|z|))
SE_unp  = sqrt( p1 (1 − p1) / n1 + p2 (1 − p2) / n2 )
CI      = (p1 − p2) ± z* · SE_unp
```

**Welch's t-test.**

```
SE = sqrt( s1² / n1 + s2² / n2 )
t  = (m1 − m2) / SE
df = (s1²/n1 + s2²/n2)² / ( (s1²/n1)² / (n1 − 1) + (s2²/n2)² / (n2 − 1) )
```

The standard normal CDF uses the Abramowitz & Stegun 7.1.26 rational
approximation. The Student-t CDF uses the regularized incomplete beta function
I_x(a, b) evaluated by Lentz's continued fraction, so p-values and critical
values are accurate to well beyond the 4 decimals the problem requires.

## Files

| File         | Purpose                                              |
|--------------|------------------------------------------------------|
| `index.html` | markup, SEO tags, JSON-LD, and the 900-word guide    |
| `styles.css` | theme, layout, light/dark, 360px-first mobile styles |
| `stats.js`   | pure maths: `normCdf`, `tCdf`, tests, `selfTest`     |
| `app.js`     | DOM wiring, tab switching, URL share/restore         |
| `README.md`  | this file                                            |

All paths are relative, so the folder can be copied anywhere (including
`shyamkotnana.com/tools/sig-test/`).

## How to run

Open `index.html` directly in a browser, or serve the folder with any static
file server. No build step.

### Self-test

Append `?selftest=1` to the URL. A panel at the bottom of the page lists the
four reference cases with PASS/FAIL and the expected vs. observed values. The
result is also printed to the browser console.

## Reference cases

| Case                                       | Expected                            |
|--------------------------------------------|-------------------------------------|
| n₁=200, 45%; n₂=200, 35%                   | z=2.041, p=0.0412; CI +0.4…+19.6 pp |
| n₁=150, 62%; n₂=180, 55%                   | z=1.284, p=0.1993; not significant  |
| n₁=50, m=7.2, SD=1.5; n₂=60, m=6.6, SD=1.8 | t=1.907, df=108.0, p=0.0592         |
| n₁=120, m=3.9, SD=0.9; n₂=100, m=3.7, SD=1.1 | t=1.457, df=190.85, p=0.1468     |

## Licence

MIT.

## Author

Shyamkiran Kotnana — <https://shyamkotnana.com/>
