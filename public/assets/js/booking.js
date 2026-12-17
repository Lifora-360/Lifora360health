/* First-call booking on the Contact page.
   Step 1: a short form. Step 2: pick a doctor (or whoever is free first), a day and a time, shown in the visitor's own time zone.
   Free times come from Studio's database (booking_slots); the booking itself goes to the Edge Function "book-call",
   which checks for spam, locks the slot and sends the confirmation emails. */
(function () {
  "use strict";
  var root = document.querySelector("[data-book]");
  if (!root) return;

  var SB = root.getAttribute("data-sb"), KEY = root.getAttribute("data-key"), TS_KEY = root.getAttribute("data-turnstile");
  var HELP = ["Blood sugar or diabetes", "Weight", "Thyroid", "Gut and digestion", "PMOS and hormones", "Blood pressure or cholesterol", "Sleep, stress or mood", "Staying well and strong", "Something else"];
  var MODE = { whatsapp: "Your doctor will call you on WhatsApp at this time.", phone: "Your doctor will phone you at this time.", meet: "Your doctor will send you a video call link before the call." };
  var TZ_COUNTRY = { "Asia/Kolkata": "India", "Asia/Calcutta": "India", "Asia/Dubai": "United Arab Emirates", "Asia/Singapore": "Singapore", "Asia/Riyadh": "Saudi Arabia", "Asia/Qatar": "Qatar", "Asia/Kuwait": "Kuwait", "Asia/Muscat": "Oman", "Asia/Bahrain": "Bahrain", "Asia/Colombo": "Sri Lanka", "Asia/Kuala_Lumpur": "Malaysia", "Europe/London": "United Kingdom", "Europe/Dublin": "Ireland", "Australia/Sydney": "Australia", "Australia/Melbourne": "Australia", "Australia/Perth": "Australia", "Pacific/Auckland": "New Zealand", "America/Toronto": "Canada", "America/Vancouver": "Canada", "America/New_York": "United States", "America/Chicago": "United States", "America/Denver": "United States", "America/Los_Angeles": "United States" };
  var DIAL = { "India": "+91 ", "United Arab Emirates": "+971 ", "Singapore": "+65 ", "Saudi Arabia": "+966 ", "Qatar": "+974 ", "Kuwait": "+965 ", "Oman": "+968 ", "Bahrain": "+973 ", "Sri Lanka": "+94 ", "Malaysia": "+60 ", "United Kingdom": "+44 ", "Ireland": "+353 ", "Australia": "+61 ", "New Zealand": "+64 ", "Canada": "+1 ", "United States": "+1 " };

  var tz = "Asia/Kolkata";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}

  var $ = function (sel, el) { return (el || root).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var form = $(".book-form"), steps = $$(".book-step"), dots = $$("[data-step-dot]");
  var state = { info: null, doctor: "any", slots: [], day: null, slot: null, details: null, token: "", busy: false };

  /* ---------- helpers ---------- */
  function rpc(name, args) {
    return fetch(SB + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args || {})
    }).then(function (r) { if (!r.ok) throw new Error("rpc " + r.status); return r.json(); });
  }
  function fmt(d, opts) { try { return new Intl.DateTimeFormat("en-GB", Object.assign({ timeZone: tz }, opts)).format(d); } catch (e) { return d.toString(); } }
  function dayKey(d) { return fmt(d, { year: "numeric", month: "2-digit", day: "2-digit" }); }
  function hourOf(d) { return parseInt(fmt(d, { hour: "2-digit", hourCycle: "h23" }), 10); }
  function timeText(d) { return fmt(d, { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?([ap])m/i, function (_, x) { return " " + x.toLowerCase() + "m"; }); }
  function longWhen(d) { return fmt(d, { weekday: "long", day: "numeric", month: "long" }) + ", " + timeText(d); }
  function tzName() { try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "long" }).formatToParts(new Date()).filter(function (p) { return p.type === "timeZoneName"; })[0].value; } catch (e) { return tz; } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function err(step, msg) { var p = $('[data-err="' + step + '"]'); p.textContent = msg || ""; }

  function go(n) {
    steps.forEach(function (s) {
      var on = s.getAttribute("data-step") === String(n);
      if (on && s.hidden) { s.hidden = false; s.classList.remove("enter"); void s.offsetWidth; s.classList.add("enter"); }
      else if (!on) s.hidden = true;
    });
    dots.forEach(function (d) {
      var k = +d.getAttribute("data-step-dot");
      d.classList.toggle("done", k < n);
      if (k === n) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current");
    });
    var top = root.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.4) root.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  /* ---------- step 1: the small form ---------- */
  var helpBox = $("[data-help]");
  HELP.forEach(function (h, i) {
    var lab = el("label", "chip");
    var inp = document.createElement("input");
    inp.type = "radio"; inp.name = "help_with"; inp.value = h; inp.required = i === 0;
    lab.appendChild(inp); lab.appendChild(el("span", null, h));
    helpBox.appendChild(lab);
  });
  var guess = TZ_COUNTRY[tz] || "";
  if (guess) { form.country.value = guess; form.whatsapp.placeholder = (DIAL[guess] || "+") + (guess === "India" ? "98765 43210" : "number"); }
  form.whatsapp.addEventListener("focus", function () { if (!form.whatsapp.value && DIAL[form.country.value]) form.whatsapp.value = DIAL[form.country.value]; });

  function check() {
    var f = form, v = function (n) { return (f[n].value || "").trim(); };
    if (!v("first_name") || !v("last_name")) return ["first_name", "Please write your first and last name."];
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v("email"))) return ["email", "That email address doesn't look right."];
    var digits = v("whatsapp").replace(/[^0-9]/g, "");
    if (!/^\s*(\+|00)/.test(v("whatsapp")) || digits.length < 8 || digits.length > 16) return ["whatsapp", "Please give your WhatsApp number with the country code, like +91 98765 43210."];
    if (v("country").length < 2) return ["country", "Please tell us your country."];
    if (!f.querySelector('input[name="help_with"]:checked')) return [null, "Please pick what you'd like help with."];
    return null;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = check();
    $$(".f input", form).forEach(function (i) { i.removeAttribute("aria-invalid"); });
    if (bad) {
      err(1, bad[1]);
      if (bad[0]) { form[bad[0]].setAttribute("aria-invalid", "true"); form[bad[0]].focus(); }
      return;
    }
    err(1, "");
    var wa = form.whatsapp.value.trim().replace(/^00/, "+");
    state.details = {
      first_name: form.first_name.value.trim(), last_name: form.last_name.value.trim(), email: form.email.value.trim(),
      whatsapp: wa, country: form.country.value.trim(), help_with: form.querySelector('input[name="help_with"]:checked').value,
      website: form.website.value
    };
    go(2);
    loadTimes();
    loadTurnstile();
  });

  /* ---------- step 2: doctor, day, time ---------- */
  var docsBox = $("[data-docs]"), daysBox = $("[data-days]"), timesBox = $("[data-times]"), confirmBtn = $("[data-confirm]");
  $("[data-tz]").textContent = "Times are in your time zone: " + tzName() + ".";

  function renderDocs() {
    docsBox.textContent = "";
    var list = [{ id: "any", name: "Whoever is free first" }].concat((state.info && state.info.doctors) || []);
    list.forEach(function (d) {
      var b = el("button", "doc", d.name);
      b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(d.id === state.doctor));
      b.addEventListener("click", function () { if (state.doctor === d.id) return; state.doctor = d.id; renderDocs(); loadTimes(); });
      docsBox.appendChild(b);
    });
  }

  function skeleton() {
    daysBox.textContent = ""; timesBox.textContent = "";
    for (var i = 0; i < 6; i++) daysBox.appendChild(el("span", "day sk"));
    var g = el("div", "t-grid"); for (var j = 0; j < 8; j++) g.appendChild(el("span", "t sk")); timesBox.appendChild(g);
  }

  var loadSeq = 0;
  function loadTimes() {
    var seq = ++loadSeq;
    state.slot = null; updateConfirm(); err(2, "");
    skeleton();
    var infoP = state.info ? Promise.resolve(state.info) : rpc("booking_info");
    Promise.all([infoP, rpc("booking_slots", { p_doctor: state.doctor })]).then(function (r) {
      if (seq !== loadSeq) return;
      if (!state.info) { state.info = r[0]; renderDocs(); }
      state.slots = (r[1] || []).map(function (s) { return { at: new Date(s.starts_at), iso: s.starts_at }; });
      var keys = {}; state.slots.forEach(function (s) { keys[dayKey(s.at)] = 1; });
      if (!state.day || !keys[state.day]) state.day = state.slots.length ? dayKey(state.slots[0].at) : null;
      renderDays(); renderTimes();
    }).catch(function () {
      if (seq !== loadSeq) return;
      daysBox.textContent = ""; timesBox.textContent = "";
      err(2, "We couldn't load the free times. Please check your connection and try again, or message us on WhatsApp.");
    });
  }

  function renderDays() {
    daysBox.textContent = "";
    var seen = {};
    state.slots.forEach(function (s) {
      var k = dayKey(s.at);
      if (seen[k]) { seen[k].n++; return; }
      var b = el("button", "day");
      b.type = "button"; b.setAttribute("role", "option"); b.setAttribute("aria-selected", String(k === state.day));
      b.appendChild(el("span", "d-w", fmt(s.at, { weekday: "short" })));
      b.appendChild(el("span", "d-n", fmt(s.at, { day: "numeric" })));
      b.appendChild(el("span", "d-m", fmt(s.at, { month: "short" })));
      b.addEventListener("click", function () { state.day = k; state.slot = null; updateConfirm(); renderDays(); renderTimes(); });
      seen[k] = { n: 1 };
      daysBox.appendChild(b);
    });
    var sel = daysBox.querySelector('[aria-selected="true"]');
    if (sel && sel.scrollIntoView && daysBox.scrollWidth > daysBox.clientWidth) daysBox.scrollTo({ left: sel.offsetLeft - daysBox.clientWidth / 2 + sel.clientWidth / 2, behavior: "smooth" });
  }

  function renderTimes() {
    timesBox.textContent = "";
    if (!state.slots.length) {
      timesBox.appendChild(el("p", "t-empty", state.doctor === "any" ? "No free times in the next two weeks. Please message us on WhatsApp and we'll find one." : "No free times with this doctor soon. Try \u201cWhoever is free first\u201d, or message us on WhatsApp."));
      return;
    }
    var groups = [["Morning", 0, 12], ["Afternoon", 12, 17], ["Evening", 17, 24]];
    var today = state.slots.filter(function (s) { return dayKey(s.at) === state.day; });
    groups.forEach(function (g) {
      var list = today.filter(function (s) { var h = hourOf(s.at); return h >= g[1] && h < g[2]; });
      if (!list.length) return;
      var wrap = el("div", "t-group");
      wrap.appendChild(el("p", "t-label", g[0]));
      var grid = el("div", "t-grid");
      list.forEach(function (s, i) {
        var b = el("button", "t", timeText(s.at));
        b.type = "button"; b.style.setProperty("--i", i);
        b.setAttribute("aria-pressed", String(state.slot && state.slot.iso === s.iso));
        b.addEventListener("click", function () {
          state.slot = s;
          $$(".t", timesBox).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          updateConfirm();
        });
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
      timesBox.appendChild(wrap);
    });
  }

  function updateConfirm() {
    confirmBtn.disabled = !state.slot || state.busy;
    confirmBtn.textContent = state.busy ? "Booking\u2026" : state.slot ? "Book " + fmt(state.slot.at, { weekday: "short", day: "numeric", month: "short" }) + ", " + timeText(state.slot.at) : "Pick a time";
  }

  $("[data-back]").addEventListener("click", function () { go(1); });

  /* Cloudflare Turnstile spam check, only when a site key is set. */
  var tsLoaded = false;
  function loadTurnstile() {
    if (!TS_KEY || tsLoaded) return;
    tsLoaded = true;
    window.liforaTs = function () {
      window.turnstile.render($("[data-ts]"), { sitekey: TS_KEY, size: "flexible", theme: "light", appearance: "interaction-only", callback: function (t) { state.token = t; }, "expired-callback": function () { state.token = ""; } });
    };
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=liforaTs&render=explicit";
    s.async = true; document.head.appendChild(s);
  }

  confirmBtn.addEventListener("click", function () {
    if (!state.slot || state.busy) return;
    if (TS_KEY && !state.token) { err(2, "One moment, we're checking you're a person. Try again in a second."); return; }
    state.busy = true; updateConfirm(); err(2, "");
    var body = Object.assign({}, state.details, { doctor: state.doctor, starts_at: state.slot.iso, tz: tz, token: state.token });
    fetch(SB + "/functions/v1/book-call", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        state.busy = false;
        if (!res.ok || !res.d.ok) {
          err(2, (res.d && res.d.error) || "Something went wrong. Please try again, or message us on WhatsApp.");
          if (window.turnstile && TS_KEY) { window.turnstile.reset(); state.token = ""; }
          if (res.d && /took that time/.test(res.d.error || "")) loadTimes(); else updateConfirm();
          return;
        }
        var d = res.d, at = new Date(d.starts_at || state.slot.iso);
        $("[data-done-title]").textContent = d.doctor ? "You're booked with " + d.doctor + "." : "You're booked.";
        $("[data-done-when]").textContent = longWhen(at);
        $("[data-done-how]").textContent = (MODE[d.call_mode] || MODE.whatsapp) + (d.emailed ? " We've emailed the details to " + state.details.email + "." : " We'll confirm on WhatsApp.");
        go(3);
        $(".book-done").focus({ preventScroll: true });
      })
      .catch(function () {
        state.busy = false; updateConfirm();
        err(2, "We couldn't reach our booking system. Please check your connection, or message us on WhatsApp.");
      });
  });
})();
