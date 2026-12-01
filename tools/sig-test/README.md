# Significance test calculator for survey crosstabs

Live: https://shyamkotnana.com/tools/sig-test/

Static files, no build step:

- `stats.js`: all the statistics, unchanged from the verified version, exposed as `window.SigStats`.
- `ui.js`: inputs, tabs, URL state, copy, share, reset and the self-test.
- `viz.js`: the result board. It writes the verdict as a sentence and draws one chart: the two groups as bell curves with the gap and its confidence range against zero, or crosstab bars with confidence whiskers and sig letters.
- `styles.css`: the "data desk" look used by the serious tools (no decorative scenery).

GSAP, ScrollTrigger, Lenis and anime.js load from jsDelivr for motion only; the page works without them.

Self-test: open `?selftest=1` (14 cases).

MIT. © 2026 Shyamkiran Kotnana.
