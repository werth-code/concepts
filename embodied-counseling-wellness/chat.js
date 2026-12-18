/* ECW Assistant — concept demo by Werth Design.
   Same pattern as Raven on werth.design: open questions go to the Claude-backed
   Cloudflare Worker, and a scripted knowledge base answers whenever the Worker is
   off, unreachable or rate-limited. Self-contained: injects its own styles + markup.

   Safety rules (always on, before any AI call):
   - crisis language gets 988 / 911 immediately and never goes to the AI;
   - no clinical advice, diagnosis or health details collected;
   - booking and contact hand off to the real booking flow and the contact form. */
(function () {
  "use strict";
  if (/[?&]shot=1/.test(location.search)) return; // clean screenshots for the before/after slider

  // ---- Worker connection --------------------------------------------------
  // AI_LIVE stays false until the Worker has an "ecw" persona (see the
  // persona prompt Matt has). Until then every answer comes from the KB below.
  var AI_LIVE = false;
  var WORKER_URL = "https://werth-chatbot.werthdesign.workers.dev";
  var SITE = "ecw";

  var BOOK = "<a href='#book' data-book='a session'>Book online</a>";
  var CONTACT = "<a href='contact.html'>contact form</a>";
  var PHONE = "<a href='tel:+13027971233'>302-797-1233</a>";

  var GREETING = "Hi, I'm the <strong>Embodied</strong> assistant. I can explain our services, help you choose where to start, or point you to booking. Please don't share health details here.";
  var DEFAULT_CHIPS = ["Help me choose", "How do I book?", "What is craniosacral?", "Do you offer virtual?"];
  var FALLBACK = "I may not have that one. I can help with <strong>services</strong>, <strong>choosing where to start</strong>, <strong>booking</strong>, or <strong>contacting the office</strong>. For anything specific, the office is happy to help at " + PHONE + " or via the " + CONTACT + ".";

  var CRISIS = ["suicide", "suicidal", "kill myself", "end my life", "want to die", "self harm", "self-harm", "hurt myself", "harm myself", "cut myself", "overdose", "not safe", "unsafe at home", "emergency", "in crisis", "crisis"];
  var CRISIS_REPLY = "I'm really glad you reached out. I'm not able to help in a crisis, but people are available right now: <strong>call or text <a href='tel:988'>988</a></strong> (Suicide &amp; Crisis Lifeline), or <strong>call 911</strong> if you're in immediate danger. For pregnancy or postpartum support, call or text <strong>1-833-TLC-MAMA</strong> (1-833-852-6262).";

  var KB = [
    { k: ["how do i book", "how can i book", "book a", "book an", "make an appointment", "book", "booking", "schedule", "appointment", "sign up", "get started", "availability", "available", "openings", "start"],
      a: "<strong>Therapy</strong> is by request: <a href='contact.html?service=Therapy'>request an appointment</a> with your preferred times and clinician, and we'll be in touch. <strong>Massage, craniosacral therapy and Reiki</strong> you can " + BOOK.toLowerCase() + " and choose a time yourself.",
      c: ["Help me choose", "What is craniosacral?", "Contact the office"] },
    { k: ["help me choose", "not sure", "where to start", "which service", "what should i", "recommend", "right for me", "choose"],
      a: "Happy to help. Which feels closer to what you're looking for?",
      c: ["Talk therapy", "Trauma therapy", "Body-based care", "A calm, restful session"] },
    { k: ["talk therapy", "therapy", "counseling", "counselor", "therapist", "anxiety", "depression", "ocd", "grief", "stress", "relationship"],
      a: "Our licensed clinicians offer <strong>individual therapy</strong> for adolescents and adults navigating anxiety, OCD, depression, stress, grief and loss, relationship concerns and more. Sessions are in person in North Wilmington or virtual anywhere in Delaware. You can <a href='team.html'>meet the therapists</a> or <a href='contact.html?service=Therapy'>request an appointment</a>. <a href='individual-therapy.html'>More about therapy</a>.",
      c: ["Meet the team", "Trauma therapy", "How do I book?"] },
    { k: ["trauma", "!emdr", "!hypnosis", "ptsd", "specialized"],
      a: "Our <strong>specialized, evidence-based trauma therapy</strong> draws on approaches such as EMDR, Ego State Therapy, Clinical Hypnosis, IFS and somatic therapy, always at a pace that feels safe. A therapist will talk with you about what fits before starting. <a href='trauma-therapy.html'>Learn more</a>.",
      c: ["Meet the team", "How do I book?"] },
    { k: ["body-based care", "!massage", "bodywork", "muscle", "tension", "pain", "chronic pain", "fibromyalgia", "migraine", "headache"],
      a: "<strong>Massage therapy</strong> here is gentle and trauma-informed, with pressure and pace you choose. It often supports chronic pain, fibromyalgia, migraines, TBI and stress. If deeper touch feels like too much, <strong>craniosacral therapy</strong> uses very light, still touch and you stay fully clothed. <a href='massage.html#choose'>Compare the two</a>.",
      c: ["What is craniosacral?", "How do I book?", "What do I wear?"] },
    { k: ["!craniosacral", "!cranio", "!cst", "light touch", "gentle touch"],
      a: "<strong>Craniosacral therapy</strong> uses very light, still touch, mostly at the head, spine and sacrum, to help the nervous system settle. You stay fully clothed. Many people find it deeply calming, especially if regular massage feels like too much. <a href='craniosacral.html'>Learn more</a>.",
      c: ["Massage vs craniosacral", "How do I book?"] },
    { k: ["massage vs craniosacral", "difference", "compare", "vs", "versus"],
      a: "<strong>Massage</strong> is hands-on muscle work at a pressure you choose, and you're draped with a sheet. <strong>Craniosacral</strong> is light, still touch while you're fully clothed, and it focuses on calming the nervous system. Both are consent-led, and you can pause anytime.",
      c: ["How do I book?", "What do I wear?"] },
    { k: ["a calm restful session", "calm", "restful", "relax", "relaxation", "!reiki", "energy", "chakra", "touch free", "touch-free"],
      a: "<strong>Reiki</strong> is a gentle, touch-free practice: the practitioner's hands stay just above the body. Sessions are 45–60 minutes and $100. <a href='reiki.html'>Learn more</a>. Craniosacral therapy is another calming option if you'd like light touch.",
      c: ["How do I book?", "What is craniosacral?"] },
    { k: ["wear", "clothes", "clothing", "undress", "dressed"],
      a: "For <strong>massage</strong>, undress only to your comfort level; you're covered by a sheet throughout. For <strong>craniosacral</strong> and <strong>Reiki</strong>, wear comfortable clothes; you stay fully clothed.",
      c: ["How do I book?"] },
    { k: ["!virtual", "online", "!telehealth", "!zoom", "video", "remote", "over zoom", "online therapy", "virtual therapy", "therapy online", "from home"],
      a: "Yes. <strong>Therapy</strong> is available virtually anywhere in Delaware as well as in person. Massage, craniosacral therapy and Reiki are in person in North Wilmington.",
      c: ["How do I book?", "Where are you?"] },
    { k: ["!hours", "office hours", "what time", "when are you open", "are you open", "opening", "open on", "saturday", "weekend", "evening", "evenings", "friday"],
      a: "Our hours are <strong>Monday–Thursday 9am–8pm</strong> and <strong>Friday 9am–4pm</strong>. <strong>Saturdays are by appointment only.</strong> <a href='contact.html'>Get in touch</a> to find a time that works.",
      c: ["How do I book?", "Contact the office"] },
    { k: ["where", "location", "located", "address", "directions", "parking", "office", "wilmington"],
      a: "We're at <strong>900 Philadelphia Pike, Wilmington, DE 19809</strong>. <a href='https://www.google.com/maps/dir/?api=1&destination=900+Philadelphia+Pike,+Wilmington,+DE+19809' target='_blank' rel='noopener'>Get directions</a>. Counseling clients park in the smaller lot and use the front door facing Philadelphia Pike; bodywork and Reiki clients park in the larger lot and use the side entrance. <a href='first-visit.html'>New client details</a>.",
      c: ["How do I book?", "Contact the office"] },
    { k: ["!insurance", "in network", "out of network", "cost", "price", "pricing", "rate", "rates", "fee", "fees", "how much", "pay", "payment", "sliding"],
      a: "<strong>Therapy:</strong> initial evaluation $160, 60 min $140, 45 min $100. We accept BCBS, Highmark Health Options, AmeriHealth Caritas DE, Delaware First Health, Aetna and UnitedHealthcare. <strong>Massage:</strong> $60 for 30 min, $100 for 60 min, $140 for 90 min (usually self-pay; Aetna and UnitedHealthcare sometimes cover it with a doctor's referral). <strong>Craniosacral:</strong> $110 for 60 min (not covered by insurance). <strong>Reiki:</strong> $100. We take checks, FSA/HSA and major cards. <a href='faq.html'>All rates &amp; FAQs</a>.",
      c: ["Contact the office", "How do I book?"] },
    { k: ["teen", "teenager", "adolescent", "child", "kid", "my son", "my daughter", "age"],
      a: "Our therapists work with <strong>adolescents and adults</strong>. A parent or guardian can reach out through the " + CONTACT + " and choose \"My teen\" so the office can match you with the right therapist.",
      c: ["Contact the office", "Meet the team"] },
    { k: ["meet the team", "team", "who", "provider", "practitioners", "staff", "casey", "megan", "colby", "lizzie", "caitlin", "cybele", "jenn"],
      a: "Our team brings together counselors, a massage and craniosacral therapist, and a Reiki practitioner. You can <a href='team.html'>browse the team</a> and filter by service; each card has a request or Book button.",
      c: ["Help me choose", "How do I book?"] },
    { k: ["first session", "what to expect", "first time", "nervous", "first visit"],
      a: "It's natural to feel unsure. Every session at ECW is guided by your comfort and consent: you set the pace, and you can pause or change anything at any time. Your provider will start by asking what you're hoping for. <a href='first-visit.html'>What to expect as a new client</a>.",
      c: ["Help me choose", "How do I book?"] },
    { k: ["contact the office", "contact", "call", "phone", "email", "talk to someone", "human", "person", "callback", "call back"],
      a: "You can reach the office at " + PHONE + ", info@embodiedcw.com, or through the " + CONTACT + ", which asks a few quick questions so they can match you well.",
      c: ["How do I book?", "Help me choose"] },
    { k: ["are you real", "are you ai", "bot", "robot", "chatgpt", "human or", "is this ai", "real person"],
      a: "I'm an AI assistant <em>concept</em> built by Werth Design for Embodied Counseling &amp; Wellness. I can share general information about services and booking, but I'm not a clinician and I can't give medical or mental-health advice.",
      c: ["Help me choose", "Contact the office"] },
    { k: ["diagnose", "diagnosis", "medication", "meds", "prescribe", "symptoms", "do i have"],
      a: "I can't give clinical advice or help with diagnosis or medication, but a therapist can talk that through with you privately. Would you like to <a href='contact.html?service=Therapy'>request an appointment</a> or contact the office?",
      c: ["How do I book?", "Contact the office"] },
    { k: ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"],
      a: "Hi there. What can I help you find today?", c: DEFAULT_CHIPS },
    { k: ["thanks", "thank you", "thx", "appreciate"],
      a: "You're welcome. Take good care, and reach out anytime.", c: ["How do I book?", "Contact the office"] }
  ];

  /* ---------- styles + markup ---------- */
  var css = "" +
    "#ecw-chat{position:fixed;right:20px;bottom:20px;z-index:60;font-family:'PT Serif',Georgia,serif}" +
    "#ecw-launch{display:flex;align-items:center;gap:10px;background:#2F241B;color:#FBF7EF;border:0;border-radius:999px;padding:14px 20px 14px 16px;font:inherit;font-size:15px;cursor:pointer;box-shadow:0 10px 30px rgba(35,27,24,.28)}" +
    "#ecw-launch .mark{width:30px;height:30px;border-radius:50%;background:#fff;padding:3px;flex:none;object-fit:contain}" +
    "#ecw-chat.open #ecw-launch{display:none}" +
    "#ecw-launch{animation:ecwNudge 1.2s ease 4s 1 both;transition:transform .2s ease,box-shadow .2s ease}#ecw-launch:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(35,27,24,.34)}" +
    "@keyframes ecwNudge{0%,100%{transform:none}30%{transform:translateY(-6px)}55%{transform:translateY(0)}75%{transform:translateY(-3px)}}" +
    ".ecw-panel{transform-origin:bottom right}#ecw-chat.open .ecw-panel{animation:ecwOpen .28s cubic-bezier(.2,.7,.2,1) both}@keyframes ecwOpen{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}" +
    ".ecw-msg{animation:ecwIn .3s ease both}" +
    "@media (prefers-reduced-motion:reduce){#ecw-launch,#ecw-chat.open .ecw-panel,.ecw-msg,.ecw-chip{animation:none}}" +
    ".ecw-panel{display:none;width:380px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 40px);background:#FBF7EF;border:1px solid #E4D9C8;border-radius:22px;box-shadow:0 24px 60px rgba(35,27,24,.3);overflow:hidden;flex-direction:column}" +
    "#ecw-chat.open .ecw-panel{display:flex}" +
    ".ecw-head{display:flex;align-items:center;gap:14px;padding:12px 12px 12px 16px;background:#fff;color:#231B18;border-bottom:1px solid #EFE6D8;box-shadow:inset 0 3px 0 #2F241B}" +
    ".ecw-logo{height:38px;width:auto;flex:none}" +
    ".ecw-id{border-left:1px solid #E4D9C8;padding-left:14px;min-width:0}" +
    ".ecw-head b{font-family:Marcellus,Georgia,serif;font-weight:400;font-size:16px;display:flex;align-items:center;gap:6px;white-space:nowrap}" +
    ".ecw-head small{color:#6B5F57;font-size:12px;display:block;white-space:nowrap}" +
    ".ecw-badge{font-size:10px;letter-spacing:.08em;text-transform:uppercase;background:#7E8F78;color:#fff;border-radius:999px;padding:2px 8px;font-family:'PT Serif',serif}" +
    ".ecw-close{margin-left:auto;background:none;border:0;color:#231B18;font-size:24px;cursor:pointer;line-height:1;padding:6px 10px;border-radius:10px;transition:background .2s ease}.ecw-close:hover{background:#F7EEE0}" +
    ".ecw-log{flex:1;overflow-y:auto;padding:16px 16px 20px;display:flex;flex-direction:column;gap:10px;position:relative;scroll-behavior:smooth;min-height:0}" +
    ".ecw-msg{max-width:86%;padding:10px 14px;border-radius:16px;font-size:14.5px;line-height:1.5}" +
    ".ecw-bot{background:#fff;border:1px solid #E4D9C8;border-bottom-left-radius:6px;align-self:flex-start}" +
    ".ecw-user{background:#2F241B;color:#FBF7EF;border-bottom-right-radius:6px;align-self:flex-end}" +
    ".ecw-msg a{color:inherit;text-decoration:underline}" +
    ".ecw-crisis{background:#FBEDE8;border-color:#E2B4A6}" +
    ".ecw-typing span{display:inline-block;width:6px;height:6px;margin:0 2px;border-radius:50%;background:#8A8078;animation:ecwb 1s infinite}" +
    ".ecw-typing span:nth-child(2){animation-delay:.15s}.ecw-typing span:nth-child(3){animation-delay:.3s}" +
    "@keyframes ecwb{0%,80%,100%{opacity:.3}40%{opacity:1}}" +
    ".ecw-quick{display:flex;flex-wrap:nowrap;gap:6px;padding:10px 40px 10px 16px;overflow-x:auto;border-top:1px solid #EFE6D8;background:#FBF7EF;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 80%,transparent);mask-image:linear-gradient(90deg,#000 80%,transparent)}" +
    ".ecw-quick:empty{display:none}.ecw-quick::-webkit-scrollbar{display:none}" +
    ".ecw-chip{flex:none;white-space:nowrap;font:inherit;font-size:13px;background:#F7EEE0;border:1px solid #E4D9C8;border-radius:999px;padding:7px 13px;cursor:pointer;color:#231B18;animation:ecwIn .3s ease both}" +
    "@keyframes ecwIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}" +
    ".ecw-chip:hover{background:#EFE3D0}" +
    ".ecw-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #E4D9C8;background:#fff}" +
    ".ecw-form input{flex:1;font:inherit;font-size:16px;border:1px solid #D8CBB7;border-radius:12px;padding:10px 12px;background:#FBF7EF;color:#231B18;min-width:0}" +
    ".ecw-form button{font:inherit;font-size:14px;background:#2F241B;color:#FBF7EF;border:0;border-radius:12px;padding:0 16px;cursor:pointer}" +
    ".ecw-foot{font-size:11.5px;color:#6B5F57;padding:8px 14px 12px;background:#fff;line-height:1.4}" +
    ".ecw-foot a{color:inherit}" +
    "@media (max-width:600px){#ecw-chat{right:12px;bottom:12px}#ecw-chat.open{left:0;right:0;bottom:0;top:0}.ecw-panel{width:100%;max-width:none;height:100%;max-height:none;border-radius:0}#ecw-launch .lbl{display:none}#ecw-launch{padding:12px}}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.createElement("div");
  root.id = "ecw-chat";
  root.innerHTML =
    "<button id='ecw-launch' type='button' aria-expanded='false' aria-controls='ecw-panel'><img class='mark' src='assets/mark.png' alt='' aria-hidden='true' /><span class='lbl'>Questions? Ask us</span></button>" +
    "<div class='ecw-panel' id='ecw-panel' role='dialog' aria-label='Embodied Counseling and Wellness assistant'>" +
      "<div class='ecw-head'><img class='ecw-logo' src='assets/logo.png' alt='Embodied Counseling and Wellness' /><div class='ecw-id'><b>Assistant <span class='ecw-badge'>AI demo</span></b><small>Services, booking &amp; questions</small></div><button class='ecw-close' type='button' aria-label='Close chat'>×</button></div>" +
      "<div class='ecw-log' id='ecw-log' aria-live='polite'></div>" +
      "<div class='ecw-quick' id='ecw-quick'></div>" +
      "<form class='ecw-form' id='ecw-form'><input id='ecw-input' type='text' placeholder='Ask a question…' aria-label='Type your question' autocomplete='off' maxlength='400' /><button type='submit'>Send</button></form>" +
      "<div class='ecw-foot'>Not for emergencies or clinical advice. Please don't share health details. In crisis, call or text <a href='tel:988'>988</a>.</div>" +
    "</div>";
  document.body.appendChild(root);

  var log = root.querySelector("#ecw-log"), quick = root.querySelector("#ecw-quick");
  var form = root.querySelector("#ecw-form"), input = root.querySelector("#ecw-input");
  var launch = root.querySelector("#ecw-launch");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var started = false, convo = [];

  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function add(who, html, cls) {
    var d = document.createElement("div");
    d.className = "ecw-msg ecw-" + who + (cls ? " " + cls : "");
    d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function typing() { return add("bot", "<span></span><span></span><span></span>", "ecw-typing"); }
  function chips(list) {
    quick.innerHTML = "";
    (list || []).forEach(function (label) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "ecw-chip"; b.textContent = label;
      b.addEventListener("click", function () { handle(label); });
      quick.appendChild(b);
    });
    quick.scrollLeft = 0;
  }
  // Keep the newest reply readable: show all of it, or its start if it is taller than the window.
  function reveal(el) {
    requestAnimationFrame(function () {
      var maxScroll = log.scrollHeight - log.clientHeight;
      log.scrollTop = Math.max(0, Math.min(el.offsetTop - 12, maxScroll));
    });
  }
  // A mouse wheel scrolls the suggestion row sideways.
  quick.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { quick.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  function say(html, c, cls) {
    var t = typing();
    setTimeout(function () { t.remove(); var m = add("bot", html, cls); chips(c); reveal(m); }, reduce ? 100 : 450 + Math.min(html.length * 4, 700));
  }

  function norm(s) { return " " + String(s).toLowerCase().replace(/[^a-z0-9'\s-]+/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function hit(t, k) { return k.indexOf(" ") > -1 || k.indexOf("-") > -1 ? t.indexOf(k) > -1 : t.indexOf(" " + k + " ") > -1; }
  function match(text) {
    var t = norm(text), best = null, score = 0;
    // Asking about massage AND craniosacral together = the comparison answer.
    if (hit(t, "massage") && (hit(t, "craniosacral") || hit(t, "cranio") || hit(t, "cst"))) return KB.filter(function (it) { return it.k[0] === "massage vs craniosacral"; })[0];
    KB.forEach(function (it) {
      var s = 0;
      it.k.forEach(function (k) {
        if (k.charAt(0) === "!") { if (hit(t, k.slice(1))) s += 4; return; } // named service/topic
        if (hit(t, k)) s += k.indexOf(" ") > -1 ? 3 : (k.length >= 5 ? 2 : 1);
      });
      if (s > score) { score = s; best = it; }
    });
    return best;
  }

  function answerFromKB(text) {
    var it = match(text);
    if (it) say(it.a, it.c || DEFAULT_CHIPS); else say(FALLBACK, DEFAULT_CHIPS);
  }

  // Same request shape as Raven, plus a site key so the Worker picks the ECW persona.
  function askAI(text) {
    convo.push({ role: "user", content: text });
    if (convo.length > 20) convo = convo.slice(-20);
    var t = typing(), done = false;
    var timer = setTimeout(function () { if (!done) { done = true; t.remove(); convo.pop(); answerFromKB(text); } }, 15000);
    fetch(WORKER_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ site: SITE, messages: convo }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (done) return; done = true; clearTimeout(timer); t.remove();
        var reply = res.ok && res.d && res.d.reply ? String(res.d.reply) : "";
        if (!reply) { convo.pop(); answerFromKB(text); return; }
        convo.push({ role: "assistant", content: reply });
        var m = add("bot", esc(reply).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>"));
        chips(DEFAULT_CHIPS); reveal(m);
      })
      .catch(function () { if (!done) { done = true; clearTimeout(timer); t.remove(); convo.pop(); answerFromKB(text); } });
  }

  function handle(text) {
    text = String(text || "").trim();
    if (!text) return;
    add("user", esc(text));
    quick.innerHTML = "";
    var t = norm(text);
    // Safety first: crisis language never goes to the AI.
    if (CRISIS.some(function (k) { return hit(t, k); })) { say(CRISIS_REPLY, ["Contact the office"], "ecw-crisis"); return; }
    // Concrete routing questions answer instantly from the KB; open questions go to the AI when live.
    var it = match(text);
    if (!AI_LIVE || (it && /^(how do i book|help me choose|talk therapy|body-based care|a calm, restful session|trauma therapy|contact the office|meet the team)$/i.test(text))) {
      if (it) say(it.a, it.c || DEFAULT_CHIPS); else say(FALLBACK, DEFAULT_CHIPS);
      return;
    }
    askAI(text);
  }

  function open() {
    root.classList.add("open"); launch.setAttribute("aria-expanded", "true");
    if (!started) { started = true; say(GREETING, DEFAULT_CHIPS); }
    if (window.matchMedia("(min-width:601px)").matches) setTimeout(function () { input.focus(); }, 50);
  }
  function close() { root.classList.remove("open"); launch.setAttribute("aria-expanded", "false"); launch.focus(); }

  launch.addEventListener("click", open);
  root.querySelector(".ecw-close").addEventListener("click", close);
  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; handle(v); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("open")) close(); });
  document.querySelectorAll("[data-open-chat]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); open(); }); });
  window.ECWChat = { open: open, close: close };
})();
