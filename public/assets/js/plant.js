/* Lifora home, chapter 3: a plant grows out of the dark. A tapered stem, six leaves that unfurl on
   their way up, fine roots of light below and a closed bud at the crown. The camera then visits each
   leaf, bottom to top, pulls back to the whole plant, and finally flies into the bud.
   Original work, built on three.js. Everything is modelled in code. */
import * as THREE from "./vendor/three.module.min.js";
import { Shape, petal, toGeometry } from "./flora.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);

// when each part of the chapter happens, in screen heights of scrolling
export const PLANT = { start: 7.45, grow: [7.9, 9.15], leaves: 9.5, whole: [15.5, 15.9], bud: [16.6, 17.2], end: 17.2 };

const LIGHT = `
  vec3 shade(vec3 base, vec3 N, vec3 V, float trans, float hi) {
    vec3 L1 = normalize(vec3(-0.55, 0.75, 0.65));          // warm key from the upper left
    vec3 L2 = normalize(vec3(0.45, 0.35, -1.0));            // cool light from behind
    float key = max(dot(N, L1), 0.0);
    float back = max(dot(-N, L2), 0.0) * trans;             // light shining through the leaf
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    float spec = pow(max(dot(reflect(-L1, N), V), 0.0), 28.0);
    vec3 c = base * (0.06 + 0.78 * key * vec3(1.0, 0.94, 0.84));
    c += base * vec3(0.8, 1.1, 0.45) * back * 0.8;
    c += vec3(0.95, 0.78, 0.45) * rim * (0.35 + 0.5 * hi);
    c += vec3(1.0, 0.97, 0.9) * spec * 0.22;
    return c * (1.0 + 0.18 * hi);
  }`;

function leafGeometry() {
  const NU = 30, NV = 12, pos = [], uvl = [], idx = [];
  for (let a = 0; a <= NU; a++) {
    const u = a / NU;
    // a thin stalk, then a broad blade that narrows to a drip tip
    const k = (u - 0.13) / 0.87;
    const w = u < 0.13 ? 0.022 : 0.4 * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 0.85) * (1 - 0.18 * k);
    for (let b = 0; b <= NV; b++) {
      const v = (b / NV) * 2 - 1, z = v * w;
      const y = 0.16 * u * u * 0 + 0.09 * v * v * (w / 0.4) - 0.2 * u * u + 0.03 * Math.sin(u * 9 + v * 2) * k * (u > 0.13 ? 1 : 0);
      pos.push(u, y, z); uvl.push(u, v);
    }
  }
  const row = NV + 1;
  for (let a = 0; a < NU; a++) for (let b = 0; b < NV; b++) { const q = a * row + b; idx.push(q, q + 1, q + row, q + 1, q + row + 1, q + row); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aL", new THREE.Float32BufferAttribute(uvl, 2));
  g.setIndex(idx);
  return g;
}

function stemGeometry(curve, rings, sides, r0) {
  const frames = curve.computeFrenetFrames(rings, false), pos = [], at = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, c = curve.getPointAt(t), r = r0 * (1 - t * 0.72) * (t < 0.03 ? 0.7 + t * 10 : 1);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2, n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); at.push(t, j / sides);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aL", new THREE.Float32BufferAttribute(at, 2));
  g.setIndex(idx);
  return g;
}

