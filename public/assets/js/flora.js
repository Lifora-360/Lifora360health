/* Lifora flora: petals, flower hearts and leaves modelled in code (original work, built on three.js). */
import * as THREE from "./vendor/three.module.min.js";
/* ================= modelling ================= */
// A shape is built into plain arrays: position, tone (x = light along the petal, y = 1 for the flower's heart), index.
export function Shape() { return { p: [], t: [], i: [] }; }

// One petal (or leaf) as a curved strip. Lies along +x, opens upwards (+y).
export function petal(S, o) {
  const { len = 0.5, wid = 0.15, cup = 0.1, curl = 0.25, lift = 0.15, yaw = 0, start = 0.04, round = 0.5,
    t0 = 0.45, t1 = 1, nu = 4, nv = 2, crease = 0, droop = 0, mid = false } = o;
  const base = S.p.length / 3, cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lift), sl = Math.sin(lift);
  for (let a = 0; a <= nu; a++) {
    const u = a / nu, w = wid * Math.pow(Math.max(0, Math.sin(Math.PI * (0.06 + 0.94 * u))), round);
    for (let b = 0; b <= nv * 2; b++) {
      const v = b / nv - 1;
      let x = start + u * len, z = v * w;
      let y = cup * u * u * len + curl * v * v * w + crease * Math.abs(v) * w - droop * u * u * len;
      const x2 = x * cl - y * sl, y2 = x * sl + y * cl;          // lift the petal off the flat
      S.p.push(x2 * cy - z * sy, y2, x2 * sy + z * cy);          // turn it round the heart
      const along = t0 + (t1 - t0) * Math.min(1, u * 1.8) - 0.12 * Math.max(0, u - 0.8);
      S.t.push(mid ? along * (0.75 + 0.35 * (1 - Math.abs(v))) : along * (1 - 0.18 * Math.abs(v)), 0);
    }
  }
  const row = nv * 2 + 1;
  for (let a = 0; a < nu; a++) for (let b = 0; b < nv * 2; b++) {
    const q = base + a * row + b;
    S.i.push(q, q + 1, q + row, q + 1, q + row + 1, q + row);
  }
}

// The heart of a flower: a low dome.
export function heart(S, r, h, y0 = 0.02, dark = false, rings = 3, segs = 9) {
  const base = S.p.length / 3;
  S.p.push(0, y0 + h, 0); S.t.push(dark ? 0.35 : 1, 1);
  for (let a = 1; a <= rings; a++) {
    const f = a / rings, rr = r * Math.sin(f * Math.PI / 2), yy = y0 + h * Math.cos(f * Math.PI / 2);
    for (let b = 0; b < segs; b++) {
      const ang = b / segs * Math.PI * 2;
      S.p.push(Math.cos(ang) * rr, yy, Math.sin(ang) * rr); S.t.push((dark ? 0.3 : 0.95) - f * 0.3, 1);
    }
  }
  for (let b = 0; b < segs; b++) S.i.push(base, base + 1 + (b + 1) % segs, base + 1 + b);
  for (let a = 1; a < rings; a++) for (let b = 0; b < segs; b++) {
    const q = base + 1 + (a - 1) * segs, n = (b + 1) % segs;
    S.i.push(q + b, q + n, q + segs + b, q + n, q + segs + n, q + segs + b);
  }
}

export function moved(S, fn) { const from = S.p.length; fn(); return from; }
export function shift(S, from, dx, dy, dz, sc = 1) { for (let k = from; k < S.p.length; k += 3) { S.p[k] = S.p[k] * sc + dx; S.p[k + 1] = S.p[k + 1] * sc + dy; S.p[k + 2] = S.p[k + 2] * sc + dz; } }

export function toGeometry(S) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(S.p, 3));
  g.setAttribute("tone", new THREE.Float32BufferAttribute(S.t, 2));
  g.setIndex(S.i); g.computeVertexNormals();
  return g;
}

