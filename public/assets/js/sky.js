/* Lifora home, chapter 2: a blank sky where stars appear one by one, drift into place and link up
   into the outline of a whole human body. Drawn on a 2D canvas over the 3D scene. Original work. */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);

// One side of a standing figure, front view, arms a little away from the body.
// x runs right from the centre line, y runs down from the top of the head; the figure is 1 tall.
const SIDE = [
  [0.036, 0.142], [0.062, 0.172], [0.105, 0.186], [0.142, 0.198], [0.166, 0.226], [0.176, 0.268], [0.183, 0.318],
  [0.192, 0.37], [0.203, 0.42], [0.217, 0.47], [0.231, 0.52], [0.246, 0.552], [0.252, 0.584], [0.243, 0.607],
  [0.226, 0.598], [0.214, 0.566], [0.205, 0.53], [0.19, 0.478], [0.174, 0.424], [0.16, 0.37], [0.144, 0.318],
  [0.128, 0.282], [0.122, 0.33], [0.112, 0.38], [0.107, 0.42], [0.116, 0.465], [0.131, 0.515], [0.132, 0.57],
  [0.126, 0.625], [0.117, 0.68], [0.108, 0.725], [0.103, 0.775], [0.097, 0.83], [0.092, 0.885], [0.09, 0.925],
  [0.104, 0.957], [0.093, 0.982], [0.06, 0.986], [0.047, 0.965], [0.046, 0.925], [0.043, 0.875], [0.04, 0.82],
  [0.036, 0.775], [0.033, 0.725], [0.026, 0.665], [0.016, 0.61], [0.0, 0.575]
];
// stars that sit on joints shine a little brighter
const JOINTS = new Set([3, 7, 12, 25, 31, 37]);

function outline() {
  const pts = [];
  // the head, from the left of the neck over the crown to the right
  const cx = 0, cy = 0.074, r = 0.066;
  for (let k = 0; k <= 12; k++) {
    const a = Math.PI * (0.64 + (k / 12) * 1.72);
    pts.push({ x: cx + Math.cos(a) * r * 0.86, y: cy + Math.sin(a) * r, joint: k === 6 });
  }
  SIDE.forEach(([x, y], i) => pts.push({ x, y, joint: JOINTS.has(i) }));
  for (let i = SIDE.length - 2; i >= 0; i--) pts.push({ x: -SIDE[i][0], y: SIDE[i][1], joint: JOINTS.has(i) });
  return pts;
}

