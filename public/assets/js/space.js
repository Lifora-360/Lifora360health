/* Lifora home: a journey inward through space. Scrolling never moves the page up; it carries the camera
   forward. Chapter 1: a black valley of glowing flowers. The logo comes first, then the name, then the
   tagline. The camera dives in and the valley breaks apart into lit petals floating in the dark.
   Original work, built on three.js. Every flower, leaf and petal is modelled in code. */
import * as THREE from "./vendor/three.module.min.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { ShaderPass } from "./vendor/postprocessing/ShaderPass.js";
import { Shape, petal, toGeometry, makeFlowers, makeLeaves } from "./flora.js";
import { playIntro } from "./intro.js";
import { createSky } from "./sky.js";
import { createPlant, PLANT } from "./plant.js";
import { createFinale } from "./finale.js";
import { createNameFx } from "./namefx.js";
import { createAutoScroll } from "./autoscroll.js";

const space = document.querySelector(".space");
const stage = space && space.querySelector(".space-stage");
const canvas = stage && stage.querySelector("canvas.gl");
const mark = stage && stage.querySelector(".mark");
const loader = document.querySelector(".loader");

function fail() { if (window.__liforaSpaceFail) window.__liforaSpaceFail(); }

/* ---------- the scroll timeline, in screen heights ---------- */
export const END = 22.8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);

