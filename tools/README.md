# Free tools on shyamkotnana.com

Small browser tools that live at `https://shyamkotnana.com/tools/<name>/`.
Everything runs in the browser: no account, no database, no tracking.

On the published site every tool is shown in the site's black and white look, with the site menu on top.
That is done at publish time by the files in [`theme/`](theme/); see `deploy/README.md`. The tool folders
here keep their original code and colours.

| Folder | Tool | Source repo | Self-test |
| --- | --- | --- | --- |
| [`world-radio/`](world-radio/) | Tap a cartoon globe and hear live local radio | [world-radio](https://github.com/shyamkirankotnana/world-radio) | `?selftest=1` |
| [`mumbai-local/`](mumbai-local/) | Local Radar: Mumbai local next train near me | [mumbai-local](https://github.com/shyamkirankotnana/mumbai-local) | `?selftest=1` |
| [`ruthuvulu/`](ruthuvulu/) | India's 6 seasons, monsoon race and crop calendar | [ruthuvulu](https://github.com/shyamkirankotnana/ruthuvulu) | `?date=YYYY-MM-DD` |
| [`income-tax-calculator/`](income-tax-calculator/) | Income tax, old vs new regime, tax year 2026-27 | [income-tax-calculator](https://github.com/shyamkirankotnana/income-tax-calculator) | `?selftest=1` |
| [`8th-pay-commission/`](8th-pay-commission/) | 8th Pay Commission salary and arrears estimator | [8th-pay-commission](https://github.com/shyamkirankotnana/8th-pay-commission) | `?selftest=1` |
| [`sample-size/`](sample-size/) | Sample size, margin of error and quota planner | static, in this folder | `?selftest=1` |
| [`sig-test/`](sig-test/) | Significance test calculator for survey crosstabs | static, in this folder | `?selftest=1` |

Planned: `nccs-isec/` (NCCS and ISEC household classifier) and
`what-to-watch/` (film picker for Indian streaming services).

## How the built tools get here

Tools with their own source repo are Vite projects. The **Build tool** workflow
(`.github/workflows/build-tool.yml`, run from the Actions tab with `slug` and
`repo`) builds the repo and replaces `tools/<slug>/` with the output, then renders
`tools/<slug>/og.png` from `tools/_og/<slug>.js`. Static tools (sample-size,
sig-test) are edited in place; **Render share image** (`render-og.yml`) refreshes
their `og.png`.

Shared data lives in [`assets/`](assets/) (India map, Telugu calendar, Mumbai
suburban timetable); see its README for sources and licences.

## Yearly updates

- Income tax: `public/logic/tax-rules.js` in the income-tax-calculator repo holds
  every slab, cap and rate. Update it after each Union Budget (next: 1 February
  2027), then run the Build tool workflow.
- 8th Pay Commission: `public/logic/assumptions.js` in the 8th-pay-commission repo
  holds the DA schedule, HRA rates and fitment presets.
- `assets/mumbai-locals.json` is valid until 31 May 2027; rebuild it from the
  latest community GTFS feed with `assets/build/mumbai_locals.py`.
- `assets/ritu-calendar.json` covers 19 March 2026 to 26 March 2028.

## Licence

Code: MIT. © 2026 Shyamkiran Kotnana. Data files keep their own licences
(see `assets/README.md`).
