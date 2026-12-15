# deploy/

How shyamkotnana.com is published (GitHub Pages, workflow `.github/workflows/deploy.yml`):

1. Builds the home page from [shyamkotnana-home](https://github.com/shyamkirankotnana/shyamkotnana-home) into the site root.
2. Copies this repo's `tools/` folder to `/tools/` (minus `tools/_og` and READMEs).
3. Runs `deploy/assemble.mjs`, which
   - gives every tool page the site's black and white look and the site menu: it adds
     `tools/theme/skin.css` and `tools/theme/chrome.js` to each `tools/<name>/index.html`
     (see "The look of the tools" below),
   - copies `deploy/pages/` (old blog posts kept at their old addresses) and `deploy/404.html`,
   - writes a redirect page for every old address in `deploy/redirects.json`,
   - writes `sitemap.xml`, `robots.txt` and `.nojekyll`.

The deploy runs on every push to this repo, after each "Build tool" or "Render share image" run,
once a day at 01:23 UTC (to pick up home page changes), and by hand from the Actions tab.

The old static pages in the repo root (index.html, about.html, expertise.html, projects.html,
training.html, css/, js/) are no longer published; their addresses redirect into the new home page.

## The look of the tools

Since December 2026 the whole site is black and white (Geist and Geist Mono), like the home page. The tools
keep their own code; three files in `tools/theme/` restyle them when the site is published:

- `chrome.css` and `chrome.js` add the site header, a breadcrumb (Home / Tools / tool name) and the footer.
  A tool's own top bar is dropped; its buttons and counters (favourites, passport, stamps) move into the
  breadcrumb bar and keep working. The header slides away while you scroll down a tool and returns when you
  scroll up.
- `skin.css` gives the tools' shared colour variables black, white and grey values, squares the corners,
  removes shadows and scenery, and shows anything that is still coloured (3D scenes, drawings, emoji) in
  greys. Its last part is written by `deploy/skin-rules.py`, which reads each tool's stylesheet and removes
  the small tilts and turns the old pink fills into solid black or white blocks.

After rebuilding a tool, or adding one, run from the repo root

    python3 deploy/skin-rules.py tools > /tmp/rules.css

and replace the block between the two "generated" markers in `tools/theme/skin.css` with the output. A new
tool also needs its name in the `NAMES` list in `tools/theme/chrome.js` and a card on `tools/index.html`.

To see a tool in its original colours, open it without the theme: the files in `tools/<name>/` are untouched.
The state before this change is kept on the `backup-2026-12-15` branch.

## deploy/pages/madchatter.in/

A website design concept prepared for Madchatter Brand Solutions (pitch, December 2026), served at
`/madchatter.in/`. Static HTML with GSAP, ScrollTrigger, SplitText and Lenis in `assets/vendor/`.
Every page is `noindex`, carries a "Concept by Digitalveda" label, and loads Madchatter's own images
from madchatter.in (nothing of theirs is stored in this repo). Remove the folder when the pitch is over.
