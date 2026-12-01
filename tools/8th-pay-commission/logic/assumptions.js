// assumptions.js
// All rates, defaults, and schedules in one place.
// Update this file when the 8th CPC reports or when new DA rates are approved.
// As of 1 December 2026.

window.ASSUMPTIONS = {
  // 7th CPC DA schedule: rate (percent) in force during each month.
  // Keys are "YYYY-MM"; values are the DA percent paid in that month.
  // 60% Jan-Jun 2026 (approved Apr 2026), 63% Jul-Dec 2026 (approved 28 Oct 2026).
  // Jan 2027 onwards is unknown; the UI exposes the "da2027" assumption,
  // and the calculator fills every month from 2027 onwards with it.
  daSchedule: {
    "2026-01": 60, "2026-02": 60, "2026-03": 60,
    "2026-04": 60, "2026-05": 60, "2026-06": 60,
    "2026-07": 63, "2026-08": 63, "2026-09": 63,
    "2026-10": 63, "2026-11": 63, "2026-12": 63
  },

  // The commission's reference effective date for the new pay.
  effectiveFrom: "2026-01",

  // Default assumption for DA from Jan 2027 onwards (percent).
  // Shown as editable in the UI.
  defaultDa2027: 63,

  // Current HRA rates under 7th CPC when DA is above 50%.
  currentHra: { X: 30, Y: 20, Z: 10 },

  // Starting HRA rates proposed/assumed for 8th CPC (24/16/8 - the rates
  // the 7th CPC started with). Editable in the UI.
  defaultNewHra: { X: 24, Y: 16, Z: 8 },

  // Default assumed new DA under 8th CPC (percent). DA merges into the
  // new basic, so it starts from zero.
  defaultNewDa: 0,

  // Fitment factor presets.
  // 2.57 was the 7th CPC factor; 3.83 is the staff-side demand.
  fitmentPresets: [1.83, 1.92, 2.28, 2.46, 2.57, 2.86, 3.83],

  // Defaults for the UI.
  defaults: {
    mode: "employee",
    basic: 18000,
    level: "",
    city: "X",
    factor: 2.57,
    implementationMonth: "2028-01",
    includeHra: false
  },

  // Minimum basic under 7th CPC (used to display "new minimum pay").
  minBasic7thCpc: 18000,

  // "As of" date to print on the page.
  asOf: "1 December 2026"
};
