# deploy/

How shyamkotnana.com is published (GitHub Pages, workflow `.github/workflows/deploy.yml`):

1. Builds the home page from [shyamkotnana-home](https://github.com/shyamkirankotnana/shyamkotnana-home) into the site root.
2. Copies this repo's `tools/` folder to `/tools/` (minus `tools/_og` and READMEs).
3. Runs `deploy/assemble.mjs`, which
   - copies `deploy/pages/` (old blog posts kept at their old addresses) and `deploy/404.html`,
   - writes a redirect page for every old address in `deploy/redirects.json`,
   - writes `sitemap.xml`, `robots.txt` and `.nojekyll`.

The deploy runs on every push to this repo, after each "Build tool" or "Render share image" run,
once a day at 01:23 UTC (to pick up home page changes), and by hand from the Actions tab.

The old static pages in the repo root (index.html, about.html, expertise.html, projects.html,
training.html, css/, js/) are no longer published; their addresses redirect into the new home page.
