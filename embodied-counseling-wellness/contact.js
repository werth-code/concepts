// Contact form: client-side validation and a thank-you state. It never sends anything.
(function () {
  var form = document.getElementById('inquiry');
  if (!form) return;
  var sent = document.getElementById('sent');
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return ($('f-' + id).value || '').trim(); };

  function setErr(id, text) {
    var input = $('f-' + id), p = $('e-' + id);
    p.textContent = text || '';
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (text) input.setAttribute('aria-describedby', 'e-' + id); else input.removeAttribute('aria-describedby');
    return !text;
  }

  function check() {
    var ok = true;
    ok = setErr('name', val('name') ? '' : 'Please tell us your name.') && ok;
    var em = val('email');
    ok = setErr('email', !em ? 'Please add your email so we can reply.' :
      (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : 'That email doesn\'t look quite right.')) && ok;
    var ph = val('phone').replace(/\D/g, '');
    ok = setErr('phone', ph && (ph.length < 10 || ph.length > 11) ? 'Please use a 10-digit phone number.' : '') && ok;
    ok = setErr('service', val('service') ? '' : 'Choose one, or "Not sure yet".') && ok;
    return ok;
  }

  form.addEventListener('input', function () { if (form.dataset.tried) check(); });
  form.addEventListener('change', function () { if (form.dataset.tried) check(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.dataset.tried = '1';
    if (form.company.value) return; // spam trap
    if (!check()) { var bad = form.querySelector('[aria-invalid=true]'); if (bad) bad.focus(); return; }
    // Concept only: no fetch, no storage.
    $('sent-name').textContent = val('name').split(/\s+/)[0];
    var s = val('service');
    var p = $('f-provider').selectedOptions[0];
    var who = p && p.value ? ' with ' + p.textContent.split(/[ ,(]/)[0].replace(/^Our$/, 'our craniosacral therapist') : '';
    $('sent-service').textContent = (s === 'Not sure yet' ? 'finding the right fit' : s.toLowerCase()) + who;
    form.hidden = true; sent.hidden = false; sent.focus();
  });

  $('again').addEventListener('click', function () {
    form.reset(); delete form.dataset.tried; delete $('f-service').dataset.auto;
    ['name', 'email', 'phone', 'service'].forEach(function (id) { setErr(id, ''); });
    sent.hidden = true; form.hidden = false; $('f-name').focus();
  });

  // Choosing a provider fills in their service when none is picked yet.
  var prov = $('f-provider'), svc = $('f-service');
  // Follows the provider unless the visitor picked a service themselves.
  function serviceFromProvider() {
    var o = prov.selectedOptions[0];
    if (!o || !o.dataset.service) return;
    if (!svc.value || svc.dataset.auto) { svc.value = o.dataset.service; svc.dataset.auto = '1'; }
  }
  prov.addEventListener('change', serviceFromProvider);
  svc.addEventListener('change', function () { delete svc.dataset.auto; });

  // contact.html?provider=casey pre-selects that provider (links on team cards and profiles)
  var pm = location.search.match(/[?&]provider=([^&]+)/);
  if (pm) {
    prov.value = decodeURIComponent(pm[1]).toLowerCase();
    if (prov.value) serviceFromProvider();
  }

  // contact.html?service=Reiki pre-selects a service
  var m = location.search.match(/[?&]service=([^&]+)/);
  if (m) {
    var want = decodeURIComponent(m[1].replace(/\+/g, ' ')).toLowerCase();
    [].forEach.call($('f-service').options, function (o) {
      if (o.value && o.value.toLowerCase().indexOf(want) === 0) o.selected = true;
    });
  }
})();
