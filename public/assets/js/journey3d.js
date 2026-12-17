/* Lifora journey page: Doc's own journey drawing, stood upright and built in 3D.
   Scrolling carries the camera down one line. At the top, everyday life pulls in from every side as
   twisted green cords that gather into a first step. From there one vine of woven strands snakes down,
   hugging three heavy spheres (the hard stretches) the way a road bends round a hill, while strands of
   gold (our care) join it one by one and weave in. At the bottom it opens into five hanging buds of
   amber glass that bloom. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";
import { Shape, petal, toGeometry } from "./flora.js";

const root = document.querySelector(".jr");
const stage = root && root.querySelector(".jr-stage");
const canvas = stage && stage.querySelector("canvas.gl");
const fail = () => { if (window.__liforaJourneyFail) window.__liforaJourneyFail(); };

/* the scroll timeline, in screen heights; .jr.live is (END + 1) screens tall in the CSS */
const END = 9;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const range = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const ease = (x) => x * x * (3 - 2 * x);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function start() {
  const small = window.matchMedia("(max-width: 820px)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const light = document.body.classList.contains("alice");
  const BG = light ? 0xF0F8FF : 0x000000;
  const C = light
    ? { gold: 0xC48A22, glow: 0xD9A13A, greens: [0x1F7A5C, 0x2E9469, 0x4FAE7C, 0x0B5550, 0x3E8F6A], sphere: 0xB8322A, sphereSoft: 0xE38A6E, friend: 0x2E9469, stem: 0x2E9469 }
    : { gold: 0xF0BE55, glow: 0xF2C25A, greens: [0x2E9469, 0x4FAE7C, 0x7DC69A, 0x3A9F6E, 0x9ADBB4], sphere: 0xB52E26, sphereSoft: 0xE88B6C, friend: 0xCFF3E0, stem: 0x4FAE7C };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5));
  renderer.setClearColor(BG, 1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 10, 32);
  const camera = new THREE.PerspectiveCamera(small ? 52 : 42, 1, 0.1, 80);

  // light for the spheres: a soft key from the upper left, a warm rim from behind, and the light you carry
  scene.add(new THREE.HemisphereLight(0xfff3e6, 0x140a08, light ? 1.2 : 0.55));
  const key = new THREE.DirectionalLight(0xfff0de, light ? 1.6 : 1.5); key.position.set(-5, 7, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb27a, 1.6); rim.position.set(6, -3, -7); scene.add(rim);

  let s0 = 11; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const sr = (a) => (rnd() * 2 - 1) * a;

  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.18, "rgba(255,255,255,.55)"); r.addColorStop(0.5, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = (color, size, strength = 1) => {
    const m = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, opacity: strength, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, fog: true });
    const s = new THREE.Sprite(m); s.scale.setScalar(size); s.userData.base = strength; return s;
  };
  const basic = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, ...opts });
  // a tube is drawn along its length by showing only its first segments
  const reveal = (mesh, f) => { const g = mesh.geometry, p = g.parameters; g.setDrawRange(0, Math.floor(clamp(f, 0, 1) * p.tubularSegments) * p.radialSegments * 6); mesh.visible = f > 0.001; };
  // strands that twist round a centre line: the vine, and the cords of everyday life
  function strandCurve(curve, n, frames, fn) {
    const pts = [], P = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n, o = fn(t, i); if (!o) continue;
      curve.getPointAt(t, P);
      pts.push(P.clone().addScaledVector(frames.normals[i], Math.cos(o.a) * o.r).addScaledVector(frames.binormals[i], Math.sin(o.a) * o.r));
    }
    return new THREE.CatmullRomCurve3(pts, false, "centripetal");
  }

  /* ---------- the line: down from the first step, snaking round three spheres, like a road round hills ---------- */
  const SX = small ? 1.0 : 1.6, GAP = small ? 0.17 : 0.22, Q = small ? 0.55 : 0.8;
  const KR = small ? [0.8, 1.05, 0.88] : [1.15, 1.5, 1.2], SIDE = [1, -1, 1];
  const raw = [];
  const add = (x, y) => { const p = raw[raw.length - 1]; if (!p || Math.hypot(p.x - x, p.y - y) > 1e-4) raw.push(V(x, y, 0)); };
  const lineTo = (x, y) => { const p = raw[raw.length - 1], n = Math.max(1, Math.ceil(Math.hypot(x - p.x, y - p.y) / 0.12)); const x0 = p.x, y0 = p.y; for (let i = 1; i <= n; i++) add(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n); };
  const arc = (cx, cy, r, a0, a1) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 0.1)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; add(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  const Y0 = -2.6; // the height of the first bend
  add(0, 0);
  lineTo(0, Y0 + Q);
  arc(SIDE[0] * Q, Y0 + Q, Q, SIDE[0] > 0 ? Math.PI : 0, SIDE[0] > 0 ? 1.5 * Math.PI : -0.5 * Math.PI);
  let y = Y0; const knotAt = [];
  KR.forEach((r, i) => {
    const R = r + GAP, s = SIDE[i], cx = s * SX, cy = y - R;
    lineTo(cx, y);
    const mark = raw.length;
    arc(cx, cy, R, Math.PI / 2, s > 0 ? -Math.PI / 2 : 1.5 * Math.PI);
    knotAt.push({ c: V(cx, cy, 0), r, side: s, mid: Math.floor((mark + raw.length) / 2) });
    y = cy - R;
  });
  { const d = -SIDE[SIDE.length - 1], xc = -d * Q; lineTo(xc, y); arc(xc, y - Q, Q, Math.PI / 2, d > 0 ? 0 : Math.PI); lineTo(0, y - Q - (small ? 2.2 : 2.6)); }
  // a gentle swing through depth so the line reads as a thing in space, not a drawing
  const lens = [0]; for (let i = 1; i < raw.length; i++) lens.push(lens[i - 1] + raw[i].distanceTo(raw[i - 1]));
  const TOTAL = lens[lens.length - 1];
  raw.forEach((p, i) => { p.z = 0.55 * Math.sin(lens[i] * 0.33) * (0.3 + 0.7 * Math.min(1, lens[i] / 3)); });
  const path = new THREE.CatmullRomCurve3(raw, false, "centripetal");
  const frac = (i) => lens[i] / TOTAL;
  knotAt.forEach((k) => { k.s = frac(k.mid); });
  const FIRST = path.getPointAt(0), END_P = path.getPointAt(1);

  /* the vine: green strands braided both ways round the line; gold strands join one by one and weave in */
  const NS = small ? 1100 : 1500, TW = 2.1; // samples, twist in radians per unit of length
  const frames = path.computeFrenetFrames(NS, false);
  const vine = [];
  const NG = small ? 5 : 6;
  for (let k = 0; k < NG; k++) {
    const dir = k % 2 ? 1 : -1, ph = (k / NG) * TAU, rr = 0.07 + rnd() * 0.025, wob = rnd() * TAU;
    const c = strandCurve(path, NS, frames, (t) => ({ a: ph + dir * t * TOTAL * TW, r: rr * (1 + 0.25 * Math.sin(t * TOTAL * 0.9 + wob)) * (0.55 + 0.45 * Math.min(1, t * 25)) }));
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, NS, 0.017, 4, false), basic(C.greens[k % C.greens.length], { opacity: 0.95 }));
    m.userData = { from: 0 }; scene.add(m); vine.push(m);
  }
  const GOLD_FROM = [0.1, 0.24, 0.38, 0.52, 0.64];
  GOLD_FROM.forEach((t0, k) => {
    const dir = k % 2 ? -1 : 1, ph = rnd() * TAU, side = k % 2 ? -1 : 1, n = Math.ceil(NS * (1 - t0));
    // it arrives from a little way off, then settles into the weave
    const c = strandCurve(path, NS, frames, (t) => {
      if (t < t0) return null;
      const j = ease(range(t, t0, t0 + 0.07));
      return { a: ph + dir * t * TOTAL * (TW * 1.15) + (1 - j) * side * 0.8, r: 0.08 + (1 - j) * 0.22 };
    });
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, n, 0.019, 4, false), basic(C.gold, { opacity: 1 }));
    m.userData = { from: t0 }; scene.add(m); vine.push(m);
  });
  const ghost = new THREE.Mesh(new THREE.TubeGeometry(path, 600, 0.02, 5, false), basic(C.stem, { opacity: 0, depthWrite: false }));
  scene.add(ghost);

  /* you: a warm light walking down the vine (it lights the spheres as you pass), later two friends beside it */
  const you = new THREE.Group();
  you.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), basic(C.gold)));
  const youHalo = halo(C.glow, 1.7, light ? 0.55 : 0.95); you.add(youHalo);
  const lamp = new THREE.PointLight(0xffc46a, 0, 6, 1.6); you.add(lamp);
  scene.add(you);
  const friends = [0, 1].map((k) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), basic(C.friend)));
    g.add(halo(C.friend, 0.8, light ? 0.45 : 0.7)); g.userData.ph = k * Math.PI; scene.add(g); return g;
  });

  /* ---------- everyday life: from every side, cords of twisted strands pull in to one first step ---------- */
  const NAMES = ["Food", "Weight", "Energy", "Gut", "Sleep", "Sugar", "BP", "PMOS", "Mood"];
  const spread = small ? 2.3 : 5.6;
  const anchors = NAMES.map((n, i) => {
    const side = i % 2 ? 1 : -1;
    return V(side * spread * (0.5 + 0.5 * rnd()), 3.2 + (NAMES.length - 1 - i) * (small ? 1.25 : 1.05) + sr(0.25), sr(2.2));
  });
  const cords = [];
  anchors.forEach((A, i) => {
    const c1 = A.clone().lerp(FIRST, 0.3).add(V(sr(spread * 0.3), sr(1.0), sr(1.4)));
    const c2 = A.clone().lerp(FIRST, 0.62).add(V(sr(spread * 0.22), sr(0.7), sr(1.0)));
    const c3 = A.clone().lerp(FIRST, 0.88).add(V(sr(0.4), 0.3, sr(0.3)));
    const centre = new THREE.CatmullRomCurve3([A, c1, c2, c3, FIRST.clone().add(V(0, 0.02, 0))], false, "centripetal");
    const L = centre.getLength(), n = 160, fr = centre.computeFrenetFrames(n, false), delay = (i / NAMES.length) * 0.55 + rnd() * 0.12;
    for (let k = 0; k < 3; k++) {
      const ph = (k / 3) * TAU, col = C.greens[(i + k) % C.greens.length];
      const c = strandCurve(centre, n, fr, (t) => ({ a: ph + t * L * 2.4, r: 0.1 * (1 - t * 0.6) }));
      const m = new THREE.Mesh(new THREE.TubeGeometry(c, n, 0.013, 3, false), basic(col, { opacity: 0.85 }));
      m.userData = { delay, base: 0.85 }; scene.add(m); cords.push(m);
    }
  });
  const firstStep = new THREE.Group();
  firstStep.position.copy(FIRST);
  firstStep.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), basic(C.gold)));
  const firstRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.013, 8, 64), basic(C.gold, { opacity: 0.9 }));
  firstStep.add(firstRing);
  const firstHalo = halo(C.glow, 2.4, light ? 0.5 : 1); firstStep.add(firstHalo);
  scene.add(firstStep);

  /* ---------- three stars the vine bends round; each settles a little once you are past it ---------- */
  const add_ = light ? THREE.NormalBlending : THREE.AdditiveBlending;
  // each hard stretch is a real star: a burning surface that slowly churns, darker at its edge, wrapped in a glowing corona
  const noise = `vec4 perm(vec4 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
      float vnoise(vec3 p){ vec3 a = floor(p), d = p - a; d = d * d * (3.0 - 2.0 * d);
        vec4 b = a.xxyy + vec4(0.0, 1.0, 0.0, 1.0); vec4 k1 = perm(b.xyxy); vec4 k2 = perm(k1.xyxy + b.zzww);
        vec4 c = k2 + a.zzzz; vec4 k3 = perm(c); vec4 k4 = perm(c + 1.0);
        vec4 o1 = fract(k3 * (1.0 / 41.0)), o2 = fract(k4 * (1.0 / 41.0));
        vec4 o3 = o2 * d.z + o1 * (1.0 - d.z); vec2 o4 = o3.yw * d.x + o3.xz * (1.0 - d.x);
        return o4.y * d.y + o4.x * (1.0 - d.y); }
      float fbm(vec3 p){ float f = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ f += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return f; }`;
  const STARS = [
    { c1: [0.5, 0.12, 0.0], c2: [1.0, 0.52, 0.06], c3: [1.0, 0.9, 0.55], glow: 0xffa030 },   // like our Sun
    { c1: [0.22, 0.01, 0.0], c2: [0.78, 0.08, 0.02], c3: [1.0, 0.42, 0.18], glow: 0xff2a10 },  // a red star
    { c1: [0.02, 0.07, 0.42], c2: [0.16, 0.42, 1.0], c3: [0.82, 0.93, 1.0], glow: 0x3d7dff }  // a blue star
  ];
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const starVS = "varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }";
  // the surface: plasma veined with bright filaments, small white-hot sparks, and a limb that burns brightest at the edge
  const surfMat = (st, r, seed) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: true,
    uniforms: { uO: { value: 1 }, uWarm: { value: 1 }, uT: { value: 0 }, uC1: { value: v3(st.c1) }, uC2: { value: v3(st.c2) }, uC3: { value: v3(st.c3) }, uR: { value: r }, uSeed: { value: seed } },
    vertexShader: starVS,
    fragmentShader: `uniform float uO, uWarm, uT, uR, uSeed; uniform vec3 uC1, uC2, uC3; varying vec3 vN, vV, vP;
      ${noise}
      void main(){
        vec3 p = normalize(vP) * 2.6 + uSeed;
        float w = fbm(p + vec3(0.0, uT * 0.05, uT * 0.03));
        float ridge = 1.0 - abs(2.0 * fbm(p * 2.3 + w * 1.9 - vec3(uT * 0.07, 0.0, uT * 0.05)) - 1.0);
        float veins = pow(ridge, 5.0);                                             // the bright threads of plasma
        float fine = 1.0 - abs(2.0 * fbm(p * 7.0 + w * 2.5 + uT * 0.1) - 1.0);
        float gran = fbm(p * 5.5 + w);
        float heat = 0.18 + 0.4 * gran + 0.75 * veins + 0.25 * pow(fine, 6.0);
        float hs = pow(vnoise(p * 11.0 + vec3(0.0, uT * 0.25, 0.0)), 16.0) * 4.0; // little white-hot sparks
        float mu = max(dot(normalize(vN), normalize(vV)), 0.0), rim = pow(1.0 - mu, 2.0);
        vec3 c = mix(uC1, uC2, smoothstep(0.25, 0.7, heat));
        c = mix(c, uC3, smoothstep(0.65, 1.1, heat));
        c *= 0.8 + 0.3 * mu;
        c += uC3 * (rim * 1.25 + hs) + uC2 * rim * 0.6;
        gl_FragColor = vec4(c * (0.9 + 0.2 * uWarm), uO);
      }`
  });
  // round the edge: a bright ring, a soft bloom, and wisps and loops of flame streaming out, always facing you
  const coronaMat = (st, seed) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 1 }, uT: { value: 0 }, uC: { value: v3(st.c2) }, uH: { value: v3(st.c3) }, uSeed: { value: seed } },
    vertexShader: "varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uO, uT, uSeed; uniform vec3 uC, uH; varying vec2 vU;
      ${noise}
      void main(){
        float q = length(vU) * 1.75, a = atan(vU.y, vU.x);                       // q = 1 at the star's edge
        if (q < 0.9) discard;
        vec3 dir = vec3(cos(a), sin(a), 0.0);
        float out_ = q - 1.0;
        float ring = exp(-pow(out_ * 16.0, 2.0));
        float bloom = exp(-max(out_, 0.0) * 5.0) * smoothstep(0.9, 1.0, q);
        float n1 = fbm(dir * 5.0 + vec3(uSeed, uSeed, out_ * 2.2 - uT * 0.22));
        float n2 = fbm(dir * 14.0 + vec3(-uSeed, uSeed, out_ * 4.0 - uT * 0.35));
        float wisps = pow(smoothstep(0.35, 0.85, n1), 2.0) * (0.5 + n2) * exp(-max(out_, 0.0) * 2.6) * smoothstep(0.97, 1.02, q);
        float streaks = pow(1.0 - abs(2.0 * n2 - 1.0), 8.0) * exp(-max(out_, 0.0) * 3.5) * smoothstep(0.98, 1.02, q);
        vec3 c = uH * ring * 1.3 + uC * bloom * 0.55 + mix(uC, uH, 0.5) * (wisps * 1.3 + streaks * 0.8);
        float al = clamp(ring + bloom * 0.5 + wisps + streaks, 0.0, 1.0);
        gl_FragColor = vec4(c * uO, al * uO);
      }`
  });
  let knots_i = 0;
  const knots = knotAt.map((k) => {
    const g = new THREE.Group();
    g.position.set(k.c.x, k.c.y, path.getPointAt(k.s).z);
    const r = k.r * 0.97;
    const st = STARS[knots_i % STARS.length], sSeed = knots_i * 7.31 + 2.0; knots_i++;
    const sm = surfMat(st, r, sSeed);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), sm); ball.renderOrder = -2; g.add(ball);
    const cm = coronaMat(st, sSeed); const corona = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.5, r * 3.5), cm); g.add(corona);
    // the light inside
    const core = halo(st.glow, r * 4.2, light ? 0.3 : 0.55); g.add(core);
    const core2 = halo(0xd8402e, r * 0.1, 0);
    // inside: smooth rings of light, evenly turned like the lines of a globe, around a warm core
    const tangle = new THREE.Group(); g.add(tangle);
    const ring = (rad, nrm) => {
      const b1 = V(0, 1, 0).cross(nrm); if (b1.lengthSq() < 1e-4) b1.set(1, 0, 0); b1.normalize(); const b2 = nrm.clone().cross(b1);
      const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; pts.push(b1.clone().multiplyScalar(Math.cos(a) * rad).addScaledVector(b2, Math.sin(a) * rad)); }
      return new THREE.CatmullRomCurve3(pts, true);
    };
    const darkMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
    const fibres = [];
    const fibMat = new THREE.MeshBasicMaterial({ color: 0xffb48a, transparent: true, blending: add_, depthWrite: false, opacity: 0.9 });
    const fib = (n, rad, w) => { for (let i = 0; i < n; i++) {
      const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996; // spread evenly over the sphere
      const m = new THREE.Mesh(new THREE.TubeGeometry(ring(rad, V(Math.cos(th) * rr, y, Math.sin(th) * rr)), 96, w, 4, true), fibMat); tangle.add(m); fibres.push(m);
    } };
    // sparks that fall away beneath it
    const NP = small ? 160 : 260, pos = new Float32Array(NP * 3), seed = new Float32Array(NP);
    for (let i = 0; i < NP; i++) { seed[i] = rnd(); pos.set([sr(r * 0.6), -r * 0.6, sr(r * 0.4)], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("aA", new THREE.BufferAttribute(new Float32Array(NP), 1));
    const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add_, uniforms: { uO: { value: 0 }, uPx: { value: renderer.getPixelRatio() * (small ? 30 : 34) } },
      vertexShader: "attribute float aA; uniform float uPx; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uPx / -mv.z * (0.6 + aA * 0.6); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform float uO; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.8, 0.58) * a * vA * uO, a * vA * uO); }"
    }));
    pts.visible = false; g.add(pts);
    g.rotation.y = rnd() * TAU; tangle.rotation.set(rnd() * TAU, rnd() * TAU, 0); // each orb turned differently
    scene.add(g);
    return { ...k, g, r, sm, cm, corona, core, core2, tangle, darkMat, fibMat, pts, seed, NP };
  });

  /* ---------- at the end: five stems, each hanging a bud of warm amber glass, like the bud on our plant; they bloom ---------- */
  const budU = { uGlow: { value: 1 } };
  const petMat = new THREE.ShaderMaterial({
    uniforms: budU, transparent: true, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "attribute vec2 tone; varying vec3 vN, vV; varying float vT; void main(){ vT = tone.x; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float uGlow; varying vec3 vN, vV; varying float vT;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
        vec3 c = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.7, 0.36), clamp(f * 0.7 + vT * 0.25, 0.0, 1.0));
        ${light ? "gl_FragColor = vec4(c * 0.92, 0.25 + f * 0.6);" : "gl_FragColor = vec4(c * (0.06 + f * 0.75) * uGlow, 1.0);"}
      }`
  });
  const stamMat = new THREE.LineBasicMaterial({ color: 0xffd79a, transparent: true, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false });
  const tipMat = new THREE.MeshBasicMaterial({ color: light ? 0xD9A13A : 0xfff0c8 });
  const sepalMat = basic(C.stem, { side: THREE.DoubleSide });
  function makeBud() {
    const bud = new THREE.Group(), petals = [];
    for (let w = 0; w < 2; w++) for (let k = 0; k < 3; k++) {
      const S = Shape();
      petal(S, { yaw: 0, len: 0.5 - w * 0.04, wid: 0.2 - w * 0.02, cup: 0.42 + w * 0.06, curl: 0.6 + w * 0.1, lift: 0, round: 0.55, t0: 0.3, nu: 12, nv: 4, start: 0.03 });
      const m = new THREE.Mesh(toGeometry(S), petMat);
      const turn = new THREE.Group(), hinge = new THREE.Group();
      turn.rotation.y = (k / 3) * TAU + w * (Math.PI / 3) + sr(0.04);
      hinge.add(m); turn.add(hinge); bud.add(turn);
      petals.push({ hinge, lift: 1.12 + w * 0.08, w });
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.3, r = 0.035;
      const pts = [V(0, 0.02, 0), V(Math.cos(a) * r, 0.16, Math.sin(a) * r), V(Math.cos(a) * r * 1.5, 0.22, Math.sin(a) * r * 1.5)];
      bud.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), stamMat));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), tipMat); tip.position.copy(pts[2]); bud.add(tip);
    }
    const S2 = Shape(); for (let k = 0; k < 5; k++) petal(S2, { yaw: (k / 5) * TAU + 0.3, len: 0.16, wid: 0.05, cup: 0.2, curl: 0.3, lift: 0.9, round: 0.5, nu: 6, nv: 2 });
    const sepal = new THREE.Mesh(toGeometry(S2), sepalMat); sepal.scale.setScalar(0.5); bud.add(sepal);
    return { bud, petals };
  }
  const FLOWERS = ["Calmer days", "More energy", "Steadier numbers", "Habits that last", "Your best life"];
  const BUD_SIZE = small ? 1.35 : 1.75;
  // one stem carries on down from the vine; four flowers branch off it, side to side, and the last hangs at its tip
  // the vine comes down, turns along the ground, and five flowers grow up out of it, standing, opening to the sky
  const GR = small ? 0.5 : 0.6, GL = small ? 4.9 : 7.6;
  const gp = [END_P.clone()];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; gp.push(END_P.clone().add(V(GR - Math.cos(a) * GR, -Math.sin(a) * GR, 0))); }
  for (let i = 1; i <= 10; i++) gp.push(END_P.clone().add(V(GR + (GL - GR) * i / 10, -GR + Math.sin(i * 0.9) * 0.04, 0)));
  const main = new THREE.CatmullRomCurve3(gp, false, "centripetal");
  const BT = small ? [0.24, 0.4, 0.56, 0.72, 0.9] : [0.22, 0.38, 0.55, 0.72, 0.9];
  const FH = small ? [1.25, 1.65, 1.4, 1.8, 2.1] : [1.35, 1.8, 1.5, 1.95, 2.3];
  const braid = (curve, cols, rad, tube, twist) => {
    const sfr = curve.computeFrenetFrames(160, false), sL = curve.getLength();
    return cols.map((col, j) => {
      const c = strandCurve(curve, 160, sfr, (t) => ({ a: (j / cols.length) * TAU + t * sL * twist, r: rad(t) }));
      const m = new THREE.Mesh(new THREE.TubeGeometry(c, 160, tube, 4, false), basic(col)); scene.add(m); return m;
    });
  };
  // the ground line: the vine's own strands, carried on
  const ground = braid(main, [C.gold, C.greens[0], C.gold, C.greens[1], C.gold, C.greens[2]], () => 0.075, 0.016, 2.6);
  const flowers = FLOWERS.map((name, k) => {
    const B = main.getPointAt(BT[k]), h = FH[k], sw = (k % 2 ? 1 : -1) * (small ? 0.14 : 0.2), z = (k % 2 ? 0.25 : -0.25);
    const F = B.clone().add(V(sw * 0.4, h, z));
    const curve = new THREE.CatmullRomCurve3([B.clone(), B.clone().add(V(sw * 0.6, h * 0.3, z * 0.3)), B.clone().add(V(-sw * 0.5, h * 0.65, z * 0.7)), F], false, "centripetal");
    // each stem is a braid of five: gold strands with green woven through
    const stem = braid(curve, [C.gold, C.stem, C.gold, C.greens[2], C.gold], (t) => 0.07 * (1 - 0.35 * t), 0.014, 4.4);
    const { bud, petals } = makeBud();
    // it stands at the top of its stem, opening upwards
    const dir = curve.getTangentAt(1).normalize();
    bud.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    bud.position.copy(F);
    scene.add(bud);
    const hl = halo(0xffa040, 1.4, 0); hl.position.copy(F).addScaledVector(dir, 0.2 * BUD_SIZE); scene.add(hl);
    const tagAt = B.clone().add(V(0, -0.32 - (k % 2 ? (small ? 0.42 : 0.3) : 0), 0));
    return { name, F, stem, bud, petals, hl, tagAt };
  });

  /* ---------- space all round: stars at many depths, a few warm, most tiny, some slowly twinkling ---------- */
  const starU = { uT: { value: 0 }, uPx: { value: renderer.getPixelRatio() * (small ? 0.9 : 1) }, uO: { value: light ? 0 : 1 } };
  {
    const NS = small ? 1100 : 1900, yTop = 8, yBot = END_P.y - 8;
    const pos = new Float32Array(NS * 3), at = new Float32Array(NS * 4);
    const temps = [[0.78, 0.84, 1.0], [1, 1, 1], [1, 1, 0.97], [1, 0.9, 0.76], [1, 0.82, 0.6]];
    for (let i = 0; i < NS; i++) {
      const z = -6 - Math.pow(rnd(), 0.7) * 40, spread = 10 + (-z) * 0.75;
      pos.set([sr(spread), yBot + rnd() * (yTop - yBot), z], i * 3);
      const m = Math.pow(rnd(), 3.2);
      at.set([1.8 + m * 5.5, 0.45 + m * 0.55, rnd() < 0.3 ? 0.6 + rnd() * 2.2 : 0, rnd() * 6.28], i * 4);
      if (i % 7 === 0) at[i * 4] *= 0.6;
    }
    const col = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) col.set(temps[(rnd() * temps.length) | 0], i * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("aS", new THREE.BufferAttribute(at, 4)); sg.setAttribute("aC", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: starU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "attribute vec4 aS; attribute vec3 aC; uniform float uT, uPx; varying float vA; varying vec3 vC; void main(){ vC = aC; float tw = aS.z > 0.0 ? 0.65 + 0.35 * sin(uT * aS.z + aS.w) : 1.0; vA = aS.y * tw; gl_PointSize = aS.x * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uO; varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a = a * a; gl_FragColor = vec4(vC * a * vA * uO, a * vA * uO); }"
    }));
    stars.frustumCulled = false; stars.renderOrder = -10; scene.add(stars);
  }

  // one flower at a time: the line runs to the next stem, the stem grows, the flower opens, then on to the next
  const SEQ0 = 7.15, SEQ = 0.3;
  function groundAt(u) {
    let prev = 0;
    for (let k = 0; k < 5; k++) {
      const sk = SEQ0 + k * SEQ;
      if (u < sk) return prev + (BT[k] - prev) * ease(range(u, sk - (k ? 0.14 : 0.3), sk));
      prev = BT[k];
    }
    return prev + (1 - prev) * ease(range(u, SEQ0 + 4 * SEQ + 0.2, SEQ0 + 4 * SEQ + 0.4));
  }
  const focusP = new THREE.Vector3();
  function focusAt(u) { // the flower being grown now
    const x = (u - SEQ0) / SEQ - 0.1, k = Math.max(0, Math.min(4, Math.floor(x))), f = Math.max(0, Math.min(1, x - k));
    const a = flowers[k].F, b = flowers[Math.min(4, k + 1)].F, m = ease(range(f, 0.7, 1.0));
    return focusP.copy(a).lerp(b, k < 4 ? m : 0).add(V(0, -0.5, 0));
  }

  /* ---------- names, written over the scene so they stay crisp and are never part of a picture ---------- */
  const tagLayer = stage.querySelector(".jr-tags");
  const mkTag = (text, cls) => { const e = document.createElement("span"); e.className = "jr-tag" + (cls ? " " + cls : ""); e.textContent = text; tagLayer.appendChild(e); return e; };
  const tags = NAMES.map((n, i) => ({ el: mkTag(n, i % 2 ? "r" : "l"), at: anchors[i], show: 0 }));
  const firstTag = { el: mkTag("First step", "r gold"), at: FIRST.clone().add(V(0.35, -0.2, 0)), show: 0 };
  const flowerTags = flowers.map((f) => ({ el: mkTag(f.name, "below"), at: f.tagAt, show: 0 }));
  flowerTags[4].el.classList.add("gold");
  const allTags = tags.concat([firstTag], flowerTags);

  /* ---------- words that come and go ---------- */
  const beats = [].slice.call(stage.querySelectorAll(".jr-beat")).map((el) => ({ el, t: el.getAttribute("data-in").split(",").map(Number) }));
  const cue = stage.querySelector(".scroll-cue");

  /* ---------- scroll, size, pointer ---------- */
  let W = 1, H = 1, uNow = 0, uSm = 0, mx = 0, my = 0, mxs = 0, mys = 0;
  function size() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  function readScroll() { const r = root.getBoundingClientRect(), vh = window.innerHeight; uNow = clamp(-r.top / vh, 0, END); return r; }
  if (fine) window.addEventListener("pointermove", (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  window.addEventListener("resize", size);
  size(); readScroll(); uSm = uNow;

  /* the camera's line: where it looks, and how far back it stands */
  const HEAD0 = 3.3, HEAD1 = 7.0;
  const headS = (u) => { const x = range(u, HEAD0, HEAD1); return x * 0.7 + ease(x) * 0.3; };
  const flowerMid = END_P.clone().add(V((GR + GL) * 0.52, small ? 0.35 : 0.45, 0));
  const target = new THREE.Vector3(), tmp = new THREE.Vector3(), proj = new THREE.Vector3(), head = new THREE.Vector3();
  let camX = null;
  let fz = 0;
  function aim(u, dt) {
    let dist; fz = 0;
    if (u < HEAD0) {
      const a = ease(range(u, 0.3, HEAD0 - 0.2)), topY = anchors[0].y - 0.5;
      target.set(0, topY + (FIRST.y - topY) * a, 0).lerp(FIRST, ease(range(u, 2.4, HEAD0)));
      dist = (small ? 19 : 17) - a * 5;
    } else {
      path.getPointAt(headS(u), target);
      const e = ease(range(u, HEAD1 - 0.4, SEQ0 + 0.1));
      target.y -= (small ? 0.3 : 1.4) * (1 - e);
      fz = ease(range(u, 6.8, SEQ0 + 0.15));
      target.lerp(focusAt(u), fz);                                  // follow each flower as it grows
      const back = ease(range(u, SEQ0 + 4 * SEQ + 0.3, END - 0.08));
      target.lerp(flowerMid, back);                                 // then stand back to see them all
      dist = (small ? 13.5 : 12) - fz * (small ? 3.2 : 3.6) + back * (small ? 2.4 : 2.0);
    }
    // the camera only half follows the line's swings from side to side, so you see it bend
    const want = target.x * (0.4 + 0.6 * fz);
    camX = camX === null ? want : camX + (want - camX) * Math.min(1, dt * 3);
    target.x = camX;
    return dist;
  }

  const clock = new THREE.Clock();
  let first = true;
  function frame() {
    requestAnimationFrame(frame);
    const r = readScroll();
    if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
    const dt = Math.min(0.05, clock.getDelta()), time = clock.elapsedTime;
    uSm += (uNow - uSm) * Math.min(1, dt * 6); if (Math.abs(uNow - uSm) < 1e-4) uSm = uNow;
    const u = uSm;
    mxs += (mx - mxs) * Math.min(1, dt * 2.5); mys += (my - mys) * Math.min(1, dt * 2.5);

    const dist = aim(u, dt);
    const yaw = 0.24 * Math.sin(u * 0.75 + 0.4) + mxs * 0.12, lift = 0.12 + mys * 0.06;
    camera.position.set(target.x + Math.sin(yaw) * dist, target.y + dist * lift + 0.6, target.z + Math.cos(yaw) * dist);
    camera.lookAt(target.x, target.y - 0.4, target.z);
    if (!small) camera.translateX(-dist * (0.12 + 0.09 * range(u, HEAD0 - 0.4, HEAD0 + 0.4) * (1 - 0.6 * range(u, HEAD1 - 0.4, END - 0.4)))); // on wide screens the line sits right of centre, words on the left
    else { const e = ease(range(u, HEAD1 - 0.3, END - 0.4)); const w = u < HEAD0 ? 0.1 : 0.1 + 0.06 * range(u, HEAD0, HEAD0 + 0.5); camera.translateY(dist * (w * (1 - e) - 0.05 * e)); }

    // everyday life: the cords draw in towards the first step
    const tAll = Math.max(range(u, 0.25, 2.7), (small ? 0.12 : 0.22) * ease(Math.min(1, time / 4)));
    cords.forEach((m) => { const d = m.userData; reveal(m, ease(range(tAll, d.delay, d.delay + 0.42))); m.material.opacity = d.base * (1 - 0.55 * range(u, 4.2, 5.6)); });
    tags.forEach((t, i) => { t.show = (small ? range(u, 0.7, 1.0) : 1) * ease(range(tAll, (i / NAMES.length) * 0.55, (i / NAMES.length) * 0.55 + 0.15)) * (1 - range(u, 3.0, 3.6)); });
    const gather = ease(range(u, 2.4, 3.0)), pulse = 1 + 0.08 * Math.sin(time * 2.2);
    firstStep.scale.setScalar(Math.max(0.0001, gather * pulse));
    firstRing.lookAt(camera.position);
    firstHalo.material.opacity = firstHalo.userData.base * (gather + 0.6 * Math.max(0, 1 - Math.abs(u - 3.0) * 2.5));
    firstTag.show = gather * (1 - range(u, 3.35, 3.7));

    // the vine grows down with you; gold strands appear only once you reach where they join
    const sh = headS(u);
    vine.forEach((m) => { const f0 = m.userData.from; reveal(m, f0 ? (sh - f0) / (1 - f0) : Math.max(sh, gather * 0.004)); });
    ghost.material.opacity = (light ? 0.3 : 0.22) * ease(range(u, 2.9, 3.6)) * (1 - range(u, HEAD1, HEAD1 + 0.5));
    path.getPointAt(sh, head);
    you.position.copy(head); you.visible = u > HEAD0 - 0.1 && u < END - 0.3;
    lamp.intensity = you.visible ? (light ? 3 : 7) : 0;
    youHalo.material.opacity = youHalo.userData.base * (0.85 + 0.15 * Math.sin(time * 3));
    const together = ease(range(u, 4.6, 5.1)) * (1 - range(u, HEAD1, HEAD1 + 0.4));
    friends.forEach((f) => {
      const a = time * 0.9 + f.userData.ph;
      f.position.copy(head).add(tmp.set(Math.cos(a) * 0.42, 0.12 + Math.sin(a * 1.3) * 0.1, Math.sin(a) * 0.42));
      f.scale.setScalar(Math.max(0.0001, together)); f.visible = together > 0.01;
    });

    knots.forEach((k) => {
      const near = ease(range(u, 2.9, 3.6)), pass = ease(range(sh, k.s + 0.0, k.s + 0.14));
      k.g.visible = near > 0.001;
      k.sm.uniforms.uO.value = near; k.sm.uniforms.uWarm.value = 1 - pass * 0.35; k.sm.uniforms.uT.value = time; k.cm.uniforms.uT.value = time; k.cm.uniforms.uO.value = near;
      k.corona.quaternion.copy(k.g.quaternion).invert().multiply(camera.quaternion); // always faces you
      k.g.rotation.y += dt * 0.03;
      // the knot loosens: it opens out, slows, and its light softens
      k.tangle.scale.setScalar(1 + pass * 0.18);
      k.tangle.rotation.y += dt * (0.12 + pass * 0.5); k.tangle.rotation.x += dt * 0.04;
      k.darkMat.opacity = near * (1 - pass * 0.85);
      k.fibMat.opacity = near * (0.9 - pass * 0.55);
      k.core.material.opacity = k.core.userData.base * near * (0.75 + 0.25 * Math.sin(time * 1.4 + k.r) * (1 - pass)) * (1 - pass * 0.4);
      k.core2.material.opacity = k.core2.userData.base * near * (1 - pass * 0.5);
      // sparks drift down out of it, more of them once it has begun to loosen
      if (!k.pts.visible) return;
      const P = k.pts.geometry.attributes.position, A = k.pts.geometry.attributes.aA, fall = k.r * 1.8;
      for (let i = 0; i < k.NP; i++) {
        const sd = k.seed[i], t = (time * (0.1 + sd * 0.12) + sd * 7.3) % 1;
        const live = sd < 0.12 + pass * 0.88 ? 1 : 0;
        P.setXYZ(i, Math.sin(sd * 91.7) * k.r * 0.55 * (1 - t * 0.4) + Math.sin(time * 0.7 + sd * 20) * 0.04, -k.r * (0.6 + 0.25 * Math.abs(Math.sin(sd * 31.3))) - t * t * fall, Math.cos(sd * 53.1) * k.r * 0.4);
        A.setX(i, live * (1 - t) * Math.min(1, t * 8));
      }
      P.needsUpdate = true; A.needsUpdate = true;
      k.pts.material.uniforms.uO.value = near * (0.6 + pass * 0.4);
    });

    ground.forEach((m) => reveal(m, groundAt(u)));
    flowers.forEach((f, k) => {
      const sk = SEQ0 + k * SEQ, g = ease(range(u, sk, sk + 0.16)), b = ease(range(u, sk + 0.1, sk + 0.2)), open = ease(range(u, sk + 0.17, sk + 0.34));
      f.stem.forEach((m) => reveal(m, g));
      f.bud.visible = b > 0.01; f.bud.scale.setScalar(Math.max(0.0001, b) * BUD_SIZE * 0.62);
      f.petals.forEach((p) => { p.hinge.rotation.z = p.lift - open * (0.75 - p.w * 0.25 + 0.2) + Math.sin(time * 0.8 + k) * 0.015; });
      f.hl.material.opacity = (0.25 * b + 0.55 * open) * (light ? 0.5 : 1);
      flowerTags[k].show = ease(range(u, sk + 0.24, sk + 0.34));
    });
    budU.uGlow.value = 0.85 + 0.06 * Math.sin(time * 1.3) + ease(range(u, SEQ0, SEQ0 + 5 * SEQ)) * 0.5;

    starU.uT.value = time;
    renderer.render(scene, camera);

    allTags.forEach((t) => {
      if (t.show < 0.01) { if (t.vis !== false) { t.el.style.opacity = "0"; t.vis = false; } return; }
      proj.copy(t.at).project(camera);
      const x = (proj.x * 0.5 + 0.5) * W, yy = (-proj.y * 0.5 + 0.5) * H, fade = proj.z < 1 ? t.show : 0;
      t.el.style.transform = `translate(${x.toFixed(1)}px, ${yy.toFixed(1)}px)`; t.el.style.opacity = fade.toFixed(3); t.vis = true;
    });
    beats.forEach((b) => {
      const [a, bb, c, d] = b.t, v = Math.min(range(u, a, bb), 1 - range(u, c, d));
      if (b.v !== undefined && Math.abs(v - b.v) < 0.002) return; b.v = v;
      b.el.style.opacity = v.toFixed(3); b.el.style.visibility = v > 0.001 ? "visible" : "hidden";
      b.el.style.filter = v < 0.999 ? `blur(${((1 - v) * 6).toFixed(2)}px)` : "none";
      b.el.style.setProperty("--y", ((1 - v) * (u < (a + d) / 2 ? 14 : -14)).toFixed(1) + "px");
    });
    if (cue) cue.style.opacity = (1 - range(u, 0.05, 0.4)).toFixed(2);
    if (first) { first = false; root.classList.add("ready"); }
  }
  frame();
}

try { if (!root || !canvas) throw new Error("no journey"); start(); }
catch (e) { console.warn("journey 3D off:", e); fail(); }
