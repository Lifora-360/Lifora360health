/* Lifora home, chapter 2: a human being emerging from the universe.
   In an empty black sky the everyday problems appear as named stars, one at a time, each linking to
   the one nearest it. Then they drift, still linked, into their places inside a body: the head, the
   neck, the chest, the belly. Around them the body itself forms as a constellation: stars appear down
   from the crown along a true human silhouette, linking to their neighbours, with dimmer stars filling
   the inside for depth. It brightens, holds, and then we travel inwards, through the chest.
   Drawn on a 2D canvas with real perspective for depth. Original work.

   Why stars used to bunch up on phones: the old layout placed points by a single scale taken from the
   screen width and random scatter, so on a tall, narrow screen the figure collapsed and the scatter
   piled up. Here the body lives in its own units (1 = crown to sole), is fitted to the screen with a
   separate mobile composition, and every star keeps a minimum distance from every other. */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

// The right half of a standing figure, front view, arms relaxed a little away from the body.
// x runs right from the centre line, y runs down from the crown; the figure is 1 tall.
const HALF = [
  [0, 0], [0.04, 0.008], [0.058, 0.032], [0.062, 0.066], [0.056, 0.096], [0.044, 0.118], [0.031, 0.134], [0.033, 0.152],
  [0.07, 0.17], [0.114, 0.181], [0.143, 0.198], [0.157, 0.232], [0.161, 0.28], [0.164, 0.33], [0.168, 0.38], [0.172, 0.43],
  [0.172, 0.476], [0.178, 0.5], [0.181, 0.533], [0.171, 0.561], [0.155, 0.556], [0.149, 0.522], [0.146, 0.49], [0.142, 0.44],
  [0.135, 0.38], [0.128, 0.322], [0.121, 0.272], [0.113, 0.3], [0.104, 0.35], [0.1, 0.39], [0.107, 0.43], [0.115, 0.47],
  [0.117, 0.505], [0.112, 0.56], [0.104, 0.62], [0.094, 0.68], [0.088, 0.722], [0.09, 0.765], [0.087, 0.815], [0.077, 0.872],
  [0.067, 0.922], [0.066, 0.95], [0.076, 0.974], [0.068, 0.99], [0.04, 0.992], [0.029, 0.974], [0.03, 0.94], [0.033, 0.9],
  [0.036, 0.84], [0.033, 0.78], [0.029, 0.72], [0.025, 0.66], [0.017, 0.6], [0.007, 0.548], [0, 0.538]
];
const ARM = [10, 26];     // the arm points in HALF, shoulder to armpit

// the problems, and where each one lives in the body
const NAMED = [
  ["Sugar", 0.004, 0.318], ["Blood pressure", -0.046, 0.212], ["Weight", -0.058, 0.41], ["Gut", -0.03, 0.358],
  ["Sleep", -0.024, 0.09], ["Thyroid", 0.006, 0.148], ["Fatty liver", 0.048, 0.298], ["Cholesterol", 0.05, 0.226],
  ["Mood", 0.026, 0.094], ["Energy", -0.004, 0.262], ["Migraine", -0.03, 0.042], ["Bloating", 0.042, 0.362],
  ["PMOS", 0.002, 0.452], ["Acidity", -0.038, 0.29], ["Focus", 0.03, 0.046], ["Food intolerance", 0.01, 0.4]
];

function bodyLoop() {
  // mirror the half; the left arm hangs a touch further out and nothing is perfectly symmetrical
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const jit = ([x, y]) => (x === 0 ? [x, y] : [x + (r() - 0.5) * 0.005, y + (r() - 0.5) * 0.004]);
  const right = HALF.slice(0, -1).map(jit);
  const left = HALF.slice(1).map(([x, y], i) => {
    const k = i + 1;
    if (k >= ARM[0] && k <= ARM[1]) { const dx = x - 0.12, dy = y - 0.19, a = -0.035; x = 0.12 + dx * Math.cos(a) - dy * Math.sin(a); y = 0.19 + dx * Math.sin(a) + dy * Math.cos(a); }
    return jit([-x, y]);
  }).reverse();
  return right.concat(left.slice(0, -1));
}
// a dense, smooth version of the closed loop
function densify(P, per) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

