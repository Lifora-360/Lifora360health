/* Lifora home, chapter 3: a plant grows out of the dark, as a real specimen would.
   Roots spread first, then the stem rises node by node, each node puts out a leaf on its stalk that
   emerges folded and unfurls, a bud forms at the crown, and the grown plant settles into a slow sway.
   The camera then visits each of the six leaves, bottom to top, pulls back, and flies into the bud.
   Original work, built on three.js. Everything is modelled in code: leaf blades with their own
   outline, midrib, veins, curl and thickness; a tapered stem with swollen nodes; branching roots;
   overlapping bud petals. Lit with physically based materials, soft shadows and leaf translucency. */
import * as THREE from "./vendor/three.module.min.js";
import { Shape, petal, toGeometry } from "./flora.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);
const smooth = (a, b, x) => ease(range(x, a, b));

// when each part of the chapter happens, in screen heights of scrolling
export const PLANT = { start: 7.45, grow: [7.85, 9.35], leaves: 9.5, whole: [15.5, 15.9], bud: [16.6, 17.2], end: 17.2 };

/* ---------- textures, painted once on canvases ---------- */
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }

// a leaf of dark glass: a near-black body (map), its relief (bump), and the light drawn into it (emissive):
// a bright margin, a bright midrib, branching veins and a fine net. u runs up the canvas from the stalk to the tip.
const m2 = (j) => j % 2 === 0;
function leafTextures(seed, small) {
  const r = rng(seed), W = small ? 384 : 768, H = W * 2, mid = W / 2;
  const [cA, a] = canvas(W, H), [cB, b] = canvas(W, H), [cE, e] = canvas(W, H);
  let g = a.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#0e141c"); g.addColorStop(0.5, "#141b24"); g.addColorStop(1, "#0e141c");
  a.fillStyle = g; a.fillRect(0, 0, W, H);
  b.fillStyle = "#7a7a7a"; b.fillRect(0, 0, W, H);
  e.fillStyle = "#000"; e.fillRect(0, 0, W, H);
  a.lineCap = b.lineCap = e.lineCap = "round";
  // veins drawn in leaf space (v across from -1 to 1, u along from stalk to tip), so they follow the blade.
  // like a real skeleton leaf: a fine bright midrib, a handful of main veins arching towards the tip,
  // and a delicate net of hair-thin veinlets forking between them, all fading towards the margin
  const P = (u, v) => [mid + v * mid * 0.985, H * (1 - u)];
  const line = (pts, w, alpha) => {
    e.strokeStyle = `rgba(236,244,255,${alpha})`; e.lineWidth = w; e.beginPath(); pts.forEach(([px, py], i) => (i ? e.lineTo(px, py) : e.moveTo(px, py))); e.stroke();
    b.strokeStyle = "rgba(40,40,40,0.5)"; b.lineWidth = w * 1.6; b.beginPath(); pts.forEach(([px, py], i) => (i ? b.lineTo(px, py) : b.moveTo(px, py))); b.stroke();
  };
  // a faint glassy body, a little brighter along the middle
  { const gb = e.createLinearGradient(0, 0, W, 0); gb.addColorStop(0, "rgb(8,10,13)"); gb.addColorStop(0.5, "rgb(14,17,21)"); gb.addColorStop(1, "rgb(8,10,13)"); e.fillStyle = gb; e.fillRect(0, 0, W, H); }
  // a forking veinlet: wanders outward and upward, splits, thins and fades
  const fork = (u, v, du, dv, len, w, al, depth, side) => {
    const pts = [P(u, side * v)];
    for (let s = 0; s < 6; s++) {
      const t = 0.35 * (r() - 0.5); const ndu = du * Math.cos(t) - dv * Math.sin(t), ndv = du * Math.sin(t) + dv * Math.cos(t); du = ndu; dv = ndv;
      u += du * len / 6; v += dv * len / 6;
      if (v > 0.97 || u > 0.985 || u < 0.01) break;
      pts.push(P(u, side * v));
    }
    if (pts.length > 1) line(pts, w, al);
    if (depth > 0 && v < 0.95) for (let k = 0; k < 2; k++) { const an = (k ? 0.5 : -0.5) + (r() - 0.5) * 0.3; fork(u, v, du * Math.cos(an) - dv * Math.sin(an), du * Math.sin(an) + dv * Math.cos(an), len * 0.62, w * 0.75, al * 0.88, depth - 1, side); }
  };
  const curveOf = (u0, span, reach, bend, n) => { const pts = []; for (let s = 0; s <= n; s++) { const f = s / n; pts.push([Math.min(u0 + Math.pow(f, bend) * span, 0.99), Math.pow(f, 0.85) * reach]); } return pts; };
  const MAIN = [[0.02, 0.3, 0.92, 1.25], [0.1, 0.4, 0.93, 1.05], [0.21, 0.44, 0.92, 0.95], [0.33, 0.42, 0.9, 0.9], [0.46, 0.38, 0.86, 0.88], [0.6, 0.3, 0.78, 0.85]];
  const lw = W / 512;
  for (const side of [-1, 1]) {
    MAIN.forEach(([u0, span, reach, bend], k) => {
      const c = curveOf(u0 + (r() - 0.5) * 0.012, span, reach, bend, 40);
      // the main vein, brightest near the midrib, fading as it nears the edge
      for (let s = 0; s < 4; s++) line(c.slice(s * 10, s * 10 + 11).map(([u, v]) => P(u, side * v)), lw * (1.3 - s * 0.2), 0.92 - s * 0.12);
      // veinlets fork off along it, outward and towards the tip
      for (let j = 0; j < 12; j++) {
        const f = 0.08 + j * 0.075 + r() * 0.04, [ub, vb] = c[Math.min(40, Math.round(f * 40))];
        fork(ub, vb, 0.35 + r() * 0.2, 0.9, 0.17 + r() * 0.07, lw * 0.75, 0.85, 3, side);
        fork(ub, vb, -0.3 + r() * 0.1, 0.9, 0.11, lw * 0.6, 0.7, 2, side);
      }
    });
    // the corners by the stalk get their own fine veins
    for (let j = 0; j < 6; j++) fork(0.012 + j * 0.01, 0.05, 0.12 + j * 0.05, 1, 0.22, lw * 0.75, 0.8, 3, side);
    // a hair-fine net everywhere else
    for (let k = 0; k < (small ? 110 : 200); k++) fork(0.03 + r() * 0.9, r() * 0.92, 0.4 + r() * 0.4, 0.6 + r() * 0.4, 0.05 + r() * 0.04, lw * 0.5, 0.5, 1, side);
  }
  // a fine bright midrib, thicker at the stalk
  for (let y = H; y > 0; y -= 2) {
    const k = y / H, w = W * (0.003 + 0.006 * k);
    e.fillStyle = "rgba(244,248,255,0.95)"; e.fillRect(mid - w / 2, y - 2, w, 3);
    b.fillStyle = "#1a1a1a"; b.fillRect(mid - w * 0.8, y - 2, w * 1.6, 3);
  }
  // a thin bright margin
  // a bright margin with a soft cool halo inside it
  const mw = W * 0.03;
  for (const x of [0, W]) { const gg = e.createLinearGradient(x, 0, x === 0 ? mw : W - mw, 0); gg.addColorStop(0, "rgba(252,253,255,1)"); gg.addColorStop(0.32, "rgba(240,248,255,1)"); gg.addColorStop(0.5, "rgba(190,215,255,0.4)"); gg.addColorStop(1, "rgba(150,190,255,0)"); e.fillStyle = gg; e.fillRect(x === 0 ? 0 : W - mw, 0, mw, H); }
  // a warm amber glow along one edge towards the stalk, as if lit from the ribbon below
  { const gw = e.createLinearGradient(0, H * 0.35, 0, H); gw.addColorStop(0, "rgba(255,140,60,0)"); gw.addColorStop(0.6, "rgba(255,140,60,0.55)"); gw.addColorStop(1, "rgba(255,140,60,0.2)");
    e.globalCompositeOperation = "lighter"; e.fillStyle = gw; e.fillRect(0, H * 0.35, W * 0.05, H * 0.65); e.globalCompositeOperation = "source-over"; }
  const map = new THREE.CanvasTexture(cA); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = 4;
  const emi = new THREE.CanvasTexture(cE); emi.colorSpace = THREE.SRGBColorSpace; emi.anisotropy = 4;
  return { map, bump, emi };
}