export function createSky(stage, small) {
  const cv = document.createElement("canvas");
  cv.className = "sky"; cv.setAttribute("aria-hidden", "true");
  stage.insertBefore(cv, stage.querySelector(".mark"));
  const g = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1;
  let s0 = 3; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

  const field = Array.from({ length: small ? 150 : 280 }, () => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, s: 0.4 + rnd() * rnd() * 1.6, a: rnd(), tw: rnd() * 6.28, sp: 0.6 + rnd() * 2 }));
  const body = outline().map((p, i, all) => ({ ...p, sx: 0.12 + rnd() * 0.76, sy: 0.1 + rnd() * 0.75, a: rnd(), tw: rnd() * 6.28, i, n: all.length }));
  const N = body.length;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  resize(); window.addEventListener("resize", resize);

  let shown = false;
  function draw(u, t) {
    const on = u > 4.35 && u < 7.75;
    if (!on) { if (shown) { g.clearRect(0, 0, cv.width, cv.height); shown = false; } return; }
    shown = true;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    // the whole sky keeps moving gently towards you, then rushes past at the end
    const enter = ease(range(u, 4.45, 5.2)), exit = ease(range(u, 7.1, 7.6));
    const zoom = (0.35 + 0.65 * enter) * (1 + (u - 4.45) * 0.035) * (1 + exit * 2.4);
    const fade = (1 - exit);

    // the far field
    const R = Math.max(W, H) * 0.62;
    for (const st of field) {
      const vis = clamp((enter * 1.25 - st.a * 0.6) * 3, 0, 1) * fade;
      if (vis <= 0) continue;
      const x = cx + st.x * R * zoom, y = cy + st.y * R * zoom;
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * st.sp + st.tw);
      g.globalAlpha = vis * tw * 0.8;
      g.fillStyle = "#F2F4FF";
      g.beginPath(); g.arc(x, y, st.s * (1 + exit * 1.5), 0, 6.283); g.fill();
    }

    // the figure: as tall as the screen allows, never squeezed (phones get the same proportions)
    const fh = Math.min(H * (small ? 0.6 : 0.66), W * (small ? 1.3 : 1.1));
    const ox = cx, oy = H * (small ? 0.12 : 0.1);
    const appear = range(u, 4.9, 5.6), gather = range(u, 5.5, 6.25), link = range(u, 5.7, 6.55), whole = ease(range(u, 6.45, 6.8));
    const chest = { x: ox, y: oy + fh * 0.32 };
    const P = body.map((p) => {
      const m = ease(clamp((gather - (p.i / N) * 0.65) / 0.35, 0, 1));
      let x = (p.sx * W) * (1 - m) + (ox + p.x * fh) * m, y = (p.sy * H) * (1 - m) + (oy + p.y * fh) * m;
      // gentle drift while they wait
      x += Math.sin(t * 0.4 + p.tw) * 3 * (1 - m); y += Math.cos(t * 0.33 + p.tw) * 3 * (1 - m);
      // the zoom past at the end, through the chest
      x = chest.x + (x - chest.x) * (1 + exit * 2.4); y = chest.y + (y - chest.y) * (1 + exit * 2.4);
      return { x, y, vis: clamp((appear * 1.3 - p.a * 0.3) * 4, 0, 1) * fade, p };
    });

    // a faint warmth inside the body once it is whole
    if (whole > 0) {
      g.globalAlpha = whole * 0.55 * fade;
      const grd = g.createRadialGradient(chest.x, chest.y, 0, chest.x, chest.y, fh * 0.6);
      grd.addColorStop(0, "rgba(233,184,95,0.22)"); grd.addColorStop(1, "rgba(233,184,95,0)");
      g.fillStyle = grd;
      g.beginPath(); P.forEach((q, k) => (k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); g.fill();
    }

    // the links, drawn one after another around the body
    const L = link * N;
    if (L > 0) {
      g.lineCap = "round"; g.lineJoin = "round";
      g.strokeStyle = "#DCE6FF"; g.lineWidth = small ? 1 : 1.2;
      g.shadowColor = "rgba(190,210,255,0.9)"; g.shadowBlur = 8;
      g.globalAlpha = (0.55 + whole * 0.3) * fade;
      g.beginPath(); g.moveTo(P[0].x, P[0].y);
      const full = Math.floor(L);
      for (let k = 1; k <= Math.min(full, N); k++) { const q = P[k % N]; g.lineTo(q.x, q.y); }
      if (full < N) { const a = P[full], b = P[(full + 1) % N], f = L - full; g.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); }
      g.stroke();
      g.shadowBlur = 0;
    }

    // the stars themselves
    for (const q of P) {
      if (q.vis <= 0) continue;
      const tw = 0.75 + 0.25 * Math.sin(t * 1.7 + q.p.tw), r = (q.p.joint ? 2.4 : 1.5) * (small ? 0.9 : 1) * (1 + exit);
      const lit = q.p.i < L ? 1 : 0.7;
      g.globalAlpha = q.vis * tw * lit;
      const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 6);
      halo.addColorStop(0, "rgba(220,230,255,0.55)"); halo.addColorStop(1, "rgba(220,230,255,0)");
      g.fillStyle = halo; g.beginPath(); g.arc(q.x, q.y, r * 6, 0, 6.283); g.fill();
      g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(q.x, q.y, r, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }
  return { draw };
}