function start() {
  const small = window.matchMedia("(max-width: 820px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
  camera.rotation.order = "YXZ";

  const DEPTH = 64, WIDTH = small ? 6.5 : 9.5;
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const C = {
    violet: [0.55, 0.28, 1.0], yellow: [1.0, 0.8, 0.12], orange: [1.0, 0.4, 0.06], coral: [1.0, 0.45, 0.36], pink: [1.0, 0.36, 0.62],
    magenta: [0.95, 0.12, 0.55], white: [1.0, 0.95, 0.9], blue: [0.3, 0.42, 1.0], red: [0.96, 0.1, 0.18], cyan: [0.2, 0.78, 1.0], lilac: [0.8, 0.6, 1.0]
  };
  const drifts = [[C.violet, C.yellow], [C.orange, C.coral, C.yellow], [C.pink, C.violet, C.white], [C.red, C.orange, C.yellow], [C.magenta, C.pink, C.white],
    [C.violet, C.blue, C.cyan], [C.orange, C.pink], [C.lilac, C.white, C.blue], [C.red, C.magenta, C.pink], [C.cyan, C.white, C.yellow]];
  const greens = [[0.05, 0.12, 0.05], [0.08, 0.16, 0.06], [0.04, 0.09, 0.04], [0.1, 0.18, 0.07]];

  const TAU = Math.PI * 2;
  const pathX = (s) => { const q = (s / DEPTH) * TAU; return 1.6 * Math.sin(q * 2) + 0.6 * Math.sin(q * 3 + 1); };
  // start where the valley runs straight ahead
  let best = 0, bestErr = 1e9;
  for (let k = 0; k < DEPTH; k += 0.25) { const sc0 = (((DEPTH - 6 - k) % DEPTH) + DEPTH) % DEPTH, e = Math.abs(pathX(sc0 - 7) - pathX(sc0)) + Math.abs(pathX(sc0 - 14) - pathX(sc0)); if (e < bestErr) { bestErr = e; best = k; } }

  // bushes fill the whole valley, the low middle as well as both walls
  const bushes = [];
  const nBush = small ? 1300 : 2400;
  for (let b = 0; b < nBush; b++) {
    const x = (rnd() * 2 - 1) * WIDTH * 1.05, r = 0.6 + rnd() * 0.8, z = rnd() * DEPTH, h = 0.05 + rnd() * 0.14;
    const di = (((Math.sin(x * 0.23 + z * 0.13) + Math.sin(z * 0.29 - x * 0.11)) * 2.5 + 5) | 0) % drifts.length;
    bushes.push({ x, z, r, h, drift: drifts[di] });
  }
  const surface = (bu, frac) => {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * frac;
    const x = bu.x + Math.cos(a) * d * bu.r, z = (((bu.z + Math.sin(a) * d * bu.r) % DEPTH) + DEPTH) % DEPTH;
    return { x, z, y: bu.h * Math.sqrt(Math.max(0, 1 - d * d)), a, d };
  };

  const KEEP = 0;       // the valley's own flowers all fall away; a few lit ones are placed by hand below       // the share of flowers that float on as lit petals
  const uniforms = {
    uTime: { value: 0 }, uTravel: { value: 0 }, uDepth: { value: DEPTH }, uCamX: { value: 0 },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseOn: { value: 0 }, uAspect: { value: 1 },
    uLamp: { value: new THREE.Vector3(0, -50, 0) }, uGrow: { value: 0 }, uDisperse: { value: 0 }, uThrough: { value: 0 }, uPart: { value: 0 }, uPartAt: { value: new THREE.Vector2(0, 0) }
  };
  const GROUND = `
    const float TAU = 6.2831853;
    float path(float s) { float q = s / uDepth * TAU; return 1.6 * sin(q * 2.0) + 0.6 * sin(q * 3.0 + 1.0); }
    // a V: low in the middle, rising to both walls
    float ground(float x, float zb) { float zp = zb / uDepth * TAU; return -1.1 + 0.78 * (sqrt(x * x + 0.35) - 0.59) + 0.12 * sin(zp * 3.0 + x * 0.21) + 0.07 * sin(zp * 5.0 - x * 0.37); }`;
  const vert = (flower, bend) => `
    uniform float uTime, uTravel, uDepth, uCamX, uMouseOn, uAspect, uGrow, uDisperse, uThrough, uPart;
    uniform vec2 uMouse, uPartAt; uniform vec3 uLamp;
    attribute vec3 aOffset; attribute vec4 aParams; attribute vec3 aColor; attribute vec2 tone;
    varying vec3 vColor, vWorld, vNormal; varying vec2 vTone; varying float vFog, vGlow, vSeed, vLit;
    ${GROUND}
    mat3 orient(float yaw, float tilt) {
      float cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt);
      return mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(ct, st, 0.0, -st, ct, 0.0, 0.0, 0.0, 1.0);
    }
    void main() {
      float scale = aParams.x, seed = aParams.w;
      float h1 = fract(seed * 97.13 + aOffset.x * 0.37), h2 = fract(seed * 41.7 + aOffset.z * 0.113);
      float h3 = fract(seed * 13.31 + aOffset.x * 0.071 + aOffset.z * 0.053), h4 = fract(seed * 7.77 + aOffset.z * 0.31);
      float keep = ${flower ? `step(h1, ${KEEP.toFixed(7)})` : "0.0"};
      float lift = smoothstep(h2 * 0.35, h2 * 0.35 + 0.65, uDisperse) * keep;
      float vanish = 1.0 - smoothstep(0.45 + h2 * 0.2, 0.95, uDisperse) * (1.0 - keep);
      float grow = smoothstep(seed * 0.6, seed * 0.6 + 0.4, uGrow);
      // a freed flower tumbles slowly as it drifts
      float spin = lift * (uTime * (0.25 + h4 * 0.4) + seed * 6.0);
      vec3 pos = position;
      pos.xy = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * pos.xy;
      mat3 R = orient(aParams.y, aParams.z);
      ${flower ? `// flowers turn their faces towards you rather than up to the sky
      { float fa = 0.95 + (h4 - 0.5) * 0.5, cf = cos(fa), sf = sin(fa); R = mat3(1.0, 0.0, 0.0, 0.0, cf, sf, 0.0, -sf, cf) * R; }` : ""}
      vec3 lp = R * (pos * scale * grow * vanish * (1.0 + lift * 2.2));
      lp.x += sin(uTime * 0.9 + seed * TAU + aOffset.z) * 0.012 * max(0.0, position.y + length(position.xz)) * scale * 2.0;
      float zb = aOffset.z;
      vec3 w = vec3(aOffset.x + path(zb) - uCamX, ground(aOffset.x, mod(zb, uDepth)) + aOffset.y, mod(zb + uTravel, uDepth) - uDepth + 6.0) + lp;
      vec4 mv = viewMatrix * vec4(w, 1.0);
      // freed flowers gather in a loose cloud that fills the view, and stream past as you go deeper
      float cz = -(2.8 + mod(h3 * 6.0 - uThrough, 9.0));
      float spread = -cz * 0.466 * 1.25;
      float ang = h4 * 6.2831853, rad = 0.38 + 0.6 * sqrt(fract(h1 * 7131.7 + h2));
      vec3 cloud = vec3(cos(ang) * rad * spread * uAspect * 0.95, sin(ang) * rad * spread * 0.9, cz);
      cloud += vec3(sin(uTime * 0.13 + seed * 9.0), cos(uTime * 0.11 + seed * 5.0), 0.0) * 0.45;
      cloud += mat3(viewMatrix) * lp * 0.7;
      // keep the middle of the view clear for the words
      float mid = mix(1.0, 0.25 + 0.75 * smoothstep(0.12, 0.5, length(cloud.xy / vec2(spread * uAspect, spread))), lift);
      // the garden bursts: everything is thrown outward from the middle of the view and towards you
      float ex = pow(smoothstep(0.0, 0.85, uDisperse), 0.7);
      vec3 dir = normalize(vec3(mv.xy / max(0.5, -mv.z) + vec2(h3 - 0.5, h4 - 0.5) * 0.6, 0.35 + h1 * 0.5));
      mv.xyz += dir * ex * (2.0 + h2 * 7.0) * max(1.0, -mv.z * 0.35);
      mv.xyz = mix(mv.xyz, cloud, lift);
      vWorld = w; vNormal = R * normal; vColor = aColor; vTone = tone; vSeed = seed; vLit = lift;
      float rimFade = 1.0 - smoothstep(${(WIDTH * 0.62).toFixed(2)}, ${(WIDTH * 1.02).toFixed(2)}, abs(aOffset.x));
      vFog = mix(exp(-max(0.0, -mv.z - 3.0) * 0.06) * rimFade, (1.0 - smoothstep(10.0, 18.0, -mv.z)) * smoothstep(0.6, 2.2, -mv.z) * mid, lift) * smoothstep(0.2, 0.9, -mv.z);
      vec4 p = projectionMatrix * mv;
      vec2 d = p.xy / p.w - uMouse; d.x *= uAspect;
      vGlow = exp(-dot(d, d) / 0.003) * uMouseOn;
      // hovering the logo parts the garden around it: whole plants slide outwards, nothing tears
      if (uPart > 0.001) {
        vec4 cp = projectionMatrix * viewMatrix * vec4(w - lp, 1.0);
        vec2 rel = cp.xy / max(cp.w, 0.05) - uPartAt; rel.x *= uAspect;
        // a soft breath outwards: every plant drifts a little, more near the logo, each by its own amount, so no ring forms
        float r = length(rel);
        float k = exp(-r * r / 0.9) * (0.25 + seed * 0.75) * 0.42;
        float sw = (seed - 0.5) * 1.4;
        vec2 dir = normalize(rel + vec2(0.0001));
        dir = mat2(cos(sw), sin(sw), -sin(sw), cos(sw)) * dir;
        vec2 push = dir * k * uPart; push.x /= uAspect;
        p.xy += push * p.w;
      }
      // near the cursor the plants lean towards it, as if pulled, and sway a little while they do
      if (uMouseOn > 0.002) {
        vec4 cb = projectionMatrix * viewMatrix * vec4(w - lp, 1.0);
        vec2 rel = uMouse - cb.xy / max(cb.w, 0.05); vec2 ra = rel; ra.x *= uAspect;
        float pull = exp(-dot(ra, ra) / 0.04) * uMouseOn * (1.0 - uDisperse) * (0.85 + 0.15 * sin(uTime * 2.3 + seed * 9.0));
        p.xy += rel * pull * 0.26 * (${bend}) * p.w;
      }
      gl_Position = p;
    }`;
  const frag = (flower) => `
    uniform vec3 uLamp; uniform float uMouseOn;
    varying vec3 vColor, vWorld, vNormal; varying vec2 vTone; varying float vFog, vGlow, vSeed, vLit;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(cameraPosition - vWorld);
      if (dot(N, V) < 0.0) N = -N;
      vec3 moonDir = normalize(vec3(-0.35, 1.0, 0.45));
      float moon = 0.28 + 0.72 * max(dot(N, moonDir), 0.0);
      vec3 Ld = uLamp - vWorld; float ld = length(Ld); vec3 L = Ld / ld;
      float wrap = ${flower ? "0.45" : "0.2"};
      float lamp = (max(dot(N, L), 0.0) * (1.0 - wrap) + wrap) / (1.0 + ld * ld * 0.9) * uMouseOn;
      vec3 base = vColor * (0.22 + 0.95 * vTone.x);
      ${flower ? `vec3 heart = mix(vec3(1.0, 0.72, 0.18), vec3(0.32, 0.18, 0.06), step(0.62, fract(vSeed * 13.0)) * step(vTone.x, 0.5));
      base = mix(base, heart * (0.4 + 0.8 * vTone.x), vTone.y);` : ""}
      vec3 warm = vec3(1.0, 0.72, 0.42), cool = vec3(0.62, 0.72, 0.95);
      float spec = pow(max(dot(reflect(-L, N), V), 0.0), 18.0) * lamp * ${flower ? "0.6" : "1.0"};
      vec3 lit = base * (cool * moon * ${flower ? "0.55" : "0.16"} + warm * lamp * ${flower ? "0.1" : "0.25"}) + warm * spec * 0.3;
      ${flower ? `// under the cursor each flower lights up in its own colour
      lit += base * (0.1 + vGlow * 1.5) + vColor * vGlow * 0.35;
      // a freed flower carries its own light
      lit = mix(lit, base * (0.75 + 0.6 * vTone.x), vLit);` : ""}
      gl_FragColor = vec4(lit * vFog, 1.0);
    }`;
  const flowerMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vert(true, "1.0"), fragmentShader: frag(true), side: THREE.DoubleSide });
  const foliageMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vert(false, "0.5"), fragmentShader: frag(false), side: THREE.DoubleSide });
  const stemMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vert(false, "clamp(position.y / 0.7, 0.0, 1.0)"), fragmentShader: frag(false), side: THREE.DoubleSide });

  const valley = new THREE.Group(); scene.add(valley);
  function batch(geo, n, fill, mat) {
    const off = new Float32Array(n * 3), par = new Float32Array(n * 4), col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) fill(k, off, par, col);
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = geo.index; ig.attributes.position = geo.attributes.position; ig.attributes.normal = geo.attributes.normal; ig.attributes.tone = geo.attributes.tone;
    ig.setAttribute("aOffset", new THREE.InstancedBufferAttribute(off, 3));
    ig.setAttribute("aParams", new THREE.InstancedBufferAttribute(par, 4));
    ig.setAttribute("aColor", new THREE.InstancedBufferAttribute(col, 3));
    ig.instanceCount = n;
    const m = new THREE.Mesh(ig, mat); m.frustumCulled = false; m.userData.full = n; valley.add(m);
    return m;
  }

  // the valley floor: pure black, there only to hide what lies behind the near slopes
  const terrain = (() => {
    const tg = new THREE.PlaneGeometry(WIDTH * 2.6, DEPTH - 4, small ? 50 : 80, small ? 80 : 120);
    tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -(DEPTH - 4) / 2 + 5);
    const tm = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        uniform float uTravel, uDepth, uCamX;
        ${GROUND}
        void main() {
          float zb = mod(position.z - 6.0 + uDepth - uTravel, uDepth);
          float xr = position.x - path(zb) + uCamX;
          gl_Position = projectionMatrix * viewMatrix * vec4(position.x, ground(xr, zb) - 0.05, position.z, 1.0);
        }`,
      fragmentShader: "void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }"
    });
    const t = new THREE.Mesh(tg, tm); t.frustumCulled = false; valley.add(t); return t;
  })();

  const leaves = makeLeaves();
  const nLeaves = small ? 8000 : 18000, perLeaf = Math.ceil(nLeaves / leaves.length);
  leaves.forEach((geo) => batch(geo, perLeaf, (k, off, par, col) => {
    const s = surface(bushes[(rnd() * nBush) | 0], 1.0);
    off.set([s.x, s.y - 0.06, s.z], k * 3);
    const yaw = -s.a + (rnd() - 0.5) * 1.6, tilt = 0.55 - s.d * 0.9 + (rnd() - 0.5) * 0.5;
    par.set([0.08 + rnd() * 0.07, yaw, tilt, rnd()], k * 4);
    const g = greens[(rnd() * greens.length) | 0], v = 0.7 + rnd() * 0.5;
    col.set([g[0] * v, g[1] * v, g[2] * v], k * 3);
  }, foliageMat));

  // every plant is a little branch: one stalk that forks into six or seven small flowers of the same kind
  const TIPS = [[0, 0.72, 0]];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, r = 0.2 + 0.07 * (i % 2); TIPS.push([Math.cos(a) * r, 0.46 + 0.1 * ((i * 2) % 3) / 2, Math.sin(a) * r]); }
  const sprigGeo = (() => {
    const S = Shape(), wd = 0.022;
    const seg = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
      // two crossed ribbons so the stalk shows from every side
      [[-dz / L, 0, dx / L], [0, 0, 1]].forEach((side, q) => {
        let sx = side[0], sy = side[1], sz = side[2];
        if (q === 1) { sx = dy / L; sy = -dx / L; sz = 0; const n = Math.hypot(sx, sy) || 1; sx /= n; sy /= n; }
        if (q === 0 && Math.hypot(sx, sz) < 1e-3) { sx = 1; sz = 0; }
        const k = S.p.length / 3, h = wd / 2;
        S.p.push(a[0] - sx * h, a[1] - sy * h, a[2] - sz * h, a[0] + sx * h, a[1] + sy * h, a[2] + sz * h,
          b[0] + sx * h * 0.6, b[1] + sy * h * 0.6, b[2] + sz * h * 0.6, b[0] - sx * h * 0.6, b[1] - sy * h * 0.6, b[2] - sz * h * 0.6);
        S.t.push(0.25, 0, 0.25, 0, 0.4, 0, 0.4, 0);
        S.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
      });
    };
    seg([0, 0, 0], [0.01, 0.3, 0]); seg([0.01, 0.3, 0], TIPS[0]);
    TIPS.slice(1).forEach((t, i) => seg([0.01, 0.22 + 0.05 * (i % 3), 0], t));
    return toGeometry(S);
  })();
  const groundJS = (x, z) => { const zp = ((z % DEPTH) + DEPTH) % DEPTH / DEPTH * TAU; return -1.1 + 0.78 * (Math.sqrt(x * x + 0.35) - 0.59) + 0.12 * Math.sin(zp * 3 + x * 0.21) + 0.07 * Math.sin(zp * 5 - x * 0.37); };
  const flowers = makeFlowers(2);
  const nSprigs = Math.round((small ? 150000 : 1000000) / TIPS.length);
  const plan = bushes.map((bu) => ({ bu, kinds: [(rnd() * flowers.length) | 0, (rnd() * flowers.length) | 0] }));
  const lists = flowers.map(() => []);
  for (let k = 0; k < nSprigs; k++) {
    const pl = plan[(rnd() * plan.length) | 0], fi = pl.kinds[rnd() < 0.7 ? 0 : 1], bu = pl.bu, s = surface(bu, 0.95);
    const fam = bu.drift[(rnd() * bu.drift.length) | 0];
    lists[fi].push({ s, yaw: rnd() * TAU, S: 0.2 + rnd() * 0.08, tilt: (rnd() - 0.5) * 0.3, fam, drop: rnd() < 0.45 ? 1 + ((rnd() * 6) | 0) : -1 });
  }
  flowers.forEach((geo, fi) => {
    const L = lists[fi]; if (!L.length) return;
    batch(sprigGeo, L.length, (k, off, par, col) => {
      const sp = L[k];
      off.set([sp.s.x, sp.s.y - 0.03, sp.s.z], k * 3);
      par.set([sp.S, sp.yaw, sp.tilt, rnd()], k * 4);
      const g = greens[(rnd() * greens.length) | 0];
      col.set([g[0] * 1.3, g[1] * 1.3, g[2] * 1.3], k * 3);
    }, stemMat);
    batch(geo, L.length * TIPS.length, (k, off, par, col) => {
      const sp = L[(k / TIPS.length) | 0], j = k % TIPS.length, t = TIPS[j];
      const cy = Math.cos(sp.yaw), sy = Math.sin(sp.yaw), ct = Math.cos(sp.tilt), st = Math.sin(sp.tilt);
      const tx = t[0] * ct - t[1] * st, ty = t[0] * st + t[1] * ct, tz = t[2];
      const x = sp.s.x + (cy * tx + sy * tz) * sp.S, z = sp.s.z + (-sy * tx + cy * tz) * sp.S;
      off.set([x, sp.s.y - 0.03 + ty * sp.S + groundJS(sp.s.x, sp.s.z) - groundJS(x, z), z], k * 3);
      const sc = j === sp.drop ? 0 : (fi === 6 ? 0.042 : 0.024) + rnd() * 0.012 + (j === 0 ? 0.004 : 0);
      par.set([sc, rnd() * TAU, (rnd() - 0.5) * 0.5 + sp.s.d * 0.3, rnd()], k * 4);
      const v = 0.88 + rnd() * 0.22;
      col.set([Math.min(1, sp.fam[0] * v), Math.min(1, sp.fam[1] * v), Math.min(1, sp.fam[2] * v)], k * 3);
    }, flowerMat);
  });

  /* ---------- the few lit flowers that float on in the dark: about fifteen, some in the corners ---------- */
  const SPOTS = [[-0.86, 0.78], [0.88, -0.8], [-0.62, -0.55], [0.7, 0.5], [-0.9, 0.05], [0.94, 0.12], [0.3, 0.84]];
  const freeU = { uTime: uniforms.uTime, uShow: { value: 0 }, uThrough: uniforms.uThrough, uAspect: uniforms.uAspect };
  const freeMat = new THREE.ShaderMaterial({
    uniforms: freeU, side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uShow, uThrough, uAspect; attribute vec4 aP; attribute vec3 aColor; attribute vec2 tone;
      varying vec3 vC; varying float vT, vF;
      void main() {
        float s = aP.w, show = smoothstep(s * 0.4, s * 0.4 + 0.6, uShow);
        float z = -(aP.z + 3.0) + uThrough * 0.35;
        float spread = -z * 0.466;
        vec3 c = vec3(aP.x * spread * uAspect * 0.92, aP.y * spread * 0.9, z);
        c.xy += vec2(sin(uTime * 0.12 + s * 9.0), cos(uTime * 0.1 + s * 5.0)) * 0.12 * spread;
        c.y -= (1.0 - show) * spread * 0.6;
        float a1 = uTime * (0.15 + s * 0.2) + s * 9.0, a2 = 0.9 + sin(uTime * 0.2 + s * 4.0) * 0.4;
        vec3 p = position * (0.03 + s * 0.02) * show;
        p.yz = mat2(cos(a2), sin(a2), -sin(a2), cos(a2)) * p.yz;
        p.xy = mat2(cos(a1), sin(a1), -sin(a1), cos(a1)) * p.xy;
        vC = aColor; vT = tone.x; vF = show * smoothstep(0.4, 1.5, -z);
        gl_Position = projectionMatrix * vec4(c + p, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vT, vF;
      void main() { gl_FragColor = vec4(vC * (0.7 + 0.7 * vT) * vF, 1.0); }`
  });
  {
    const geos = makeFlowers(false), pal = [C.pink, C.coral, C.white, C.violet, C.yellow, C.lilac, C.magenta, C.cyan, C.orange];
    SPOTS.forEach(([x, y], i) => {
      const geo = geos[i % geos.length], ig = new THREE.InstancedBufferGeometry();
      ig.index = geo.index; ig.attributes.position = geo.attributes.position; ig.attributes.tone = geo.attributes.tone;
      ig.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array([x, y, rnd() * 3, rnd()]), 4));
      ig.setAttribute("aColor", new THREE.InstancedBufferAttribute(new Float32Array(pal[i % pal.length]), 3));
      ig.instanceCount = 1;
      const m = new THREE.Mesh(ig, freeMat); m.frustumCulled = false; scene.add(m);
    });
  }

  /* ---------- soft sparks of light, gathered towards the sides, for the space after the valley ---------- */
  {
    const n = small ? 45 : 80, a = new Float32Array(n * 4), c = new Float32Array(n * 3);
    const warm = [[1.0, 0.75, 0.35], [1.0, 0.45, 0.7], [0.75, 0.55, 1.0], [1.0, 0.9, 0.75], [0.55, 0.7, 1.0]];
    for (let k = 0; k < n; k++) {
      const side = rnd() < 0.5 ? -1 : 1, x = side * (0.3 + 0.75 * Math.pow(rnd(), 0.6));
      a.set([x, rnd() * 2 - 1, rnd(), rnd()], k * 4); c.set(warm[(rnd() * warm.length) | 0], k * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aP", new THREE.BufferAttribute(a, 4)); g.setAttribute("aColor", new THREE.BufferAttribute(c, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uShow: freeU.uShow, uThrough: uniforms.uThrough, uAspect: uniforms.uAspect, uPx: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime, uShow, uThrough, uAspect, uPx; attribute vec4 aP; attribute vec3 aColor;
        varying vec3 vC; varying float vA, vSoft;
        void main() {
          float s = aP.w, z = -(3.0 + mod(aP.z * 10.5 - uThrough * 0.5, 12.0));
          float spread = -z * 0.466;
          vec3 c = vec3(aP.x * spread * uAspect, aP.y * spread, z);
          c.y += sin(uTime * 0.2 + s * 30.0) * 0.08 * spread; c.x += cos(uTime * 0.15 + s * 20.0) * 0.04 * spread;
          float tw = 0.6 + 0.4 * sin(uTime * (0.8 + s * 1.5) + s * 40.0);
          vC = aColor; vA = uShow * tw * smoothstep(13.5, 9.0, -z) * smoothstep(0.0, 0.6, uShow);
          vSoft = 0.0;
          gl_PointSize = uPx * (0.06 + s * 0.06) * (1.0 + vSoft * 3.0) / -z * 300.0;
          gl_Position = projectionMatrix * vec4(c, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA, vSoft;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          float core = smoothstep(mix(0.35, 0.9, vSoft), 0.0, r), halo = smoothstep(1.0, 0.0, r) * 0.35;
          gl_FragColor = vec4(vC * (core * 1.7 + halo) * vA * mix(1.0, 0.5, vSoft), 1.0);
        }`
    }));
    m.frustumCulled = false; scene.add(m);
    window.addEventListener("resize", () => { m.material.uniforms.uPx.value = window.innerHeight / 900; });
    m.material.uniforms.uPx.value = window.innerHeight / 900;
  }

  /* ---------- loose petals drifting across the view, always ---------- */
  const drift = (() => {
    const S = Shape(); petal(S, { start: 0, len: 1, wid: 0.42, cup: 0.12, curl: 0.3, round: 0.45, t0: 0.55, t1: 1, nu: 5, nv: 2 });
    const geo = toGeometry(S), n = small ? 14 : 24;
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = geo.index; ig.attributes.position = geo.attributes.position; ig.attributes.normal = geo.attributes.normal; ig.attributes.tone = geo.attributes.tone;
    const a = new Float32Array(n * 4), c = new Float32Array(n * 3), cols = [C.pink, C.coral, C.white, C.violet, C.yellow, C.lilac, C.magenta];
    for (let k = 0; k < n; k++) { a.set([rnd(), rnd(), rnd(), rnd()], k * 4); const f = cols[(rnd() * cols.length) | 0]; c.set(f, k * 3); }
    ig.setAttribute("aP", new THREE.InstancedBufferAttribute(a, 4));
    ig.setAttribute("aColor", new THREE.InstancedBufferAttribute(c, 3));
    ig.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uThrough: uniforms.uThrough, uAspect: uniforms.uAspect, uAlpha: { value: 0 }, uPart: uniforms.uPart, uPartAt: uniforms.uPartAt },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime, uThrough, uAspect, uPart; uniform vec2 uPartAt; attribute vec4 aP; attribute vec3 aColor; attribute vec2 tone;
        varying vec3 vC; varying float vT, vF;
        void main() {
          float s = aP.w;
          float z = -(2.2 + mod(aP.z * 11.0 - uThrough * 0.8 - uTime * 0.06, 11.0));
          float spread = -z * 0.466 * 1.2;
          float y = 0.5 - mod(aP.y + uTime * (0.006 + s * 0.01), 1.0);
          vec3 c = vec3((aP.x - 0.5) * 2.0 * spread * uAspect + sin(uTime * 0.23 + s * 20.0) * 0.35, y * 2.0 * spread, z);
          float a1 = uTime * (0.3 + s * 0.5) + s * 9.0, a2 = uTime * (0.2 + s * 0.3) + s * 4.0;
          vec3 p = position * (0.026 + s * 0.022);
          p.xy = mat2(cos(a1), sin(a1), -sin(a1), cos(a1)) * p.xy;
          p.yz = mat2(cos(a2), sin(a2), -sin(a2), cos(a2)) * p.yz;
          vC = aColor; vT = tone.x;
          vF = (1.0 - smoothstep(9.0, 13.0, -z)) * smoothstep(2.2, 3.2, -z);
          vec4 q = projectionMatrix * vec4(c + p, 1.0);
          if (uPart > 0.001) {
            vec4 cq = projectionMatrix * vec4(c, 1.0);
            vec2 rel = cq.xy / cq.w - uPartAt; rel.x *= uAspect;
            float r = length(rel), sw = (s - 0.5) * 1.4;
            vec2 dir = normalize(rel + vec2(0.0001)); dir = mat2(cos(sw), sin(sw), -sin(sw), cos(sw)) * dir;
            vec2 push = dir * exp(-r * r / 0.9) * (0.3 + s * 0.8) * 0.5 * uPart; push.x /= uAspect;
            q.xy += push * q.w;
          }
          gl_Position = q;
        }`,
      fragmentShader: `
        uniform float uAlpha; varying vec3 vC; varying float vT, vF;
        void main() { gl_FragColor = vec4(vC * (0.35 + 0.9 * vT) * vF * uAlpha, 1.0); }`
    });
    const m = new THREE.Mesh(ig, mat); m.frustumCulled = false; scene.add(m); return mat;
  })();

  /* ---------- lens: sharp in the middle, soft only at the very edges ---------- */
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 0 : 2 });
  const composer = new EffectComposer(renderer, rt);
  const scenePass = new RenderPass(scene, camera);
  composer.addPass(scenePass);
  const lens = new ShaderPass({
    defines: { TAPS: small ? 20 : 32 },
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uMax: { value: 12 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uMax; varying vec2 vUv;
      void main() {
        float r = length((vUv - 0.5) * 2.0);
        float c = smoothstep(0.78, 1.32, r) * uMax;
        float vig = 1.0 - smoothstep(0.75, 1.45, r) * 0.6;
        vec4 base = texture2D(tDiffuse, vUv);
        if (c < 0.6) { gl_FragColor = vec4(base.rgb * vig, 1.0); return; }
        vec3 acc = vec3(0.0); float w = 0.0;
        float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i), rr = sqrt((fi + 0.5) / float(TAPS)), a = fi * 2.39996 + jit;
          vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * rr * c / uRes).rgb;
          float ww = 1.0 + 3.0 * smoothstep(0.25, 0.9, max(s.r, max(s.g, s.b)));
          acc += s * ww; w += ww;
        }
        gl_FragColor = vec4(acc / w * vig, 1.0);
      }`
  });
  composer.addPass(lens);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.55, 0.7);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const sky = createSky(stage, small);
  const plant = createPlant(small, renderer);
  const finale = createFinale(stage, small);
  space.style.height = (END + 1) * 100 + "vh";

  /* ---------- size and input ---------- */
  const cpr = small ? 1 : Math.min(dpr, 1.25);
  let vh = window.innerHeight, dockAt = null;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; vh = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(cpr); composer.setSize(w, h);
    lens.uniforms.uRes.value.set(w * cpr, h * cpr); lens.uniforms.uMax.value = Math.min(w, h) * cpr * (small ? 0.03 : 0.022);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
    if (plant) { plant.resize(w, h); plant.rebuild(); }
    dockAt = null;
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

  let partTarget = 0, part = 0;
  const logoImg = mark.querySelector("img");
  logoImg.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") partTarget = 1; });
  logoImg.addEventListener("pointerleave", () => { partTarget = 0; });
  const nameEl = mark.querySelector("h1");
  nameEl.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") partTarget = 1; });
  nameEl.addEventListener("pointerleave", () => { partTarget = 0; });

  /* ---------- words and the logo, driven by the scroll ---------- */
  const img = mark.querySelector("img"), h1 = mark.querySelector("h1"), tag = mark.querySelector("p");
  const nameFx = createNameFx(stage, [h1, tag]);
  const cue = stage.querySelector(".scroll-cue"), dockWrap = document.querySelector(".dock-wrap");
  const beats = [].slice.call(stage.querySelectorAll(".beat, .part")).map((el) => ({ el, at: el.getAttribute("data-in").split(",").map(Number) }));
  const progress = () => clamp(-space.getBoundingClientRect().top / vh, 0, END);
  let lastU = -1;
  function words(u) {
    if (Math.abs(u - lastU) < 0.0005) return; lastU = u;
    // the name opens from the middle, then the tagline settles in
    const n = range(u, 0.08, 0.85), t = range(u, 0.8, 1.35), out = range(u, 1.55, 1.85);
    // flower specks gather into the letters; the type itself only appears as they land
    nameFx.draw([n, t], 1);
    h1.style.opacity = (range(n, 0.86, 1) * (1 - out)).toFixed(3);
    tag.style.opacity = (range(t, 0.86, 1) * (1 - out)).toFixed(3);
    // the logo stays with you through the valley, then you pass through it as the garden breaks apart
    if (cue) cue.style.opacity = (1 - range(u, 0.02, 0.12)).toFixed(2);
    beats.forEach(({ el, at }) => {
      const a = ease(range(u, at[0], at[1])) * (1 - ease(range(u, at[2], at[3])));
      el.style.opacity = a.toFixed(3);
      el.style.filter = a < 0.98 ? `blur(${((1 - a) * 6).toFixed(1)}px)` : "none";
      if (el.classList.contains("part")) return;
      el.style.visibility = a > 0.001 ? "visible" : "hidden";
      const z = u < at[2] ? 0.94 + 0.06 * ease(range(u, at[0], at[1])) : 1 + 0.12 * ease(range(u, at[2], at[3]));
      el.style.setProperty("--z", z.toFixed(4));
    });
  }

  // the lamp hangs a little above wherever the cursor meets the garden
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.6), hit = new THREE.Vector3(), lampAt = new THREE.Vector3(0, -50, 0);

  const THIN = [0.62, 0.4, 0.25, 0.15]; let last0 = performance.now(), slowFrames = [], thinned = 0, us = progress(), burst = progress() > 1.9 ? 1 : 0;
  let visible = true, running = false, last = performance.now(), t0 = last, travel = best, first = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !running) loop(); }, { threshold: 0 }).observe(space);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) loop(); });
  function loop() { running = true; last = performance.now(); requestAnimationFrame(frame); }
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000, u = progress();
    us += (u - us) * Math.min(1, dt * 4);
    words(u);

    burst += clamp((us > 1.9 ? 1 : 0) - burst, -dt / 0.9, dt / 1.6);
    const dive = ease(range(us, 0.05, 1.95)), d = ease(burst), thr = range(us, 3.85, 4.8);
    // you pass through the logo as the garden bursts
    { const h = ease(Math.min(1, burst * 1.5));
      mark.style.transform = h > 0 ? `scale(${(1 + h * 0.5).toFixed(4)})` : "";
      mark.style.opacity = (1 - h).toFixed(3);
      mark.style.filter = h > 0.02 ? `blur(${(h * 8).toFixed(1)}px)` : "none";
      mark.style.visibility = h > 0.995 ? "hidden" : "visible"; }
    travel += (0.12 * (1 - d * 0.7)) * dt;
    uniforms.uTime.value = t;
    uniforms.uTravel.value = travel + dive * 9;
    uniforms.uGrow.value = Math.min(1, t / 2.8);
    uniforms.uDisperse.value = d;
    freeU.uShow.value = ease(range(us, 2.2, 3.0)) * (1 - range(us, 4.4, 4.8));
    part += ((us < 0.3 ? partTarget : 0) - part) * Math.min(1, dt * 2.4);
    uniforms.uPart.value = ease(part);
    if (part > 0.001) { const r = mark.getBoundingClientRect(), sr = stage.getBoundingClientRect(); uniforms.uPartAt.value.set(((r.left + r.width / 2 - sr.left) / sr.width) * 2 - 1, -(((r.top + r.height / 2 - sr.top) / sr.height) * 2 - 1)); }
    uniforms.uThrough.value = t * 0.15 * d + thr * thr * 26;
    terrain.visible = d < 0.55;
    drift.uniforms.uAlpha.value = Math.min(1, t / 3) * (1 - range(us, 4.4, 4.8));
    const inPlant = us > PLANT.start;
    // the plant is lit like a photograph: almost no bloom, except for the glowing bud at the end
    bloom.strength = inPlant ? 0.4 + 0.12 * ease(range(us, PLANT.bud[0], PLANT.end)) : 0.6 + d * 0.1;
    const glOn = us < 4.8 || (inPlant && us < PLANT.end + 0.05);
    canvas.style.opacity = (inPlant ? ease(range(us, PLANT.start, PLANT.start + 0.4)) * (1 - ease(range(us, PLANT.end - 0.25, PLANT.end))) : 1 - ease(range(us, 4.35, 4.8))).toFixed(3);
    if (inPlant) { plant.setPointer(mouse.x, mouse.y, mouse.on); plant.update(us, t); scenePass.scene = plant.scene; scenePass.camera = plant.camera; } else { scenePass.scene = scene; scenePass.camera = camera; }
    sky.draw(us, t);
    finale.draw(us, t);

    mouse.tx += ((mouse.on ? mouse.x : 0) - mouse.tx) * Math.min(1, dt * 3);
    mouse.ty += ((mouse.on ? mouse.y : 0) - mouse.ty) * Math.min(1, dt * 3);
    uniforms.uMouseOn.value += (mouse.on * (1 - d) - uniforms.uMouseOn.value) * Math.min(1, dt * 4);
    uniforms.uMouse.value.lerp(new THREE.Vector2(mouse.x, mouse.y), uniforms.uMouse.value.x > 5 ? 1 : Math.min(1, dt * 9));
    const sc = (((DEPTH - 6 - uniforms.uTravel.value) % DEPTH) + DEPTH) % DEPTH;
    uniforms.uCamX.value = pathX(sc);
    const ahead = (pathX(sc - 7) - pathX(sc)) / 7;
    camera.rotation.y = -Math.atan(ahead) * (1 - d) - mouse.tx * 0.06;
    camera.rotation.x = (small ? -0.2 : -0.17) + dive * 0.1 + d * 0.06 + mouse.ty * 0.03;
    camera.position.set(0, (small ? 0.75 : 0.62) - dive * 0.55 + Math.sin(t * 0.35) * 0.03, 0);
    camera.updateMatrixWorld();
    if (mouse.on) {
      ray.setFromCamera(new THREE.Vector2(mouse.x, mouse.y), camera);
      if (ray.ray.intersectPlane(plane, hit)) { hit.y += 0.7; lampAt.lerp(hit, lampAt.y < -10 ? 1 : Math.min(1, dt * 10)); }
    }
    uniforms.uLamp.value.copy(lampAt);
    if (glOn || first) composer.render();
    if (first) { first = false; ready(); }
    // a slower graphics card gets a lighter garden: thin every bed evenly until it runs smoothly
    // judged quickly (a quarter second of frames) and in several steps, so a slow machine never sits through a stuck page
    if (t > 0.6 && thinned < THIN.length && us < 1.95 && !/[?&]full/.test(location.search)) {
      slowFrames.push((now - last0) / 1000);
      const n = slowFrames.length, sum = slowFrames.reduce((a, b) => a + b, 0);
      if (n >= 12 || sum > 0.6) {
        slowFrames = [];
        if (sum / n > 1 / 45) { const k = THIN[thinned++]; valley.children.forEach((m) => { if (m.userData.full) m.geometry.instanceCount = Math.floor(m.userData.full * k); }); }
        else if (n >= 12) thinned = THIN.length;
      }
    }
    last0 = now;
    requestAnimationFrame(frame);
  }

  // auto scroll: extra rests where the pictures speak (the name, the garden bursting, the named stars, the people joining up)
  const auto = createAutoScroll({
    space, stage, END, button: document.querySelector(".auto-toggle"),
    extraStops: [
      { u: 1.4, hold: 2.6 },      // Lifora, a journey to a better life
      { u: 1.98, hold: 1.8 },     // the garden bursts into petals
      { u: 5.5, hold: 3.2 },      // the named stars, one by one
      { u: 6.6, hold: 1.4 },      // they settle inside the body
      { u: 19.38, hold: 1.4 },    // the people link up to you
    ],
  });

  function ready() {
    space.classList.add("ready");
    const go = () => {
      if (loader) loader.classList.add("gone");
      if (window.scrollY < 40) setTimeout(() => playIntro(mark, { logoOnly: true }), 250);
      auto.start(window.scrollY < 40 ? 2600 : 1500);
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 400));
  }
  loop();
}

try { if (canvas) start(); } catch (e) { console.error(e); fail(); }
