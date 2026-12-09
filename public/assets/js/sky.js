/* Lifora home, chapter 2: small constellations light up in an empty sky, one star at a time. Then their
   stars stream together and become a person: a body made of thousands of specks of light, brightest
   along the spine, with a soft glowing outline. Drawn on a 2D canvas over the 3D scene. Original work. */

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
function outlinePoints() {
  const right = HALF.slice(0, -1), left = HALF.slice(1).reverse().map(([x, y]) => [-x, y]);
  return right.concat(left.slice(0, -1));          // a closed loop, clockwise from the crown
}
// a smooth closed curve through the points
function smoothPath(g, P) {
  const n = P.length;
  g.beginPath(); g.moveTo(P[0].x, P[0].y);
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    g.bezierCurveTo(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6, p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6, p2.x, p2.y);
  }
  g.closePath();
}
function sprite(col, r) {
  const c = document.createElement("canvas"); c.width = c.height = r * 2;
  const g = c.getContext("2d"), h = g.createRadialGradient(r, r, 0, r, r, r);
  h.addColorStop(0, col.replace("A", "1")); h.addColorStop(0.18, col.replace("A", "0.55")); h.addColorStop(1, col.replace("A", "0"));
  g.fillStyle = h; g.fillRect(0, 0, r * 2, r * 2); return c;
}

