# Free tools on shyamkotnana.com

Small, static calculators that live at `https://shyamkotnana.com/tools/<name>/`.
Each folder is self-contained: plain HTML, CSS and vanilla JavaScript, with no
build step, no dependencies, no tracking and no server calls. Open
`index.html` in a browser or copy the folder to any static host.

| Folder | Tool | Self-test |
| --- | --- | --- |
| [`sample-size/`](sample-size/) | Sample size, margin of error and quota planner | `?selftest=1` |
| [`sig-test/`](sig-test/) | Significance test calculator for survey crosstabs | `?selftest=1` |
| [`income-tax-calculator/`](income-tax-calculator/) | Income tax, old vs new regime, tax year 2026-27 | `?selftest=1` |
| [`8th-pay-commission/`](8th-pay-commission/) | 8th Pay Commission salary and arrears estimator | `?selftest=1` |

Planned: `nccs-isec/` (NCCS and ISEC household classifier) and
`what-to-watch/` (film picker for Indian streaming services).

## Yearly updates

- `income-tax-calculator/tax-rules.js` holds every slab, cap and rate. Update it
  after each Union Budget (next: 1 February 2027).
- `8th-pay-commission/assumptions.js` holds the DA schedule, HRA rates and
  fitment presets. Update it when DA changes or the commission reports.

## Licence

MIT. © 2026 Shyamkiran Kotnana.
