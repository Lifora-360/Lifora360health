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

// a leaf: colour (map) and relief (bump). u runs up the canvas from the stalk to the tip, v across it
function leafTextures(seed, small) {
  const r = rng(seed), W = small ? 256 : 384, H = W * 2, mid = W / 2;
  const [cA, a] = canvas(W, H), [cB, b] = canvas(W, H);
  let g = a.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "#16300d"); g.addColorStop(0.32, "#2d5419"); g.addColorStop(0.5, "#3b6a22"); g.addColorStop(0.68, "#2d5419"); g.addColorStop(1, "#16300d");
  a.fillStyle = g; a.fillRect(0, 0, W, H);
  g = a.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, "rgba(140,150,40,0.28)"); g.addColorStop(0.45, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,18,4,0.3)");
  a.fillStyle = g; a.fillRect(0, 0, W, H);
  for (let k = 0; k < 600; k++) {
    a.fillStyle = r() < 0.5 ? `rgba(95,135,50,${0.03 + r() * 0.05})` : `rgba(8,26,6,${0.04 + r() * 0.06})`;
    a.beginPath(); a.arc(r() * W, r() * H, 2 + r() * W * 0.05, 0, 7); a.fill();
  }
  b.fillStyle = "#7a7a7a"; b.fillRect(0, 0, W, H);
  a.lineCap = b.lineCap = "round";
  // fine net of tertiary veins
  for (let k = 0; k < (small ? 900 : 1600); k++) {
    let x = r() * W, y = r() * H; const st = W * 0.02;
    a.strokeStyle = "rgba(150,190,95,0.10)"; b.strokeStyle = "rgba(255,255,255,0.22)"; a.lineWidth = b.lineWidth = 1;
    a.beginPath(); b.beginPath(); a.moveTo(x, y); b.moveTo(x, y);
    for (let s = 0; s < 3; s++) { const an = r() * 6.283; x += Math.cos(an) * st; y += Math.sin(an) * st; a.lineTo(x, y); b.lineTo(x, y); }
    a.stroke(); b.stroke();
  }
  // secondary veins: arching out from the midrib, looping near the margin
  const n = 8 + ((r() * 4) | 0);
  for (let k = 0; k < n; k++) {
    const y0 = H * (1 - (0.05 + ((k + 0.2 + r() * 0.5) / n) * 0.84));
    for (const side of [-1, 1]) {
      const rise = H * (0.08 + 0.08 * r()), ex = mid + side * W * (0.4 + r() * 0.06), ey = y0 - rise, bow = 0.12 + r() * 0.14;
      const loop = r() < 0.3, k1 = 0.1 + r() * 0.2;
      const path = (c) => {
        c.beginPath(); c.moveTo(mid, y0);
        c.quadraticCurveTo(mid + side * W * bow, y0 - rise * k1, ex, ey);
        if (loop) c.quadraticCurveTo(ex + side * W * 0.03, ey - H * 0.25 / n, ex - side * W * 0.01, ey - H * 0.6 / n);
      };
      a.strokeStyle = "rgba(20,40,10,0.22)"; a.lineWidth = W * 0.01; path(a); a.stroke();
      a.strokeStyle = `rgba(175,205,115,${0.22 + r() * 0.12})`; a.lineWidth = W * 0.0045; path(a); a.stroke();
      b.strokeStyle = "rgba(50,50,50,0.7)"; b.lineWidth = W * 0.009; path(b); b.stroke();
    }
  }
  // the midrib, broad at the stalk and fine at the tip
  for (let y = H; y > 0; y -= 2) {
    const k = y / H, w = W * (0.006 + 0.022 * k);
    a.fillStyle = "rgba(190,210,125,0.85)"; a.fillRect(mid - w / 2, y - 2, w, 3);
    a.fillStyle = "rgba(235,245,190,0.35)"; a.fillRect(mid - w * 0.15, y - 2, w * 0.3, 3);
    b.fillStyle = "#1a1a1a"; b.fillRect(mid - w * 0.7, y - 2, w * 1.4, 3);
  }
  // a few small marks of age: tiny brown spots and a worn patch near the edge
  for (let k = 0; k < 6; k++) {
    const side = r() < 0.5 ? -1 : 1, x = mid + side * W * (0.3 + r() * 0.17), y = H * (0.1 + r() * 0.8), rr = 1.5 + r() * W * 0.012;
    a.fillStyle = `rgba(105,80,30,${0.25 + r() * 0.25})`; a.beginPath(); a.arc(x, y, rr, 0, 7); a.fill();
    b.fillStyle = "rgba(60,60,60,0.6)"; b.beginPath(); b.arc(x, y, rr, 0, 7); b.fill();
  }
  const map = new THREE.CanvasTexture(cA); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(cB); bump.anisotropy = 4;
  return { map, bump };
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
    let w = p.wr * Math.pow(Math.sin(Math.PI * Math.pow(u, q)), 0.78);
    w *= 1 - p.tip * smooth(0.62, 1, u) * 0.4;                         // a drawn-out drip tip
    w *= 1 - 0.25 * (1 - smooth(0, 0.08, u));                          // narrows into the stalk
    const midY = -p.arch * u * u + 0.04 * Math.sin(u * 3.1) * p.arch;
    for (let b = 0; b <= NV; b++) {
      const v = (b / NV) * 2 - 1, side = v < 0 ? -1 : 1, e = Math.abs(v);
      // each margin has its own slight irregularity
      const wob = 1 + p.wobA * Math.sin(u * p.wobF + p.ph * side) + 0.5 * p.wobA * Math.sin(u * p.wobF * 2.3 + p.ph * 1.7 * side);
      const serr = 1 + 0.014 * Math.abs(Math.sin(u * 70 + side)) * smooth(0.8, 1, e);
      const ws = w * (1 + p.asym * side) * wob * serr;
      let z = v * ws;
      let y = midY + p.fold * Math.abs(z) - p.cup * Math.pow(e, 2.5) * ws + 0.012 * Math.sin(u * 13 + side * 1.3) * e * smooth(0.1, 0.3, u);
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
  const m = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: small ? 1.6 : 2.2, roughnessMap: rough, roughness: 1, metalness: 0, side: THREE.DoubleSide });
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
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TRANSLUCENT)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        gl_FragColor.rgb += vec3(0.9, 0.78, 0.5) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0) * 0.08 * uHi;`);
  };
  m.customProgramCacheKey = () => "lifora-leaf";
  return { m, u };
}

function petalMaterial(shared) {
  const u = { uTrans: { value: 1.4 }, uBackL: shared.uBackL, uBackC: shared.uBackC };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, emissive: new THREE.Color(1, 0.55, 0.5), emissiveIntensity: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTrans; uniform vec3 uBackL, uBackC;")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + TRANSLUCENT);
  };
  m.customProgramCacheKey = () => "lifora-petal";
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
  const AT = [0.15, 0.28, 0.41, 0.54, 0.66, 0.77];
  const pts = [new THREE.Vector3(0, -0.12, 0)];
  [[0.08, 0.6], [-0.06, 1.15], [0.1, 1.7], [-0.1, 2.25], [0.08, 2.8], [-0.07, 3.3], [0.03, 3.8], [0, 4.15]].forEach(([x, y], i) => pts.push(new THREE.Vector3(x, y, (i % 2 ? 0.03 : -0.03))));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const R0 = small ? 0.072 : 0.066;
  const stemR = (t) => {
    let r = R0 * (1 - t * 0.68) * (1 + 0.35 * Math.exp(-t * 40));
    for (const a of AT) r += R0 * 0.22 * (1 - a * 0.5) * Math.exp(-Math.pow((t - a) / 0.014, 2));
    return r;
  };
  const cBase = lin("#5a5226"), cMid = lin("#3c6e24"), cTop = lin("#5c9c32");
  const stemCol = (t) => (t < 0.35 ? mixc(cBase, cMid, ease(t / 0.35)) : mixc(cMid, cTop, ease((t - 0.35) / 0.65)));
  const stemMat = new THREE.MeshStandardMaterial({ map: bark.map, bumpMap: bark.bump, bumpScale: 1.2, vertexColors: true, roughness: 0.88, metalness: 0 });
  const stemGeo = tubeGeo(curve, small ? 140 : 200, small ? 10 : 16, stemR, stemCol, 14);
  const stem = new THREE.Mesh(stemGeo, stemMat); stem.castShadow = stem.receiveShadow = true; plant.add(stem);
  const tipCap = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...cTop), roughness: 0.6 }));
  plant.add(tipCap);

  /* ---------- roots: thick primaries that branch into finer and finer roots ---------- */
  const roots = [];
  const rootMat = new THREE.MeshStandardMaterial({ map: bark.map, bumpMap: bark.bump, bumpScale: 1.5, vertexColors: true, roughness: 0.85, metalness: 0 });
  const rDark = lin("#4a3218"), rGold = lin("#b88a4c");
  function growRoot(p0, dir, len, r0, depth, birth, span) {
    const n = depth === 0 ? 14 : depth === 1 ? 9 : 6, step = len / n, P = [p0.clone()], d = dir.clone().normalize(), p = p0.clone();
    for (let k = 0; k < n; k++) {
      d.x += (rnd() - 0.5) * 0.5; d.z += (rnd() - 0.5) * 0.5; d.y += (rnd() - 0.5) * 0.3 - 0.12; d.normalize();
      p.addScaledVector(d, step); P.push(p.clone());
    }
    const c = new THREE.CatmullRomCurve3(P);
    const g = tubeGeo(c, n * 3, depth === 0 ? (small ? 7 : 9) : 5, (t) => r0 * (1 - t * 0.88), (t) => mixc(rDark, rGold, Math.min(1, t * 0.8 + depth * 0.3)), 3);
    const m = new THREE.Mesh(g, rootMat); m.castShadow = depth === 0; m.receiveShadow = true;
    m.userData = { birth, span }; plant.add(m); roots.push(m);
    if (depth < 2) {
      const kids = depth === 0 ? (small ? 2 : 3) : (small ? 1 : 2);
      for (let k = 0; k < kids; k++) {
        const t = 0.25 + (k / kids) * 0.5 + rnd() * 0.1, at = c.getPointAt(t), tg = c.getTangentAt(t);
        const side = new THREE.Vector3(rnd() - 0.5, -0.2, rnd() - 0.5).normalize();
        growRoot(at, tg.clone().multiplyScalar(0.4).add(side), len * (0.42 + rnd() * 0.15), r0 * (1 - t * 0.88) * 0.75, depth + 1, birth + span * t, span * 0.7);
      }
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + rnd() * 0.6;
    growRoot(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(Math.cos(a) * 0.75, -0.65, Math.sin(a) * 0.75), 1.0 + rnd() * 0.6, R0 * 0.62, 0, rnd() * 0.12, 0.55);
  }
  // the root collar where the roots meet the stem
  { const s = new THREE.Mesh(new THREE.SphereGeometry(R0 * 1.25, 14, 10), new THREE.MeshStandardMaterial({ map: bark.map, bumpMap: bark.bump, color: new THREE.Color().setRGB(...lin("#4a3a1c")), roughness: 0.85 })); s.scale.y = 0.8; s.position.set(0, -0.1, 0); plant.add(s); roots.collar = s; }

  /* ---------- six leaves, each its own shape, on stalks from the nodes ---------- */
  const LEAVES = [];
  const texSets = [leafTextures(101, small), leafTextures(202, small), leafTextures(303, small)];
  const NU = small ? 40 : 56, NV = small ? 12 : 18;
  const greenMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...lin("#3f7426")), roughness: 0.6, side: THREE.DoubleSide });
  AT.forEach((t, i) => {
    const side = i % 2 ? -1 : 1, len = (1.5 - i * 0.12) * (0.93 + rnd() * 0.14) * (small ? 0.95 : 1);
    const shape = { wr: 0.34 + rnd() * 0.1, peak: 0.32 + rnd() * 0.13, tip: 0.6 + rnd() * 0.4, asym: (rnd() - 0.5) * 0.14, arch: 0.12 + rnd() * 0.1, fold: 0.12 + rnd() * 0.08,
      cup: 0.05 + rnd() * 0.05, twist: (rnd() - 0.5) * 0.5, bend: (rnd() - 0.5) * 0.08, wobA: 0.025 + rnd() * 0.025, wobF: 6 + rnd() * 6, ph: rnd() * 6 };
    const { m, u } = leafMaterial(texSets[i % 3], rough, shared, small);
    const leaf = new THREE.Mesh(leafGeo(shape, NU, NV), m); leaf.castShadow = leaf.receiveShadow = true;
    // where it points: out to its side, raised, turned a little towards the viewer, blade rolled to face us
    const holder = new THREE.Group(), swing = new THREE.Group();
    const yaw = side > 0 ? -0.35 - rnd() * 0.25 : Math.PI + 0.35 + rnd() * 0.25;
    holder.rotateY(yaw); holder.rotateZ(0.42 - i * 0.03 + (rnd() - 0.5) * 0.15); holder.rotateX(side > 0 ? -0.75 - rnd() * 0.15 : 0.75 + rnd() * 0.15);
    // the stalk runs from the node to the base of the blade, leaving the stem upward and arching out
    const node = curve.getPointAt(t), out = new THREE.Vector3(1, 0, 0).applyQuaternion(holder.quaternion);
    const flat = new THREE.Vector3(out.x, 0, out.z).normalize(), plen = 0.22 + rnd() * 0.08;
    const end = node.clone().addScaledVector(flat, plen * 0.85).add(new THREE.Vector3(0, plen * 0.55, 0));
    const pc = new THREE.CatmullRomCurve3([node.clone(), node.clone().addScaledVector(flat, plen * 0.2).add(new THREE.Vector3(0, plen * 0.3, 0)), end.clone().addScaledVector(out, -plen * 0.18), end]);
    const pr = R0 * 0.42;
    const stalk = new THREE.Mesh(tubeGeo(pc, 16, small ? 6 : 8, (k) => pr * (1.25 - k * 0.45), () => cMid, 2), stemMat); stalk.castShadow = true;
    plant.add(stalk);
    holder.position.copy(end);
    leaf.scale.setScalar(len);
    swing.add(leaf); holder.add(swing); plant.add(holder);
    // a small bud waiting in the angle between stalk and stem
    const ax = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), greenMat);
    ax.scale.set(0.022, 0.045, 0.022); ax.position.copy(node).addScaledVector(flat, R0 * 0.9).add(new THREE.Vector3(0, R0 * 1.2, 0)); ax.rotation.z = -flat.x * 0.5;
    plant.add(ax);
    LEAVES.push({ t, holder, swing, leaf, u, len, side, stalk, ax, seed: rnd() * 6 });
  });

  // two young side shoots at lower nodes, so the stem branches like a real plant
  const shoots = [];
  [[1, 1], [3, -1]].forEach(([li, s]) => {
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

  /* ---------- the bud at the crown: overlapping petals in three whorls inside green sepals ---------- */
  const bud = new THREE.Group();
  const petMat = petalMaterial(shared);
  {
    const S = Shape();
    for (let w = 0; w < 3; w++) for (let k = 0; k < 5; k++) {
      petal(S, { yaw: (k / 5) * Math.PI * 2 + w * 0.63 + (rnd() - 0.5) * 0.15, len: 0.44 - w * 0.06 + rnd() * 0.03, wid: 0.21 - w * 0.02, cup: 0.55 + w * 0.08, curl: 0.5 + w * 0.1,
        lift: 1.2 + w * 0.12 + (rnd() - 0.5) * 0.08, round: 0.35, t0: 0.3, nu: 8, nv: 4, start: 0.02 });
    }
    const g = toGeometry(S), tone = g.attributes.tone, col = new Float32Array(tone.count * 3);
    const deep = lin("#c8325a"), blush = lin("#f2a4a8"), cream = lin("#fbe6c8");
    for (let k = 0; k < tone.count; k++) { const v = tone.getX(k), c = v < 0.5 ? mixc(cream, blush, v * 2) : mixc(blush, deep, (v - 0.5) * 2); col.set(c, k * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(g, petMat); mesh.scale.setScalar(0.72); mesh.castShadow = true; bud.add(mesh);
    const S2 = Shape(); for (let k = 0; k < 5; k++) petal(S2, { yaw: (k / 5) * Math.PI * 2 + 0.3, len: 0.3, wid: 0.1, cup: 0.25, curl: 0.3, lift: 0.75, round: 0.5, nu: 6, nv: 2 });
    const sepal = new THREE.Mesh(toGeometry(S2), greenMat); sepal.scale.setScalar(0.72); bud.add(sepal);
    const rec = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), stemMat); rec.scale.y = 0.7; bud.add(rec);
    bud.position.copy(curve.getPointAt(1)); bud.position.y -= 0.03;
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
    return { pos: c.clone().add(dir.multiplyScalar(L.len * (small ? 2.6 : 1.9))), target: c, ox: small ? 0 : 0.3, oy: small ? -0.5 : 0 };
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
  const vTmp = new THREE.Vector3();

  function update(u, t) {
    const G = range(u, PLANT.grow[0], PLANT.grow[1]);
    // 1. roots spread
    const rootG = range(G, 0, 0.4);
    roots.forEach((r) => reveal(r, range(rootG, r.userData.birth, r.userData.birth + r.userData.span)));
    roots.collar.scale.setScalar(Math.max(0.001, ease(range(G, 0, 0.08)))); roots.collar.scale.y *= 0.8;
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
      L.swing.rotation.z = Math.sin(t * 0.7 + L.seed) * 0.035 * settled;
      L.swing.rotation.x = Math.sin(t * 0.53 + L.seed * 2) * 0.025 * settled;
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
    bud.scale.setScalar(Math.max(0.0001, b));
    petMat.emissiveIntensity = 0.03 + 0.03 * Math.sin(t * 1.3) + ease(range(u, PLANT.bud[0], PLANT.end)) * 1.3;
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
  return { scene, camera, update, resize, rebuild: () => { keys = null; } };
}
