/* Lifora home: the name and the tagline gather out of the garden. Specks of flower colour rise from the
   valley and settle into the letters as you scroll, then the real type takes over. Original work. */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (x) => 1 - Math.pow(1 - x, 3);
const COLS = ["#F2667E", "#FF8A4C", "#9B6CF2", "#FFC53D", "#F7E6D4", "#E0397D", "#5FC8F0", "#C9A6FF"];

export function createNameFx(stage, els) {
  const cv = document.createElement("canvas");
  cv.className = "name-fx"; cv.setAttribute("aria-hidden", "true");
  stage.appendChild(cv);
  const g = cv.getContext("2d");
  let W = 1, H = 1, dpr = 1, sets = [];

  function sample(el, step) {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    if (!r.width) return [];
    const cs = getComputedStyle(el), w = Math.ceil(r.width), h = Math.ceil(r.height);
    const off = document.createElement("canvas"); off.width = w; off.height = h;
    const o = off.getContext("2d");
    o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#fff";
    o.fillText(el.textContent.trim(), w / 2, h / 2 + parseFloat(cs.fontSize) * 0.04);
    const d = o.getImageData(0, 0, w, h).data, pts = [];
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      if (d[(y * w + x) * 4 + 3] < 120) continue;
      const sx = rnd() * W, sy = H * (0.7 + rnd() * 0.45);
      pts.push({ tx: r.left - s.left + x, ty: r.top - s.top + y, sx, sy, cx: sx + (rnd() - 0.5) * W * 0.3, cy: (r.top - s.top) + (rnd() - 0.2) * H * 0.35,
        delay: rnd() * 0.45, size: 1 + rnd() * 1.6, rot: rnd() * 6.28, col: COLS[(rnd() * COLS.length) | 0] });
    }
    return pts;
  }
  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    // measure the type where it rests, without any scroll styling on it
    sets = els.map((el) => { const op = el.style.opacity, tr = el.style.transform; el.style.transform = "none"; const pts = sample(el, W < 600 ? 2 : 3); el.style.transform = tr; el.style.opacity = op; return pts; });
  }

  let last = [-1, -1], ready = false;
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { build(); ready = true; last = [-1, -1]; });
  window.addEventListener("resize", () => { if (ready) { build(); last = [-1, -1]; } });

  // progress per element: 0 scattered in the garden, 1 settled into the letters
  function draw(ps, fade) {
    if (!ready) return;
    if (ps[0] === last[0] && ps[1] === last[1] && fade === last[2]) return;
    last = [ps[0], ps[1], fade];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    sets.forEach((pts, k) => {
      const p = ps[k];
      if (p <= 0 || p >= 1) return;
      for (const q of pts) {
        const u = clamp((p - q.delay) / 0.55, 0, 1);
        if (u <= 0) continue;
        const e = ease(u), a1 = 1 - e;
        const x = a1 * a1 * q.sx + 2 * a1 * e * q.cx + e * e * q.tx;
        const y = a1 * a1 * q.sy + 2 * a1 * e * q.cy + e * e * q.ty;
        // a petal of flower colour that pales to the colour of the type as it lands
        g.globalAlpha = Math.min(1, u * 3) * (1 - clamp((p - 0.9) / 0.1, 0, 1)) * fade;
        g.fillStyle = e > 0.85 ? "#F3F1EC" : q.col;
        const s = q.size * (1.6 - e * 0.8);
        g.beginPath(); g.ellipse(x, y, s, s * 0.6, q.rot + (1 - e) * 4, 0, 6.283); g.fill();
      }
    });
    g.globalAlpha = 1;
  }
  return { draw };
}