// a star image: a bright point inside a soft glow
function sprite(r, g, b) {
  const R = 48, c = document.createElement("canvas"); c.width = c.height = R * 2;
  const x = c.getContext("2d"), h = x.createRadialGradient(R, R, 0, R, R, R);
  h.addColorStop(0, `rgba(255,255,255,1)`); h.addColorStop(0.06, `rgba(${r},${g},${b},0.95)`); h.addColorStop(0.16, `rgba(${r},${g},${b},0.32)`);
  h.addColorStop(0.42, `rgba(${r},${g},${b},0.07)`); h.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = h; x.fillRect(0, 0, R * 2, R * 2); return c;
}

export function createSky(stage, small) {
  const cv = document.createElement("canvas");
  cv.className = "sky"; cv.setAttribute("aria-hidden", "true");
  stage.insertBefore(cv, stage.querySelector(".mark"));
  const g = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1, mobile = small;
  let s0 = 3; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const SPR = { cool: sprite(190, 210, 255), white: sprite(240, 240, 250), warm: sprite(255, 222, 180), gold: sprite(255, 205, 130) };
  const TEMPS = ["cool", "white", "white", "warm"];
  const font = (getComputedStyle(document.body).fontFamily || "sans-serif");

  // the universe around: stars at many depths, and a very faint dust
  const field = Array.from({ length: small ? 260 : 460 }, () => { const d = 0.6 + rnd() * 6; return { x: (rnd() - 0.5) * 2.4 * d, y: (rnd() - 0.5) * 1.8 * d, d, m: Math.pow(rnd(), 2.2), temp: TEMPS[(rnd() * 4) | 0], tw: rnd() < 0.25 ? 0.5 + rnd() * 2 : 0, ph: rnd() * 6.3 }; });
  const dust = Array.from({ length: small ? 160 : 300 }, () => ({ x: rnd(), y: rnd(), a: 0.04 + rnd() * 0.08 }));

  let fig = null;
  function layout() {
    s0 = 3;
    mobile = small || W < 700;
    const portrait = H > W;
    // the mobile composition leaves room either side of the arms for the names
    const fh = mobile ? Math.min(H * (portrait ? 0.6 : 0.8), (W / 2 - 100) / 0.19) : Math.min(H * 0.72, W * 1.1);
    const cx = W / 2, oy = mobile ? H * (portrait ? 0.1 : 0.06) : H * 0.07;
    const toS = ([x, y]) => ({ x: cx + x * fh, y: oy + y * fh });
    const loop = densify(bodyLoop(), 10);
    const path = new Path2D(); loop.forEach(([x, y], i) => (i ? path.lineTo(x * 1000, y * 1000) : path.moveTo(x * 1000, y * 1000))); path.closePath();
    const probe = document.createElement("canvas").getContext("2d");
    const inside = (x, y) => probe.isPointInPath(path, x * 1000, y * 1000);

    // named stars: first scattered across the sky with their names clear of one another
    const fs = mobile ? 11 : 13;
    g.font = `400 ${fs}px ${font}`;
    const boxes = [];
    const named = NAMED.map(([name, bx, by], i) => {
      const tw = g.measureText(name).width;
      let best = null, bd = -1;
      for (let k = 0; k < 60; k++) {
        const x = W * (0.07 + rnd() * 0.86) - (k > 40 ? tw / 2 : 0), y = H * (0.1 + rnd() * 0.72);
        const box = { x0: x - 8, y0: y - fs, x1: x + 14 + tw + 8, y1: y + fs };
        if (box.x1 > W - 6) continue;
        let d = 1e9;
        for (const b of boxes) { const dx = Math.max(0, b.x0 - box.x1, box.x0 - b.x1), dy = Math.max(0, b.y0 - box.y1, box.y0 - b.y1); d = Math.min(d, Math.hypot(dx, dy)); }
        if (d > bd) { bd = d; best = { x, y, box }; }
      }
      boxes.push(best.box);
      const b = toS([bx, by]);
      return { name, tw, ax: best.x, ay: best.y, bx: b.x, by: b.y, ux: bx, uy: by, z: (rnd() - 0.5) * 0.05, i, ph: rnd() * 6.3, temp: "gold" };
    });
    // each one links to the nearest that came before it
    const nlinks = named.slice(1).map((s, i) => {
      let j = 0, bd = 1e9; for (let k = 0; k <= i; k++) { const d = Math.hypot(named[k].ax - s.ax, named[k].ay - s.ay); if (d < bd) { bd = d; j = k; } }
      return [j, i + 1];
    });
    // inside the body they re-link to their nearest neighbours there, so the web stays tidy
    const blinks = named.slice(1).map((s, i) => {
      let j = 0, bd = 1e9; for (let k = 0; k <= i; k++) { const d = Math.hypot(named[k].ux - s.ux, named[k].uy - s.uy); if (d < bd) { bd = d; j = k; } }
      return [j, i + 1];
    });
    // where the names go once the stars are inside: a quiet annotation either side of the body
    const sideOf = (s) => (s.name === "Food intolerance" ? 1 : s.ux < -0.004 ? -1 : s.ux > 0.012 ? 1 : s.i % 2 ? 1 : -1);
    const lh = fs * 1.75;
    for (const side of [-1, 1]) {
      const list = named.filter((s) => sideOf(s) === side).sort((a, b) => a.by - b.by);
      let y = -1e9;
      list.forEach((s) => { y = Math.max(s.by, y + lh); s.ly = y; });
      const over = (list.length ? list[list.length - 1].ly : 0) - (oy + fh * 0.62);
      if (over > 0) list.forEach((s) => (s.ly -= over));
      list.forEach((s) => { s.side = side; s.lx = side < 0 ? Math.max(6, cx - fh * 0.2 - 14 - s.tw) : Math.min(W - 6 - s.tw, cx + fh * 0.2 + 14); });
    }

    // the outline: stars spaced evenly along the silhouette, set a little inside it, never on top of each other
    const gap = (mobile ? 15 : 13) / fh;
    const segs = []; let per = 0;
    for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, l, per]); per += l; }
    const nOut = Math.min(mobile ? 84 : 124, Math.floor(per / gap));
    const at = (d) => { d = ((d % per) + per) % per; for (const [a, b, l, s] of segs) if (d <= s + l) { const k = (d - s) / (l || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } return loop[0]; };
    const outline = [];
    for (let k = 0; k < nOut; k++) {
      const d = (k + (rnd() - 0.5) * 0.35) * (per / nOut), [x, y] = at(d);
      const half = per / 2, along = d <= half ? d / half : (per - d) / half;      // 0 at the crown, 1 at the feet, down both sides
      outline.push({ ux: x, uy: y, z: (rnd() - 0.5) * 0.02, m: 0.5 + rnd() * 0.5, temp: TEMPS[(rnd() * 4) | 0], ph: rnd() * 6.3, t0: 5.78 + along * 0.55 + rnd() * 0.03 });
    }
    const olinks = outline.map((s, k) => [k, (k + 1) % outline.length]);

    // inside: dimmer stars for depth, kept apart from everything else
    const gin = (mobile ? 22 : 19) / fh, all = outline.map((s) => [s.ux, s.uy]).concat(named.map((s) => [s.ux, s.uy]));
    const inner = [];
    const want = mobile ? 46 : 90;
    for (let tries = 0; inner.length < want && tries < 6000; tries++) {
      const x = (rnd() - 0.5) * 0.4, y = rnd();
      if (!inside(x, y)) continue;
      if (all.some(([px, py]) => Math.hypot(px - x, py - y) < gin)) continue;
      all.push([x, y]);
      inner.push({ ux: x, uy: y, z: (rnd() - 0.5) * 0.08, m: 0.25 + rnd() * 0.45, temp: TEMPS[(rnd() * 4) | 0], ph: rnd() * 6.3, t0: 5.86 + y * 0.45 + rnd() * 0.08 });
    }
    // a few short links inside, only between close neighbours
    const ilinks = [];
    const pool = inner.map((s, i) => ({ s, k: "i", i })).concat(named.map((s, i) => ({ s, k: "n", i })));
    inner.forEach((s, i) => {
      let best = null, bd = 1e9;
      pool.forEach((p) => { if (p.k === "i" && p.i === i) return; const d = Math.hypot(p.s.ux - s.ux, p.s.uy - s.uy); if (d < bd) { bd = d; best = p; } });
      if (best && bd < gin * 1.6 && rnd() < 0.7) ilinks.push([i, best]);
    });
    fig = { fh, cx, oy, toS, named, nlinks, blinks, outline, olinks, inner, ilinks, fs, chest: toS([0, 0.25]) };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layout();
  }
  resize(); window.addEventListener("resize", resize);

  function star(x, y, r, a, temp) {
    if (a <= 0.01 || r <= 0) return;
    g.globalAlpha = Math.min(1, a);
    const R = r * 9; g.drawImage(SPR[temp] || SPR.white, x - R, y - R, R * 2, R * 2);
  }
  function line(x0, y0, x1, y1, a, w) {
    if (a <= 0.01) return;
    g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }

  let shown = false;
  function draw(u, t) {
    const on = u > 4.35 && u < 7.75;
    if (!on) { if (shown) { g.clearRect(0, 0, cv.width, cv.height); shown = false; } return; }
    shown = true;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    const enter = ease(range(u, 4.4, 4.9)), Z = ease(range(u, 7.0, 7.7)), fade = 1 - Z;

    // the universe: slow drift, then we travel inward through it
    const travel = (u - 4.35) * 0.18 + Z * 3.2;
    g.fillStyle = "#cfd8ff";
    for (const p of dust) { g.globalAlpha = p.a * enter * fade; g.fillRect(p.x * W, p.y * H, 1, 1); }
    for (const s of field) {
      let d = s.d - travel; d = ((d - 0.25) % 6 + 6) % 6 + 0.25;
      const k = 1 / d, x = W / 2 + s.x * W * 0.5 * k, y = H / 2 + s.y * W * 0.5 * k;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const tw = s.tw ? 0.7 + 0.3 * Math.sin(t * s.tw + s.ph) : 1;
      const near = Math.min(1, k * 1.2);
      star(x, y, (0.25 + s.m * 0.9) * (0.5 + near), enter * tw * (0.25 + 0.75 * s.m) * (0.4 + 0.6 * near) * Math.min(1, d / 0.6), s.temp);
    }
    if (!fig) return;

    // the body slowly turns a little, so the stars inside it move at different depths
    const yaw = 0.16 * Math.sin(t * 0.21), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const ch = fig.chest;
    const proj = (ux, uy, z) => {
      const x = ux * cy + z * sy, zz = -ux * sy + z * cy;
      const k = 1 / (1 + zz * 0.9 - Z * 0.9);
      const px = fig.cx + x * fig.fh, py = fig.oy + uy * fig.fh;
      return { x: ch.x + (px - ch.x) * k, y: ch.y + (py - ch.y) * k, k };
    };
    const bright = ease(range(u, 6.35, 6.6));
    const glowUp = 0.78 + 0.22 * bright;

    // the named stars: they appear one by one, then move, still linked, into the body
    const N = fig.named, pos = N.map((s, i) => {
      const a0 = 4.55 + i * 0.055, show = range(u, a0, a0 + 0.09);
      const m = easeOut(range(u, 5.48 + i * 0.012, 5.85 + i * 0.012));
      const b = proj(s.ux, s.uy, s.z);
      return { x: s.ax + (b.x - s.ax) * m, y: s.ay + (b.y - s.ay) * m, show, m, k: b.k };
    });
    g.strokeStyle = "rgb(214,200,170)";
    fig.nlinks.forEach(([a, b]) => {
      const p = pos[a], q = pos[b], l = easeOut(range(q.show, 0.3, 1));
      const keep = 1 - range(Math.min(p.m, q.m), 0.25, 0.7);
      line(p.x, p.y, p.x + (q.x - p.x) * l, p.y + (q.y - p.y) * l, 0.42 * l * keep * fade * glowUp, 0.8);
    });
    fig.blinks.forEach(([a, b]) => {
      const p = pos[a], q = pos[b], l = easeOut(range(Math.min(p.m, q.m), 0.6, 1));
      line(p.x, p.y, p.x + (q.x - p.x) * l, p.y + (q.y - p.y) * l, 0.5 * l * fade * glowUp, 0.8);
    });

    // the body forms around them: down from the crown on both sides
    const O = fig.outline, op = O.map((s) => ({ ...proj(s.ux, s.uy, s.z), a: easeOut(range(u, s.t0, s.t0 + 0.12)) }));
    g.strokeStyle = "rgb(200,214,255)";
    fig.olinks.forEach(([a, b]) => {
      const p = op[a], q = op[b], l = Math.min(p.a, q.a); if (l <= 0) return;
      line(p.x, p.y, q.x, q.y, 0.34 * l * fade * glowUp, 0.75);
    });
    const IP = fig.inner.map((s) => ({ ...proj(s.ux, s.uy, s.z), a: easeOut(range(u, s.t0, s.t0 + 0.14)) }));
    fig.ilinks.forEach(([i, p]) => {
      const A = IP[i], B = p.k === "i" ? IP[p.i] : pos[p.i], l = Math.min(A.a, p.k === "i" ? B.a : pos[p.i].m); if (l <= 0) return;
      line(A.x, A.y, B.x, B.y, 0.2 * l * fade * glowUp, 0.6);
    });
    O.forEach((s, i) => { const p = op[i]; star(p.x, p.y, (0.75 + s.m * 0.55) * p.k * (0.9 + 0.2 * bright), p.a * (0.55 + 0.45 * s.m) * fade * glowUp * (0.85 + 0.15 * Math.sin(t * 1.3 + s.ph)), s.temp); });
    fig.inner.forEach((s, i) => { const p = IP[i]; star(p.x, p.y, (0.45 + s.m * 0.5) * p.k, p.a * (0.35 + s.m) * fade * glowUp * (0.75 + 0.25 * Math.sin(t * 1.7 + s.ph)), s.temp); });
    N.forEach((s, i) => { const p = pos[i]; star(p.x, p.y, (1.25 + 0.35 * bright) * p.k, p.show * fade * (0.85 + 0.15 * Math.sin(t * 1.1 + s.ph)), "gold"); });

    // the names: beside each star while it is alone, then neatly either side of the body
    g.globalCompositeOperation = "source-over";
    const words = 1 - range(u, 6.9, 7.1);
    g.font = `400 ${fig.fs}px ${font}`; g.textBaseline = "middle";
    N.forEach((s, i) => {
      const p = pos[i], m = p.m, a = p.show * words; if (a <= 0.01) return;
      const x0 = p.x + 12, y0 = p.y;
      const x = x0 + (s.lx - x0) * m, y = y0 + (s.ly - y0) * m;
      if (m > 0.3) {
        const lx = s.side < 0 ? s.lx + s.tw + 5 : s.lx - 5;
        g.strokeStyle = "rgba(220,205,170,1)"; line(p.x, p.y, lx, s.ly, 0.22 * a * range(m, 0.3, 1), 0.6);
      }
      g.globalAlpha = a * (0.95 - 0.2 * m);
      g.fillStyle = "#F3ECDD"; g.fillText(s.name, x, y);
    });
    g.globalAlpha = 1;
  }
  return { draw };
}
