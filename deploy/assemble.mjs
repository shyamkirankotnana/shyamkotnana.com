// Finishes a built site folder before it goes to GitHub Pages.
// Usage: node deploy/assemble.mjs <site-folder> <origin>   e.g. node deploy/assemble.mjs _site https://shyamkotnana.com
// It gives every tool page the site's look (tools/theme/), writes redirect pages for old addresses
// (deploy/redirects.json), copies deploy/pages/ and deploy/404.html, then writes sitemap.xml, robots.txt
// and .nojekyll.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [out, origin] = process.argv.slice(2);
if (!out || !/^https:\/\/[a-z0-9.-]+$/.test(origin || '')) {
  console.error('usage: node deploy/assemble.mjs <site-folder> https://example.com');
  process.exit(1);
}
const here = path.dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// 0. Tool pages get the site's look. Every tools/<name>/index.html loads the black and white skin and the
//    script that adds the site header, breadcrumb and footer (both in tools/theme/). Doing it here, at
//    publish time, means a tool can be rebuilt from its own repo without losing the look.
const toolsDir = path.join(out, 'tools');
if (fs.existsSync(path.join(toolsDir, 'theme', 'skin.css'))) {
  const THEME = '<!-- shyamkotnana.com look and site menu (tools/theme/) -->\n' +
    '<link rel="stylesheet" href="/tools/theme/skin.css">\n<script defer src="/tools/theme/chrome.js"></script>\n';
  const themed = [];
  for (const name of fs.readdirSync(toolsDir).sort()) {
    const file = path.join(toolsDir, name, 'index.html');
    if (name === 'theme' || name === 'assets' || name.startsWith('_') || !fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, 'utf8');
    if (html.includes('/tools/theme/')) continue; // the page already asks for the theme itself
    // The old display fonts (Bungee, Space Grotesk) are no longer used; other families (Telugu) stay.
    html = html.replace(/[ \t]*<link[^>]+href="https:\/\/fonts\.googleapis\.com\/css2\?([^"]*)"[^>]*>\n?/g, (tag, query) => {
      const keep = query.replace(/&amp;/g, '&').split('&').filter((part) => part.startsWith('family=') && !/^family=(Bungee|Space\+Grotesk)/.test(part));
      return keep.length ? tag.replace(query, keep.join('&amp;') + '&amp;display=swap') : '';
    });
    if (!html.includes('fonts.googleapis.com/css2')) html = html.replace(/[ \t]*<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\n?/g, '');
    html = html.replace(/<html([^>]*)>/, (tag, attrs) => (/data-tool=/.test(attrs) ? tag : `<html${attrs} data-tool="${name}">`));
    html = html.replace(/(<meta name="theme-color" content=")[^"]*(")/, '$1#0a0a0a$2');
    if (!html.includes('</head>')) { console.log('no </head>, left as it is:', name); continue; }
    html = html.replace('</head>', THEME + '</head>');
    fs.writeFileSync(file, html);
    themed.push(name);
  }
  console.log('tools given the site look:', themed.join(', ') || 'none');
}

// 1. Hand-made pages (old articles kept at their old addresses) and the 404 page.
const pagesDir = path.join(here, 'pages');
if (fs.existsSync(pagesDir)) fs.cpSync(pagesDir, out, { recursive: true });
if (fs.existsSync(path.join(here, '404.html'))) fs.copyFileSync(path.join(here, '404.html'), path.join(out, '404.html'));

// 2. Redirect pages. GitHub Pages cannot send a 301, so each old address gets an instant
//    meta refresh plus a canonical link, which search engines treat as a permanent move.
const redirects = JSON.parse(fs.readFileSync(path.join(here, 'redirects.json'), 'utf8'));
const redirectFiles = new Set();
for (const [from, to] of Object.entries(redirects)) {
  if (from.startsWith('_')) continue; // comment keys
  const file = path.join(out, from.endsWith('/') ? from + 'index.html' : from);
  if (fs.existsSync(file)) { console.log('kept existing page, no redirect:', from); continue; }
  const target = esc(to);
  const canonical = esc(origin + to.split('#')[0]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${canonical}">
<meta http-equiv="refresh" content="0; url=${target}">
<script>location.replace(${JSON.stringify(to)})</script>
</head><body><p>This page has moved. <a href="${target}">Continue</a>.</p></body></html>
`);
  redirectFiles.add(path.resolve(file));
}

// 3. sitemap.xml: every real page, not redirects, 404, assets or folders starting with "_".
const urls = [];
const walk = (dir) => {
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('_') || name.startsWith('.') || name === 'assets' || name === 'node_modules') continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) { walk(full); continue; }
    if (!name.endsWith('.html') || name === '404.html' || redirectFiles.has(path.resolve(full))) continue;
    const html = fs.readFileSync(full, 'utf8');
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue;
    let rel = path.relative(out, full).split(path.sep).join('/');
    rel = rel === 'index.html' ? '' : rel.replace(/(^|\/)index\.html$/, '$1');
    urls.push(`${origin}/${rel}`);
  }
};
walk(out);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(out, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`redirects: ${redirectFiles.size}, sitemap urls: ${urls.length}`);
urls.forEach((u) => console.log('  ' + u));
