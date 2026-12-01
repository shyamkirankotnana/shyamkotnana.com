# 8th Pay Commission Salary & Arrears Calculator

A free, static, single-folder calculator for the (upcoming) 8th Central Pay Commission.
It estimates:

- the new basic pay / basic pension after a fitment factor is applied,
- the current vs. new monthly gross (basic + DA + HRA),
- total and month-wise arrears from 1 January 2026 to the month before implementation,
- a scenario table across several fitment presets.

The tool is for planning only. The 8th CPC report, fitment factor and pay matrix are
not yet decided; everything on this page is an estimate.

## Files

```
index.html       — markup, SEO/OG/JSON-LD, FAQ, article content
styles.css       — all CSS, light/dark via prefers-color-scheme
assumptions.js   — one config object: DA schedule, HRA rates, fitment presets, defaults
calc.js          — pure, DOM-free math (newBasic, arrears, compute, scenarios)
app.js           — DOM wiring, URL state, Indian number formatting, self-tests
README.md        — this file
```

Everything is plain HTML + CSS + vanilla JS. No build step, no npm, no CDN, no fonts,
no analytics, no network calls.

## Assumptions in use (as of 1 December 2026)

- 8th CPC effective date: **1 January 2026** (official).
- 7th CPC DA: **60%** from 1 Jan 2026; **63%** from 1 Jul 2026 (approved 28 Oct 2026).
- DA from Jan 2027 onwards is **unknown**; the UI treats it as an editable assumption,
  defaulting to 63% held flat.
- Current HRA: 30 / 20 / 10% of basic for X / Y / Z cities (7th CPC, DA > 50%).
- Assumed new HRA under 8th CPC: 24 / 16 / 8% (what the 7th CPC started with), editable.
- Fitment presets: 1.83, 1.92, 2.28, 2.46, 2.57, 2.86, 3.83 (plus Custom).
- Annual increments (3% every July) are **not** modelled in v1. Users are told.
- Rounding: round-half-away-from-zero to the nearest rupee.

## How to use

Open `index.html` locally or deploy the folder as-is to
`https://shyamkotnana.com/tools/8th-pay-commission/`. Relative paths only.

Add `?selftest=1` to the URL to run the reference test cases.
Results print in the page and in the browser console.

Reference test cases (built in):

| Inputs | Expected |
|---|---|
| basic 18,000, factor 2.57, city X, impl 2028-01, defaults | new basic 46,260; current gross 34,740 (DA 63%); new gross 57,362; arrears 4,09,320 |
| same, impl 2027-01, HRA excluded | arrears 2,06,280 |
| basic 44,900, factor 1.92 | new basic 86,208 |
| pensioner 9,000, factor 2.57 | new basic pension 23,130 |

## Updating when the 8th CPC reports

Edit `assumptions.js`. In order:

1. **DA schedule** — extend `daSchedule` with the actual DA % announced for Jan 2027
   onwards (one entry per month, `"YYYY-MM": pct`). Remove `defaultDa2027` reliance
   once every month up to implementation is known.
2. **Fitment factor** — once the government notifies the official factor, set it as
   the default in `defaults.factor` and move it to the top of `fitmentPresets`.
3. **New HRA rates** — update `defaultNewHra` to the rates the commission actually
   recommends (and their eligibility thresholds).
4. **Effective date / implementation** — if the effective date changes, update
   `effectiveFrom`.
5. **Minimum pay** — if the 7th CPC minimum of 18,000 ever gets superseded, update
   `minBasic7thCpc`.
6. Update the "as of" banner by editing `asOf` and the dated phrases in `index.html`.

Everything else (markup, maths) should keep working unchanged, because `calc.js`
reads only from `assumptions.js`.

## Licence

MIT.

Author: **Shyamkiran Kotnana** — <https://shyamkotnana.com/>
