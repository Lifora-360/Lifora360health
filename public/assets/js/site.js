/* Lifora site behaviour: nav, reveals, scroll-drawn journey, contact form. No libraries. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = window.LIFORA || {};

  /* header shadow + mobile menu */
  var header = document.querySelector(".site-header");
  var onScroll = function () { if (header) header.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var toggle = document.querySelector(".nav-toggle"), links = document.getElementById("nav-links");
  if (toggle && links) toggle.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* reveal on scroll (anything already on screen shows at once) */
  var reveals = [].slice.call(document.querySelectorAll(".reveal"));
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else reveals.forEach(function (el) { el.classList.add("in"); });

  /* copy buttons */
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-copy"), label = b.textContent;
      var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = label; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () {});
    });
  });

  /* ---------- journey: draws itself left to right as you scroll ----------
     Works with any SVG dropped in at assets/img/journey.svg (lines draw, shapes fade in),
     or a PNG/JPG (revealed with a wipe). Set data-src on .journey-art to swap files. */
  var journey = document.querySelector(".journey");
  if (journey) initJourney(journey);

  function initJourney(root) {
    var art = root.querySelector(".journey-art"), stage = root.querySelector(".journey-stage");
    var src = art.getAttribute("data-src");
    var bar = root.querySelector(".journey-progress i");
    var caps = [].slice.call(root.querySelectorAll("[data-at]"));
    var capBox = root.querySelector(".journey-caption");
    var items = [], W = 1, mode = "img", lastP = -1;

    if (reduce) root.classList.add("static");

    if (/\.svg($|\?)/i.test(src) && window.fetch) {
      fetch(src).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (txt) {
        art.innerHTML = txt;
        var svg = art.querySelector("svg"); if (!svg) throw 0;
        mode = "svg"; prepSvg(svg); tick();
      }).catch(function () { useImg(); });
    } else useImg();

    function useImg() {
      art.innerHTML = '<img src="' + src + '" alt="' + (art.getAttribute("data-alt") || "") + '">';
      mode = "img"; tick();
    }

    function prepSvg(svg) {
      var vb = svg.viewBox && svg.viewBox.baseVal; W = vb && vb.width ? vb.width : 1;
      var x0 = vb ? vb.x : 0;
      svg.querySelectorAll("path, line, polyline, circle, ellipse, rect, polygon, text, use, image").forEach(function (el) {
        var bb; try { bb = el.getBBox(); } catch (e) { return; }
        var stroke = el.getAttribute("stroke") || getComputedStyle(el).stroke;
        var fill = el.getAttribute("fill") || getComputedStyle(el).fill;
        var drawable = stroke && stroke !== "none" && (fill === "none" || !fill) && typeof el.getTotalLength === "function";
        var it = { el: el, a: (bb.x - x0) / W, b: (bb.x + bb.width - x0) / W, draw: drawable };
        if (drawable) {
          var L = 0; try { L = el.getTotalLength(); } catch (e) {}
          if (!L) it.draw = false; else { it.len = L; el.style.strokeDasharray = L + " " + L; }
        }
        if (!it.draw) el.style.transition = "opacity .45s ease";
        items.push(it);
      });
    }

    function progress() {
      if (root.classList.contains("static")) return 1;
      var r = root.getBoundingClientRect(), vh = window.innerHeight;
      var total = r.height - vh * 0.85;
      return Math.max(0, Math.min(1, (-r.top + vh * 0.1) / Math.max(1, total)));
    }

    function render(p) {
      // drawing finishes a little before the end so the whole picture rests on screen
      var d = Math.min(1, p / 0.86);
      if (mode === "svg") {
        for (var i = 0; i < items.length; i++) {
          var it = items[i], span = Math.max(0.02, it.b - it.a), f = Math.max(0, Math.min(1, (d * 1.04 - it.a) / span));
          if (it.draw) it.el.style.strokeDashoffset = (it.len * (1 - f)).toFixed(1);
          else it.el.style.opacity = d >= it.a + Math.min(span, 0.04) * 0.5 ? 1 : 0;
        }
      } else {
        var img = art.querySelector("img");
        if (img) img.style.clipPath = "inset(0 " + ((1 - d) * 100).toFixed(2) + "% 0 0)";
      }
      // pan on narrow screens, keeping the drawing tip in view
      var over = art.scrollWidth - stage.clientWidth;
      if (over > 0 && !root.classList.contains("static")) art.style.transform = "translateX(" + (-over * Math.min(1, d)).toFixed(1) + "px)";
      else art.style.transform = "";
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      var cur = caps[0];
      caps.forEach(function (c) { if (d >= parseFloat(c.getAttribute("data-at"))) cur = c; });
      if (capBox && cur && capBox.getAttribute("data-cur") !== cur.id) {
        capBox.setAttribute("data-cur", cur.id);
        capBox.querySelector(".k").textContent = cur.getAttribute("data-k");
        capBox.querySelector("p").textContent = cur.textContent;
      }
    }

    function tick() {
      var p = progress();
      if (Math.abs(p - lastP) > 0.0005) { lastP = p; render(p); }
    }
    window.addEventListener("scroll", function () { window.requestAnimationFrame(tick); }, { passive: true });
    window.addEventListener("resize", function () { lastP = -1; tick(); });
  }

  /* ---------- contact form ---------- */
  var form = document.getElementById("contact-form");
  if (form) initForm(form);

  function initForm(f) {
    var status = document.getElementById("form-status");
    var say = function (cls, msg) { status.hidden = false; status.className = "form-status " + cls; status.textContent = msg; status.focus && status.focus(); };
    var rules = {
      first_name: function (v) { return v.trim() ? "" : "Please enter your first name."; },
      last_name: function (v) { return v.trim() ? "" : "Please enter your last name."; },
      phone: function (v) { return /^[+()\d\s-]{7,20}$/.test(v.trim()) ? "" : "Please enter a phone number with country code, for example +91 98765 43210."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter an email address like name@example.com."; },
      purpose: function (v) { return v ? "" : "Please choose what you'd like to talk about."; }
    };
    function check(name) {
      var el = f.elements[name], msg = rules[name](el.value), err = document.getElementById(name + "-err");
      el.setAttribute("aria-invalid", msg ? "true" : "false"); if (err) err.textContent = msg; return !msg;
    }
    Object.keys(rules).forEach(function (n) { f.elements[n].addEventListener("blur", function () { check(n); }); });

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) { var bad = f.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
      if (f.elements.botcheck && f.elements.botcheck.checked) return;
      var data = {};
      ["first_name", "last_name", "phone", "email", "purpose", "message"].forEach(function (n) { data[n] = (f.elements[n].value || "").trim(); });
      var btn = f.querySelector("button[type=submit]"), label = btn.textContent;

      if (!CFG.web3formsKey) {
        // Form service not connected yet: hand the details to the visitor's email app instead.
        var body = "Name: " + data.first_name + " " + data.last_name + "\nPhone: " + data.phone + "\nEmail: " + data.email + "\nPurpose: " + data.purpose + (data.message ? "\n\n" + data.message : "");
        window.location.href = "mailto:" + CFG.email + "?subject=" + encodeURIComponent("Website enquiry: " + data.purpose) + "&body=" + encodeURIComponent(body);
        say("ok", "Your email app should open with your details filled in. Press send there, or message us on WhatsApp at " + CFG.whatsappDisplay + ".");
        return;
      }
      btn.disabled = true; btn.textContent = "Sending…";
      var payload = Object.assign({
        access_key: CFG.web3formsKey,
        subject: "Website enquiry: " + data.purpose + " (" + data.first_name + " " + data.last_name + ")",
        from_name: "Lifora website",
        replyto: data.email
      }, data);
      fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success, j: j }; }); })
        .then(function (res) {
          if (res.ok) { f.reset(); say("ok", "Thank you, " + data.first_name + ". We have your message and will get back to you soon. For a quicker reply, message us on WhatsApp."); }
          else throw 0;
        })
        .catch(function () { say("bad", "Your message didn't send. Please try again, or write to " + CFG.email + " or WhatsApp " + CFG.whatsappDisplay + "."); })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }
})();