export function createSky(stage, small) {
  const cv = document.createElement("canvas");
  cv.className = "sky"; cv.setAttribute("aria-hidden", "true");
  stage.insertBefore(cv, stage.querySelector(".mark"));
  const g = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1;
  let s0 = 3; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const glowW = sprite("rgba(235,240,255,A)", 32), glowB = sprite("rgba(130,160,255,A)", 32), glowR = sprite("rgba(255,110,140,A)", 32);

  const OUT = outlinePoints();
  // stars far away: tiny points only, so the constellations stand out
  const field = Array.from({ length: small ? 120 : 220 }, () => ({ x: rnd(), y: rnd(), s: 0.3 + rnd() * rnd() * 1.1, tw: rnd() * 6.28, sp: 0.5 + rnd() * 2 }));

  let groups = [], anchors = [], dust = [], figure = null;
  function layout() {
    s0 = 3;
    const fh = Math.min(H * (small ? 0.62 : 0.7), W * (small ? 1.5 : 1.2));
    figure = { fh, ox: W / 2, oy: H * (small ? 0.11 : 0.08) };
    const toScreen = ([x, y]) => ({ x: figure.ox + x * fh, y: figure.oy + y * fh });
    const outline = OUT.map(toScreen);

    // nine small constellations, scattered so none sits on another
    const N = 9, spots = [];
    for (let k = 0; k < N; k++) {
      let best = null, bd = -1;
      for (let tries = 0; tries < 30; tries++) {
        const c = { x: W * (0.1 + rnd() * 0.8), y: H * (0.1 + rnd() * 0.66) };
        const d = Math.min(1e9, ...spots.map((s) => Math.hypot(s.x - c.x, s.y - c.y)));
        if (d > bd) { bd = d; best = c; }
      }
      spots.push(best);
    }
    const unit = Math.min(W, H) * (small ? 0.07 : 0.055);
    let a = 0; groups = []; anchors = [];
    spots.forEach((c, k) => {
      const n = 4 + ((rnd() * 3) | 0), stars = [{ x: c.x, y: c.y }], links = [];
      let dir = rnd() * 6.28;
      for (let i = 1; i < n; i++) {
        const from = i > 2 && rnd() < 0.3 ? (rnd() * (i - 1)) | 0 : i - 1;    // now and then a branch
        dir += (rnd() - 0.5) * 1.8;
        const len = unit * (0.8 + rnd() * 0.9);
        stars.push({ x: stars[from].x + Math.cos(dir) * len, y: stars[from].y + Math.sin(dir) * len });
        links.push([from, i]);
      }
      stars.forEach((s) => { s.mag = 0.6 + rnd() * 0.9; s.tw = rnd() * 6.28; s.i = a++; });
      groups.push({ stars, links, t: k / N });
    });
    // every constellation star finds its place on the outline, spread evenly around it
    const all = groups.flatMap((gr) => gr.stars);
    all.forEach((s, i) => { const o = outline[Math.floor((i / all.length) * outline.length)]; s.tx = o.x; s.ty = o.y; });

    // the body's light: specks sampled inside the silhouette, thicker along the spine and the edges
    const off = document.createElement("canvas"), ow = 300, oh = 300 * 1.0;
    off.width = ow; off.height = oh;
    const og = off.getContext("2d"), sc = oh * 0.98;
    smoothPath(og, OUT.map(([x, y]) => ({ x: ow / 2 + x * sc, y: 2 + y * sc })));
    og.fillStyle = "#fff"; og.fill();
    const data = og.getImageData(0, 0, ow, oh).data;
    const inside = (x, y) => { const px = Math.round(ow / 2 + x * sc), py = Math.round(2 + y * sc); return px >= 0 && py >= 0 && px < ow && py < oh && data[(py * ow + px) * 4 + 3] > 128; };
    const want = small ? 1300 : 2400;
    dust = [];
    for (let tries = 0; dust.length < want && tries < want * 40; tries++) {
      const x = (rnd() - 0.5) * 0.4, y = rnd();
      if (!inside(x, y)) continue;
      const spine = Math.exp(-(x * x) / 0.0012) * (y > 0.13 && y < 0.55 ? 1 : 0.4);
      const edge = !inside(x + 0.012, y) || !inside(x - 0.012, y) || !inside(x, y + 0.012) || !inside(x, y - 0.012) ? 1 : 0;
      if (rnd() > 0.35 + spine * 0.65 + edge * 0.5) continue;
      const src = all[(rnd() * all.length) | 0];
      const r = rnd();
      dust.push({ x: figure.ox + x * fh, y: figure.oy + y * fh, sx: src.x + (rnd() - 0.5) * unit, sy: src.y + (rnd() - 0.5) * unit,
        d: rnd() * 0.5, s: 0.4 + rnd() * rnd() * 1.4 + spine * 0.6, a: 0.35 + spine * 0.65 + edge * 0.25, tw: rnd() * 6.28,
        tint: r < 0.08 ? 1 : r < 0.13 ? 2 : 0, big: rnd() < 0.025 });
    }
    figure.outline = outline;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layout();
  }
  resize(); window.addEventListener("resize", resize);

  function star(x, y, r, a, img) {
    if (a <= 0.01) return;
    g.globalAlpha = a;
    const R = r * 7; g.drawImage(img || glowW, x - R, y - R, R * 2, R * 2);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, r * 0.6, 0, 6.283); g.fill();
  }

  let shown = false;
  function draw(u, t) {
    const on = u > 4.35 && u < 7.75;
    if (!on) { if (shown) { g.clearRect(0, 0, cv.width, cv.height); shown = false; } return; }
    shown = true;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const enter = ease(range(u, 4.45, 5.0)), exit = ease(range(u, 7.1, 7.6)), fade = 1 - exit;
    const chest = { x: figure.ox, y: figure.oy + figure.fh * 0.3 };
    const Z = 1 + exit * 2.6;                                   // the zoom through the chest at the end
    const zx = (x) => chest.x + (x - chest.x) * Z, zy = (y) => chest.y + (y - chest.y) * Z;

    // far stars
    g.fillStyle = "#E8EEFF";
    for (const st of field) {
      const a = enter * fade * (0.35 + 0.35 * Math.sin(t * st.sp + st.tw));
      g.globalAlpha = a; g.fillRect(zx(st.x * W), zy(st.y * H), st.s, st.s);
    }

    // constellations: each lights star by star and links up, then lets go and streams into the body
    const light = range(u, 4.85, 5.55), gather = range(u, 5.65, 6.35), lines = 1 - range(u, 5.6, 5.85);
    groups.forEach((gr) => {
      const k0 = gr.t * 0.55, kp = clamp((light - k0) / 0.45, 0, 1), n = gr.stars.length;
      // the links
      if (lines > 0) {
        g.strokeStyle = "rgba(205,218,255,0.55)"; g.lineWidth = 0.9;
        gr.links.forEach(([a, b], li) => {
          const f = clamp(kp * n - (b - 0.2), 0, 1); if (f <= 0) return;
          const A = gr.stars[a], B = gr.stars[b];
          g.globalAlpha = f * lines * fade;
          g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f); g.stroke();
        });
      }
      gr.stars.forEach((s, i) => {
        const vis = clamp(kp * n - i, 0, 1);
        const m = easeOut(clamp((gather - (s.i / 50) * 0.35) / 0.65, 0, 1));
        const x = s.x + (s.tx - s.x) * m, y = s.y + (s.ty - s.y) * m;
        const tw = 0.8 + 0.2 * Math.sin(t * 1.6 + s.tw);
        star(zx(x), zy(y), (1.3 + s.mag) * (1 - m * 0.45), vis * tw * fade * (1 - m * 0.4));
      });
    });

    // the body of light
    if (gather > 0) {
      const glow = ease(range(u, 6.15, 6.7));
      // a faint inner warmth
      g.globalAlpha = glow * 0.5 * fade;
      const grd = g.createRadialGradient(zx(chest.x), zy(chest.y), 0, zx(chest.x), zy(chest.y), figure.fh * 0.55 * Z);
      grd.addColorStop(0, "rgba(150,170,255,0.22)"); grd.addColorStop(1, "rgba(150,170,255,0)");
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      for (const p of dust) {
        const m = easeOut(clamp((gather - p.d) / 0.5, 0, 1)); if (m <= 0) continue;
        const x = zx(p.sx + (p.x - p.sx) * m), y = zy(p.sy + (p.y - p.sy) * m);
        const tw = 0.65 + 0.35 * Math.sin(t * 2.2 + p.tw);
        const a = Math.min(1, m * 1.5) * p.a * tw * fade;
        if (p.big || p.tint) { star(x, y, p.big ? 1.6 : 0.8, a * (p.big ? 1 : 0.7), p.tint === 1 ? glowB : p.tint === 2 ? glowR : glowW); continue; }
        g.globalAlpha = a; g.fillStyle = "#F2F5FF"; g.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
      // the soft lit outline, drawn round the body
      if (glow > 0) {
        const P = figure.outline.map((o) => ({ x: zx(o.x), y: zy(o.y) }));
        g.globalAlpha = glow * 0.85 * fade;
        g.strokeStyle = "rgba(240,244,255,0.9)"; g.lineWidth = small ? 1.4 : 1.8; g.lineJoin = "round";
        g.shadowColor = "rgba(210,225,255,1)"; g.shadowBlur = 18;
        smoothPath(g, P); g.stroke(); g.stroke();
        g.shadowBlur = 0;
        // the crown and the heart shine brightest
        star(zx(figure.ox), zy(figure.oy + figure.fh * 0.012), 3.2, glow * fade);
        star(zx(chest.x), zy(figure.oy + figure.fh * 0.25), 2.4, glow * 0.8 * fade);
      }
    }
    g.globalAlpha = 1;
  }
  return { draw };
}
