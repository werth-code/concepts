// Concept-site helpers: notes toggle, mobile menu, booking demo dialog, team filter.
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

  // Booking buttons: on the live site each opens SimplePractice with the service chosen.
  var dlg = document.createElement('dialog');
  dlg.innerHTML = '<h3>Book: <span></span></h3><p>On the live site this button opens the SimplePractice booking window, styled to match, with this service already chosen where SimplePractice supports it.</p><div class="actions"><a class="btn btn-dark btn-sm" href="https://embodiedcw.clientsecure.me" target="_blank" rel="noopener">Open the current client portal</a><button class="btn btn-line btn-sm" value="close">Close</button></div>';
  body.appendChild(dlg);
  dlg.querySelector('button').addEventListener('click', function () { dlg.close(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-book]');
    if (!b) return;
    e.preventDefault();
    dlg.querySelector('h3 span').textContent = b.getAttribute('data-book') || 'a session';
    if (dlg.showModal) dlg.showModal(); else location.href = 'https://embodiedcw.clientsecure.me';
  });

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
  var SEL = '.group-head, .cards > *, .team-grid > *, .compare > *, .tiles > *, .phases > *, .strip, .split > *, .two-col > *, .steps > li, .ticks > li, .approaches > *, .mini-pros > *, .side-card, .job, .faq-group, details, blockquote, .issues, .ba > *, .c-intro, .form-col, .c-photo, main section .center, .chips, main section > .wrap > .eyebrow, main section > .wrap > h2';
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
})();
