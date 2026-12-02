/* Lifora opening, 3D edition: a night garden of real 3D flowers on leafy mounds either side of a
   winding path. The cursor is a warm lamp that lights the petals it passes over. Scroll turns it
   to dawn. Original work, built on three.js. Flowers, leaves and bushes are all modelled in code. */
import * as THREE from "./vendor/three.module.min.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { ShaderPass } from "./vendor/postprocessing/ShaderPass.js";
import { playIntro } from "./intro.js";

const opening = document.querySelector(".opening");
const stage = opening && opening.querySelector(".stage");
const canvas = stage && stage.querySelector("canvas");
const mark = stage && stage.querySelector(".mark");
const dawn = stage && stage.querySelector(".dawn");

function fail() { if (window.__liforaValleyFail) window.__liforaValleyFail(); }
const gaveUp = window.__liforaValleyFail && window.__liforaValleyFail.done;
try { if (canvas && !gaveUp && canvas.isConnected) start(); } catch (e) { console.error(e); fail(); }

/* ================= modelling ================= */
// A shape is built into plain arrays: position, tone (x = light along the petal, y = 1 for the flower's heart), index.
function Shape() { return { p: [], t: [], i: [] }; }

// One petal (or leaf) as a curved strip. Lies along +x, opens upwards (+y).
function petal(S, o) {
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
function heart(S, r, h, y0 = 0.02, dark = false, rings = 3, segs = 9) {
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

function moved(S, fn) { const from = S.p.length; fn(); return from; }
function shift(S, from, dx, dy, dz, sc = 1) { for (let k = from; k < S.p.length; k += 3) { S.p[k] = S.p[k] * sc + dx; S.p[k + 1] = S.p[k + 1] * sc + dy; S.p[k + 2] = S.p[k + 2] * sc + dz; } }

function toGeometry(S) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(S.p, 3));
  g.setAttribute("tone", new THREE.Float32BufferAttribute(S.t, 2));
  g.setIndex(S.i); g.computeVertexNormals();
  return g;
}

