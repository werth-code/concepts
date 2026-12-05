// Concept-site helpers: notes toggle, mobile menu, team filter, motion.
(function () {
  var KEY = 'ecw-notes';
  var body = document.body;
  var btn = document.getElementById('notes-toggle');
  var off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch (e) {}
  if (/[?&]notes=off/.test(location.search)) off = true;
  function paint() {
    body.classList.toggle('notes-off', off);
    if (btn) btn.textContent = off ? 'Show improvement notes' : 'Hide improvement notes';
  }
  paint();
  if (btn) btn.addEventListener('click', function () {
    off = !off; paint();
    try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch (e) {}
  });

  var nav = document.querySelector('.nav');
  var menu = document.querySelector('.menu-btn');
  if (menu) menu.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
  });

  // Booking buttons are handled by booking.js (mock booking flow).

  // Team filter
  var chips = document.querySelectorAll('.chips button');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.getAttribute('data-filter');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
      document.querySelectorAll('.person').forEach(function (p) {
        p.hidden = f !== 'all' && (p.getAttribute('data-group') || '').indexOf(f) < 0;
      });
      // Re-play a quick rise on the cards that remain.
      var shown = [].filter.call(document.querySelectorAll('.person'), function (p) { return !p.hidden; });
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) shown.forEach(function (p, i) {
        p.style.animation = 'none'; void p.offsetWidth;
        p.style.animation = 'rise .5s cubic-bezier(.2,.7,.2,1) both ' + (i * 0.06) + 's';
      });
    });
  });
  // ---- Motion: reveal blocks as they scroll into view (skipped for reduced motion) ----
  var SEL = '.group-head, .cards > *, .team-grid > *, .compare > *, .tiles > *, .phases > *, .strip, .split > *, .two-col > *, .topic, .steps > li, .ticks > li, .approaches > *, .mini-pros > *, .side-card, .job, .faq-group, details, blockquote, .issues, .ba > *, .c-intro, .form-col, .c-photo, .c-head, .contact-card, main section .center, .chips, main section > .wrap > .eyebrow, main section > .wrap > h2';
  function showAll() { document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); }); }
  try {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var items = [].slice.call(document.querySelectorAll(SEL)).filter(function (el) { return !el.closest('.hero, .page-hero'); });
    items.forEach(function (el) {
      el.classList.add('reveal');
      var sibs = [].filter.call(el.parentNode.children, function (c) { return c.matches(SEL); });
      var i = sibs.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i * 0.08, 0.4) + 's');
    });
    if (still || !('IntersectionObserver' in window)) { showAll(); }
    else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      items.forEach(function (el) { io.observe(el); });
    }
  } catch (e) { showAll(); }
  setTimeout(function () { if (!document.querySelector('.reveal.in')) showAll(); }, 4000); // never leave the page blank

  var header = document.querySelector('header.site');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // ---- Before/after slider (improvements page) ----
  document.querySelectorAll('.ba-slider').forEach(function (s) {
    var range = s.querySelector('.ba-range');
    var set = function (v) { s.style.setProperty('--pos', v + '%'); range.value = v; };
    range.addEventListener('input', function () { set(range.value); });
    var tabs = s.parentNode.querySelectorAll('[data-ba]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t); });
        var k = t.getAttribute('data-ba');
        s.classList.add('swap');
        setTimeout(function () {
          s.querySelector('.ba-after').src = 'assets/ba-new-' + k + '.webp';
          s.querySelector('.ba-before').src = 'assets/ba-live-' + k + '.webp';
          setTimeout(function () { s.classList.remove('swap'); }, 60);
        }, 200);
      });
    });
    // A one-time sweep hints that the handle can move.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; io.disconnect();
        var t0 = null;
        var step = function (ts) {
          if (!t0) t0 = ts; var p = Math.min((ts - t0) / 1400, 1);
          var v = 50 + 30 * Math.sin(p * Math.PI * 2) * (1 - p);
          set(Math.round(v)); if (p < 1) requestAnimationFrame(step); else set(50);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.5 });
      io.observe(s);
    }
  });

  // Copy buttons for code samples (improvements page)
  document.querySelectorAll('.copy-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = document.getElementById(b.getAttribute('data-copy')); if (!el) return;
      var done = function () { var o = b.textContent; b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = o; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(el.textContent).then(done, function () {});
    });
  });
})();
