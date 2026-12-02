/* Lifora: logo menu, opening garden, drifting problems, scroll-drawn journey. No libraries. */
var SCRIPT_BASE = (document.currentScript && document.currentScript.src || "assets/js/site.js").replace(/[^/]*$/, "");
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame.bind(window);
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- logo dock: hover or tap and four page icons pop out along its edge ---------- */
  var dockWrap = document.querySelector(".dock-wrap"), dock = dockWrap && dockWrap.querySelector(".dock");
  var opening = document.querySelector(".opening"), closeT = null;
  function setOpen(on) { if (!dockWrap) return; dockWrap.classList.toggle("open", on); dock.setAttribute("aria-expanded", on ? "true" : "false"); }
  if (dockWrap) {
    // hover only for a real mouse; touch screens open it with a tap
    dockWrap.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; clearTimeout(closeT); setOpen(true); });
    dockWrap.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; closeT = setTimeout(function () { setOpen(false); }, 260); });
    dock.addEventListener("click", function () { setOpen(true); });
    dockWrap.addEventListener("focusin", function () { setOpen(true); });
    dockWrap.addEventListener("focusout", function (e) { if (!dockWrap.contains(e.relatedTarget)) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    document.addEventListener("click", function (e) { if (!dockWrap.contains(e.target)) setOpen(false); });
  }

  /* ---------- reveal ---------- */
  var reveals = [].slice.call(document.querySelectorAll(".reveal"));
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -10% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else reveals.forEach(function (el) { el.classList.add("in"); });

  /* ---------- scroll-driven pieces ---------- */
  var mark = opening && opening.querySelector(".mark"), cue = opening && opening.querySelector(".scroll-cue");
  var tangle = document.querySelector(".tangle"), words = [], tangleCopy = [];
  if (tangle) initTangle();
  var journeyTick = null;
  var journey = document.querySelector(".journey"); if (journey) journeyTick = initJourney(journey);

  function onScroll() {
    var vh = window.innerHeight, y = window.scrollY;
    if (opening) {
      var p = clamp(y / (vh * 0.55), 0, 1);
      if (!reduce) { mark.style.opacity = (1 - p * 1.25).toFixed(3); mark.style.transform = "translateY(" + (-p * 70).toFixed(1) + "px) scale(" + (1 - p * 0.12).toFixed(3) + ")"; }
      if (cue) cue.style.opacity = (1 - p * 3).toFixed(2);
      if (dockWrap) { dockWrap.classList.toggle("hidden", p < 0.75); if (p < 0.75) setOpen(false); }
    }
    if (tangle) renderTangle();
    if (journeyTick) journeyTick();
    toneAndDrift(vh);
  }

  /* the page background drifts between soft garden tones, never hard blocks */
  var TONES = { paper: "#FBF7F0", sage: "#ECF2EC", cream: "#F5ECDD", dawn: "#F8EEE8", forest: "#0B1912" };
  var toned = [].slice.call(document.querySelectorAll("[data-tone]")), curTone = null;
  var photos = [].slice.call(document.querySelectorAll(".photo.parallax"));
  function toneAndDrift(vh) {
    var t = "paper";
    for (var i = 0; i < toned.length; i++) { var r = toned[i].getBoundingClientRect(); if (r.top < vh * 0.55 && r.bottom > vh * 0.55) { t = toned[i].getAttribute("data-tone"); break; } }
    if (t !== curTone) { curTone = t; document.body.style.backgroundColor = TONES[t] || TONES.paper; document.body.classList.toggle("dark", t === "forest"); }
    if (!reduce) photos.forEach(function (ph) { var r = ph.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; var k = (r.top + r.height / 2 - vh / 2) / vh; ph.style.setProperty("--py", (k * -30).toFixed(1) + "px"); });
  }
  var ticking = false;
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener("resize", function () { if (tangle) layoutTangle(); onScroll(); });

  /* ---------- opening garden: line-drawn stems grow up from the ground ---------- */
  var canvas = document.querySelector(".opening canvas");
  if (canvas) {
    /* the 3D night valley when the device can draw it; the line-drawn garden otherwise */
    var can3d = !reduce && (function () { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } })();
    var fallback = function () {
      if (fallback.done) return; fallback.done = true;
      opening.classList.remove("night", "ready");
      var fresh = document.createElement("canvas"); fresh.setAttribute("aria-hidden", "true");
      canvas.parentNode.replaceChild(fresh, canvas); canvas = fresh;
      var img = opening.querySelector("img[data-night]"); if (img) img.src = img.src.replace("emblem-light", "emblem-dark");
      initGarden(fresh); onScroll();
    };
    if (can3d) {
      opening.classList.add("night");
      window.__liforaValleyFail = fallback;
      var mod = document.createElement("script"); mod.type = "module"; mod.src = SCRIPT_BASE + "valley.js"; mod.onerror = fallback;
      document.head.appendChild(mod);
      setTimeout(function () { if (!opening.classList.contains("ready")) fallback(); }, 15000);
    } else initGarden(canvas);
  }

  function initGarden(cv) {
    var ctx = cv.getContext("2d"), W, H, dpr, plants = [], t0 = performance.now();
    var greens = ["#1F7A5C", "#2E9469", "#4FAE7C", "#0B5550", "#7DC69A"];
    var seed = 11; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plants = []; seed = 11;
      var n = Math.round(clamp(W / 26, 18, 60));
      for (var i = 0; i < n; i++) {
        var x = rnd() * W, centre = Math.abs(x - W / 2) / (W / 2); // 0 centre .. 1 edge
        var h = H * (0.12 + 0.5 * Math.pow(centre, 1.3) * (0.55 + rnd() * 0.6));
        plants.push({ x: x, h: h, lean: (rnd() - 0.5) * 0.5 + (x < W / 2 ? -0.12 : 0.12), c: greens[i % greens.length], w: 1 + rnd() * 1.6, delay: rnd() * 0.9, sway: rnd() * 6.28, leaves: 2 + Math.floor(rnd() * 4), bloom: rnd() < 0.28 ? (rnd() < 0.5 ? "#D9A13A" : "#D9779A") : null });
      }
    }
    function point(pl, s, time) {
      var sw = Math.sin(time * 0.0008 + pl.sway) * 0.03 * s * s;
      var bend = (pl.lean + sw) * pl.h;
      return { x: pl.x + bend * s * s, y: H - pl.h * s };
    }
    function draw(time) {
      ctx.clearRect(0, 0, W, H);
      var g = reduce ? 1 : clamp((time - t0) / 2600, 0, 1);
      plants.forEach(function (pl) {
        var grow = clamp((g - pl.delay * 0.35) / 0.65, 0, 1); grow = 1 - Math.pow(1 - grow, 3);
        if (grow <= 0) return;
        ctx.strokeStyle = pl.c; ctx.globalAlpha = 0.55; ctx.lineWidth = pl.w; ctx.lineCap = "round";
        ctx.beginPath(); var steps = 24;
        for (var k = 0; k <= steps * grow; k++) { var q = point(pl, k / steps, time); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
        ctx.stroke();
        for (var l = 1; l <= pl.leaves; l++) {
          var s = l / (pl.leaves + 1); if (s > grow) break;
          var p = point(pl, s, time), side = l % 2 ? 1 : -1, len = (8 + pl.h * 0.05) * Math.min(1, (grow - s) * 4);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(side * 0.9 - 0.2 + pl.lean); ctx.fillStyle = pl.c; ctx.globalAlpha = 0.28;
          ctx.beginPath(); ctx.ellipse(side * len * 0.55, 0, len * 0.6, len * 0.22, 0, 0, 6.283); ctx.fill(); ctx.restore();
        }
        if (pl.bloom && grow > 0.97) {
          var tip = point(pl, 1, time); ctx.fillStyle = pl.bloom; ctx.globalAlpha = 0.85;
          for (var f = 0; f < 5; f++) { ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(f * 1.2566); ctx.beginPath(); ctx.ellipse(0, -4.5, 2.6, 4.5, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
          ctx.fillStyle = "#063F3C"; ctx.beginPath(); ctx.arc(tip.x, tip.y, 1.6, 0, 6.283); ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      if (!reduce && opening.getBoundingClientRect().bottom > 0) raf(draw); else if (!reduce) waiting = true;
    }
    var waiting = false;
    window.addEventListener("scroll", function () { if (waiting && opening.getBoundingClientRect().bottom > 0) { waiting = false; raf(draw); } }, { passive: true });
    build(); raf(draw);
    window.addEventListener("resize", function () { build(); if (reduce) draw(0); });
  }

  /* ---------- problems drift in and gather around one sentence ---------- */
  function initTangle() {
    var box = tangle.querySelector(".tangle-words");
    var list = (box.getAttribute("data-words") || "").split("|");
    var seed = 5; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    list.forEach(function (w, i) {
      var s = document.createElement("span"); s.textContent = w; s.setAttribute("aria-hidden", "true");
      s.style.fontSize = (1.1 + rnd() * 1.5).toFixed(2) + "rem"; box.appendChild(s);
      words.push({ el: s, a: (i / list.length) * 6.283 + (rnd() - 0.5) * 0.35, r: 0.82 + rnd() * 0.3, sx: rnd(), sy: rnd(), d: rnd() * 0.2 });
    });
    tangleCopy = [].slice.call(tangle.querySelectorAll("[data-from]"));
    layoutTangle();
  }
  var TW, TH;
  function layoutTangle() { TW = window.innerWidth; TH = window.innerHeight; renderTangle(); }
  function renderTangle() {
    var r = tangle.getBoundingClientRect(), total = r.height - TH;
    var p = reduce ? 1 : clamp(-r.top / Math.max(1, total), 0, 1);
    var rx = Math.min(TW * 0.4, 560), ry = Math.min(TH * 0.36, 330);
    words.forEach(function (w) {
      var k = clamp((p - w.d) / 0.55, 0, 1); k = 1 - Math.pow(1 - k, 3);
      var sx = (w.sx - 0.5) * TW * 1.6, sy = (w.sy - 0.5) * TH * 1.5;
      var ex = Math.cos(w.a) * rx * w.r, ey = Math.sin(w.a) * ry * w.r;
      var x = sx + (ex - sx) * k, y = sy + (ey - sy) * k;
      w.el.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      w.el.style.opacity = (0.25 + 0.6 * k).toFixed(2);
    });
    tangleCopy.forEach(function (c) { c.style.opacity = p >= parseFloat(c.getAttribute("data-from")) ? 1 : 0; });
  }

  /* ---------- journey: any SVG draws itself left to right; a PNG is revealed with a wipe ---------- */
  function initJourney(root) {
    var art = root.querySelector(".journey-art"), stage = root.querySelector(".journey-stage");
    var src = art.getAttribute("data-src"), bar = root.querySelector(".journey-progress i");
    var caps = [].slice.call(root.querySelectorAll("[data-at]")), capP = root.querySelector(".journey-caption p");
    var items = [], mode = "img", lastP = -1, cur = null;
    if (reduce) root.classList.add("static");
    if (/\.svg($|\?)/i.test(src) && window.fetch) {
      fetch(src).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (txt) {
        art.innerHTML = txt; var svg = art.querySelector("svg"); if (!svg) throw 0; mode = "svg"; prep(svg); lastP = -1; tick();
      }).catch(useImg);
    } else useImg();
    function useImg() { art.innerHTML = '<img src="' + src + '" alt="' + (art.getAttribute("data-alt") || "") + '">'; mode = "img"; lastP = -1; tick(); }
    function prep(svg) {
      var vb = svg.viewBox && svg.viewBox.baseVal, W = vb && vb.width ? vb.width : 1, x0 = vb ? vb.x : 0;
      svg.querySelectorAll("path, line, polyline, circle, ellipse, rect, polygon, text, use, image").forEach(function (el) {
        var bb; try { bb = el.getBBox(); } catch (e) { return; }
        var stroke = el.getAttribute("stroke") || getComputedStyle(el).stroke, fill = el.getAttribute("fill") || getComputedStyle(el).fill;
        var it = { el: el, a: (bb.x - x0) / W, b: (bb.x + bb.width - x0) / W, draw: stroke && stroke !== "none" && fill === "none" && typeof el.getTotalLength === "function" };
        if (it.draw) { var L = 0; try { L = el.getTotalLength(); } catch (e) {} if (!L) it.draw = false; else { it.len = L; el.style.strokeDasharray = L + " " + L; } }
        if (!it.draw) el.style.transition = "opacity .45s ease";
        items.push(it);
      });
    }
    function tick() {
      var r = root.getBoundingClientRect(), vh = window.innerHeight;
      var p = root.classList.contains("static") ? 1 : clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      if (Math.abs(p - lastP) < 0.0005) return; lastP = p;
      var d = Math.min(1, p / 0.86);
      if (mode === "svg") items.forEach(function (it) {
        var span = Math.max(0.02, it.b - it.a), f = clamp((d * 1.04 - it.a) / span, 0, 1);
        if (it.draw) it.el.style.strokeDashoffset = (it.len * (1 - f)).toFixed(1); else it.el.style.opacity = d >= it.a + Math.min(span, 0.04) * 0.5 ? 1 : 0;
      }); else { var img = art.querySelector("img"); if (img) img.style.clipPath = "inset(0 " + ((1 - d) * 100).toFixed(2) + "% 0 0)"; }
      var over = art.scrollWidth - stage.clientWidth;
      art.style.transform = over > 0 && !root.classList.contains("static") ? "translateX(" + (-over * d).toFixed(1) + "px)" : "";
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      var c = caps[0]; caps.forEach(function (x) { if (d >= parseFloat(x.getAttribute("data-at"))) c = x; });
      if (c && c !== cur) { cur = c; capP.style.opacity = 0; setTimeout(function () { capP.textContent = c.textContent; capP.style.opacity = 1; }, 180); }
    }
    return tick;
  }

  onScroll();
})();
