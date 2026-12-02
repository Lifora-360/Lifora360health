/* Painted-light flower sprites for the Lifora valley. Drawn once at start-up on a canvas.
   Each cell stores shading, not colour: red = light on the petal, green = the flower's centre,
   alpha = shape. The shader tints each bloom, so 16 drawings give thousands of different flowers.
   Cells 0-11 are blooms, 12-15 are leaves. Original work. */
export const ATLAS_COLS = 4;

export function makeAtlas(size = 256) {
  const S = size, N = ATLAS_COLS, cv = document.createElement("canvas");
  cv.width = cv.height = S * N;
  const g = cv.getContext("2d");
  let s0 = 11; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const L = (v, c = 0) => `rgb(${Math.round(Math.max(0, Math.min(1, v)) * 255)},${c},0)`;
  const R = S * 0.42; // flower radius inside a cell, leaves room for rotation and blur

  // one petal from the centre outwards: dark at the base, bright mid-way, soft at the tip
  function petal(ang, len, wid, opt = {}) {
    const { base = 0.42, mid = 1, tip = 0.86, notch = 0, curl = 0, veins = 3, shade = 0.5, start = 0 } = opt;
    g.save(); g.rotate(ang);
    const l = len * R, w = wid * R, s = start * R;
    g.beginPath();
    g.moveTo(s, 0);
    g.bezierCurveTo(s + l * 0.25, -w * 0.9 + curl * w, l * 0.75, -w * 1.05, l * 0.93, -w * 0.38);
    if (notch) { g.quadraticCurveTo(l * 1.0, -w * 0.22, l * (1 - notch), 0); g.quadraticCurveTo(l * 1.0, w * 0.22, l * 0.93, w * 0.38); }
    else g.quadraticCurveTo(l * 1.07, 0, l * 0.93, w * 0.38);
    g.bezierCurveTo(l * 0.75, w * 1.05, s + l * 0.25, w * 0.9 + curl * w, s, 0);
    g.closePath();
    // shadow cast on whatever is underneath gives the layers depth
    g.shadowColor = `rgba(0,0,0,${shade})`; g.shadowBlur = S * 0.03; g.shadowOffsetX = -S * 0.006;
    const gr = g.createLinearGradient(s, 0, l, 0);
    gr.addColorStop(0, L(base)); gr.addColorStop(0.45, L(mid)); gr.addColorStop(1, L(tip));
    g.fillStyle = gr; g.fill();
    g.shadowColor = "transparent";
    // a lighter ridge down the middle and a few veins
    g.globalAlpha = 0.35; g.strokeStyle = L(mid * 1.08); g.lineWidth = S * 0.006;
    g.beginPath(); g.moveTo(s + l * 0.12, 0); g.quadraticCurveTo(l * 0.5, curl * w * 0.3, l * 0.9, 0); g.stroke();
    g.globalAlpha = 0.22; g.strokeStyle = L(base * 0.8); g.lineWidth = S * 0.0035;
    for (let v = 0; v < veins; v++) {
      const o = ((v + 1) / (veins + 1) - 0.5) * w * 1.3;
      g.beginPath(); g.moveTo(s + l * 0.1, o * 0.2); g.quadraticCurveTo(l * 0.5, o, l * 0.88, o * 0.7); g.stroke();
    }
    // edges catch a little less light
    g.globalAlpha = 0.3; g.strokeStyle = L(base * 0.7); g.lineWidth = S * 0.005; g.stroke();
    g.globalAlpha = 1; g.restore();
  }

  // the centre: green channel marks it, red is its own shading, with grains of pollen
  function centre(rad, dark = false, grains = 60) {
    const cr = rad * R;
    const gr = g.createRadialGradient(-cr * 0.25, -cr * 0.25, 0, 0, 0, cr);
    gr.addColorStop(0, L(dark ? 0.35 : 1, 255)); gr.addColorStop(1, L(dark ? 0.12 : 0.45, 255));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, cr, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < grains; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * cr * 1.05;
      g.fillStyle = L(dark ? 0.2 + r() * 0.3 : 0.6 + r() * 0.4, 255);
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, S * (0.004 + r() * 0.006), 0, Math.PI * 2); g.fill();
    }
  }

  function cell(i, draw) {
    g.save(); g.translate((i % N) * S + S / 2, ((i / N) | 0) * S + S / 2);
    g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip();
    draw(); g.restore();
  }

  // daisies and cosmos: many slim petals
  [[9, 0.2, 0.24], [13, 0.14, 0.2], [17, 0.11, 0.17]].forEach(([n, w, c], k) => cell(k, () => {
    const off = r() * 6;
    for (let layer = 0; layer < 2; layer++)
      for (let j = 0; j < n; j++) {
        const a = off + (j + layer * 0.5) / n * Math.PI * 2 + (r() - 0.5) * 0.12;
        petal(a, (0.88 + r() * 0.12) * (layer ? 0.92 : 1), w * (0.85 + r() * 0.3), { base: 0.5, mid: 0.98, tip: 0.9, veins: 2, notch: k === 0 ? 0.08 : 0, shade: 0.35 });
      }
    centre(c, false, 90);
  }));
  // five broad, notched petals (phlox, primrose)
  [3, 4].forEach((idx, k) => cell(idx, () => {
    const off = r() * 6;
    for (let j = 0; j < 5; j++) petal(off + j / 5 * Math.PI * 2, 0.92, 0.6 + k * 0.08, { base: 0.38, mid: 0.95, tip: 0.88, notch: 0.12, veins: 5, shade: 0.4 });
    centre(0.1, false, 14);
  }));
  // ruffled, layered blooms (ranunculus, garden rose): darker towards the heart
  [5, 6].forEach((idx, k) => cell(idx, () => {
    const layers = 5 + k;
    for (let ly = 0; ly < layers; ly++) {
      const n = 6 + ((r() * 3) | 0), f = 1 - ly / layers, off = r() * 6;
      for (let j = 0; j < n; j++)
        petal(off + j / n * Math.PI * 2, 0.25 + 0.72 * f, 0.55 + 0.2 * f, { base: 0.25 + 0.3 * f, mid: 0.55 + 0.45 * f, tip: 0.6 + 0.4 * f, veins: 2, curl: 0.25, shade: 0.6 });
    }
    centre(0.05, true, 6);
  }));
  // clusters of tiny florets (verbena, alyssum, lantana)
  [7, 8].forEach((idx, k) => cell(idx, () => {
    const count = k ? 26 : 18;
    const pts = [];
    for (let j = 0; j < count; j++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.68; pts.push([Math.cos(a) * d, Math.sin(a) * d, d]); }
    pts.sort((a, b) => b[2] - a[2]);
    for (const [x, y, d] of pts) {
      g.save(); g.translate(x * R, y * R); g.scale(0.3, 0.3);
      const off = r() * 6, lift = 0.75 + (1 - d) * 0.3;
      for (let j = 0; j < (k ? 4 : 5); j++) petal(off + j / (k ? 4 : 5) * Math.PI * 2, 0.95, 0.75, { base: 0.4 * lift, mid: 0.95 * lift, tip: 0.85 * lift, notch: 0.1, veins: 0, shade: 0.5 });
      centre(0.14, false, 3);
      g.restore();
    }
  }));
  // a cup seen from the side (tulip): drawn upright, never rotated
  cell(9, () => {
    g.translate(0, R * 0.55);
    for (const [a, w, lum] of [[-1.85, 0.42, 0.62], [-1.29, 0.42, 0.66], [-1.57, 0.46, 1]])
      petal(a, 1.1, w, { base: 0.3, mid: lum, tip: lum * 0.92, veins: 4, curl: 0.15, shade: 0.55, start: 0 });
  });
  // poppy: four wide, crinkled petals and a dark heart
  cell(10, () => {
    const off = r() * 6;
    for (let j = 0; j < 4; j++) petal(off + j / 4 * Math.PI * 2, 0.95, 0.95, { base: 0.3, mid: 0.92, tip: 0.85, veins: 9, shade: 0.5 });
    centre(0.2, true, 30);
  });
  // cosmos with toothed tips
  cell(11, () => {
    const off = r() * 6;
    for (let j = 0; j < 8; j++) petal(off + j / 8 * Math.PI * 2, 0.95, 0.4, { base: 0.45, mid: 1, tip: 0.9, notch: 0.06, veins: 4, shade: 0.4 });
    centre(0.17, false, 70);
  });

  // leaves: a pointed leaf with veins, a second leaf, grass blades, and a three-leaf sprig
  function leaf(ang, len, wid, lum = 1) {
    g.save(); g.rotate(ang);
    const l = len * R, w = wid * R;
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.3, -w, l * 0.75, -w * 0.8, l, 0);
    g.bezierCurveTo(l * 0.75, w * 0.8, l * 0.3, w, 0, 0); g.closePath();
    const gr = g.createLinearGradient(0, -w, 0, w);
    gr.addColorStop(0, L(0.95 * lum)); gr.addColorStop(0.5, L(0.75 * lum)); gr.addColorStop(1, L(0.45 * lum));
    g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = S * 0.025;
    g.fillStyle = gr; g.fill(); g.shadowColor = "transparent";
    g.strokeStyle = L(1.0 * lum); g.globalAlpha = 0.5; g.lineWidth = S * 0.007;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.95, 0); g.stroke();
    g.globalAlpha = 0.3; g.lineWidth = S * 0.004;
    for (let v = 1; v < 7; v++) { const x = l * v / 7; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + l * 0.1, -w * 0.6 * Math.sin(Math.PI * v / 7)); g.moveTo(x, 0); g.lineTo(x + l * 0.1, w * 0.6 * Math.sin(Math.PI * v / 7)); g.stroke(); }
    g.globalAlpha = 1; g.restore();
  }
  cell(12, () => { g.translate(-R * 0.9, 0); leaf(0, 1.8, 0.42); });
  cell(13, () => { g.translate(-R * 0.8, R * 0.2); leaf(-0.2, 1.65, 0.55, 0.85); });
  cell(14, () => {
    g.translate(0, R);
    for (let j = 0; j < 9; j++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.1, l = (1.2 + r() * 0.75) * R, w = S * (0.025 + r() * 0.02), bend = (r() - 0.5) * R * 0.6;
      g.save(); g.rotate(a + Math.PI / 2);
      g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(bend, -l * 0.6, bend * 1.4, -l); g.quadraticCurveTo(bend + w * 0.4, -l * 0.6, w, 0); g.closePath();
      const gr = g.createLinearGradient(0, 0, 0, -l); gr.addColorStop(0, L(0.35)); gr.addColorStop(1, L(0.9 + r() * 0.1));
      g.fillStyle = gr; g.fill(); g.restore();
    }
  });
  cell(15, () => { for (let j = 0; j < 3; j++) leaf(-Math.PI / 2 + (j - 1) * 0.9, 0.95, 0.38, 0.8 + j * 0.1); });

  // fine grain so nothing looks flat or printed
  const img = g.getImageData(0, 0, cv.width, cv.height), d = img.data;
  for (let p = 0; p < d.length; p += 4) if (d[p + 3]) {
    const n = 0.9 + r() * 0.2; d[p] = Math.min(255, d[p] * n);
  }
  g.putImageData(img, 0, 0);
  return cv;
}
