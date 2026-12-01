# Sample size calculator, margin of error and quota planner

Live: https://shyamkotnana.com/tools/sample-size/

Static files, no build step:

- `calc.js`: all the maths, unchanged from the verified version, exposed as `window.SSCalc`.
- `ui.js`: inputs, tabs, URL state, copy, share, CSV export and the self-test.
- `crowd.js`: the pictures. Your sample drawn as a three.js crowd (one figure per respondent, or per few respondents for big samples), with a flat 2D crowd when WebGL is off or motion is reduced; and the margin of error drawn as the likely range of the true value.
- `fx.js`: smooth scrolling (Lenis + GSAP) and gentle section reveals.
- `styles.css`: the "data desk" look used by the serious tools (no decorative scenery).

three.js, GSAP, ScrollTrigger, Lenis and anime.js load from jsDelivr; the numbers work without them.

Self-test: open `?selftest=1` (13 cases). `?nowebgl=1` shows the flat crowd.

MIT. © 2026 Shyamkiran Kotnana.