function makeFlowers(lite) {
  const nu = lite ? 3 : 4, nv = 1, R = (n) => Array.from({ length: n }, (_, k) => k / n * Math.PI * 2);
  const types = [];
  // daisy: many slim petals, golden dome
  types.push(() => { const S = Shape(); R(lite ? 12 : 16).forEach((a, k) => petal(S, { yaw: a + (k % 2) * 0.1, len: 0.46, wid: 0.06, cup: 0.05, lift: 0.12 + (k % 2) * 0.08, round: 0.4, nu, nv: 1 })); heart(S, 0.13, 0.07); return S; });
  // cosmos: eight broad petals, gently cupped
  types.push(() => { const S = Shape(); R(8).forEach((a) => petal(S, { yaw: a, len: 0.46, wid: 0.14, cup: 0.1, curl: 0.35, lift: 0.2, round: 0.35, nu, nv })); heart(S, 0.1, 0.06); return S; });
  // viola / phlox: five round petals, flat face
  types.push(() => { const S = Shape(); R(5).forEach((a) => petal(S, { yaw: a, len: 0.4, wid: 0.2, cup: 0.02, curl: 0.2, lift: 0.08, round: 0.25, t0: 0.3, nu, nv })); heart(S, 0.05, 0.03); return S; });
  // buttercup / poppy: a bowl of five petals, dark heart
  types.push(() => { const S = Shape(); R(5).forEach((a) => petal(S, { yaw: a, len: 0.42, wid: 0.24, cup: 0.25, curl: 0.4, lift: 0.55, round: 0.25, t0: 0.35, nu, nv })); heart(S, 0.1, 0.07, 0.02, true); return S; });
  // ranunculus: rings of cupped petals that close towards the middle
  types.push(() => {
    const S = Shape(), rings = lite ? 3 : 4;
    for (let r = 0; r < rings; r++) { const f = 1 - r / rings; R(7).forEach((a) => petal(S, { yaw: a + r * 0.45, len: 0.18 + 0.26 * f, wid: 0.15 + 0.06 * f, cup: 0.3, curl: 0.5, lift: 0.35 + (1 - f) * 0.9, round: 0.3, t0: 0.25 + 0.3 * f, t1: 0.65 + 0.35 * f, nu: 3, nv: 1 })); }
    heart(S, 0.05, 0.05, 0.08, true, 2, 6); return S;
  });
  // aster: two rings of fine petals
  types.push(() => { const S = Shape(); R(lite ? 14 : 22).forEach((a, k) => petal(S, { yaw: a, len: 0.44 - (k % 2) * 0.06, wid: 0.035, cup: 0.08, lift: 0.18 + (k % 2) * 0.15, round: 0.5, nu: 3, nv: 1 })); heart(S, 0.1, 0.05); return S; });
  // alyssum / verbena: a dome of tiny four-petal florets
  types.push(() => {
    const S = Shape(), n = lite ? 7 : 10;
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

function makeLeaves() {
  const L = (o) => { const S = Shape(); petal(S, { start: 0, t0: 0.55, t1: 1, round: 0.6, crease: 0.35, curl: 0, cup: 0, mid: true, nu: 4, nv: 1, ...o }); return toGeometry(S); };
  return [L({ len: 1, wid: 0.3, droop: 0.25 }), L({ len: 1, wid: 0.42, droop: 0.15 }), L({ len: 1, wid: 0.18, droop: 0.35, round: 0.8 })];
}

function makeDome() {
  const g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const n = g.attributes.position.count, t = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) t[k * 2] = 0.35 + 0.4 * g.attributes.position.getY(k);
  g.setAttribute("tone", new THREE.BufferAttribute(t, 2));
  return g;
}

/* ================= the scene ================= */
function start() {
  const small = window.matchMedia("(max-width: 820px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.5);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const sky = document.createElement("canvas"); sky.width = 2; sky.height = 256;
  const sg = sky.getContext("2d"), grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#010202"); grad.addColorStop(0.5, "#040705"); grad.addColorStop(1, "#060a06");
  sg.fillStyle = grad; sg.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  camera.position.set(0, 1.9, 0);
  camera.rotation.order = "YXZ";

  const DEPTH = 64, WIDTH = small ? 6.5 : 9, GLADE_AHEAD = small ? 4.2 : 4.6;
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const C = { violet: [0.5, 0.3, 0.98], yellow: [1.0, 0.78, 0.1], orange: [1.0, 0.38, 0.08], coral: [1.0, 0.48, 0.38], pink: [1.0, 0.38, 0.6], magenta: [0.88, 0.16, 0.5], white: [1.0, 0.92, 0.84], blue: [0.38, 0.45, 1.0] };
  const drifts = [[C.violet, C.yellow], [C.orange, C.coral, C.yellow], [C.pink, C.violet, C.white], [C.yellow, C.orange], [C.magenta, C.pink, C.white], [C.violet, C.blue, C.white], [C.orange, C.pink]];
  const greens = [[0.09, 0.2, 0.08], [0.14, 0.27, 0.1], [0.06, 0.14, 0.06], [0.18, 0.3, 0.11], [0.1, 0.23, 0.14]];

  const TAU = Math.PI * 2;
  const pathX = (s) => { const q = (s / DEPTH) * TAU; return 2.6 * Math.sin(q * 2) + 1.0 * Math.sin(q * 3 + 1); };
  // start where the path runs straight ahead
  let best = 0, bestErr = 1e9;
  for (let k = 0; k < DEPTH; k += 0.25) { const sc0 = (((DEPTH - 6 - k) % DEPTH) + DEPTH) % DEPTH, e = Math.abs(pathX(sc0 - 7) - pathX(sc0)) + Math.abs(pathX(sc0 - 14) - pathX(sc0)); if (e < bestErr) { bestErr = e; best = k; } }
  // a dark clearing opens where the camera first looks down, so the name sits in it with flower beds all round
  const GLADE = ((((DEPTH - 6 - best) - GLADE_AHEAD) % DEPTH) + DEPTH) % DEPTH;
  const wrapD = (a, b) => { let d = Math.abs(a - b) % DEPTH; return Math.min(d, DEPTH - d); };
  const gapAt = (z) => (small ? 0.5 : 0.7) + (small ? 0.85 : 1.5) * Math.exp(-Math.pow(wrapD(z, GLADE) / (small ? 2.2 : 2.0), 2));

  // bushes: soft mounds either side of a winding dark path
  const bushes = [];
  const nBush = small ? 520 : 1000;
  for (let b = 0; b < nBush; b++) {
    let x = (rnd() * 2 - 1) * WIDTH;
    const r = 0.55 + rnd() * 0.8, z = rnd() * DEPTH, h = 0.05 + rnd() * 0.16, gap = gapAt(z);
    // keep the path and the clearing open: the bush's edge, not its centre, stops at the gap
    if (Math.abs(x) < gap + r * 0.6) x = Math.sign(x || 1) * (gap + r * 0.6 + rnd() * 0.5);
    const di = (((Math.sin(x * 0.21 + z * 0.13) + Math.sin(z * 0.27 - x * 0.09)) * 1.75 + 3.5) | 0) % drifts.length;
    bushes.push({ x, z, r, h, drift: drifts[di], bloom: rnd() < 0.97 });
  }
  const surface = (bu, frac) => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * frac;
    const x = bu.x + Math.cos(a) * d * bu.r, z = (((bu.z + Math.sin(a) * d * bu.r) % DEPTH) + DEPTH) % DEPTH;
    return { x, z, y: bu.h * Math.sqrt(Math.max(0, 1 - d * d)), a, d };
  };

  // instance buffers: offset (x, height, z), params (scale, yaw, tilt, seed), colour
  function batch(geo, n, fill, kind) {
    const off = new Float32Array(n * 3), par = new Float32Array(n * 4), col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) fill(k, off, par, col);
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = geo.index; ig.attributes.position = geo.attributes.position; ig.attributes.normal = geo.attributes.normal; ig.attributes.tone = geo.attributes.tone;
    ig.setAttribute("aOffset", new THREE.InstancedBufferAttribute(off, 3));
    ig.setAttribute("aParams", new THREE.InstancedBufferAttribute(par, 4));
    ig.setAttribute("aColor", new THREE.InstancedBufferAttribute(col, 3));
    ig.instanceCount = n;
    const m = new THREE.Mesh(ig, kind === 0 ? flowerMat : foliageMat); m.frustumCulled = false; m.userData.full = n; scene.add(m);
  }

  const uniforms = {
    uTime: { value: 0 }, uTravel: { value: 0 }, uDepth: { value: DEPTH }, uCamX: { value: 0 },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseOn: { value: 0 }, uAspect: { value: 1 },
    uLamp: { value: new THREE.Vector3(0, -50, 0) }, uGrow: { value: 0 }, uDisperse: { value: 0 }
  };
  const vert = `
    uniform float uTime, uTravel, uDepth, uCamX, uMouseOn, uAspect, uGrow, uDisperse;
    uniform vec2 uMouse; uniform vec3 uLamp;
    attribute vec3 aOffset; attribute vec4 aParams; attribute vec3 aColor; attribute vec2 tone;
    varying vec3 vColor, vWorld, vNormal; varying vec2 vTone; varying float vFog, vGlow, vSeed;
    const float TAU = 6.2831853;
    float path(float s) { float q = s / uDepth * TAU; return 2.6 * sin(q * 2.0) + 1.0 * sin(q * 3.0 + 1.0); }
    float ground(float x, float zb) { float zp = zb / uDepth * TAU; return -1.1 + 0.3 * (sqrt(x * x + 0.8) - 0.9) + 0.18 * sin(zp * 3.0 + x * 0.21) + 0.1 * sin(zp * 5.0 - x * 0.37); }
    mat3 orient(float yaw, float tilt) {
      float cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
      mat3 t = mat3(ct, st, 0.0, -st, ct, 0.0, 0.0, 0.0, 1.0);    // tip along x, up or down
      mat3 y = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);   // turn round the vertical
      return y * t;
    }
    void main() {
      float scale = aParams.x, seed = aParams.w;
      float grow = smoothstep(seed * 0.6, seed * 0.6 + 0.4, uGrow);
      mat3 R = orient(aParams.y, aParams.z);
      float shrink = 1.0 - uDisperse * 0.55;
      vec3 lp = R * (position * scale * grow * shrink);
      // a little breeze, more at the tips
      lp.x += sin(uTime * 0.9 + seed * TAU + aOffset.z) * 0.012 * max(0.0, position.y + length(position.xz)) * scale * 2.0;
      float zb = aOffset.z;
      vec3 w = vec3(aOffset.x + path(zb) - uCamX, ground(aOffset.x, mod(zb, uDepth)) + aOffset.y, mod(zb + uTravel, uDepth) - uDepth + 6.0) + lp;
      vWorld = w; vNormal = R * normal; vColor = aColor; vTone = tone; vSeed = seed;
      vec4 mv = viewMatrix * vec4(w, 1.0);
      vFog = exp(-max(0.0, -mv.z - 3.0) * 0.06) * smoothstep(0.3, 1.2, -mv.z);
      vec4 p = projectionMatrix * mv;
      vec2 ndc = p.xy / p.w;
      vec2 d = ndc - uMouse; d.x *= uAspect;
      vGlow = exp(-dot(d, d) / 0.05) * uMouseOn;
      // flowers part around the logo as whole plants, so nothing stretches or tears
      vec3 cw = w - lp;
      vec4 cp = projectionMatrix * viewMatrix * vec4(cw, 1.0);
      vec2 cndc = cp.xy / max(cp.w, 0.05);
      vec2 out2 = normalize(cndc + vec2(0.0001)) * (0.35 + seed * 0.6) * uDisperse;
      ndc += out2 + vec2(0.0, uDisperse * (0.1 + seed * 0.25));
      p.xy = ndc * p.w;
      gl_Position = p;
    }`;
  const frag = (flower) => `
    uniform vec3 uLamp; uniform float uMouseOn;
    varying vec3 vColor, vWorld, vNormal; varying vec2 vTone; varying float vFog, vGlow, vSeed;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(cameraPosition - vWorld);
      float facing = dot(N, V);
      if (facing < 0.0) N = -N;
      vec3 moonDir = normalize(vec3(-0.35, 1.0, 0.45));
      float moon = 0.28 + 0.72 * max(dot(N, moonDir), 0.0);
      vec3 Ld = uLamp - vWorld; float ld = length(Ld); vec3 L = Ld / ld;
      float wrap = ${flower ? "0.45" : "0.2"};
      float lamp = (max(dot(N, L), 0.0) * (1.0 - wrap) + wrap) / (1.0 + ld * ld * 0.9) * uMouseOn;
      vec3 base = vColor * (0.2 + 0.95 * vTone.x);
      ${flower ? `vec3 heart = mix(vec3(1.0, 0.72, 0.18), vec3(0.32, 0.18, 0.06), step(0.62, fract(vSeed * 13.0)) * step(vTone.x, 0.5));
      base = mix(base, heart * (0.4 + 0.8 * vTone.x), vTone.y);` : ""}
      vec3 warm = vec3(1.0, 0.72, 0.42);
      vec3 cool = vec3(0.62, 0.72, 0.95);
      float spec = pow(max(dot(reflect(-L, N), V), 0.0), 18.0) * lamp * ${flower ? "0.6" : "1.2"};
      vec3 lit = base * (cool * moon * ${flower ? "0.5" : "0.3"} + warm * lamp * ${flower ? "4.5" : "1.6"}) + warm * spec;
      ${flower ? "lit += base * vGlow * 0.8;" : ""}
      lit *= vFog;
      gl_FragColor = vec4(lit, 1.0);
    }`;
  const flowerMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag(true), side: THREE.DoubleSide });
  const foliageMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag(false), side: THREE.DoubleSide });

  // the valley floor and its slopes: a dark mesh that rides with the camera, so it never shows a seam
  {
    const tg = new THREE.PlaneGeometry(WIDTH * 2.6, DEPTH - 4, small ? 60 : 90, small ? 90 : 140);
    tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -(DEPTH - 4) / 2 + 5);
    const tm = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform float uTravel, uDepth, uCamX; varying float vFog, vH; varying vec3 vWorld;
        const float TAU = 6.2831853;
        float path(float s) { float q = s / uDepth * TAU; return 2.6 * sin(q * 2.0) + 1.0 * sin(q * 3.0 + 1.0); }
        float ground(float x, float zb) { float zp = zb / uDepth * TAU; return -1.1 + 0.3 * (sqrt(x * x + 0.8) - 0.9) + 0.18 * sin(zp * 3.0 + x * 0.21) + 0.1 * sin(zp * 5.0 - x * 0.37); }
        void main() {
          float zb = mod(position.z - 6.0 + uDepth - uTravel, uDepth);
          float xr = position.x - path(zb) + uCamX;
          vec3 w = vec3(position.x, ground(xr, zb) - 0.04, position.z);
          vWorld = w; vH = xr;
          vec4 mv = viewMatrix * vec4(w, 1.0);
          vFog = exp(-max(0.0, -mv.z - 3.0) * 0.06);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uLamp; uniform float uMouseOn; varying float vFog, vH; varying vec3 vWorld;
        void main() {
          float ld = length(uLamp - vWorld);
          vec3 c = vec3(0.007, 0.018, 0.009) * (0.8 + 0.2 * sin(vWorld.x * 3.1 + vWorld.z * 2.3)) + vec3(0.12, 0.08, 0.04) * uMouseOn / (1.0 + ld * ld * 2.0);
          c = mix(vec3(0.006, 0.007, 0.005), c, smoothstep(0.2, 0.9, abs(vH)));   // the path itself is bare earth
          gl_FragColor = vec4(c * vFog, 1.0);
        }`
    });
    const terrain = new THREE.Mesh(tg, tm); terrain.frustumCulled = false; scene.add(terrain);
  }

  const leaves = makeLeaves();
  const nLeaves = small ? 40000 : 90000;
  const perLeaf = Math.ceil(nLeaves / leaves.length);
  leaves.forEach((geo, li) => batch(geo, perLeaf, (k, off, par, col) => {
    let s;
    if (rnd() < 0.35) s = surface(bushes[(rnd() * nBush) | 0], 1.0);
    else { const side = rnd() < 0.5 ? -1 : 1, z = rnd() * DEPTH; s = { x: side * (gapAt(z) * 0.85 + Math.pow(rnd(), 0.8) * WIDTH * 1.2), y: rnd() * 0.05, z, a: rnd() * 6.28, d: rnd() }; }
    off.set([s.x, s.y - 0.06, s.z], k * 3);
    // leaves point outwards from the mound and tip up near the crown, down at the edge
    const yaw = -s.a + (rnd() - 0.5) * 1.6, tilt = 0.55 - s.d * 0.9 + (rnd() - 0.5) * 0.5;
    par.set([0.11 + rnd() * 0.1, yaw, tilt, rnd()], k * 4);
    const g = greens[(rnd() * greens.length) | 0], v = 0.75 + rnd() * 0.5;
    col.set([g[0] * v, g[1] * v, g[2] * v], k * 3);
  }, 1));

  const flowers = makeFlowers(true);
  const nFlowers = small ? 18000 : 40000;
  const blooming = bushes.filter((b) => b.bloom);
  // each bush carries one or two kinds of flower in its drift's colours
  const plan = blooming.map((bu) => ({ bu, kinds: [(rnd() * flowers.length) | 0, (rnd() * flowers.length) | 0] }));
  const lists = flowers.map(() => []);
  for (let k = 0; k < nFlowers; k++) {
    const pl = plan[(rnd() * plan.length) | 0], kind = pl.kinds[rnd() < 0.7 ? 0 : 1];
    lists[kind].push(pl.bu);
  }
  flowers.forEach((geo, fi) => {
    const L = lists[fi]; if (!L.length) return;
    batch(geo, L.length, (k, off, par, col) => {
      const bu = L[k], s = surface(bu, 0.9);
      off.set([s.x, s.y + 0.03 + rnd() * 0.05, s.z], k * 3);
      par.set([(fi === 6 ? 0.17 : 0.1) + rnd() * 0.06, rnd() * 6.28, (rnd() - 0.5) * 0.5 + s.d * 0.35, rnd()], k * 4);
      const fam = bu.drift[(rnd() * bu.drift.length) | 0], v = 0.85 + rnd() * 0.25;
      col.set([Math.min(1, fam[0] * v), Math.min(1, fam[1] * v), Math.min(1, fam[2] * v)], k * 3);
    }, 0);
  });

  /* ---------- lens and glow ---------- */
  // smooth edges inside the effects chain too, so thin petals do not shimmer
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const lens = new ShaderPass({
    defines: { TAPS: small ? 24 : 40 },
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uMax: { value: 16 }, uFocus: { value: 0.5 }, uAspect: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uMax, uFocus, uAspect; varying vec2 vUv;
      float coc(vec2 uv) {
        float dy = uv.y - uFocus;
        float below = smoothstep(0.1, 0.5, -dy), above = smoothstep(0.16, 0.55, dy) * 0.75;
        float side = smoothstep(0.22, 0.85, abs(uv.x - 0.5) * 2.0);
        return clamp(below + above + side, 0.0, 1.0);
      }
      void main() {
        float c = coc(vUv) * uMax;
        vec4 base = texture2D(tDiffuse, vUv);
        if (c < 0.6) { vec2 q0 = vUv - 0.5; q0.x *= min(uAspect, 1.6) * 0.8; gl_FragColor = vec4(base.rgb * (1.0 - smoothstep(0.32, 0.78, length(q0)) * 0.7), base.a); return; }
        vec3 acc = vec3(0.0); float w = 0.0;
        float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i), r = sqrt((fi + 0.5) / float(TAPS)), a = fi * 2.39996 + jit;
          vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * c / uRes).rgb;
          float ww = 1.0 + 3.0 * smoothstep(0.25, 0.9, max(s.r, max(s.g, s.b)));
          acc += s * ww; w += ww;
        }
        vec2 q = vUv - 0.5; q.x *= min(uAspect, 1.6) * 0.8;
        float vig = 1.0 - smoothstep(0.32, 0.78, length(q)) * 0.7;
        gl_FragColor = vec4(acc / w * vig, base.a);
      }`
  });
  composer.addPass(lens);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.55 : 0.65, 0.55, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- size, input, scroll ---------- */
  const cpr = small ? 1 : Math.min(dpr, 1.25);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(cpr); composer.setSize(w, h);
    lens.uniforms.uRes.value.set(w * cpr, h * cpr); lens.uniforms.uMax.value = Math.min(w, h) * cpr * (small ? 0.04 : 0.028); lens.uniforms.uAspect.value = w / h;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
  }
  resize(); window.addEventListener("resize", resize);

  const mouse = { x: 9, y: 9, on: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    mouse.on = 1;
  }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.on = 0; });

  let disperseTarget = 0;
  if (mark) {
    mark.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") disperseTarget = 1; });
    mark.addEventListener("pointerleave", () => { disperseTarget = 0; });
  }

  let lastY = window.scrollY, boost = 0, scrollGoal = 0, scrolled = 0;
  opening.classList.add("deep");
  function onScroll() {
    const y = window.scrollY, vh = window.innerHeight;
    scrollGoal = y / vh * 15; lastY = y;
    const d = Math.min(1, Math.max(0, (y - vh * 1.45) / (vh * 0.5)));
    if (dawn) dawn.style.opacity = (d * d * (3 - 2 * d)).toFixed(3);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // the lamp hangs a little above wherever the cursor meets the garden
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.6), hit = new THREE.Vector3(), lampAt = new THREE.Vector3(0, -50, 0);

  let slowFrames = [], thinned = 0;
  let visible = true, running = false, last = performance.now(), t0 = last, travel = best, speed = 0.55, disperse = 0;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !running) loop(); }, { threshold: 0 }).observe(opening);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) loop(); });
  function loop() { running = true; last = performance.now(); requestAnimationFrame(frame); }
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    disperse += (disperseTarget - disperse) * Math.min(1, dt * 2.2);
    speed += (0.55 * (1 - disperse * 0.92) - speed) * Math.min(1, dt * 1.5);
    boost *= Math.pow(0.04, dt);
    scrolled += (scrollGoal - scrolled) * Math.min(1, dt * 3);
    travel += speed * 0.35 * dt;
    mouse.tx += ((mouse.on ? mouse.x : 0) - mouse.tx) * Math.min(1, dt * 3);
    mouse.ty += ((mouse.on ? mouse.y : 0) - mouse.ty) * Math.min(1, dt * 3);
    uniforms.uMouseOn.value += (mouse.on - uniforms.uMouseOn.value) * Math.min(1, dt * 4);
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uTime.value = t; uniforms.uTravel.value = travel + scrolled;
    uniforms.uGrow.value = Math.min(1, t / 2.8);
    uniforms.uDisperse.value = disperse * disperse * (3 - 2 * disperse);
    const sc = (((DEPTH - 6 - travel - scrolled) % DEPTH) + DEPTH) % DEPTH;
    uniforms.uCamX.value = pathX(sc);
    // look a few steps down the path, so the valley's V stays centred on the name even on a bend
    const ahead = (pathX(sc - 7) - pathX(sc)) / 7;
    camera.rotation.y = -Math.atan(ahead) - mouse.tx * 0.07;
    const deep = Math.min(1, scrolled / 18), dk = deep * deep * (3 - 2 * deep);
    camera.rotation.x = (small ? -0.74 : -0.68) + dk * 0.36 + mouse.ty * 0.03;
    camera.position.y = (small ? 2.1 : 1.9) - dk * 1.2 + Math.sin(t * 0.35) * 0.04;
    camera.updateMatrixWorld();
    if (mouse.on) {
      ray.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), camera);
      if (ray.ray.intersectPlane(plane, hit)) { hit.y += 0.7; lampAt.lerp(hit, lampAt.y < -10 ? 1 : Math.min(1, dt * 10)); }
    }
    uniforms.uLamp.value.copy(lampAt);
    composer.render();
    // a slower graphics card gets a lighter garden: thin every bed evenly until it runs smoothly
    if (t > 1.5 && thinned < 2 && !/[?&]full/.test(location.search)) {
      slowFrames.push(dt);
      if (slowFrames.length === 60) {
        const avg = slowFrames.reduce((a, b) => a + b, 0) / 60; slowFrames = [];
        if (avg > 1 / 38) { thinned++; scene.children.forEach((m) => { if (m.userData.full) m.geometry.instanceCount = Math.floor(m.userData.full * (thinned === 1 ? 0.6 : 0.35)); }); }
        else thinned = 2;
      }
    }
    requestAnimationFrame(frame);
  }

  opening.classList.add("ready");
  const img = mark && mark.querySelector("img[data-night]");
  if (img) img.src = img.getAttribute("data-night");
  if (window.scrollY < 40) playIntro(mark);
  loop();
}
