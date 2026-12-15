/* Madchatter website concept by Digitalveda. Motion: GSAP + ScrollTrigger + SplitText + Lenis. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------- things that work without any animation library ---------- */
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var form = document.querySelector('[data-concept-form]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.querySelector('.form-msg');
      if (msg) msg.classList.add('on');
    });
  }

  function showEverything() {
    root.classList.remove('js', 'is-loading', 'first-visit');
  }
  if (reduce || !hasGsap) { showEverything(); return; }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  var ease = 'power3.out';

  /* ---------- smooth scrolling ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- header: hide on the way down, show on the way up ---------- */
  var hdr = document.querySelector('.hdr');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    if (!hdr) return;
    hdr.classList.toggle('is-scrolled', y > 40);
    var menuOpen = nav && nav.classList.contains('open');
    hdr.classList.toggle('is-hidden', !menuOpen && y > 400 && y > lastY);
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reading progress (blog post) ---------- */
  var bar = document.querySelector('.progress');
  if (bar) {
    gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.2 } });
  }

  /* ---------- headline line reveals ---------- */
  function splitLines(el) {
    if (!window.SplitText) { el.classList.remove('split-ready'); return null; }
    var s = new SplitText(el, { type: 'lines', linesClass: 'line' });
    s.lines.forEach(function (line) {
      var mask = document.createElement('span');
      mask.className = 'line-mask';
      line.parentNode.insertBefore(mask, line);
      mask.appendChild(line);
      line.style.display = 'block';
    });
    el.classList.remove('split-ready');
    return s.lines;
  }

  function intro() {
    var tl = gsap.timeline({ defaults: { ease: ease } });
    var h = document.querySelector('[data-hero-title]');
    if (h) {
      var lines = splitLines(h);
      if (lines) tl.from(lines, { yPercent: 110, duration: 1.1, stagger: 0.09 }, 0);
    }
    tl.to('[data-hero-fade]', { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.35);
    var photo = document.querySelector('[data-hero-photo]');
    if (photo) {
      tl.to(photo, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'power4.inOut' }, 0.3);
      gsap.to(photo.querySelector('img'), { yPercent: -12, ease: 'none', scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    /* the logo writes itself in behind the headline, then drifts with the pointer and the scroll */
    var mark = document.querySelector('.logo-mark');
    if (mark) {
      tl.to(mark, { clipPath: 'inset(0 0% 0 0)', duration: 1.9, ease: 'power2.inOut' }, 0.1);
      gsap.to(mark, { yPercent: -45, scale: 1.12, opacity: 0, ease: 'none', scrollTrigger: { trigger: mark.parentNode, start: 'top top', end: 'bottom 35%', scrub: true } });
      if (window.matchMedia('(pointer: fine)').matches) {
        var mx = gsap.quickTo(mark, 'x', { duration: 1.2, ease: 'power3.out' });
        var my = gsap.quickTo(mark, 'y', { duration: 1.2, ease: 'power3.out' });
        window.addEventListener('pointermove', function (e) {
          mx((e.clientX / window.innerWidth - 0.5) * -46);
          my((e.clientY / window.innerHeight - 0.5) * -28);
        }, { passive: true });
      }
    }
    if (photo) tl.from(photo.querySelector('img'), { scale: 1.22, duration: 1.8, ease: 'power3.out' }, 0.3);
    gsap.to('.glow', { xPercent: 8, yPercent: 10, duration: 9, ease: 'sine.inOut', repeat: -1, yoyo: true });
    gsap.to('.glow.b', { xPercent: -10, yPercent: -6, duration: 11, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }

  function scrollMotion() {
    /* section headings */
    gsap.utils.toArray('[data-split]').forEach(function (el) {
      var lines = splitLines(el);
      if (!lines) return;
      gsap.from(lines, { yPercent: 110, duration: 1, stagger: 0.08, ease: ease, scrollTrigger: { trigger: el, start: 'top 86%' } });
    });

    /* generic reveals; siblings in a [data-stagger] parent arrive one after another */
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: ease, stagger: 0.09, overwrite: true }); }
    });

    /* image clip reveals + a little parallax */
    gsap.utils.toArray('[data-clip]').forEach(function (el) {
      if (el.hasAttribute('data-hero-photo')) return;
      gsap.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } });
      var img = el.querySelector('img');
      if (img && el.hasAttribute('data-parallax')) {
        gsap.to(img, { yPercent: -9, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    });

    /* counters: the real number is already in the HTML; we only animate towards it */
    gsap.utils.toArray('[data-count]').forEach(function (el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var dec = (el.getAttribute('data-count').split('.')[1] || '').length;
      var pre = el.getAttribute('data-pre') || '';
      var suf = el.getAttribute('data-suf') || '';
      var o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () {
          gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: function () { el.textContent = pre + o.v.toFixed(dec) + suf; } });
        }
      });
    });

    /* marquee leans with scroll speed */
    var track = document.querySelector('.marq-track');
    if (track && lenis) {
      var skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3.out' });
      lenis.on('scroll', function (e) { skew(gsap.utils.clamp(-8, 8, e.velocity * -0.25)); });
    }

    /* featured work: pinned sideways scroll on wide screens */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1001px)', function () {
      var sec = document.querySelector('[data-rail-section]');
      var rail = document.querySelector('[data-rail]');
      if (!sec || !rail) return;
      var dist = function () { return Math.max(0, rail.scrollWidth - window.innerWidth); };
      gsap.to(rail, {
        x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 }
      });
    });

    /* process steps on the service page */
    gsap.utils.toArray('.step').forEach(function (el) {
      gsap.from(el.querySelector('.n'), { xPercent: -40, opacity: 0, duration: 0.8, ease: ease, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    /* big closing headline scales up slightly as it arrives */
    gsap.utils.toArray('.cta h2').forEach(function (el) {
      gsap.from(el, { scale: 0.88, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 72%', scrub: true } });
    });
  }

  /* ---------- a soft glow that follows the pointer across every section ---------- */
  function pointerGlow() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    var g = document.createElement('div');
    g.className = 'pglow';
    document.body.appendChild(g);
    var gx = gsap.quickTo(g, 'x', { duration: 0.9, ease: 'power3.out' });
    var gy = gsap.quickTo(g, 'y', { duration: 0.9, ease: 'power3.out' });
    var shown = false;
    window.addEventListener('pointermove', function (e) {
      gx(e.clientX); gy(e.clientY);
      if (!shown) { shown = true; gsap.to(g, { opacity: 1, duration: 0.8 }); }
    }, { passive: true });
  }

  /* ---------- the thread ----------
     PR is about relations, so one line starts at the Madchatter logo and links every section:
     it runs down one side, crosses over where two sections meet, and lights a node as it arrives. */
  var thread = null;
  function buildThread() {
    var main = document.getElementById('main');
    if (!main) return;
    if (thread && thread.svg.parentNode) thread.svg.parentNode.removeChild(thread.svg);
    var NS = 'http://www.w3.org/2000/svg';
    var W = document.documentElement.clientWidth;
    var H = document.documentElement.scrollHeight;
    var ref = document.querySelector('main .wrap');
    var cl = 24;
    if (ref) { var rr = ref.getBoundingClientRect(); cl = rr.left + parseFloat(getComputedStyle(ref).paddingLeft); }
    var gl = Math.max(9, Math.min(cl / 2, 70));
    var gr = W - gl;

    /* blocks = the page's sections, top to bottom; short strips are merged into their neighbour */
    var blocks = [];
    Array.prototype.forEach.call(main.children, function (el) {
      var r = el.getBoundingClientRect();
      if (r.height < 4 || getComputedStyle(el).position === 'fixed') return;
      var top = r.top + window.scrollY;
      var target = el.classList.contains('pin-spacer') ? (el.firstElementChild || el) : el;
      if (blocks.length && (r.height < 320 || blocks[blocks.length - 1].h < 320)) { blocks[blocks.length - 1].h += r.height; return; }
      blocks.push({ el: target, top: top, h: r.height });
    });
    if (blocks.length < 2) return;
    var footer = document.querySelector('.ftr');
    var endY = footer ? footer.getBoundingClientRect().top + window.scrollY : H - 200;

    var rad = Math.min(28, gl * 0.9);
    var logo = document.querySelector('.hdr .logo img');
    var lx = logo ? logo.getBoundingClientRect().left + 30 : cl;
    var startY = (document.querySelector('.hdr') || { offsetHeight: 84 }).offsetHeight + 6;
    var d = 'M' + lx + ',' + startY + ' Q' + gl + ',' + startY + ' ' + gl + ',' + (startY + 60);
    var side = 0, x = gl, nodes = [];
    for (var i = 1; i < blocks.length; i++) {
      var y = Math.round(blocks[i].top);
      var nx = side ? gl : gr, dir = side ? -1 : 1;
      d += ' L' + x + ',' + (y - rad) + ' Q' + x + ',' + y + ' ' + (x + dir * rad) + ',' + y;
      d += ' L' + (nx - dir * rad) + ',' + y + ' Q' + nx + ',' + y + ' ' + nx + ',' + (y + rad);
      nodes.push({ x: nx, y: y + rad + 26, el: blocks[i].el });
      x = nx; side = side ? 0 : 1;
    }
    d += ' L' + x + ',' + (endY - 40);

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'thread');
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.height = H + 'px';
    var cols = ['#f6c445', '#f08a3c', '#e8457c', '#8b4fe0'];
    var stops = '';
    var reps = Math.max(2, Math.round(H / 1400));
    for (var k = 0; k <= reps * 3; k++) stops += '<stop offset="' + (k / (reps * 3)) + '" stop-color="' + cols[k % 4 === 3 ? 3 : k % 4] + '"/>';
    svg.innerHTML = '<defs><linearGradient id="thr" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' + stops + '</linearGradient></defs>' +
      '<path class="base" d="' + d + '"/><path class="draw" stroke="url(#thr)" d="' + d + '"/>';
    document.body.appendChild(svg);
    var path = svg.querySelector('.draw');
    var total = path.getTotalLength();
    path.style.strokeDasharray = total;
    path.style.strokeDashoffset = total;

    /* sample the path so a scroll position can be turned into a length along it */
    var N = Math.min(1400, Math.max(300, Math.round(total / 12))), ys = [], ls = [];
    for (var s2 = 0; s2 <= N; s2++) { var l = total * s2 / N; ys.push(path.getPointAtLength(l).y); ls.push(l); }
    function lenAtY(yv) {
      var lo = 0, hi = N;
      if (yv <= ys[0]) return 0;
      if (yv >= ys[N]) return total;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (ys[mid] < yv) lo = mid + 1; else hi = mid; }
      /* when the line is crossing sideways many samples share one y: jump to the end of the crossing */
      while (lo < N && ys[lo + 1] - ys[lo] < 0.5) lo++;
      return ls[lo];
    }
    nodes.forEach(function (n) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', 'node'); c.setAttribute('cx', n.x); c.setAttribute('cy', n.y); c.setAttribute('r', 5);
      svg.appendChild(c); n.c = c; n.len = lenAtY(n.y);
    });
    var tip = document.createElementNS(NS, 'circle');
    tip.setAttribute('class', 'tip'); tip.setAttribute('r', 5);
    svg.appendChild(tip);

    var state = { len: thread ? Math.min(thread.state.len, total) : 0 };
    function render() {
      path.style.strokeDashoffset = total - state.len;
      var p = path.getPointAtLength(state.len);
      tip.setAttribute('cx', p.x); tip.setAttribute('cy', p.y);
      for (var j = 0; j < nodes.length; j++) {
        var on = state.len >= nodes[j].len - 2;
        if (on !== nodes[j].on) {
          nodes[j].on = on;
          nodes[j].c.setAttribute('class', on ? 'node on' : 'node');
          nodes[j].c.setAttribute('r', on ? 7 : 5);
          if (nodes[j].el) nodes[j].el.classList.toggle('thread-in', on);
        }
      }
    }
    var to = gsap.quickTo(state, 'len', { duration: 0.85, ease: 'power3.out', onUpdate: render });
    function update() { to(lenAtY(window.scrollY + window.innerHeight * 0.58)); }
    thread = { svg: svg, state: state, update: update };
    render(); update();
  }
  var threadTimer = null;
  function threadSoon() { clearTimeout(threadTimer); threadTimer = setTimeout(buildThread, 180); }
  function startThread() {
    buildThread();
    window.addEventListener('scroll', function () { if (thread) thread.update(); }, { passive: true });
    ScrollTrigger.addEventListener('refresh', threadSoon);
    window.addEventListener('load', threadSoon);
  }

  /* ---------- page wipe between pages ---------- */
  var wipe = document.querySelector('.wipe');
  function leaveTo(url) {
    if (!wipe) { location.href = url; return; }
    gsap.set(wipe, { transformOrigin: 'bottom', scaleY: 0 });
    gsap.to(wipe, { scaleY: 1, duration: 0.55, ease: 'power4.inOut', onComplete: function () { location.href = url; } });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || !href || href.charAt(0) === '#') return;
    if (!/^\/madchatter\.in\//.test(href)) return;
    if (a.pathname === location.pathname) return;
    e.preventDefault();
    leaveTo(href);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && wipe) gsap.set(wipe, { scaleY: 0 }); root.classList.remove('is-loading'); });

  /* ---------- start ---------- */
  function start() {
    scrollMotion();
    pointerGlow();
    startThread();
    var loader = document.querySelector('.loader');
    var first = root.classList.contains('first-visit') && loader;
    var tl = gsap.timeline({ onComplete: function () { ScrollTrigger.refresh(); } });
    if (first) {
      tl.to('.loader img', { clipPath: 'inset(0 0% 0 0)', duration: 1.0, ease: 'power2.inOut' })
        .to('.loader .bar', { scaleX: 1, duration: 1.0, ease: 'power2.inOut' }, 0)
        .to(loader, { yPercent: -100, duration: 0.7, ease: 'power4.inOut' })
        .set(loader, { display: 'none' })
        .add(function () { root.classList.remove('first-visit', 'is-loading'); intro(); }, '-=0.35');
      if (wipe) gsap.set(wipe, { scaleY: 0 });
    } else if (wipe) {
      gsap.set(wipe, { transformOrigin: 'top', scaleY: 1 });
      root.classList.remove('is-loading');
      tl.to(wipe, { scaleY: 0, duration: 0.6, ease: 'power4.inOut' }).add(intro, 0.15);
    } else {
      root.classList.remove('is-loading');
      intro();
    }
  }

  var started = false;
  function go() { if (started) return; started = true; window.__mc = true; try { start(); } catch (err) { showEverything(); if (window.console) console.error(err); } }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 1800); } else { go(); }
  /* safety net: never leave the page hidden */
  setTimeout(function () { root.classList.remove('is-loading'); }, 4000);
})();
