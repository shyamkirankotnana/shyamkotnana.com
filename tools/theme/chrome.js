// shyamkotnana.com header, breadcrumb and footer for the pages under /tools/.
// The tools are separate little apps, so the site's menu is added here (deploy/assemble.mjs puts this
// script and the stylesheet into every tool page when the site is published).
// Keep the links in step with the home page (github.com/shyamkirankotnana/shyamkotnana-home, index.html).
(function () {
  if (document.querySelector(".sk-nav")) return;

  var NAV = [["/#work", "Services"], ["/#cases", "Work"], ["/#experience", "Experience"], ["/tools/", "Tools"], ["/#contact", "Contact"]];
  var MAIL = "shyamkiran.kotnana@gmail.com";
  var LINKEDIN = "https://www.linkedin.com/in/shyamkirankotnana";
  var GITHUB = "https://github.com/shyamkirankotnana";
  var EXT = ' target="_blank" rel="noopener noreferrer"';
  var NAMES = {
    "world-radio": "World Radio",
    "mumbai-local": "Local Radar",
    "ruthuvulu": "Ruthuvulu",
    "income-tax-calculator": "Income Tax Calculator",
    "8th-pay-commission": "8th Pay Commission",
    "sample-size": "Sample Size Planner",
    "sig-test": "Significance Tester",
  };

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function make(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; }
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  var slug = (location.pathname.match(/\/tools\/([^/]+)/) || [])[1] || "";
  var h1 = document.querySelector("h1");
  var name = (NAMES[slug] || (h1 ? h1.textContent : document.title)).replace(/\s+/g, " ").trim();
  if (slug && !document.documentElement.getAttribute("data-tool")) document.documentElement.setAttribute("data-tool", slug);

  var header = make(
    '<header class="sk-nav"><div class="sk-wrap sk-nav-inner">' +
      '<a class="sk-brand sk-mono" href="/" aria-label="Shyam Kotnana, home"><span class="sk-brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Shyam Kotnana</a>' +
      '<nav class="sk-links sk-mono" aria-label="Main">' +
        NAV.map(function (l) { return '<a href="' + l[0] + '"' + (l[0] === "/tools/" ? ' aria-current="true"' : "") + ">" + l[1] + "</a>"; }).join("") +
      "</nav>" +
      '<a class="sk-cta sk-mono" href="/#contact">Get in touch <span aria-hidden="true">→</span></a>' +
      '<button class="sk-toggle sk-mono" type="button" aria-expanded="false" aria-controls="sk-menu">Menu</button>' +
    "</div></header>"
  );

  var menu = make(
    '<div id="sk-menu" class="sk-menu" aria-hidden="true"><ul>' +
      NAV.map(function (l, i) { return '<li><a href="' + l[0] + '" tabindex="-1"><span class="sk-mono">0' + (i + 1) + "</span>" + l[1] + "</a></li>"; }).join("") +
      '</ul><div class="sk-menu-foot sk-mono">' +
      '<a href="mailto:' + MAIL + '" tabindex="-1">Email</a>' +
      '<a href="' + LINKEDIN + '"' + EXT + ' tabindex="-1">LinkedIn</a>' +
      '<a href="' + GITHUB + '"' + EXT + ' tabindex="-1">GitHub</a>' +
    "</div></div>"
  );

  // Home / Tools / this tool (on the tools page itself: Home / Tools)
  var crumb = make(
    '<div class="sk-crumb"><div class="sk-wrap">' +
      '<nav class="sk-trail" aria-label="Breadcrumb">' +
        '<a class="sk-trail-root" href="/">Home</a><span class="sk-trail-root" aria-hidden="true">/</span>' +
        (slug
          ? '<a href="/tools/">Tools</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(name) + "</span>"
          : '<span aria-current="page">Tools</span>') +
      "</nav>" +
    "</div></div>"
  );

  var year = new Date().getFullYear();
  var footer = make(
    '<footer class="sk-footer"><div class="sk-wrap">' +
      '<div class="sk-footer-top">' +
        '<a class="sk-footer-name" href="/">Shyam Kotnana</a>' +
        '<nav class="sk-footer-links sk-mono" aria-label="Footer">' +
          '<a href="/">Home</a><a href="/tools/">All tools</a><a href="/#contact">Contact</a>' +
          '<a href="' + GITHUB + '"' + EXT + ">GitHub</a>" +
          '<a href="' + LINKEDIN + '"' + EXT + ">LinkedIn</a>" +
        "</nav>" +
      "</div>" +
      '<div class="sk-footer-bottom sk-mono"><span>© ' + year + " Shyamkiran Kotnana · Built in Mumbai</span><span>Free and open source (MIT)</span></div>" +
    "</div></footer>"
  );

  document.documentElement.classList.add("sk-chrome");
  document.body.insertBefore(crumb, document.body.firstChild);
  document.body.insertBefore(menu, document.body.firstChild);
  document.body.insertBefore(header, document.body.firstChild);
  document.body.appendChild(footer);

  // The tool's own top bar. Its in-page links are copied into the breadcrumb bar, its buttons and
  // counters (favourites, passport, stamps) are moved there so they keep working, and the bar goes
  // when nothing else is left in it. One bar under the menu instead of three.
  var own = document.querySelector("header.site-header, header.topbar, header.site-head");
  if (own) {
    var extra = document.createElement("div");
    extra.className = "sk-crumb-extra";
    var onpage = make('<nav class="sk-onpage" aria-label="On this page"></nav>');
    each(own.querySelectorAll('nav a[href^="#"]'), function (a) {
      var c = document.createElement("a");
      c.setAttribute("href", a.getAttribute("href"));
      c.textContent = a.textContent.replace(/\s+/g, " ").trim();
      onpage.appendChild(c);
    });
    if (onpage.children.length) extra.appendChild(onpage);
    var BRAND = ".logo-sticker, .logo, .brand, .nav-pill, .header-badge";
    var live = [];
    each(own.querySelectorAll('button, [role="status"], .album, .stamps, .stamp-count, [id$="-count"], [id$="-badge"]'), function (el) {
      if (el.closest(BRAND)) return;
      for (var i = 0; i < live.length; i++) if (live[i].contains(el)) return; // already inside something we move
      live.push(el);
    });
    live.forEach(function (el) { extra.appendChild(el); });
    if (extra.children.length) crumb.querySelector(".sk-wrap").appendChild(extra);
    own.style.display = "none";
  }

  var toggle = header.querySelector(".sk-toggle");
  function setOpen(open) {
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Close" : "Menu";
    document.documentElement.classList.toggle("sk-locked", open);
    if (open) header.classList.remove("is-away");
    each(menu.querySelectorAll("a"), function (a) { a.tabIndex = open ? 0 : -1; });
  }
  toggle.addEventListener("click", function () { setOpen(!menu.classList.contains("is-open")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 1000) setOpen(false); });

  // How far down the site's bars reach right now: the menu while it is showing, the breadcrumb bar while it
  // is still on screen. skin.css uses this (--sk-clear) to keep a tool's floating parts (side panel, toasts,
  // sticky result card) clear of the bars.
  function setClear() {
    var nav = header.classList.contains("is-away") ? 0 : header.offsetHeight;
    var bar = crumb.getBoundingClientRect().bottom;
    document.documentElement.style.setProperty("--sk-clear", Math.round(Math.max(nav, bar, 0)) + "px");
  }

  // The header slides away while you scroll down, so the tool has the whole screen, and returns as soon as
  // you scroll up.
  var lastY = window.scrollY, ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, open = menu.classList.contains("is-open");
      if (!open && y > 160 && y > lastY + 4) header.classList.add("is-away");
      else if (y < lastY - 4 || y <= 160) header.classList.remove("is-away");
      lastY = y; ticking = false;
      setClear();
    });
  }, { passive: true });
  header.addEventListener("focusin", function () { header.classList.remove("is-away"); setClear(); });
  window.addEventListener("resize", setClear);
  window.addEventListener("load", setClear);
  setClear();
})();