function roughTexture(seed) {
  const r = rng(seed), [c, x] = canvas(128, 128);
  x.fillStyle = "rgb(128,128,128)"; x.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 220; k++) { const v = 95 + r() * 80; x.fillStyle = `rgba(${v},${v},${v},0.35)`; x.beginPath(); x.arc(r() * 128, r() * 128, 2 + r() * 14, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// stem and roots: fine lengthwise grain and a few pale lenticels
function barkTextures(seed) {
  const r = rng(seed), [cA, a] = canvas(64, 256), [cB, b] = canvas(64, 256);
  a.fillStyle = "#d8dccb"; a.fillRect(0, 0, 64, 256); b.fillStyle = "#808080"; b.fillRect(0, 0, 64, 256);
  for (let k = 0; k < 70; k++) {
    const x = r() * 64, w = 0.6 + r() * 1.6, v = 150 + r() * 100;
    a.fillStyle = `rgba(${v},${v},${v - 10},0.35)`; a.fillRect(x, 0, w, 256);
    b.fillStyle = `rgba(${r() < 0.5 ? 40 : 210},${r() < 0.5 ? 40 : 210},128,0.25)`; b.fillRect(x, 0, w, 256);
  }
  for (let k = 0; k < 40; k++) { const x = r() * 64, y = r() * 256; a.fillStyle = "rgba(255,250,225,0.45)"; a.fillRect(x, y, 1.5, 3 + r() * 3); b.fillStyle = "rgba(220,220,220,0.6)"; b.fillRect(x, y, 1.5, 4); }
  const map = new THREE.CanvasTexture(cA), bump = new THREE.CanvasTexture(cB);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map, bump };
}

/* ---------- geometry ---------- */
// a tube along a curve whose radius changes along its length. Rings are in order, so drawing only the
// first part of the index grows it from the base.
function tubeGeo(curve, rings, sides, rFn, colFn, vRep = 1) {
  const fr = curve.computeFrenetFrames(rings, false), pos = [], nor = [], uv = [], col = [], idx = [];
  const n = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, c = curve.getPointAt(t), r = rFn(t), cc = colFn(t);
    for (let j = 0; j <= sides; j++) {
      const an = (j / sides) * Math.PI * 2;
      n.copy(fr.normals[i]).multiplyScalar(Math.cos(an)).addScaledVector(fr.binormals[i], Math.sin(an));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / sides, t * vRep); col.push(cc[0], cc[1], cc[2]);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.ring = sides * 6; g.userData.rings = rings;
  return g;
}

// one leaf blade, length 1 along +x, with its own outline, midrib fold, arch, wavy margin and twist
function leafGeo(p, NU, NV) {
  const pos = [], uv = [], aL = [], idx = [];
  const q = Math.log(0.5) / Math.log(p.peak);
  for (let a = 0; a <= NU; a++) {
    const u = a / NU;
    // rounded base, wide body and a long pointed tip with a slight pinch before it
    const prof = u <= 0 || u >= 1 ? 0 : Math.pow(Math.sin(Math.min(u * 2.2, Math.PI * 0.5)), 0.75) * Math.pow(1 - u, 1.38) * (1 - 0.18 * Math.exp(-Math.pow((u - 0.86) / 0.08, 2)));
    let w = p.wr * 0.9 * prof;
    // rises from the stalk, then arches gently down towards the tip
    const midY = Math.sin(u * Math.PI * 0.82) * p.arch - Math.pow(u, 2.3) * p.arch * 0.85 + Math.sin(u * Math.PI * 2) * 0.012 * u;
    for (let b = 0; b <= NV; b++) {
      const v = (b / NV) * 2 - 1, side = v < 0 ? -1 : 1, e = Math.abs(v);
      // each margin has its own slight irregularity
      const wob = 1 + p.wobA * Math.sin(u * p.wobF + p.ph * side) + 0.5 * p.wobA * Math.sin(u * p.wobF * 2.3 + p.ph * 1.7 * side);
      const serr = 1 + 0.014 * Math.abs(Math.sin(u * 70 + side)) * smooth(0.8, 1, e);
      const ws = w * (1 + p.asym * side) * wob * serr;
      let z = v * ws;
      // the small ripple shrinks with the blade, so both edges and every vein meet in one point at the tip
      let y = midY + p.fold * Math.abs(z) - p.cup * Math.pow(e, 2.5) * ws + 0.012 * Math.sin(u * 13 + side * 1.3) * e * smooth(0.1, 0.3, u) * Math.min(1, ws * 6);
      z += p.bend * u * u;
      // twist along the length
      const tw = p.twist * u, ct = Math.cos(tw), st = Math.sin(tw), yy = (y - midY) * ct - z * st + midY, zz = (y - midY) * st + z * ct;
      pos.push(u, yy, zz); uv.push((v + 1) / 2, u); aL.push(u, v, midY);
    }
  }
  const row = NV + 1;
  for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) { const k = a * row + b; idx.push(k, k + row, k + 1, k + 1, k + row, k + row + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aL", new THREE.Float32BufferAttribute(aL, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- materials ---------- */
// light passing through a thin leaf or petal from a lamp behind it
const TRANSLUCENT = `
  {
    vec3 Vd = normalize(vViewPosition);
    float through = max(dot(-normal, uBackL), 0.0);
    float forward = pow(max(dot(-Vd, uBackL), 0.0), 3.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * uBackC * through * (0.45 + 1.2 * forward) * uTrans;
  }`;

function leafMaterial(tex, rough, shared, small) {
  const u = { uOpen: { value: 0 }, uDim: { value: 0 }, uHi: { value: 0 }, uTrans: { value: 1 }, uBackL: shared.uBackL, uBackC: shared.uBackC };
  const m = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: small ? 1.0 : 1.4, roughnessMap: rough, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, emissiveMap: tex.emi, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.5,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aL; uniform float uOpen;")
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        // folded along the midrib while young, the two halves open out as it unfurls
        float s_ = aL.y < 0.0 ? -1.0 : 1.0, fa_ = (1.0 - uOpen) * 1.3, ca_ = cos(fa_), sa_ = sin(fa_);
        objectNormal = vec3(objectNormal.x, objectNormal.y * ca_ + s_ * objectNormal.z * sa_, objectNormal.z * ca_ - s_ * objectNormal.y * sa_);`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        { float y_ = transformed.y - aL.z;
          transformed = vec3(transformed.x, y_ * ca_ + s_ * transformed.z * sa_ + aL.z, transformed.z * ca_ - s_ * y_ * sa_);
          float cu_ = (1.0 - uOpen) * 2.3 * aL.x * aL.x;
          transformed.y += cu_ * 0.3 * aL.x; transformed.x -= cu_ * 0.09 * aL.x; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uDim, uHi, uTrans; uniform vec3 uBackL, uBackC;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        // the underside is paler and greyer
        if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), 0.3) * vec3(1.25, 1.35, 1.1);
        diffuseColor.rgb *= 1.0 - 0.6 * uDim;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= emissiveColor.rgb * 3.6 * (1.0 - 0.7 * uDim);")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TRANSLUCENT)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        gl_FragColor.rgb = totalEmissiveRadiance * 1.1 + vec3(0.6, 0.75, 0.9) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 5.0) * 0.04 * (1.0 + uHi) * (1.0 - 0.7 * uDim);`);
  };
  m.customProgramCacheKey = () => "lifora-leaf";
  return { m, u };
}

function petalMaterial(shared) {
  const u = { uTrans: { value: 1.4 }, uBackL: shared.uBackL, uBackC: shared.uBackC };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, emissive: new THREE.Color(1, 0.55, 0.22), emissiveIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTrans; uniform vec3 uBackL, uBackC;")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TRANSLUCENT);
  };
  m.customProgramCacheKey = () => "lifora-petal";
  return m;
}

