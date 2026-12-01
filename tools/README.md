# Free tools on shyamkotnana.com

Small, playful browser tools that live at `https://shyamkotnana.com/tools/<name>/`.
Everything runs in the browser: no account, no database, no tracking.

| Folder | Tool | Source repo | Self-test |
| --- | --- | --- | --- |
| [`world-radio/`](world-radio/) | Tap a cartoon globe and hear live local radio | [world-radio](https://github.com/shyamkirankotnana/world-radio) | `?selftest=1` |
| [`mumbai-local/`](mumbai-local/) | Local Radar: Mumbai local next train near me | [mumbai-local](https://github.com/shyamkirankotnana/mumbai-local) | `?selftest=1` |
| [`ruthuvulu/`](ruthuvulu/) | India's 6 seasons, monsoon race and crop calendar | [ruthuvulu](https://github.com/shyamkirankotnana/ruthuvulu) | `?date=YYYY-MM-DD` |
| [`income-tax-calculator/`](income-tax-calculator/) | Income tax, old vs new regime, tax year 2026-27 | in this folder | `?selftest=1` |
| [`8th-pay-commission/`](8th-pay-commission/) | 8th Pay Commission salary and arrears estimator | in this folder | `?selftest=1` |
| [`sample-size/`](sample-size/) | Sample size, margin of error and quota planner | in this folder | `?selftest=1` |
| [`sig-test/`](sig-test/) | Significance test calculator for survey crosstabs | in this folder | `?selftest=1` |

Planned: `nccs-isec/` (NCCS and ISEC household classifier) and
`what-to-watch/` (film picker for Indian streaming services).

## How the built tools get here

Tools with their own source repo are Vite projects. The **Build tool** workflow
(`.github/workflows/build-tool.yml`, run from the Actions tab with `slug` and
`repo`) builds the repo and replaces `tools/<slug>/` with the output, then renders
`tools/<slug>/og.png` from `tools/_og/<slug>.js`.

Shared data lives in [`assets/`](assets/) (India map, Telugu calendar, Mumbai
suburban timetable); see its README for sources and licences.

## Yearly updates

- `income-tax-calculator/tax-rules.js` holds every slab, cap and rate. Update it
  after each Union Budget (next: 1 February 2027).
- `8th-pay-commission/assumptions.js` holds the DA schedule, HRA rates and
  fitment presets. Update it when DA changes or the commission reports.
- `assets/mumbai-locals.json` is valid until 31 May 2027; rebuild it from the
  latest community GTFS feed with `assets/build/mumbai_locals.py`.
- `assets/ritu-calendar.json` covers 19 March 2026 to 26 March 2028.

## Licence

Code: MIT. © 2026 Shyamkiran Kotnana. Data files keep their own licences
(see `assets/README.md`).
