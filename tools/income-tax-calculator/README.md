# Income Tax Calculator — Old vs New Regime (Tax Year 2026-27)

Free, static, client-side calculator for resident individuals in India. Compares the old and new regimes side-by-side for the tax year 2026-27 (financial year 2026-27), under the Income-tax Act, 2025 which applies from 1 April 2026.

Live URL: https://shyamkotnana.com/tools/income-tax-calculator/

## Purpose

Help salaried residents quickly see whether the old or new regime saves them more tax, with the full slab-wise breakdown, rebate, marginal relief, surcharge, cess and effective rate. Includes a "break-even deductions" estimate and a hidden self-test.

## Rules source year

- Tax Year: **2026-27** (financial year 2026-27, Income-tax Act, 2025 regime).
- Slabs and rates taken from **Budget 2026** (which kept them unchanged versus Budget 2025 for the new regime).
- All numeric values live in a single file: `tax-rules.js` (exported as `window.TAX_RULES_2026_27`).

## How to update `tax-rules.js` after a Budget

Every year, after the Union Budget (around 1 February), do the following:

1. Edit **only** `tax-rules.js`.
2. Update `taxYear`, `financialYear`, `label`, and `lastUpdated`.
3. Replace values inside `newRegime.slabs`, `oldRegime.*`, surcharge arrays, rebate limits and caps.
4. If the structure of the law changes (new deduction, new band), add fields here and surface them in `calc.js` (pure logic only) and in the form in `index.html`.
5. Update the test cases at the bottom of `app.js` (`runSelfTests`) using the new numbers and confirm `?selftest=1` prints all PASS.
6. Update the content in `index.html` (slab tables, paragraphs, FAQ, title/description, JSON-LD FAQ — keep the visible FAQ and JSON-LD FAQ in sync).
7. Bump the copyright year in the footer if needed.

Because the rules live in one file, no other code changes are needed in a typical year.

## File list

- `index.html` — markup, content, SEO (Open Graph, canonical, JSON-LD for `WebApplication` and `FAQPage`), and script includes.
- `styles.css` — CSS with variables; light/dark via `prefers-color-scheme`; mobile-first; accent `#4f46e5`.
- `tax-rules.js` — All slabs, caps and rates for the current tax year as one exported config object.
- `calc.js` — Pure tax calculation functions. No DOM access. Exposes `window.TaxCalc`.
- `app.js` — DOM wiring: read inputs, recompute live, render, copy/share/reset, URL state, and self-test under `?selftest=1`.
- `README.md` — this file.

## Self-test

Open the page with `?selftest=1` appended to the URL to run all reference cases (test year 2026-27) and see PASS/FAIL both on the page and in the browser console.

Reference cases (totals include 4% cess):
- New regime, salary ₹12,75,000 → total tax ₹0
- New regime, salary ₹13,00,000 → total tax ₹26,000
- New regime, salary ₹20,00,000 → total tax ₹1,92,400
- Old regime, below 60, salary ₹20,00,000, 80C ₹1,50,000, 80D ₹25,000 → total tax ₹3,58,800
- New regime, salary ₹60,00,000 → total tax ₹15,52,980
- New regime, taxable ₹50,10,000 (via other income) → total tax ₹11,33,600
- Old regime, below 60, taxable ₹5,00,000 → total tax ₹0; ₹5,50,000 → ₹23,400

## Design

Same family as `/tools/sig-test/`: system font stack, 16px base, max width 880px, cards with 12px radius, accent `#4f46e5`, light/dark.

## Accessibility

Mobile-first (down to 360px wide), keyboard accessible, visible focus rings, labels on all inputs, `inputmode="numeric"`, results container uses `aria-live="polite"`.

## Scope

Resident individuals only. Capital gains and other special-rate income are **not** covered. This is not tax advice.

## Licence

MIT © 2026 Shyamkiran Kotnana