// clear glass: you see through the middle, the edges glow, a little warmer near the soil
function clearGlass(side) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: side || THREE.FrontSide,
    vertexShader: "varying vec3 vN, vV; varying float vY; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vY = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `varying vec3 vN, vV; varying float vY;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8);
        vec3 c = mix(vec3(0.78, 0.9, 1.0), vec3(1.0, 0.6, 0.3), smoothstep(2.2, 0.1, vY) * 0.5);
        gl_FragColor = vec4(c * (0.012 + pow(f, 1.5) * 2.6), 1.0);
      }`
  });
}
// dark glass whose edges catch the light: a thin bright outline round every stem and stalk
function rimGlass(side) {
  const m = new THREE.MeshStandardMaterial({ color: 0x020304, roughness: 0.55, metalness: 0, side: side || THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", `#include <opaque_fragment>
      { float f = 1.0 - abs(dot(normal, normalize(vViewPosition))); gl_FragColor.rgb += vec3(0.86, 0.93, 1.0) * (pow(f, 3.5) * 1.8 + 0.02); }`);
  };
  m.customProgramCacheKey = () => "lifora-rim";
  return m;
}

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };   // sRGB hex to linear
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export function createPlant(small, renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 200);
  const plant = new THREE.Group(); scene.add(plant);
  const rnd = rng(11);
  if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  /* ---------- light: a warm key from the upper left, cool and warm rims from behind, a little sky ---------- */
  scene.add(new THREE.HemisphereLight(0x9aa890, 0x120c06, 0.3));
  const key = new THREE.DirectionalLight(0xfff0da, 3.2);
  key.position.set(-3.2, 6.5, 4.5); key.target.position.set(0, 1.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3.6, bottom: -3.4, near: 1, far: 16 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3;
  scene.add(key, key.target);
  const rimC = new THREE.DirectionalLight(0xbcd2ff, 2.2); rimC.position.set(3.5, 3.5, -4); rimC.target.position.set(0, 2, 0); scene.add(rimC, rimC.target);
  const rimW = new THREE.DirectionalLight(0xffc489, 1.3); rimW.position.set(-4, 1.2, -3); rimW.target.position.set(0, 1.5, 0); scene.add(rimW, rimW.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35); fill.position.set(3, 1, 5); scene.add(fill);
  const shared = { uBackL: { value: new THREE.Vector3() }, uBackC: { value: new THREE.Color(0xd8ff9a).multiplyScalar(1.1) } };
  const backW = new THREE.Vector3().subVectors(rimC.position, rimC.target.position).normalize();

  // a faint field of stars far behind
  {
    const n = small ? 400 : 700, p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const th = rnd() * 6.283, ph = Math.acos(rnd() * 2 - 1), r = 40 + rnd() * 40; p.set([Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r * 0.7 + 2, -Math.abs(Math.sin(ph) * Math.sin(th) * r) - 10], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: small ? 1.3 : 1.5, sizeAttenuation: false, transparent: true, opacity: 0.4, depthWrite: false })));
  }

  const bark = barkTextures(5), rough = roughTexture(9);

  /* ---------- the stem: zigzags a little at each node, swells at the nodes, tapers to the crown ---------- */
  const AT = [0.19, 0.28, 0.43, 0.54, 0.67, 0.77];
  const pts = [new THREE.Vector3(0, -0.12, 0)];
  [[0.02, 0.0, 0.0], [0.03, 0.66, 0.05], [-0.11, 1.38, -0.03], [0.1, 2.16, 0.06], [-0.08, 2.94, -0.04], [0.04, 3.6, 0.02], [-0.01, 4.12, 0]].forEach(([x, y, z]) => pts.push(new THREE.Vector3(x, y, z)));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const R0 = small ? 0.032 : 0.028;
  const stemR = (t) => {
    let r = R0 * (1.25 - 0.8 * Math.pow(t, 0.85)) * (1 + 0.25 * Math.exp(-t * 40));
    
    return r;
  };
  const cBase = lin("#5a5226"), cMid = lin("#3c6e24"), cTop = lin("#5c9c32");
  const stemCol = (t) => (t < 0.35 ? mixc(cBase, cMid, ease(t / 0.35)) : mixc(cMid, cTop, ease((t - 0.35) / 0.65)));
  const stemMat = clearGlass();
  const stemGeo = tubeGeo(curve, small ? 140 : 200, small ? 10 : 16, stemR, stemCol, 14);
  const stem = new THREE.Mesh(stemGeo, stemMat); stem.castShadow = stem.receiveShadow = false; plant.add(stem);
  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), stemMat);
  plant.add(tipCap);

  /* ---------- the soil it grows from: a low dark mound, with grains that catch the light ---------- */
  const soilH = (x, z) => { const r2 = x * x + z * z; return -0.16 + 0.14 * Math.exp(-r2 / 0.4) + 0.012 * Math.sin(x * 5.3 + 1.7) * Math.cos(z * 4.1 - 0.6) + 0.007 * Math.sin(x * 13.7 - z * 9.1) * Math.cos(z * 11.3 + x * 3.7); };
  {
    const seg = small ? 110 : 170, geo = new THREE.PlaneGeometry(6, 6, seg, seg); geo.rotateX(-Math.PI / 2);
    const P = geo.attributes.position, col = new Float32Array(P.count * 3);
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), z = P.getZ(k), r = Math.hypot(x, z); P.setY(k, soilH(x, z) + (rnd() - 0.5) * 0.012);
      const f = Math.pow(Math.max(0, 1 - r / 2.0), 1.6) * (0.6 + 0.8 * rnd());
      col.set([0.03 * f, 0.028 * f, 0.027 * f], k * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const soil = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    soil.receiveShadow = true; plant.add(soil);
    const n = small ? 2600 : 5200, pos = new Float32Array(n * 3), dat = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const r = 2.0 * Math.pow(rnd(), 0.85), a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.set([x, soilH(x, z) + 0.004, z], k * 3);
      const glint = rnd() < 0.07 ? 1 : 0;
      dat.set([glint, rnd() * 6.283, r], k * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aD", new THREE.BufferAttribute(dat, 3));
    const grains = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPx: { value: small ? 1.6 : 2.0 }, uShow: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime, uPx, uShow; attribute vec3 aD; varying float vA; varying vec3 vC;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float tw = aD.x > 0.5 ? pow(0.5 + 0.5 * sin(uTime * (1.5 + aD.y) + aD.y * 7.0), 6.0) : 1.0;
          float fade = 1.0 - smoothstep(0.9, 2.0, aD.z);
          vA = (aD.x > 0.5 ? 1.0 * tw : 0.16) * fade * uShow;
          vC = mix(vec3(0.85, 0.88, 0.95), vec3(1.0, 0.62, 0.35), exp(-aD.z * aD.z / 0.25));
          gl_PointSize = uPx * (aD.x > 0.5 ? 2.2 : 1.3) * (4.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * vA * smoothstep(0.5, 0.0, d), 1.0); }`
    }));
    grains.frustumCulled = false; plant.add(grains); scene.userData.grains = grains;
  }
  // a warm glow where the ribbon meets the soil
  const ember = new THREE.PointLight(0xff8a45, 0, 2.2, 1.6); ember.position.set(0.15, 0.12, 0.2); plant.add(ember);

  /* ---------- a ribbon of warm light winding up round the stem, made of fine parallel threads ---------- */
  const ribbonU = { uGrow: { value: 0 }, uTime: { value: 0 } };
  // two narrow ribbons of fine threads, crossing as they climb close round the stem
  for (const [ph, wk] of [[0, 1]]) {
    const N = 240, M = 10, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, t = 0.01 + s * 0.75, c = curve.getPointAt(t), ang = -0.6 + ph + s * Math.PI * 2 * 2.35, rad = 0.2 + (0.05 - 0.2) * Math.pow(s, 0.75) + Math.sin(s * Math.PI * 3 + ph) * 0.02;
      const w = 0.2 * wk * Math.pow(1 - s, 1.6) * Math.pow(Math.min(1, s * 14 + 0.05), 0.5) + 0.008;
      const cx = c.x + Math.cos(ang) * rad, cz = c.z + Math.sin(ang) * rad;
      const tilt = 0.45 + 0.3 * Math.sin(s * 5.0);                       // the band leans and twists as it climbs
      for (let j = 0; j <= M; j++) {
        const v = j / M - 0.5;
        pos.push(cx + Math.cos(ang) * v * w * tilt, c.y + v * w, cz + Math.sin(ang) * v * w * tilt); uv.push(s, j / M);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: ribbonU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uGrow, uTime; varying vec2 vU;
        void main() {
          if (vU.x > uGrow) discard;
          float threads = pow(abs(sin(vU.y * 3.14159 * 14.0)), 6.0) * 0.8 + 0.12;
          float edge = smoothstep(0.0, 0.08, vU.y) * smoothstep(1.0, 0.92, vU.y);
          float rim = exp(-pow((vU.y - 0.5) * 2.0, 8.0) * 0.0) * (smoothstep(0.1, 0.0, vU.y) + smoothstep(0.9, 1.0, vU.y)) * 0.8;
          float along = smoothstep(0.0, 0.08, vU.x) * (1.0 - smoothstep(0.82, 1.0, vU.x)) * smoothstep(uGrow, uGrow - 0.06, vU.x);
          vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.86, 0.72), 0.35 + 0.35 * sin(vU.x * 9.0 - uTime * 0.6));
          gl_FragColor = vec4(c * (threads * edge + rim) * along * 1.15, 1.0);
        }`
    }));
    m.frustumCulled = false; plant.add(m);
  }

  /* ---------- six leaves, each its own shape, on stalks from the nodes ---------- */
  const LEAVES = [];
  const texSets = [leafTextures(101, small), leafTextures(202, small), leafTextures(303, small)];
  const NU = small ? 40 : 56, NV = small ? 12 : 18;
  const greenMat = clearGlass(THREE.DoubleSide);
  AT.forEach((t, i) => {
    const side = i % 2 ? -1 : 1, len = [1.6, 1.53, 1.4, 1.31, 1.17, 1.06][i] * (small ? 0.95 : 1);
    const shape = { wr: 0.6 + rnd() * 0.04, peak: 0.32 + rnd() * 0.13, tip: 0.6 + rnd() * 0.4, asym: (rnd() - 0.5) * 0.08, arch: 0.15 + rnd() * 0.03, fold: 0.08 + rnd() * 0.05,
      cup: 0.05 + rnd() * 0.05, twist: (side > 0 ? 1 : -1) * (0.14 - i * 0.01), bend: (rnd() - 0.5) * 0.08, wobA: 0.025 + rnd() * 0.025, wobF: 6 + rnd() * 6, ph: rnd() * 6 };
    const { m, u } = leafMaterial(texSets[i % 3], rough, shared, small);
    const leaf = new THREE.Mesh(leafGeo(shape, NU, NV), m); leaf.castShadow = false; leaf.receiveShadow = false;
    // where it points: out to its side, raised, turned a little towards the viewer, blade rolled to face us
    const holder = new THREE.Group(), swing = new THREE.Group();
    const yaw = side > 0 ? -0.35 - rnd() * 0.25 : Math.PI + 0.35 + rnd() * 0.25;
    holder.rotateY(yaw); holder.rotateZ(0.22 + i * 0.056 + (rnd() - 0.5) * 0.06); holder.rotateX(side > 0 ? -0.75 - rnd() * 0.15 : 0.75 + rnd() * 0.15);
    // the stalk runs from the node to the base of the blade, leaving the stem upward and arching out
    const node = curve.getPointAt(t), out = new THREE.Vector3(1, 0, 0).applyQuaternion(holder.quaternion);
    const flat = new THREE.Vector3(out.x, 0, out.z).normalize(), plen = 0.22 + rnd() * 0.08;
    const end = node.clone().addScaledVector(flat, plen * 0.85).add(new THREE.Vector3(0, plen * 0.55, 0));
    holder.position.copy(end); holder.updateMatrix();
    // the stalk flows on into the leaf and becomes its midrib: its last points follow the blade's own centre line
    const midY = (q) => Math.sin(q * Math.PI * 0.82) * shape.arch - Math.pow(q, 2.3) * shape.arch * 0.85 + Math.sin(q * Math.PI * 2) * 0.012 * q;
    const onRib = (q) => new THREE.Vector3(q * len, midY(q) * len, shape.bend * q * q * len).applyMatrix4(holder.matrix);
    const pc = new THREE.CatmullRomCurve3([node.clone(), node.clone().addScaledVector(flat, plen * 0.2).add(new THREE.Vector3(0, plen * 0.3, 0)), end.clone().addScaledVector(out, -plen * 0.18), end, onRib(0.04), onRib(0.09)]);
    const pr = R0 * 0.42;
    const stalk = new THREE.Mesh(tubeGeo(pc, 20, small ? 6 : 8, (k) => pr * (1.15 - 0.85 * Math.pow(k, 1.5)) * (0.15 + 0.85 * Math.min(1, k / 0.12)), () => cMid, 2), stemMat); stalk.castShadow = false;
    plant.add(stalk);
    leaf.scale.setScalar(len);
    swing.add(leaf); holder.add(swing); plant.add(holder);
    // a small bud waiting in the angle between stalk and stem
    const ax = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), greenMat);
    ax.scale.set(0.012, 0.03, 0.012); ax.position.copy(node).addScaledVector(flat, R0 * 0.9).add(new THREE.Vector3(0, R0 * 1.2, 0)); ax.rotation.z = -flat.x * 0.5;
    ax.visible = false;
    LEAVES.push({ t, holder, swing, leaf, u, len, side, stalk, ax, seed: rnd() * 6 });
  });

  // two young side shoots at lower nodes, so the stem branches like a real plant
  const shoots = [];
  [].forEach(([li, s]) => {
    const L = LEAVES[li], node = curve.getPointAt(L.t);
    const dir = new THREE.Vector3(-L.side * 0.55, 1, 0.5 * s).normalize();
    const c = new THREE.CatmullRomCurve3([node.clone(), node.clone().addScaledVector(dir, 0.14), node.clone().addScaledVector(dir, 0.3).add(new THREE.Vector3(0, 0.06, 0))]);
    const sm = new THREE.Mesh(tubeGeo(c, 12, 6, (k) => R0 * 0.38 * (1 - k * 0.5), () => cMid, 2), stemMat); sm.castShadow = true; plant.add(sm);
    const { m, u } = leafMaterial(texSets[(li + 1) % 3], rough, shared, small);
    const g = leafGeo({ wr: 0.36, peak: 0.4, tip: 0.8, asym: 0.05 * s, arch: 0.1, fold: 0.25, cup: 0.06, twist: 0.2 * s, bend: 0, wobA: 0.03, wobF: 8, ph: li }, 20, 8);
    const pair = new THREE.Group(); pair.position.copy(c.getPointAt(1));
    for (const k of [-1, 1]) {
      const lf = new THREE.Mesh(g, m); lf.scale.setScalar(0.3 + (k > 0 ? 0.04 : 0)); lf.castShadow = true;
      const h = new THREE.Group(); h.rotateY(k > 0 ? -0.6 : Math.PI + 0.6); h.rotateZ(1.0); h.rotateX(k * -0.6); h.add(lf); pair.add(h);
    }
    plant.add(pair);
    shoots.push({ stem: sm, pair, u, t: L.t });
  });

  /* ---------- the bud at the crown: six petals of warm amber glass round glowing stamens; it opens at the end ---------- */
  const bud = new THREE.Group();
  const budU = { uGlow: { value: 1 } };
  const petMat = new THREE.ShaderMaterial({
    uniforms: budU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "attribute vec2 tone; varying vec3 vN, vV; varying float vT; void main(){ vT = tone.x; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float uGlow; varying vec3 vN, vV; varying float vT;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
        vec3 c = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.7, 0.36), clamp(f * 0.7 + vT * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(c * (0.05 + f * 0.6) * uGlow, 1.0);
      }`
  });
  const budPetals = [];
  {
    for (let w = 0; w < 2; w++) for (let k = 0; k < 3; k++) {
      const S = Shape();
      petal(S, { yaw: 0, len: 0.5 - w * 0.04, wid: 0.2 - w * 0.02, cup: 0.42 + w * 0.06, curl: 0.6 + w * 0.1, lift: 0, round: 0.55, t0: 0.3, nu: 12, nv: 4, start: 0.03 });
      const m = new THREE.Mesh(toGeometry(S), petMat);
      const turn = new THREE.Group(), hinge = new THREE.Group();
      turn.rotation.y = (k / 3) * Math.PI * 2 + w * (Math.PI / 3) + (rnd() - 0.5) * 0.08;
      hinge.add(m); turn.add(hinge); bud.add(turn);
      budPetals.push({ hinge, lift: 1.12 + w * 0.08, w });
    }
    // fine stamens with bright tips, seen through the petals
    const stamMat = new THREE.LineBasicMaterial({ color: 0xffd79a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3, r = 0.035;
      const pts = [new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(Math.cos(a) * r, 0.16, Math.sin(a) * r), new THREE.Vector3(Math.cos(a) * r * 1.5, 0.22, Math.sin(a) * r * 1.5)];
      bud.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), stamMat));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), tipMat); tip.position.copy(pts[2]); bud.add(tip);
    }
    const S2 = Shape(); for (let k = 0; k < 5; k++) petal(S2, { yaw: (k / 5) * Math.PI * 2 + 0.3, len: 0.16, wid: 0.05, cup: 0.2, curl: 0.3, lift: 0.9, round: 0.5, nu: 6, nv: 2 });
    const sepal = new THREE.Mesh(toGeometry(S2), greenMat); sepal.scale.setScalar(0.5); bud.add(sepal);
    const glowL = new THREE.PointLight(0xff8c2b, 0, 1.2, 2); glowL.position.y = 0.12; bud.add(glowL); bud.userData.light = glowL;
    bud.position.copy(curve.getPointAt(1)); bud.position.y -= 0.03;
    bud.scale.setScalar(0.62);
    plant.add(bud);
  }

  /* ---------- where the camera looks ---------- */
  let aspect = 1;
  const top = curve.getPointAt(1);
  function wholeView(dist, lift) {
    const d = (small ? 10.5 : 8.6) * dist;
    return { pos: new THREE.Vector3(-0.6, 2.2 + lift, d), target: new THREE.Vector3(0, 1.95 + lift * 0.4, 0), ox: small ? 0 : 0.42, oy: small ? -0.22 : 0 };
  }
  function leafView(L) {
    plant.updateMatrixWorld(true);
    const c = new THREE.Vector3(0.52 * L.len, -0.08 * L.len, 0).applyMatrix4(L.holder.matrixWorld);
    // look at the leaf from the front, a little above and to its outer side
    const dir = new THREE.Vector3(L.side * 0.35, 0.3, 1).normalize();
    return { pos: c.clone().add(dir.multiplyScalar(L.len * (small ? 2.9 : 1.9))), target: c, ox: small ? 0 : 0.3, oy: small ? -0.78 : 0 };
  }
  const budView = (k) => ({ pos: top.clone().add(new THREE.Vector3(0, 0.25 - k * 0.2, 1.6 - k * 1.58)), target: top.clone().add(new THREE.Vector3(0, 0.12, 0)), ox: 0, oy: 0 });
  let keys = null;
  function buildKeys() {
    const W0 = wholeView(1, 0), W2 = wholeView(1.08, 0.1);
    keys = [[PLANT.start, W0], [PLANT.leaves, W0]];
    LEAVES.forEach((L, i) => { const v = leafView(L), s = PLANT.leaves + i; keys.push([s + 0.42, v], [s + 1, v]); });
    keys.push([PLANT.whole[1], W2], [PLANT.bud[0], W2], [PLANT.bud[0] + 0.3, budView(0)], [PLANT.end, budView(1)]);
  }
  const lerpView = (a, b, k) => ({ pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k), ox: a.ox + (b.ox - a.ox) * k, oy: a.oy + (b.oy - a.oy) * k });
  function viewAt(u) {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [ua, va] = keys[i - 1], [ub, vb] = keys[i]; return lerpView(va, vb, ease((u - ua) / (ub - ua || 1))); }
    return keys[keys.length - 1][1];
  }

  function resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); }
  const reveal = (mesh, f) => { const g = mesh.geometry; mesh.visible = f > 0.001; g.setDrawRange(0, Math.ceil(g.userData.rings * clamp(f, 0, 1)) * g.userData.ring); };
  const vTmp = new THREE.Vector3(), vTmp2 = new THREE.Vector3();
  const pointer = { x: 0, y: 0, on: 0 };

  function update(u, t) {
    const G = range(u, PLANT.grow[0], PLANT.grow[1]);
    // 1. the soil glints, the ribbon of light begins to wind upwards
    const gr = scene.userData.grains.material.uniforms; gr.uTime.value = t; gr.uShow.value = ease(range(u, PLANT.start, PLANT.start + 0.5));
    ribbonU.uGrow.value = ease(range(G, 0.12, 0.75)) * 1.02; ribbonU.uTime.value = t;
    ember.intensity = 1.4 * ease(range(G, 0.1, 0.4));
    // 2. the stem rises
    const S = ease(range(G, 0.1, 0.8));
    reveal(stem, S);
    const tipT = Math.max(0.002, S); tipCap.position.copy(curve.getPointAt(tipT)); tipCap.scale.setScalar(stemR(tipT) * 1.02); tipCap.visible = S > 0.001 && S < 0.999;
    // 3-4. at each node a stalk, then a folded leaf that grows and unfurls
    const focus = clamp(u - PLANT.leaves, -1, 6.5);
    const inLeaves = u > PLANT.leaves + 0.2 && u < PLANT.whole[0];
    const settled = range(G, 0.85, 1);
    LEAVES.forEach((L, i) => {
      const g0 = 0.1 + 0.7 * L.t;                       // when the stem reaches this node
      const p = range(G, g0 + 0.015, g0 + 0.2);
      reveal(L.stalk, range(p, 0, 0.35));
      L.ax.scale.set(0.022, 0.045, 0.022).multiplyScalar(Math.max(0.001, ease(range(p, 0.1, 0.4))));
      const e = ease(range(p, 0.2, 0.75));
      L.leaf.scale.setScalar(L.len * Math.max(0.0001, 0.12 + 0.88 * e) * (e > 0 ? 1 : 0.0001));
      L.u.uOpen.value = ease(range(p, 0.35, 1));
      // 6. once grown, each leaf moves a little on its own
      const idleZ = Math.sin(t * 0.7 + L.seed) * 0.035 * settled;
      L.swing.rotation.x = Math.sin(t * 0.53 + L.seed * 2) * 0.025 * settled;
      // the cursor drags a leaf gently after it: find the small turn that moves its tip towards the pointer
      let tz = 0, ty = 0;
      if (pointer.on && settled > 0.5) {
        const tipAt = (az, ay) => { L.swing.rotation.z = idleZ + az; L.swing.rotation.y = ay; L.swing.updateMatrixWorld(true); return vTmp2.set(L.len * 0.8, 0, 0).applyMatrix4(L.swing.matrixWorld).project(camera); };
        plant.updateMatrixWorld(true);
        const p0 = tipAt(0, 0).clone(), pz = tipAt(0.06, 0).clone().sub(p0), py = tipAt(0, 0.06).clone().sub(p0);
        let dx = pointer.x - p0.x, dy = pointer.y - p0.y; const ra = Math.hypot(dx * aspect, dy);
        const w = Math.exp(-ra * ra / 0.12) * 0.7; dx *= w; dy *= w;
        const det = pz.x * py.y - py.x * pz.y;
        if (Math.abs(det) > 1e-6) { tz = (dx * py.y - py.x * dy) / det * 0.06; ty = (pz.x * dy - dx * pz.y) / det * 0.06; }
        tz = clamp(tz, -0.3, 0.3); ty = clamp(ty, -0.3, 0.3);
      }
      L.dz = (L.dz || 0) + (tz - (L.dz || 0)) * 0.08; L.dy = (L.dy || 0) + (ty - (L.dy || 0)) * 0.08;
      L.swing.rotation.z = idleZ + L.dz; L.swing.rotation.y = L.dy;
      const near = 1 - clamp(Math.abs(focus - i - 0.6) * 1.6, 0, 1);
      L.u.uHi.value = inLeaves ? near : 0;
      L.u.uDim.value += ((inLeaves ? 1 - near : 0) - L.u.uDim.value) * 0.1;
    });
    shoots.forEach((s) => {
      const p = range(G, 0.1 + 0.7 * s.t + 0.12, 0.1 + 0.7 * s.t + 0.3);
      reveal(s.stem, range(p, 0, 0.5)); s.pair.scale.setScalar(Math.max(0.0001, ease(range(p, 0.4, 1))));
      s.u.uOpen.value = 0.35 * ease(range(p, 0.5, 1));
      s.u.uDim.value += ((inLeaves ? 1 : 0) - s.u.uDim.value) * 0.1;
    });
    // 5. the bud forms at the crown
    const b = ease(range(G, 0.76, 1));
    bud.scale.setScalar(Math.max(0.0001, b) * 0.62);
    // at the very end it blooms: the petals fall open and the light inside brightens
    const bloomK = ease(range(u, PLANT.bud[0] + 0.1, PLANT.end - 0.05));
    budPetals.forEach((p) => { p.hinge.rotation.z = p.lift - bloomK * (0.75 + p.w * 0.25 * -1 + 0.2); });
    budU.uGlow.value = 0.8 + 0.06 * Math.sin(t * 1.3) + bloomK * 0.5;
    bud.userData.light.intensity = 0.4 + bloomK * 1.5;
    plant.rotation.y = Math.sin(t * 0.12) * 0.06 * (u < PLANT.leaves ? 1 : 0.3);

    if (!keys) buildKeys();
    // while it grows, the camera rises with it
    let v = viewAt(u);
    if (u < PLANT.leaves) { v = { ...v, target: v.target.clone(), pos: v.pos.clone() }; const k = 1 - S; v.target.y -= k * 1.6; v.pos.y -= k * 1.4; v.pos.z -= k * 1.6; }
    camera.position.copy(v.pos); camera.lookAt(v.target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -v.ox; camera.projectionMatrix.elements[9] = -v.oy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // the lamp behind, in view space, for light shining through leaves and petals
    shared.uBackL.value.copy(vTmp.copy(backW).transformDirection(camera.matrixWorldInverse));
  }
  return { scene, camera, update, resize, rebuild: () => { keys = null; }, setPointer: (x, y, on) => { pointer.x = x; pointer.y = y; pointer.on = on; } };
}
