/* Lifora: logo menu, opening garden, drifting problems, scroll-drawn journey. No libraries. */
var SCRIPT_BASE = (document.currentScript && document.currentScript.src || "assets/js/site.js").replace(/[^/]*$/, "");
var SCRIPT_VER = ((document.currentScript && document.currentScript.src || "").split("?")[1] || "");
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame.bind(window);
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- logo menu: the logo alone; hover or tap it and the four pages fan out below it in a soft arc ---------- */
  var dockWrap = document.querySelector(".dock-wrap"), dock = dockWrap && dockWrap.querySelector(".dock");
  var fanLinks = dockWrap ? [].slice.call(dockWrap.querySelectorAll(".fan a")) : [];
  var opening = document.querySelector(".opening");
  var hoverAt = 0, leaveTimer = null;
  function setOpen(on) {
    if (!dockWrap) return;
    dockWrap.classList.toggle("open", on);
    dock.setAttribute("aria-expanded", on ? "true" : "false");
    dock.setAttribute("aria-label", on ? "Close the Lifora menu" : "Open the Lifora menu");
    fanLinks.forEach(function (a) { a.tabIndex = on ? 0 : -1; });
  }
  if (dockWrap) {
    var isOpen = function () { return dockWrap.classList.contains("open"); };
    // a click right after the mouse opened it should not snap it shut again
    dock.addEventListener("click", function () { if (isOpen() && Date.now() - hoverAt < 700) return; setOpen(!isOpen()); });
    dockWrap.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(leaveTimer);
      if (!isOpen()) { hoverAt = Date.now(); setOpen(true); }
    });
    dockWrap.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () { if (!dockWrap.contains(document.activeElement) || document.activeElement === dock) setOpen(false); }, 420);
    });
    dockWrap.addEventListener("focusout", function (e) { if (!dockWrap.contains(e.relatedTarget)) setOpen(false); });
    // keyboard: arrows walk along the arc, Home/End jump to its ends, Escape folds it back into the logo
    dockWrap.addEventListener("keydown", function (e) {
      var i = fanLinks.indexOf(document.activeElement);
      if ((e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp") && (i > -1 || document.activeElement === dock)) {
        e.preventDefault();
        if (!isOpen()) setOpen(true);
        var back = e.key === "ArrowLeft" || e.key === "ArrowUp";
        var n = i < 0 ? (back ? fanLinks.length - 1 : 0) : (i + (back ? -1 : 1) + fanLinks.length) % fanLinks.length;
        fanLinks[n].focus();
      } else if ((e.key === "Home" || e.key === "End") && i > -1) {
        e.preventDefault(); fanLinks[e.key === "Home" ? 0 : fanLinks.length - 1].focus();
      }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) { setOpen(false); dock.focus(); } });
    document.addEventListener("click", function (e) { if (!dockWrap.contains(e.target)) setOpen(false); });
    setOpen(false);
  }

  /* ---------- reveal ---------- */
  var reveals = [].slice.call(document.querySelectorAll(".reveal"));
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -10% 0px" });
    // siblings that arrive together come in one after another, quickly and unevenly, like leaves settling
    var STEP = [0, 60, 110, 150, 185, 215, 240, 262];
    reveals.forEach(function (el) {
      var sib = [].filter.call(el.parentNode.children, function (x) { return x.classList.contains("reveal"); }), i = sib.indexOf(el);
      if (i > 0) el.style.transitionDelay = STEP[Math.min(i, STEP.length - 1)] + "ms";
      io.observe(el);
    });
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
      var p = clamp(y / (vh * (opening.classList.contains("deep") ? 1.2 : 0.55)), 0, 1);
      if (!reduce) { mark.style.opacity = (1 - p * 1.25).toFixed(3); mark.style.transform = "translateY(" + (-p * 70).toFixed(1) + "px) scale(" + (1 - p * 0.12).toFixed(3) + ")"; }
      if (cue) cue.style.opacity = (1 - p * 3).toFixed(2);
      if (dockWrap) { dockWrap.classList.toggle("hidden", p < 0.75); if (p < 0.75) setOpen(false); }
    }
    if (tangle) renderTangle();
    if (journeyTick) journeyTick();
    toneAndDrift(vh);
  }

  /* the page background drifts between soft garden tones, never hard blocks */
  var TONES = { space: "#000000", paper: "#FBF7F0", sage: "#ECF2EC", cream: "#F5ECDD", dawn: "#F8EEE8", forest: "#0B1912" };
  var toned = [].slice.call(document.querySelectorAll("[data-tone]")), curTone = null;
  var photos = [].slice.call(document.querySelectorAll(".photo.parallax"));
  // one solid colour for each page, never changing on scroll
  var PAGE_BG = { home: "#000000", how: "#F0F8FF", about: "#FFF8E7", contact: "#F0FFF0", "404": "#F8F4FF", privacy: "#F8F8FF", terms: "#F8F8FF", refunds: "#F8F8FF", disclaimer: "#F8F8FF", grievance: "#F8F8FF" };
  var pageBg = PAGE_BG[document.body.getAttribute("data-page")];
  if (pageBg) { document.body.style.backgroundColor = pageBg; document.body.classList.toggle("dark", pageBg === "#000000"); }
  function toneAndDrift(vh) {
    var t = "paper";
    if (pageBg) t = null;
    for (var i = 0; !pageBg && i < toned.length; i++) { var r = toned[i].getBoundingClientRect(); if (r.top < vh * 0.55 && r.bottom > vh * 0.55) { t = toned[i].getAttribute("data-tone"); break; } }
    if (t && t !== curTone) { curTone = t; document.body.style.backgroundColor = TONES[t] || TONES.paper; document.body.classList.toggle("dark", t === "forest" || t === "space"); }
    if (!reduce) photos.forEach(function (ph) { var r = ph.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; var k = (r.top + r.height / 2 - vh / 2) / vh; var inner = ph.querySelector("img, .ph-fill"); if (inner) inner.style.transform = "translateY(" + (k * -30).toFixed(1) + "px) scale(1.08)"; });
  }
  var ticking = false;
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener("resize", function () { if (tangle) layoutTangle(); onScroll(); });

  /* ---------- the space home page: a 3D journey when the device can draw it, still words otherwise ---------- */
  var space = document.querySelector(".space"), loader = document.querySelector(".loader");
  if (space) {
    /* search engines and devices with no real graphics chip (software WebGL) get the still page:
       the million-flower valley would stall them for minutes and Google's renderer gives up */
    var bot = /bot|crawl|spider|slurp|google-inspectiontool|lighthouse|headlesschrome|preview/i.test(navigator.userAgent || "") || navigator.webdriver;
    var gl3d = !reduce && !bot && (function () { try { var c = document.createElement("canvas"), o = { failIfMajorPerformanceCaveat: true }; return !!(window.WebGLRenderingContext && (c.getContext("webgl2", o) || c.getContext("webgl", o))); } catch (e) { return false; } })();
    var still = function () {
      if (still.done) return; still.done = true;
      space.classList.remove("live"); space.classList.add("still");
      if (loader) loader.classList.add("gone");
      if (dockWrap) dockWrap.classList.remove("hidden");
    };
    if (gl3d) {
      space.classList.add("live");
      window.__liforaSpaceFail = still;
      var sm = document.createElement("script"); sm.type = "module"; sm.src = SCRIPT_BASE + "space.js" + (SCRIPT_VER ? "?" + SCRIPT_VER : ""); sm.onerror = still;
      document.head.appendChild(sm);
      setTimeout(function () { if (!space.classList.contains("ready")) still(); }, 15000);
    } else still();
  }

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
      var mod = document.createElement("script"); mod.type = "module"; mod.src = SCRIPT_BASE + (/[?&]v=2d/.test(location.search) ? "valley.js" : "valley3d.js"); mod.onerror = fallback;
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

  /* ---------- constellation: one light in the dark, then another; the problems join into a person ---------- */
  var cst;
  function initTangle() {
    var box = tangle.querySelector(".tangle-words");
    var list = (box.getAttribute("data-words") || "").split("|");
    var cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); box.appendChild(cv);
    // where each problem lives in the body (x across, y down; the figure is 1 tall)
    var home = { "Sleep": [0, 0.03], "Migraine": [0.035, 0.055], "Mood": [-0.035, 0.08], "Focus": [0.01, 0.105], "Hypothyroid": [0, 0.165],
      "Blood pressure": [-0.06, 0.27], "Cholesterol": [0.07, 0.29], "Acidity": [0, 0.35], "Fatty liver": [0.1, 0.39], "Sugar": [0.03, 0.43],
      "Gut": [-0.05, 0.46], "Bloating": [-0.1, 0.5], "Food intolerance": [0.07, 0.5], "PCOS / PMOS": [0, 0.56], "Weight": [0.13, 0.6], "Energy": [-0.3, 0.54] };
    var J = { head: [0, 0.065], chin: [0, 0.13], neck: [0, 0.165], ls: [-0.21, 0.2], rs: [0.21, 0.2], le: [-0.29, 0.37], re: [0.29, 0.37], lh: [-0.3, 0.54], rh: [0.33, 0.54],
      chest: [0, 0.28], belly: [0, 0.44], pelvis: [0, 0.56], lp: [-0.12, 0.59], rp: [0.12, 0.59], lk: [-0.13, 0.78], rk: [0.13, 0.78], lf: [-0.15, 0.98], rf: [0.15, 0.98] };
    var bones = [["chin", "neck"], ["neck", "ls"], ["neck", "rs"], ["ls", "le"], ["le", "lh"], ["rs", "re"], ["re", "rh"], ["neck", "chest"], ["chest", "belly"], ["belly", "pelvis"],
      ["pelvis", "lp"], ["pelvis", "rp"], ["lp", "lk"], ["lk", "lf"], ["rp", "rk"], ["rk", "rf"], ["ls", "chest"], ["rs", "chest"]];
    var seed = 11; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var stars = list.map(function (w, i) {
      // scattered across the dark, each a jump away from the last
      var a = rnd() * 6.283, d = 0.18 + rnd() * 0.25;
      return { w: w, sx: 0, sy: 0, ang: a, dist: d, h: home[w] || [rnd() - 0.5, rnd()], tw: rnd() * 6.283 };
    });
    var dust = []; for (var k = 0; k < 140; k++) dust.push([rnd(), rnd(), rnd()]);
    cst = { cv: cv, g: cv.getContext("2d"), stars: stars, J: J, bones: bones, dust: dust, on: false, t0: performance.now() };
    tangleCopy = [].slice.call(tangle.querySelectorAll("[data-from]"));
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { cst.on = e[0].isIntersecting; if (cst.on) requestAnimationFrame(cstFrame); }).observe(tangle);
    layoutTangle();
  }
  var TW, TH;
  function layoutTangle() {
    if (!cst) return;
    TW = window.innerWidth; TH = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2); cst.dpr = dpr;
    cst.cv.width = TW * dpr; cst.cv.height = TH * dpr; cst.cv.style.width = TW + "px"; cst.cv.style.height = TH + "px";
    placeStars();
    renderTangle();
  }
  /* the first light sits low in the middle; each next one is a jump up and across, never on top of another name */
  function placeStars() {
    var seed = 29; var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var mob = TW < 640, x0 = TW * (mob ? 0.14 : 0.18), x1 = TW * (mob ? 0.86 : 0.82), y0 = TH * 0.14, y1 = TH * 0.74;
    var minD = mob ? 62 : 120, jump = Math.min(TW, TH) * (mob ? 0.3 : 0.26), placed = [];
    cst.stars.forEach(function (s, i) {
      var best = null, bestScore = -1e9;
      if (!i) best = [TW / 2, TH * 0.66];
      else for (var c = 0; c < 60; c++) {
        var a = -Math.PI / 2 + (rnd() - 0.5) * 2.6, d = jump * (0.6 + rnd() * 0.6), prev = placed[i - 1];
        var cx = prev[0] + Math.cos(a) * d * (mob ? 0.8 : 1.3), cy = prev[1] + Math.sin(a) * d * 0.7;
        if (cy < y0) cy = y1 - rnd() * (y1 - y0) * 0.3;   // past the top: drop back down and climb again
        if (cx < x0 || cx > x1 || cy > y1) continue;
        var m = 1e9; placed.forEach(function (q) { var dx = (q[0] - cx) * (mob ? 0.6 : 0.5), dy = q[1] - cy; m = Math.min(m, Math.sqrt(dx * dx + dy * dy)); });
        var score = Math.min(m, minD * 1.6) - (m < minD ? 1000 : 0) + rnd() * 10;
        if (score > bestScore) { bestScore = score; best = [cx, cy]; }
      }
      if (!best) best = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
      placed.push(best); s.sx = best[0] / TW; s.sy = best[1] / TH;
    });
  }
  function cstFrame() { if (!cst || !cst.on) return; renderTangle(); if (!reduce) requestAnimationFrame(cstFrame); }
  function renderTangle() {
    if (!cst) return;
    var r = tangle.getBoundingClientRect(), total = r.height - TH;
    var p = reduce ? 1 : clamp(-r.top / Math.max(1, total), 0, 1);
    var g = cst.g, n = cst.stars.length, t = (performance.now() - cst.t0) / 1000, dpr = cst.dpr;
    var ease = function (v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, TW, TH);
    // the figure: centred, a little above middle so the words below have room
    var FH = Math.min(TH * 0.6, 560), FX = TW / 2, FY = TH * 0.12;
    var reveal = clamp(p / 0.62, 0, 1) * n;                // how many lights are on
    var gather = ease(clamp((p - 0.62) / 0.22, 0, 1));     // scattered -> human
    var settle = clamp((p - 0.84) / 0.1, 0, 1);
    var cream = "245,239,226", gold = "226,180,90";
    // faint dust so the dark has depth
    cst.dust.forEach(function (d) { g.fillStyle = "rgba(" + cream + "," + (0.05 + 0.08 * d[2] * (0.6 + 0.4 * Math.sin(t * 0.7 + d[0] * 30))).toFixed(3) + ")"; g.fillRect(d[0] * TW, d[1] * TH, 1.2, 1.2); });
    var pos = cst.stars.map(function (s) {
      var ax = s.sx * TW, ay = s.sy * TH, bx = FX + s.h[0] * FH, by = FY + s.h[1] * FH;
      return [ax + (bx - ax) * gather, ay + (by - ay) * gather];
    });
    // the jumps: a line from each light to the next, drawn as the next one is found
    g.lineCap = "round";
    for (var i = 1; i < n; i++) {
      var f = clamp(reveal - i, 0, 1); if (f <= 0) break;
      var a = pos[i - 1], b = pos[i], ex = a[0] + (b[0] - a[0]) * f, ey = a[1] + (b[1] - a[1]) * f;
      g.strokeStyle = "rgba(" + gold + "," + (0.35 * (1 - gather)).toFixed(3) + ")"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(ex, ey); g.stroke();
      if (f < 1) { g.fillStyle = "rgba(" + gold + ",0.9)"; g.beginPath(); g.arc(ex, ey, 2.2, 0, 6.283); g.fill(); }  // the spark in flight
    }
    // the body's own lines appear as the lights gather
    if (gather > 0) {
      g.strokeStyle = "rgba(" + gold + "," + (0.5 * gather).toFixed(3) + ")"; g.lineWidth = 1.2;
      cst.bones.forEach(function (bn) {
        var A = cst.J[bn[0]], B = cst.J[bn[1]];
        g.beginPath(); g.moveTo(FX + A[0] * FH, FY + A[1] * FH); g.lineTo(FX + B[0] * FH, FY + B[1] * FH); g.stroke();
      });
      g.beginPath(); g.arc(FX + cst.J.head[0] * FH, FY + cst.J.head[1] * FH, FH * 0.065, 0, 6.283); g.stroke();
      Object.keys(cst.J).forEach(function (k) {
        if (k === "chin" || k === "head") return; var P = cst.J[k]; star(FX + P[0] * FH, FY + P[1] * FH, 1.8, 0.6 * gather);
      });
      if (settle > 0) {   // a warm glow at the heart once the person is whole
        var hx = FX, hy = FY + 0.3 * FH, rg = g.createRadialGradient(hx, hy, 0, hx, hy, FH * 0.45);
        rg.addColorStop(0, "rgba(" + gold + "," + (0.16 * settle).toFixed(3) + ")"); rg.addColorStop(1, "rgba(" + gold + ",0)");
        g.fillStyle = rg; g.fillRect(hx - FH, hy - FH, FH * 2, FH * 2);
      }
    }
    // the lights and their names
    g.textAlign = "center"; g.textBaseline = "middle";
    for (var j = 0; j < n; j++) {
      var on = clamp(reveal - j + 1, 0, 1); if (on <= 0) break;
      var newest = j === Math.min(n - 1, Math.floor(reveal)) && gather === 0;
      var tw = 0.85 + 0.15 * Math.sin(t * 2 + cst.stars[j].tw);
      star(pos[j][0], pos[j][1], (newest ? 3.4 : 2.4) * (1 - gather * 0.25), on * tw);
      var la = on * (newest ? 1 : 0.55) * clamp(1 - gather * 3, 0, 1);
      if (la > 0.01) {
        g.font = "500 " + (newest ? 26 : 19) + "px 'Cormorant Garamond', Georgia, serif";
        g.shadowColor = "rgba(" + gold + ",0.6)"; g.shadowBlur = newest ? 18 : 0;
        g.fillStyle = "rgba(" + cream + "," + la.toFixed(3) + ")";
        g.fillText(cst.stars[j].w, pos[j][0], pos[j][1] - 22 + (1 - on) * 10);
        g.shadowBlur = 0;
      }
    }
    function star(x, y, rr, a) {
      if (a <= 0) return;
      var rg2 = g.createRadialGradient(x, y, 0, x, y, rr * 6);
      rg2.addColorStop(0, "rgba(255,244,220," + (0.9 * a).toFixed(3) + ")"); rg2.addColorStop(0.25, "rgba(" + gold + "," + (0.35 * a).toFixed(3) + ")"); rg2.addColorStop(1, "rgba(" + gold + ",0)");
      g.fillStyle = rg2; g.beginPath(); g.arc(x, y, rr * 6, 0, 6.283); g.fill();
    }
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
      if (c && c !== cur) { cur = c; capP.classList.add("swap"); setTimeout(function () { capP.textContent = c.textContent; capP.classList.remove("swap"); }, 200); }
    }
    return tick;
  }

  onScroll();
})();
