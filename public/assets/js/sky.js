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

// The right half of a person seated in meditation, front view: hands resting on the knees, legs crossed.
// x runs right from the centre line, y runs down from the crown; crown to seat is 1. Drawn for Lifora.
const HALF = [
  [0, 0], [0.05, 0.01], [0.078, 0.04], [0.088, 0.08], [0.087, 0.115], [0.097, 0.125], [0.093, 0.16], [0.082, 0.172],
  [0.075, 0.2], [0.06, 0.225], [0.062, 0.26], [0.075, 0.285], [0.13, 0.3], [0.19, 0.315], [0.232, 0.34], [0.252, 0.38],
  [0.26, 0.44], [0.268, 0.5], [0.282, 0.56], [0.3, 0.61], [0.35, 0.645], [0.41, 0.672], [0.46, 0.688], [0.488, 0.678],
  [0.503, 0.652], [0.522, 0.646], [0.536, 0.664], [0.548, 0.69], [0.545, 0.715], [0.52, 0.728], [0.492, 0.736], [0.488, 0.765],
  [0.49, 0.805], [0.478, 0.845], [0.45, 0.875], [0.39, 0.895], [0.31, 0.915], [0.22, 0.94], [0.14, 0.965], [0.06, 0.985], [0, 0.99]
];
// the gap between the right arm and the body, a hole in the silhouette
const GAP = [[0.2, 0.4], [0.19, 0.47], [0.18, 0.54], [0.17, 0.62], [0.18, 0.68], [0.24, 0.705], [0.3, 0.7], [0.33, 0.688], [0.29, 0.65], [0.265, 0.58], [0.24, 0.5], [0.218, 0.43]];
const ARM = [-1, -1];
// the crossed shins inside the lap, as two open lines
const SHINS = [
  [[-0.46, 0.86], [-0.3, 0.83], [-0.1, 0.83], [0.08, 0.86], [0.2, 0.9]],
  [[0.47, 0.85], [0.32, 0.875], [0.12, 0.905], [-0.06, 0.93], [-0.16, 0.95]]
];     // the arm points in HALF, shoulder to armpit

