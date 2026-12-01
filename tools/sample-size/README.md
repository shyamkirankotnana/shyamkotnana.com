# Sample Size, Margin of Error & Quota Planner

A free, static, client-side tool for market researchers and students.
Lives at `/tools/sample-size/` on [shyamkotnana.com](https://shyamkotnana.com/).

## What it does

Three tabs in a single page:

1. **Sample size** — calculates the number of completes you need, with support for:
   - Confidence level (90 / 95 / 99%)
   - Margin of error ±%
   - Expected proportion *p*
   - Finite population correction (optional *N*)
   - Design effect (DEFF)
   - Response or incidence rate (contacts/invites needed)
   - A lookup table of required *n* across ±3 / 4 / 5 / 6 / 7 / 10% MOE
2. **Margin of error** — given a completed sample size, computes the ± percentage-point margin and the resulting range for *p*. Handles finite population correction and design effect.
3. **Quota planner** — splits a total sample across cells (city, age, NCCS, etc.) using proportional, equal or "proportional with a minimum per cell" allocation. Rounds via the **largest-remainder method** so cells always sum to the total. Shows each cell's planned *n*, MOE at 95% p=50, sample share vs population share, weight to restore population share, and the overall **Kish effective sample size** and implied design effect. Supports interlocked quotas with a second variable (e.g. city × NCCS) and a CSV export.

## Formulas

- Sample size: `n0 = z² · p(1 − p) / e²`, `n_eff = n0 · DEFF`, with finite population correction `n = n_eff / (1 + (n_eff − 1) / N)`. Round up.
- Margin of error: `MOE = z · √(DEFF · p(1 − p) / n)`, multiplied by `√((N − n)/(N − 1))` when the population is finite.
- Kish effective sample: `n_eff = (Σ nᵢwᵢ)² / Σ(nᵢwᵢ²)`, design effect `n / n_eff`.
- Allocation rounding: largest-remainder method (Hamilton).

## File list

- `index.html` — page, SEO tags, content and FAQ
- `styles.css` — design tokens, layout, dark mode
- `calc.js` — pure maths functions (no DOM); exposed as `window.SSCalc`
- `app.js` — DOM wiring, URL state, CSV export
- `README.md` — this file

Relative paths are used throughout so the folder works anywhere.

## How to run

Open `index.html` in a browser. No build step, no dependencies, no server required.

A hidden self-test runs when the URL has `?selftest=1`, printing PASS/FAIL both on the page and in the browser console.

## Licence

MIT © 2026 Shyamkiran Kotnana
