/* Mock online booking for the ECW concept.
   Every [data-book] button opens this flow: service → provider → time → details → confirmed.
   Nothing is sent or stored. On the live site this step is SimplePractice's secure booking. */
(function () {
  "use strict";

  var THERAPY_OPTS = [{ l: "Initial evaluation (new clients)", p: 160 }, { l: "60-minute session", p: 140 }, { l: "45-minute session", p: 100 }];
  // Therapy is by request (waitlist): those choices go to the contact form with the clinician prefilled.
  var SERVICES = [
    { id: "therapy", name: "Individual Therapy", group: "Therapy", request: "Therapy", pros: ["casey", "megan", "colby", "lizzie", "caitlin"], virtual: true, opts: THERAPY_OPTS },
    { id: "trauma", name: "Specialized Trauma Therapy", group: "Therapy", request: "Trauma", pros: ["casey", "megan", "colby"], virtual: true, opts: THERAPY_OPTS },
    { id: "massage", name: "Massage Therapy", group: "Body & energy", pros: ["cybele"], opts: [{ l: "30 minutes", p: 60 }, { l: "60 minutes", p: 100 }, { l: "90 minutes", p: 140 }] },
    { id: "cst", name: "Craniosacral Therapy", group: "Body & energy", pros: ["cybele"], opts: [{ l: "60 minutes", p: 110 }] },
    { id: "reiki", name: "Reiki", group: "Body & energy", pros: ["jenn"], opts: [{ l: "45–60 minutes", p: 100 }] }
  ];
  var PROS = {
    casey: { n: "Casey Obstfeld, LPCMH", f: "Casey", img: "p-casey.webp" },
    megan: { n: "Megan Pennington, LPCMH", f: "Megan", img: "p-megan.webp" },
    colby: { n: "Colby Ball, LACMH", f: "Colby", img: "p-colby.webp" },
    lizzie: { n: "Lizzie Brown", f: "Lizzie", img: "", ini: "LB" },
    caitlin: { n: "Caitlin Harrison, LPCMH", f: "Caitlin", img: "p-caitlin.webp" },
    cybele: { n: "Cybèle Brenner-West, LMT", f: "Cybèle", img: "", ini: "CW" },
    jenn: { n: "Jenn Demers", f: "Jenn", img: "p-jenn.webp" }
  };
  var TIMES = ["9:00 AM", "10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM", "6:30 PM"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var st = {}, dlg, body, prog;
  function svc() { return SERVICES.filter(function (s) { return s.id === st.service; })[0]; }
  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Deterministic "availability" so the same provider shows the same openings.
  function seeded(n) { var x = Math.sin(n) * 10000; return x - Math.floor(x); }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
  function days() {
    var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
    while (out.length < 10) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) out.push(new Date(d)); }
    return out;
  }
  function slots(pro, date) {
    var key = hash((pro || "any") + date.toDateString());
    return TIMES.filter(function (t, i) { return seeded(key + i * 7.3) > (date.getDay() === 6 ? 0.7 : 0.45); });
  }
  function dayLabel(d) { return DAYS[d.getDay()] + " " + MONTHS[d.getMonth()] + " " + d.getDate(); }

  function parse(label) {
    var l = (label || "").toLowerCase(), s = null, p = null;
    if (/trauma|emdr|hypnosis/.test(l)) s = "trauma";
    else if (/massage or|bodywork/.test(l)) s = null;
    else if (/cranio/.test(l)) s = "cst";
    else if (/massage/.test(l)) s = "massage";
    else if (/reiki/.test(l)) s = "reiki";
    else if (/therapy/.test(l)) s = "therapy";
    Object.keys(PROS).forEach(function (k) { if (l.indexOf(PROS[k].f.toLowerCase()) > -1) p = k; });
    if (p && !s) s = { cybele: "massage", jenn: "reiki" }[p] || "therapy";
    return { s: s, p: p };
  }

  /* ---------- rendering ---------- */
  var STEPS = ["Service", "Provider", "Time", "Details"];
  function progress(i) {
    prog.innerHTML = STEPS.map(function (s, n) {
      return "<li class='" + (n < i ? "done" : n === i ? "now" : "") + "'><span>" + (n + 1) + "</span>" + s + "</li>";
    }).join("");
  }
  function frame(i, title, inner, foot) {
    progress(i);
    body.innerHTML = "<h2 class='bk-title' tabindex='-1'>" + title + "</h2>" + inner + "<div class='bk-foot'>" + (foot || "") + "</div>";
    body.classList.remove("bk-swap"); void body.offsetWidth; body.classList.add("bk-swap");
    var h = body.querySelector(".bk-title"); if (h) h.focus({ preventScroll: true });
    body.scrollTop = 0;
  }
  function back(fn) { return "<button type='button' class='btn btn-line btn-sm' data-go='" + fn + "'>Back</button>"; }

  function stepService() {
    st.step = 0;
    var groups = {};
    SERVICES.forEach(function (s) { (groups[s.group] = groups[s.group] || []).push(s); });
    var html = Object.keys(groups).map(function (g) {
      return "<p class='bk-group'>" + esc(g) + "</p><div class='bk-grid'>" + groups[g].map(function (s) {
        return "<button type='button' class='bk-opt" + (st.service === s.id ? " sel" : "") + "' data-svc='" + s.id + "'><strong>" + esc(s.name) + "</strong><small>" +
          (s.request ? "By request · in person or virtual" : "Book online · in person") + "</small></button>";
      }).join("") + "</div>";
    }).join("");
    frame(0, "What would you like to book?", html);
  }

  function stepProvider() {
    st.step = 1;
    var s = svc();
    var list = s.pros.length > 1 ? ["any"].concat(s.pros) : s.pros;
    var html = "<p class='bk-sub'>" + esc(s.name) + "</p><div class='bk-grid'>" + list.map(function (k) {
      var p = PROS[k], img = k === "any" ? "<span class='bk-ava any'>★</span>" : p.img ? "<img class='bk-ava' src='assets/" + p.img + "' alt='' />" : "<span class='bk-ava any'>" + p.ini + "</span>";
      var name = k === "any" ? "First available" : p.n;
      var sub = k === "any" ? "Soonest opening with any of our team" : "View openings";
      return "<button type='button' class='bk-opt bk-pro" + (st.pro === k ? " sel" : "") + "' data-pro='" + k + "'>" + img + "<span><strong>" + esc(name) + "</strong><small>" + sub + "</small></span></button>";
    }).join("") + "</div>";
    frame(1, "Who would you like to see?", html, back("service"));
  }

  function stepTime() {
    st.step = 2;
    var s = svc();
    if (st.opt == null) st.opt = 0;
    if (!st.visit) st.visit = "In person";
    var ds = days();
    if (st.day == null) st.day = 0;
    var day = ds[st.day];
    var who = st.pro === "any" ? "any" : st.pro;
    var times = slots(who, day);
    var opts = "<div class='bk-pills' role='group' aria-label='Session'>" + s.opts.map(function (o, i) {
      return "<button type='button' class='bk-pill" + (st.opt === i ? " sel" : "") + "' data-opt='" + i + "'>" + esc(o.l) + (o.p ? " · $" + o.p : "") + "</button>";
    }).join("") + "</div>";
    var visit = s.virtual ? "<div class='bk-pills' role='group' aria-label='Visit type'>" + ["In person", "Virtual"].map(function (v) {
      return "<button type='button' class='bk-pill" + (st.visit === v ? " sel" : "") + "' data-visit='" + v + "'>" + v + "</button>";
    }).join("") + "</div>" : "";
    var dayStrip = "<div class='bk-days' role='group' aria-label='Day'>" + ds.map(function (d, i) {
      var n = slots(who, d).length;
      return "<button type='button' class='bk-day" + (st.day === i ? " sel" : "") + "' data-day='" + i + "'" + (n ? "" : " disabled") + "><small>" + DAYS[d.getDay()] + "</small><strong>" + d.getDate() + "</strong><small>" + MONTHS[d.getMonth()] + "</small></button>";
    }).join("") + "</div>";
    var slotHtml = times.length ? "<div class='bk-times'>" + times.map(function (t) {
      return "<button type='button' class='bk-time" + (st.time === t && st.dayLabel === dayLabel(day) ? " sel" : "") + "' data-time='" + t + "'>" + t + "</button>";
    }).join("") + "</div>" : "<p class='bk-sub'>No openings this day. Try another.</p>";
    var whoName = st.pro === "any" ? "First available" : PROS[st.pro].n;
    frame(2, "Pick a time", "<p class='bk-sub'>" + esc(s.name) + " · " + esc(whoName) + "</p>" +
      "<p class='bk-label'>Session</p>" + opts + (visit ? "<p class='bk-label'>Visit</p>" + visit : "") +
      "<p class='bk-label'>Day</p>" + dayStrip + "<p class='bk-label'>Available times · " + dayLabel(day) + "</p>" + slotHtml,
      back("provider") + "<button type='button' class='btn btn-dark btn-sm' data-go='details'" + (st.time && st.dayLabel === dayLabel(day) ? "" : " disabled") + ">Continue</button>");
  }

  function summary() {
    var s = svc(), o = s.opts[st.opt];
    var who = st.pro === "any" ? PROS[s.pros[0]].n + " (first available)" : PROS[st.pro].n;
    return "<dl class='bk-sum'><dt>Service</dt><dd>" + esc(s.name) + "</dd><dt>With</dt><dd>" + esc(who) + "</dd><dt>When</dt><dd>" + esc(st.dayLabel + " at " + st.time) + "</dd>" +
      "<dt>Session</dt><dd>" + esc(o.l) + (o.p ? " · $" + o.p : "") + (s.virtual ? " · " + esc(st.visit) : "") + "</dd></dl>";
  }

  function stepDetails() {
    st.step = 3;
    frame(3, "Your details", summary() +
      "<form class='bk-form' novalidate><div class='field'><label for='bk-name'>Full name</label><input id='bk-name' autocomplete='name' value='" + esc(st.name || "") + "' /><p class='err' id='bk-e-name'></p></div>" +
      "<div class='field'><label for='bk-email'>Email</label><input id='bk-email' type='email' autocomplete='email' value='" + esc(st.email || "") + "' /><p class='err' id='bk-e-email'></p></div>" +
      "<div class='field'><label for='bk-phone'>Phone <span class='optional'>(optional)</span></label><input id='bk-phone' type='tel' autocomplete='tel' value='" + esc(st.phone || "") + "' /></div>" +
      "<p class='hint'>Please don't include health details here. Your provider will talk with you privately.</p></form>",
      back("time") + "<button type='button' class='btn btn-dark btn-sm' data-go='confirm'>Request this time</button>");
  }

  function confirmStep() {
    var n = document.getElementById("bk-name"), e = document.getElementById("bk-email"), ok = true;
    st.name = n.value.trim(); st.email = e.value.trim(); st.phone = document.getElementById("bk-phone").value.trim();
    document.getElementById("bk-e-name").textContent = st.name ? "" : "Please add your name.";
    document.getElementById("bk-e-email").textContent = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email) ? "" : "Please add a valid email.";
    n.setAttribute("aria-invalid", !st.name); e.setAttribute("aria-invalid", !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email));
    if (!st.name) { n.focus(); ok = false; } else if (e.getAttribute("aria-invalid") === "true") { e.focus(); ok = false; }
    if (!ok) return;
    prog.innerHTML = STEPS.map(function (s, i) { return "<li class='done'><span>" + (i + 1) + "</span>" + s + "</li>"; }).join("");
    body.innerHTML = "<div class='bk-done'><div class='tick' aria-hidden='true'>✓</div><h2 class='bk-title' tabindex='-1'>You're all set, " + esc(st.name.split(/\s+/)[0]) + "</h2>" +
      "<p class='bk-sub'>A confirmation would go to <strong>" + esc(st.email) + "</strong>.</p>" + summary() +
      "<p class='hint' style='margin-top:14px'><strong>Concept demo:</strong> nothing was booked. On the live site this runs through SimplePractice's secure booking, which sends the confirmation email, reminders, and any intake forms.</p>" +
      "<div class='bk-foot'><a class='btn btn-line btn-sm' href='first-visit.html'>What to expect</a><button type='button' class='btn btn-dark btn-sm' data-go='close'>Done</button></div></div>";
    body.classList.remove("bk-swap"); void body.offsetWidth; body.classList.add("bk-swap");
    body.querySelector(".bk-title").focus({ preventScroll: true });
  }

  /* ---------- wiring ---------- */
  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "bk";
    dlg.setAttribute("aria-label", "Book a session");
    dlg.innerHTML = "<div class='bk-top'><p class='bk-brand'><img src='assets/mark.png' alt='' /> Book online</p><span class='bk-demo'>Demo</span><button type='button' class='bk-x' aria-label='Close booking'>×</button></div>" +
      "<ol class='bk-prog'></ol><div class='bk-body'></div>";
    document.body.appendChild(dlg);
    body = dlg.querySelector(".bk-body"); prog = dlg.querySelector(".bk-prog");
    dlg.querySelector(".bk-x").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) { dlg.close(); return; }
      var b = e.target.closest("button"); if (!b || b.disabled) return;
      if (b.dataset.svc && toRequest(b.dataset.svc, null)) return;
      if (b.dataset.svc) { st.service = b.dataset.svc; st.pro = null; st.opt = null; st.time = null; var s = svc(); if (s.pros.length === 1) { st.pro = s.pros[0]; stepTime(); } else stepProvider(); }
      else if (b.dataset.pro) { st.pro = b.dataset.pro; st.time = null; stepTime(); }
      else if (b.dataset.opt) { st.opt = +b.dataset.opt; stepTime(); }
      else if (b.dataset.visit) { st.visit = b.dataset.visit; stepTime(); }
      else if (b.dataset.day) { st.day = +b.dataset.day; stepTime(); }
      else if (b.dataset.time) { st.time = b.dataset.time; st.dayLabel = dayLabel(days()[st.day]); stepTime(); var c = body.querySelector("[data-go=details]"); if (c) c.focus(); }
      else if (b.dataset.go) {
        var g = b.dataset.go;
        if (g === "service") stepService();
        else if (g === "provider") { if (svc().pros.length === 1) stepService(); else stepProvider(); }
        else if (g === "time") stepTime();
        else if (g === "details") stepDetails();
        else if (g === "confirm") confirmStep();
        else if (g === "close") dlg.close();
      }
    });
  }

  function toRequest(service, pro) {
    var s = SERVICES.filter(function (x) { return x.id === service; })[0];
    if (!s || !s.request) return false;
    location.href = "contact.html?service=" + encodeURIComponent(s.request) + (pro ? "&provider=" + pro : "");
    return true;
  }

  function open(label) {
    var r = parse(label);
    if (toRequest(r.s, r.p)) return;
    if (!dlg) build();
    st = { service: r.s, pro: r.p, opt: null, day: null, time: null };
    if (st.service && st.pro) stepTime();
    else if (st.service) { if (svc().pros.length === 1) { st.pro = svc().pros[0]; stepTime(); } else stepProvider(); }
    else stepService();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-book]");
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute("data-book"));
  });
  window.ECWBook = { open: open };
})();