// the problems, and where each one lives in the body
const NAMED = [
  ["Sugar", 0.004, 0.505], ["Blood pressure", -0.072, 0.36], ["Weight", -0.112, 0.622], ["Gut", -0.062, 0.556],
  ["Sleep", -0.026, 0.132], ["Thyroid", 0.004, 0.246], ["Fatty liver", 0.08, 0.47], ["Cholesterol", 0.076, 0.372],
  ["Mood", 0.03, 0.136], ["Energy", -0.004, 0.418], ["Migraine", -0.032, 0.072], ["Bloating", 0.066, 0.566],
  ["PMOS", 0.004, 0.72], ["Acidity", -0.07, 0.468], ["Focus", 0.034, 0.074], ["Food intolerance", 0.012, 0.616]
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
  const font = '"Cormorant Garamond", Cormorant, Georgia, serif';

  // the universe around: stars at many depths, and a very faint dust
  const field = Array.from({ length: small ? 260 : 460 }, () => { const d = 0.6 + rnd() * 6; return { x: (rnd() - 0.5) * 2.4 * d, y: (rnd() - 0.5) * 1.8 * d, d, m: Math.pow(rnd(), 2.2), temp: TEMPS[(rnd() * 4) | 0], tw: rnd() < 0.25 ? 0.5 + rnd() * 2 : 0, ph: rnd() * 6.3 }; });
  const dust = Array.from({ length: small ? 160 : 300 }, () => ({ x: rnd(), y: rnd(), a: 0.04 + rnd() * 0.08 }));

  let fig = null;
  function layout() {
    s0 = 3;
    mobile = small || W < 700;
    const portrait = H > W;
    // the mobile composition leaves room either side of the arms for the names
    // the seated figure is about 1.1 wide for 1 tall
    const fh = mobile ? Math.min(H * (portrait ? 0.5 : 0.72), W * 0.9 / 1.1) : Math.min(H * 0.66, W * 0.8 / 1.1);
    const cx = W / 2, oy = mobile ? (portrait ? H * 0.42 - fh * 0.5 : H * 0.06) : H * 0.07;
    const toS = ([x, y]) => ({ x: cx + x * fh, y: oy + y * fh });
    const loop = densify(bodyLoop(), 10);
    const path = new Path2D(); loop.forEach(([x, y], i) => (i ? path.lineTo(x * 1000, y * 1000) : path.moveTo(x * 1000, y * 1000))); path.closePath();
    const probe = document.createElement("canvas").getContext("2d");
    const inside = (x, y) => probe.isPointInPath(path, x * 1000, y * 1000);

    // named stars: first scattered across the sky with their names clear of one another
    const fs = mobile ? 16 : 20;
    g.font = `400 ${fs}px ${font}`;
    const boxes = []; let prev = null;
    const named = NAMED.map(([name, bx, by], i) => {
      const tw = g.measureText(name).width;
      let best = null, bd = -1;
      for (let k = 0; k < 160; k++) {
        const x = W * (0.07 + rnd() * 0.86) - (k > 40 ? tw / 2 : 0), y = H * (0.1 + rnd() * 0.72);
        const box = { x0: x - tw / 2 - 10, y0: y - fs * 2.1, x1: x + tw / 2 + 10, y1: y + 10 };
        if (box.x0 < 6 || box.x1 > W - 6) continue;
        let d = 1e9;
        if (prev) { const j = Math.hypot(x - prev.x, y - prev.y) / Math.hypot(W, H); if (j < 0.12 || j > 0.3) d = 0; }
        for (const b of boxes) { const dx = Math.max(0, b.x0 - box.x1, box.x0 - b.x1), dy = Math.max(0, b.y0 - box.y1, box.y0 - b.y1); d = Math.min(d, Math.hypot(dx, dy)); }
        if (d > bd) { bd = d; best = { x, y, box }; }
      }
      boxes.push(best.box); prev = best;
      const b = toS([bx, by]);
      return { name, tw, ax: best.x, ay: best.y, bx: b.x, by: b.y, ux: bx, uy: by, z: (rnd() - 0.5) * 0.05, i, ph: rnd() * 6.3, temp: "gold" };
    });
    // each one links to the one that came just before it, a single winding chain
    const nlinks = named.slice(1).map((s, i) => [i, i + 1]);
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
    fig = { fh, cx, oy, toS, loopS: loop.map(toS), named, nlinks, blinks, outline, olinks, inner, ilinks, fs, chest: toS([0, 0.4]), holes: [GAP, GAP.map(([x, y]) => [-x, y])].map((h) => densify(h, 8).map(toS)), shins: SHINS.map((l) => l.map(toS)) };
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
    g.strokeStyle = "rgb(200,212,240)";
    fig.nlinks.forEach(([a, b]) => {
      const p = pos[a], q = pos[b], l = easeOut(range(q.show, 0.3, 1));
      const keep = 1 - range(Math.max(p.m, q.m), 0.05, 0.55);
      line(p.x, p.y, p.x + (q.x - p.x) * l, p.y + (q.y - p.y) * l, 0.5 * l * keep * fade, 0.9);
    });

    // the body: one soft, continuous outline, drawn down from the crown along both sides
    const draw01 = easeOut(range(u, 5.72, 6.35));
    if (draw01 > 0) {
      const L = fig.loopS, n = L.length, half = Math.floor(n / 2), upto = Math.round(half * draw01);
      const P = (k) => { const o = L[(k + n) % n]; const q = proj((o.x - fig.cx) / fig.fh, (o.y - fig.oy) / fig.fh, 0); return q; };
      g.save();
      g.strokeStyle = "rgb(222,232,255)"; g.lineWidth = small ? 1.0 : 1.2; g.lineJoin = g.lineCap = "round";
      g.shadowColor = "rgba(160,190,255,0.9)"; g.shadowBlur = 12;
      g.globalAlpha = (0.55 + 0.25 * bright) * fade;
      for (const dir of [1, -1]) {
        g.beginPath();
        for (let k = 0; k <= upto; k++) { const q = P(dir * k); k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }
        g.stroke();
      }
      // the spaces between the arms and the body close last
      const hk = range(draw01, 0.55, 1);
      if (hk > 0) for (const h of fig.holes) {
        const m = Math.round(h.length * hk);
        g.beginPath();
        for (let k = 0; k <= m; k++) { const o = h[k % h.length], q = proj((o.x - fig.cx) / fig.fh, (o.y - fig.oy) / fig.fh, 0); k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }
        g.stroke();
      }
      g.restore();
      // a faint warmth inside once it is whole
      const warm = range(draw01, 0.7, 1) * fade;
      if (warm > 0) {
        const c = proj(0, 0.5, 0), R = fig.fh * 0.55 * c.k;
        const grd = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
        grd.addColorStop(0, "rgba(150,175,255,0.06)"); grd.addColorStop(1, "rgba(150,175,255,0)");
        g.globalAlpha = warm; g.fillStyle = grd; g.fillRect(c.x - R, c.y - R, R * 2, R * 2);
      }
    }
    N.forEach((s, i) => { const p = pos[i]; star(p.x, p.y, (2.0 + 0.5 * bright) * p.k, p.show * fade * (0.85 + 0.15 * Math.sin(t * 1.1 + s.ph)), "white"); });

    // the names sit just above their stars, and let go as the stars move into the body
    g.globalCompositeOperation = "source-over";
    g.font = `400 ${fig.fs}px ${font}`; g.textBaseline = "alphabetic"; g.textAlign = "center";
    N.forEach((s, i) => {
      const p = pos[i], a = p.show * (1 - range(p.m, 0.02, 0.35)); if (a <= 0.01) return;
      g.globalAlpha = a * 0.85; g.fillStyle = "#F3F1EC"; g.fillText(s.name, p.x, p.y - fig.fs * 0.75);
    });
    g.textAlign = "start";
    g.globalAlpha = 1;
  }
  return { draw };
}