export function createPlant(small) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 200);
  const plant = new THREE.Group(); scene.add(plant);
  let s0 = 11; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

  // a faint field of stars far behind
  {
    const n = small ? 500 : 900, p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const th = rnd() * 6.283, ph = Math.acos(rnd() * 2 - 1), r = 40 + rnd() * 40; p.set([Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r * 0.7 + 2, -Math.abs(Math.sin(ph) * Math.sin(th) * r) - 10], k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: small ? 1.4 : 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false })));
  }

  // the stem: a gentle S, thick at the base and fine at the crown
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.1, 0.9, 0.06), new THREE.Vector3(-0.12, 1.9, 0.02), new THREE.Vector3(0.06, 2.9, -0.04), new THREE.Vector3(-0.02, 3.8, 0.02), new THREE.Vector3(0.02, 4.15, 0)]);
  const U = { uG: { value: 0 }, uTip: { value: new THREE.Vector3() } };
  const stemMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      uniform float uG; uniform vec3 uTip; attribute vec2 aL; varying vec3 vW; varying vec2 vL;
      void main() {
        vec3 p = aL.x > uG ? uTip : position;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = aL;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      varying vec3 vW; varying vec2 vL;
      ${LIGHT}
      void main() {
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
        vec3 base = mix(vec3(0.09, 0.18, 0.06), vec3(0.16, 0.3, 0.09), vL.x) * (0.9 + 0.1 * sin(vL.y * 40.0));
        base = mix(vec3(0.22, 0.16, 0.08), base, smoothstep(0.0, 0.12, vL.x));
        gl_FragColor = vec4(shade(base, N, V, 0.3, 0.0), 1.0);
      }`
  });
  plant.add(new THREE.Mesh(stemGeometry(curve, 120, 10, small ? 0.07 : 0.065), stemMat));

  // roots of light below the stem
  const roots = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * 6.283 + rnd(), pts = [];
    let x = 0, y = -0.08, z = 0, dx = Math.cos(a) * 0.12, dz = Math.sin(a) * 0.12;
    for (let s = 0; s < 24; s++) { pts.push(new THREE.Vector3(x, y, z)); x += dx * (0.7 + rnd() * 0.6); z += dz * (0.7 + rnd() * 0.6); y -= 0.05 + rnd() * 0.05; dx += (rnd() - 0.5) * 0.04; dz += (rnd() - 0.5) * 0.04; }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xe9b85f, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.userData.n = pts.length; plant.add(m); roots.push(m);
  }

  // six leaves, alternating left and right on the way up, each turned a little towards you
  const LEAVES = [];
  const leafGeo = leafGeometry();
  const AT = [0.15, 0.28, 0.41, 0.54, 0.66, 0.77];
  AT.forEach((t, i) => {
    const side = i % 2 ? -1 : 1, len = (1.55 - i * 0.12) * (small ? 0.95 : 1);
    const u = { uOpen: { value: 0 }, uHi: { value: 0 }, uDim: { value: 0 }, uTime: { value: 0 }, uSeed: { value: i * 1.7 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide,
      vertexShader: `
        uniform float uOpen, uTime, uSeed; attribute vec2 aL; varying vec3 vW; varying vec2 vL;
        void main() {
          vec3 p = position;
          // the two halves of the blade open out from the midrib as the leaf unfurls
          float fold = (1.0 - uOpen) * 1.3;
          p.y += abs(p.z) * sin(fold); p.z *= cos(fold);
          // and the tip uncurls
          float curl = (1.0 - uOpen) * 2.2 * aL.x * aL.x;
          p.y += curl * 0.35; p.x -= curl * 0.12 * aL.x;
          p.y += sin(uTime * 0.9 + uSeed + aL.x * 2.0) * 0.025 * aL.x;
          vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = aL;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform float uHi, uSeed, uDim; varying vec3 vW; varying vec2 vL;
        ${LIGHT}
        void main() {
          vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
          float u = vL.x, e = abs(vL.y);
          vec3 deep = vec3(0.02, 0.1, 0.035), fresh = vec3(0.1, 0.3, 0.07) * (0.85 + 0.3 * fract(uSeed * 0.37)), vein = vec3(0.42, 0.58, 0.22);
          vec3 base = mix(fresh, deep, smoothstep(0.15, 1.0, e) * 0.75 + u * 0.12);
          float mid = 1.0 - smoothstep(0.0, 0.05, e);
          float s = abs(fract(u * 8.0 - e * 1.5) - 0.5);
          float side = (1.0 - smoothstep(0.03, 0.08, s)) * smoothstep(0.06, 0.16, e) * (1.0 - smoothstep(0.7, 0.95, e)) * step(0.15, u);
          base = mix(base, vein, mid * 0.55 + side * 0.2);
          base *= 0.8 + 0.35 * smoothstep(0.0, 0.9, 1.0 - e) * (0.6 + 0.4 * u);
          base *= 0.92 + 0.08 * sin(u * 60.0 + e * 23.0);
          vec3 c = shade(base, N, V, 1.0, uHi);
          // a fine lit edge
          c += vec3(0.95, 0.8, 0.45) * smoothstep(0.88, 1.0, e) * 0.25 * step(0.15, u);
          gl_FragColor = vec4(c * (1.0 - 0.6 * uDim), 1.0);
        }`
    });
    const leaf = new THREE.Mesh(leafGeo, mat);
    const holder = new THREE.Group();
    const at = curve.getPointAt(t);
    holder.position.copy(at);
    // point out to one side, angled up and a little towards the camera, blade rolled to face us
    const yaw = side > 0 ? -0.35 : Math.PI + 0.35;
    holder.rotation.set(0, 0, 0); holder.rotateY(yaw); holder.rotateZ(0.5 - i * 0.03); holder.rotateX(side > 0 ? -0.75 : 0.75);
    leaf.scale.set(len, len, len);
    holder.add(leaf); plant.add(holder);
    LEAVES.push({ t, holder, leaf, u, len, side });
  });

  // the bud at the crown: closed petals with a warm light inside
  const bud = new THREE.Group();
  {
    const S = Shape();
    for (let k = 0; k < 6; k++) petal(S, { yaw: (k / 6) * Math.PI * 2 + (k % 2) * 0.2, len: 0.42, wid: 0.2, cup: 0.5, curl: 0.55, lift: 1.25 - (k % 2) * 0.12, round: 0.35, t0: 0.35, nu: 6, nv: 3 });
    const g = toGeometry(S);
    const m = new THREE.ShaderMaterial({
      uniforms: { uGlow: { value: 0 } }, side: THREE.DoubleSide,
      vertexShader: "attribute vec2 tone; varying vec3 vW; varying float vT; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vT = tone.x; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        uniform float uGlow; varying vec3 vW; varying float vT;
        ${LIGHT}
        void main() {
          vec3 N = normalize(cross(dFdx(vW), dFdy(vW))); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
          vec3 base = mix(vec3(0.95, 0.35, 0.42), vec3(1.0, 0.72, 0.6), vT);
          vec3 c = shade(base * 0.8, N, V, 0.6, 0.2) + base * uGlow * (0.6 + vT);
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    const mesh = new THREE.Mesh(g, m); mesh.scale.setScalar(0.7); bud.add(mesh); bud.userData.mat = m;
    // a sepal cup in green
    const S2 = Shape(); for (let k = 0; k < 5; k++) petal(S2, { yaw: (k / 5) * Math.PI * 2 + 0.3, len: 0.26, wid: 0.09, cup: 0.2, lift: 0.7, round: 0.5, nu: 4, nv: 1 });
    const sepal = new THREE.Mesh(toGeometry(S2), stemMat); sepal.scale.setScalar(0.7); bud.add(sepal);
    bud.position.copy(curve.getPointAt(1)); bud.position.y -= 0.02;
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
    const c = new THREE.Vector3(0.55 * L.len, -0.08 * L.len, 0).applyMatrix4(L.holder.matrixWorld);
    // look at the leaf from the front, a little above and to its outer side
    const dir = new THREE.Vector3(L.side * 0.35, 0.3, 1).normalize();
    return { pos: c.clone().add(dir.multiplyScalar(L.len * (small ? 2.6 : 1.9))), target: c, ox: small ? 0 : 0.3, oy: small ? -0.3 : 0 };
  }
  const budView = (k) => ({ pos: top.clone().add(new THREE.Vector3(0, 0.25 - k * 0.2, 1.6 - k * 1.58)), target: top.clone().add(new THREE.Vector3(0, 0.12, 0)), ox: 0, oy: small ? 0 : 0 });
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

  function update(u, t) {
    const G = ease(range(u, PLANT.grow[0], PLANT.grow[1]));
    U.uG.value = Math.max(0.001, G); U.uTip.value.copy(curve.getPointAt(Math.max(0.001, G)));
    roots.forEach((r) => r.geometry.setDrawRange(0, Math.ceil(r.userData.n * clamp(G * 2.2, 0, 1))));
    const focus = clamp(u - PLANT.leaves, -1, 6.5);
    LEAVES.forEach((L, i) => {
      const g = ease(range(G, L.t - 0.02, L.t + 0.2));
      L.leaf.scale.setScalar(L.len * Math.max(0.0001, g));
      L.u.uOpen.value = ease(range(G, L.t + 0.02, L.t + 0.3));
      L.u.uTime.value = t;
      const near = 1 - clamp(Math.abs(focus - i - 0.6) * 1.6, 0, 1);
      const inLeaves = u > PLANT.leaves + 0.2 && u < PLANT.whole[0];
      L.u.uHi.value = inLeaves ? near : 0;
      L.u.uDim.value += ((inLeaves ? 1 - near : 0) - L.u.uDim.value) * 0.1;
    });
    const b = ease(range(G, 0.86, 1));
    bud.scale.setScalar(Math.max(0.0001, b));
    bud.userData.mat.uniforms.uGlow.value = 0.04 + 0.04 * Math.sin(t * 1.3) + ease(range(u, PLANT.bud[0], PLANT.end)) * 2.5;
    plant.rotation.y = Math.sin(t * 0.12) * 0.06 * (u < PLANT.leaves ? 1 : 0.3);

    if (!keys) buildKeys();
    // while it grows, the camera rises with it
    let v = viewAt(u);
    if (u < PLANT.leaves) { v = { ...v, target: v.target.clone(), pos: v.pos.clone() }; const k = 1 - G; v.target.y -= k * 1.4; v.pos.y -= k * 1.2; v.pos.z -= k * 1.5; }
    camera.position.copy(v.pos); camera.lookAt(v.target);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -v.ox; camera.projectionMatrix.elements[9] = -v.oy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  return { scene, camera, update, resize, rebuild: () => { keys = null; } };
}
