// Contact form: full client-side validation and a confirmation state. It never sends.
(function () {
  var form = document.getElementById('inquiry');
  if (!form) return;
  var sent = document.getElementById('sent');
  var msg = document.getElementById('f-msg');
  var count = document.getElementById('msg-count');
  if (msg) msg.addEventListener('input', function () { count.textContent = msg.value.length; });

  function setErr(id, text) {
    var input = document.getElementById('f-' + id);
    var p = document.getElementById('e-' + id);
    if (p) p.textContent = text || '';
    if (input) {
      input.setAttribute('aria-invalid', text ? 'true' : 'false');
      if (text) input.setAttribute('aria-describedby', 'e-' + id); else input.removeAttribute('aria-describedby');
    }
    return !text;
  }
  var v = function (id) { return (document.getElementById('f-' + id).value || '').trim(); };

  function check() {
    var ok = true;
    ok = setErr('first', v('first') ? '' : 'Please enter your first name.') && ok;
    ok = setErr('last', v('last') ? '' : 'Please enter your last name.') && ok;
    var em = v('email');
    ok = setErr('email', !em ? 'Please enter your email.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : 'That email doesn\'t look quite right.')) && ok;
    var ph = v('phone').replace(/\D/g, '');
    var method = form.querySelector('input[name=method]:checked').value;
    var phErr = '';
    if (method !== 'Email' && !ph) phErr = 'Add a phone number so we can ' + (method === 'Text' ? 'text' : 'call') + ' you.';
    else if (ph && (ph.length < 10 || ph.length > 11)) phErr = 'Please enter a 10-digit phone number.';
    ok = setErr('phone', phErr) && ok;
    ok = setErr('service', v('service') ? '' : 'Choose a service, or "Not sure yet".') && ok;
    ok = setErr('consent', document.getElementById('f-consent').checked ? '' : 'Please check this box to continue.') && ok;
    return ok;
  }

  ['first', 'last', 'email', 'phone', 'service'].forEach(function (id) {
    document.getElementById('f-' + id).addEventListener('blur', function () { if (form.dataset.tried) check(); });
  });
  form.addEventListener('change', function () { if (form.dataset.tried) check(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.dataset.tried = '1';
    if (form.company.value) return; // honeypot: bots fill hidden fields
    if (!check()) {
      var first = form.querySelector('[aria-invalid=true]');
      if (first) first.focus();
      return;
    }
    // Concept only: no fetch, no storage. Show what the office would receive.
    var when = [].map.call(form.querySelectorAll('input[name=when]:checked'), function (c) { return c.value; }).join(', ') || 'No preference';
    var rows = [
      ['Name', v('first') + ' ' + v('last')],
      ['Reach by', form.querySelector('input[name=method]:checked').value + (v('phone') ? ' · ' + v('phone') : '') + ' · ' + v('email')],
      ['Service', v('service')],
      ['Provider', v('provider') || 'No preference'],
      ['For', form.querySelector('input[name=for]:checked').value + ' · ' + form.querySelector('input[name=returning]:checked').value + ' client'],
      ['Availability', when]
    ];
    var dl = document.getElementById('sent-summary');
    dl.innerHTML = '';
    rows.forEach(function (r) {
      var dt = document.createElement('dt'); dt.textContent = r[0];
      var dd = document.createElement('dd'); dd.textContent = r[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    document.getElementById('sent-name').textContent = v('first');
    document.getElementById('sent-method').textContent = form.querySelector('input[name=method]:checked').value.toLowerCase();
    form.hidden = true; sent.hidden = false; sent.focus();
  });

  document.getElementById('again').addEventListener('click', function () {
    form.reset(); delete form.dataset.tried; count.textContent = '0';
    ['first', 'last', 'email', 'phone', 'service', 'consent'].forEach(function (id) { setErr(id, ''); });
    sent.hidden = true; form.hidden = false; document.getElementById('f-first').focus();
  });

  // Pre-select a service when arriving from a link like contact.html?service=Reiki
  var m = location.search.match(/[?&]service=([^&]+)/);
  if (m) {
    var want = decodeURIComponent(m[1].replace(/\+/g, ' ')).toLowerCase();
    [].forEach.call(document.getElementById('f-service').options, function (o) {
      if (o.value && o.value.toLowerCase().indexOf(want) === 0) o.selected = true;
    });
  }
})();