export function makeFlowers(lite) {
  const tiny = lite === 2, nu = tiny ? 2 : lite ? 3 : 4, nv = 1, R = (n) => Array.from({ length: n }, (_, k) => k / n * Math.PI * 2);
  const types = [];
  // daisy: many slim petals, golden dome
  types.push(() => { const S = Shape(); R(tiny ? 9 : lite ? 12 : 16).forEach((a, k) => petal(S, { yaw: a + (k % 2) * 0.1, len: 0.46, wid: 0.06, cup: 0.05, lift: 0.12 + (k % 2) * 0.08, round: 0.4, nu, nv: 1 })); heart(S, 0.13, 0.07); return S; });
  // cosmos: eight broad petals, gently cupped
  types.push(() => { const S = Shape(); R(8).forEach((a) => petal(S, { yaw: a, len: 0.46, wid: 0.14, cup: 0.1, curl: 0.35, lift: 0.2, round: 0.35, nu, nv })); heart(S, 0.1, 0.06); return S; });
  // viola / phlox: five round petals, flat face
  types.push(() => { const S = Shape(); R(5).forEach((a) => petal(S, { yaw: a, len: 0.4, wid: 0.2, cup: 0.02, curl: 0.2, lift: 0.08, round: 0.25, t0: 0.3, nu, nv })); heart(S, 0.05, 0.03); return S; });
  // buttercup / poppy: a bowl of five petals, dark heart
  types.push(() => { const S = Shape(); R(5).forEach((a) => petal(S, { yaw: a, len: 0.42, wid: 0.24, cup: 0.25, curl: 0.4, lift: 0.55, round: 0.25, t0: 0.35, nu, nv })); heart(S, 0.1, 0.07, 0.02, true); return S; });
  // ranunculus: rings of cupped petals that close towards the middle
  types.push(() => {
    const S = Shape(), rings = tiny ? 2 : lite ? 3 : 4;
    for (let r = 0; r < rings; r++) { const f = 1 - r / rings; R(7).forEach((a) => petal(S, { yaw: a + r * 0.45, len: 0.18 + 0.26 * f, wid: 0.15 + 0.06 * f, cup: 0.3, curl: 0.5, lift: 0.35 + (1 - f) * 0.9, round: 0.3, t0: 0.25 + 0.3 * f, t1: 0.65 + 0.35 * f, nu: 3, nv: 1 })); }
    heart(S, 0.05, 0.05, 0.08, true, 2, 6); return S;
  });
  // aster: two rings of fine petals
  types.push(() => { const S = Shape(); R(tiny ? 10 : lite ? 14 : 22).forEach((a, k) => petal(S, { yaw: a, len: 0.44 - (k % 2) * 0.06, wid: 0.035, cup: 0.08, lift: 0.18 + (k % 2) * 0.15, round: 0.5, nu: 3, nv: 1 })); heart(S, 0.1, 0.05); return S; });
  // alyssum / verbena: a dome of tiny four-petal florets
  types.push(() => {
    const S = Shape(), n = tiny ? 5 : lite ? 7 : 10;
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996, d = Math.sqrt((k + 0.5) / n) * 0.36, y = 0.12 * (1 - (d / 0.36) ** 2);
      const from = moved(S, () => { R(4).forEach((b) => petal(S, { yaw: b + k, len: 0.13, wid: 0.07, cup: 0.04, lift: 0.15, round: 0.3, nu: 2, nv: 1 })); heart(S, 0.025, 0.015, 0.01, false, 1, 5); });
      shift(S, from, Math.cos(a) * d, y, Math.sin(a) * d);
    }
    return S;
  });
  // star flower (lily-like): six pointed, recurved petals
  types.push(() => { const S = Shape(); R(6).forEach((a) => petal(S, { yaw: a, len: 0.5, wid: 0.11, cup: -0.06, curl: 0.3, lift: 0.5, round: 0.7, t0: 0.5, nu, nv })); heart(S, 0.06, 0.12, 0.0, false, 2, 6); return S; });
  return types.map((f) => toGeometry(f()));
}

export function makeLeaves() {
  const L = (o) => { const S = Shape(); petal(S, { start: 0, t0: 0.55, t1: 1, round: 0.6, crease: 0.35, curl: 0, cup: 0, mid: true, nu: 4, nv: 1, ...o }); return toGeometry(S); };
  return [L({ len: 1, wid: 0.3, droop: 0.25 }), L({ len: 1, wid: 0.42, droop: 0.15 }), L({ len: 1, wid: 0.18, droop: 0.35, round: 0.8 })];
}

export function makeDome() {
  const g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const n = g.attributes.position.count, t = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) t[k * 2] = 0.35 + 0.4 * g.attributes.position.getY(k);
  g.setAttribute("tone", new THREE.BufferAttribute(t, 2));
  return g;
}

