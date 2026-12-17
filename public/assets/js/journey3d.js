/* Lifora journey page: Doc's own journey drawing, stood upright and built in 3D.
   Scrolling carries the camera down one line: everyday life tangles together at the top, gathers into a
   first step, the path winds down through three knots (each one loosens as you pass), and at the bottom
   it turns green, buds, and opens into five flowers. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";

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
    ? { path: 0xC48A22, glow: 0xD9A13A, threads: [0x1F7A5C, 0x2E9469, 0x4FAE7C, 0x0B5550, 0x5FA884], coral: 0xEE8468, ink: 0xD2483A, ring: 0xD9A13A, stem: 0x2E9469, pink: 0xD9779A, gold: 0xD9A13A, heart: 0x063F3C, friend: 0x2E9469 }
    : { path: 0xE8B24A, glow: 0xF2C25A, threads: [0x2E9469, 0x4FAE7C, 0x7DC69A, 0x1F7A5C, 0x9ADBB4], coral: 0xE5704F, ink: 0xFFC2AE, ring: 0xEDB54C, stem: 0x58B884, pink: 0xF28DB2, gold: 0xF2C14E, heart: 0x0B3B33, friend: 0xCFF3E0 };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5));
  renderer.setClearColor(BG, 1);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 9, 30);
  const camera = new THREE.PerspectiveCamera(small ? 52 : 42, 1, 0.1, 80);

  let s0 = 11; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const sr = (a) => (rnd() * 2 - 1) * a;

  /* a soft round glow, drawn once */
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

  /* ---------- the path: from the first step, winding down and back through depth ---------- */
  const LEN = 34;
  const pathPts = [];
  for (let i = 0; i <= 48; i++) {
    const s = i / 48, settle = 0.35 + 0.65 * Math.min(1, s * 5);
    pathPts.push(V((small ? 1.25 : 2.3) * Math.sin(s * TAU * 1.3 + 0.25) * settle, -s * LEN, -2.4 * Math.sin(s * TAU * 0.85)));
  }
  const path = new THREE.CatmullRomCurve3(pathPts, false, "centripetal");
  const BUD = 0.87;
  const tubeG = new THREE.TubeGeometry(path, 700, 0.045, 8, false);
  { // gold all the way down, turning green where it begins to grow
    const n = tubeG.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(C.path), b = new THREE.Color(C.stem), t = new THREE.Color();
    for (let i = 0; i < n; i++) { const s = Math.floor(i / 9) / 700; t.copy(a).lerp(b, ease(range(s, BUD - 0.05, BUD + 0.03))); col.set([t.r, t.g, t.b], i * 3); }
    tubeG.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  const pathMesh = new THREE.Mesh(tubeG, new THREE.MeshBasicMaterial({ vertexColors: true }));
  scene.add(pathMesh);
  // the whole way ahead, faint, so you always see where the line goes
  const ghost = new THREE.Mesh(new THREE.TubeGeometry(path, 400, 0.022, 6, false), basic(C.path, { opacity: 0, depthWrite: false }));
  scene.add(ghost);
  const FIRST = path.getPoint(0);

  /* you: a warm light at the head of the path, and later two friends walking beside it */
  const you = new THREE.Group();
  you.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), basic(C.gold)));
  const youHalo = halo(C.glow, 1.6, light ? 0.55 : 0.9); you.add(youHalo);
  scene.add(you);
  const friends = [0, 1].map((k) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), basic(C.friend)));
    g.add(halo(C.friend, 0.8, light ? 0.45 : 0.7)); g.userData.ph = k * Math.PI; scene.add(g); return g;
  });

  /* ---------- everyday life: many threads, tangled, all running down into one first step ---------- */
  const NAMES = ["Food", "Weight", "Energy", "Gut", "Sleep", "Sugar", "BP", "PMOS", "Mood"];
  const spread = small ? 2.3 : 5.6;
  const anchors = NAMES.map((n, i) => {
    const side = i % 2 ? 1 : -1;
    return V(side * spread * (0.5 + 0.5 * rnd()), 3.2 + (NAMES.length - 1 - i) * (small ? 1.25 : 1.05) + sr(0.25), sr(2.2));
  });
  const threads = [];
  anchors.forEach((A, i) => {
    for (let k = 0; k < 5; k++) {
      const st = A.clone().add(V(sr(0.25), sr(0.25), sr(0.25)));
      const c1 = st.clone().lerp(FIRST, 0.3).add(V(sr(spread * 0.35), sr(1.2), sr(1.6)));
      const c2 = st.clone().lerp(FIRST, 0.65).add(V(sr(spread * 0.3), sr(0.9), sr(1.2)));
      const c3 = st.clone().lerp(FIRST, 0.88).add(V(sr(0.6), sr(0.4), sr(0.5)));
      const curve = new THREE.CatmullRomCurve3([st, c1, c2, c3, FIRST.clone()], false, "centripetal");
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.011 + rnd() * 0.011, 4, false), basic(C.threads[(i + k) % C.threads.length], { opacity: 0.55 + rnd() * 0.4 }));
      m.userData = { delay: (i / NAMES.length) * 0.55 + rnd() * 0.25, base: m.material.opacity };
      scene.add(m); threads.push(m);
    }
  });
  const firstStep = new THREE.Group();
  firstStep.position.copy(FIRST);
  firstStep.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), basic(C.gold)));
  const ringMat = basic(C.ring, { opacity: 0.9 });
  const firstRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 64), ringMat);
  firstStep.add(firstRing);
  const firstHalo = halo(C.glow, 2.4, light ? 0.5 : 1); firstStep.add(firstHalo);
  scene.add(firstStep);

  /* ---------- three knots beside the path: a scribbled ball in a gold ring; each loosens as you pass ---------- */
  const knots = [{ s: 0.2, r: 0.95 }, { s: 0.43, r: 1.45 }, { s: 0.65, r: 1.05 }].map((k, i) => {
    const p = path.getPoint(k.s), tn = path.getTangent(k.s), side = i % 2 ? 1 : -1, r = small ? k.r * 0.72 : k.r;
    const g = new THREE.Group();
    // it sits right beside the line, touching it, the way the knots sit on the path in the drawing
    const nx = -tn.y, ny = tn.x, nl = Math.hypot(nx, ny) || 1;
    g.position.copy(p).add(V((side * nx / nl) * (r + 0.1), (side * ny / nl) * (r + 0.1), 0));
    const fill = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 40, 24), basic(C.coral, { opacity: light ? 0.85 : 0.82, depthWrite: false }));
    g.add(fill);
    // the scribble: a line that keeps wandering round inside the ball
    const f = [1, 2, 3, 5].map(() => [0.6 + rnd() * 2.2, rnd() * TAU]), pts = [];
    for (let t = 0; t < 1; t += 1 / 260) {
      const th = TAU * (f[0][0] * t * 3) + f[0][1] + 0.7 * Math.sin(TAU * f[1][0] * t + f[1][1]);
      const ph = Math.PI / 2 + 1.2 * Math.sin(TAU * f[2][0] * t * 2 + f[2][1]);
      const rr = r * (0.45 + 0.4 * (0.5 + 0.5 * Math.sin(TAU * f[3][0] * t * 4 + f[3][1])));
      pts.push(V(rr * Math.sin(ph) * Math.cos(th), rr * Math.cos(ph), rr * Math.sin(ph) * Math.sin(th)));
    }
    const scribble = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 900, 0.012, 3, true), basic(C.ink, { opacity: 0.9 }));
    g.add(scribble);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 96), basic(C.ring, { opacity: 1 }));
    g.add(ring);
    const glow = halo(C.glow, r * 1.4, 0); g.add(glow);
    scene.add(g);
    return { ...k, r, g, fill, scribble, ring, glow };
  });

  /* ---------- it grows: a bud, then five stems open into five flowers ---------- */
  const budAt = path.getPoint(BUD), budTan = path.getTangent(BUD);
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), basic(C.pink));
  const budHalo = halo(C.pink, 1.2, light ? 0.3 : 0.6); scene.add(budHalo); budHalo.position.copy(budAt).add(V(0.15, 0.3, 0));
  bud.scale.set(1, 2.8, 1); bud.position.copy(budAt).add(V(0.12, 0.18, 0)); bud.rotation.z = -0.5 - budTan.x * 0.3;
  scene.add(bud);
  const END_P = path.getPoint(1);
  const FLOWERS = ["Prevent", "Improve", "Optimise", "Keep track", "Best life"];
  const petalShape = new THREE.Shape(); petalShape.absellipse(0, 0.17, 0.085, 0.17, 0, TAU, false, 0);
  const petalG = new THREE.ShapeGeometry(petalShape, 24);
  const flowers = FLOWERS.map((name, k) => {
    const x = (k - 2) * (small ? 0.78 : 1.3), drop = small ? (k % 2 ? 2.9 : 1.7) : 1.9 + (k % 2 ? 0.55 : 0) + Math.abs(k - 2) * 0.15;
    const F = END_P.clone().add(V(x, -drop, (Math.abs(k - 2) - 1) * 0.6));
    const mid = END_P.clone().lerp(F, 0.5).add(V(-x * 0.2, -0.45, 0));
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([END_P.clone(), END_P.clone().add(V(x * 0.08, -0.5, 0)), mid, F], false, "centripetal"), 90, 0.022, 5, false), basic(C.stem));
    scene.add(stem);
    const head = new THREE.Group(); head.position.copy(F);
    const face = new THREE.Group(); head.add(face);
    const col = k === 4 ? C.gold : C.pink;
    for (let p = 0; p < 5; p++) { const m = new THREE.Mesh(petalG, basic(col, { side: THREE.DoubleSide })); m.rotation.z = (p / 5) * TAU; face.add(m); }
    const heart = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), basic(C.heart)); heart.position.z = 0.01; face.add(heart);
    const hl = halo(col, 1.3, 0); head.add(hl);
    scene.add(head);
    return { name, F, stem, head, face, hl };
  });

  /* ---------- names, written over the scene so they stay crisp and are never part of a picture ---------- */
  const tagLayer = stage.querySelector(".jr-tags");
  const mkTag = (text, cls) => { const e = document.createElement("span"); e.className = "jr-tag" + (cls ? " " + cls : ""); e.textContent = text; tagLayer.appendChild(e); return e; };
  const tags = NAMES.map((n, i) => ({ el: mkTag(n, i % 2 ? "r" : "l"), at: anchors[i], show: 0 }));
  const firstTag = { el: mkTag("First step", "r gold"), at: FIRST.clone().add(V(0.35, -0.2, 0)), show: 0 };
  const flowerTags = flowers.map((f) => ({ el: mkTag(f.name, "below"), at: f.F.clone().add(V(0, -0.3, 0)), show: 0 }));
  flowerTags[4].el.classList.add("gold");
  const allTags = tags.concat([firstTag], flowerTags);

  /* ---------- words that come and go ---------- */
  const beats = [].slice.call(stage.querySelectorAll(".jr-beat")).map((el) => ({ el, t: el.getAttribute("data-in").split(",").map(Number) }));
  const cue = stage.querySelector(".scroll-cue");

  /* ---------- scroll, size, pointer ---------- */
  let W = 1, H = 1, uNow = 0, uSm = 0, mx = 0, my = 0, mxs = 0, mys = 0;
  function size() {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  function readScroll() { const r = root.getBoundingClientRect(), vh = window.innerHeight; uNow = clamp(-r.top / vh, 0, END); return r; }
  if (fine) window.addEventListener("pointermove", (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  window.addEventListener("resize", size);
  size(); readScroll(); uSm = uNow;

  /* the camera's line: where it looks, and how far back it stands */
  const HEAD0 = 3.3, HEAD1 = 7.5;
  const headS = (u) => { const x = range(u, HEAD0, HEAD1); return (x * 0.65 + ease(x) * 0.35) * 0.995; };
  const flowerMid = END_P.clone().add(V(0, small ? -1.4 : -1.2, 0));
  const target = new THREE.Vector3(), tmp = new THREE.Vector3(), proj = new THREE.Vector3();
  function aim(u) {
    let dist;
    if (u < HEAD0) {
      const a = ease(range(u, 0.3, HEAD0 - 0.2));
      const topY = anchors[0].y - 0.5;
      target.set(0, topY + (FIRST.y - topY) * a, 0).lerp(FIRST, ease(range(u, 2.4, HEAD0)));
      dist = (small ? 19 : 17) - a * (small ? 5 : 5);
    } else {
      target.copy(path.getPoint(headS(u)));
      // look ahead: you sit high on the screen and the way down opens below you
      target.y -= 1.5 * (1 - ease(range(u, HEAD1 - 0.5, END - 0.4)));
      dist = small ? 14 : 12;
      const e = ease(range(u, HEAD1 - 0.5, END - 0.4));
      target.lerp(flowerMid, e); dist += e * (small ? 0 : -1.5);
    }
    return dist;
  }

  const clock = new THREE.Clock();
  let raf = 0, first = true;
  function frame() {
    raf = requestAnimationFrame(frame);
    const r = readScroll();
    if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
    const dt = Math.min(0.05, clock.getDelta()), time = clock.elapsedTime;
    uSm += (uNow - uSm) * Math.min(1, dt * 6); if (Math.abs(uNow - uSm) < 1e-4) uSm = uNow;
    const u = uSm;
    mxs += (mx - mxs) * Math.min(1, dt * 2.5); mys += (my - mys) * Math.min(1, dt * 2.5);

    // camera: stands back and a little above, drifts round the line so the depth shows
    const dist = aim(u);
    const yaw = 0.22 * Math.sin(u * 0.75 + 0.4) + mxs * 0.12, lift = 0.12 + mys * 0.06;
    camera.position.set(target.x * 0.45 + Math.sin(yaw) * dist, target.y + dist * lift + 0.6, target.z + Math.cos(yaw) * dist);
    camera.lookAt(target.x, target.y - 0.4, target.z);
    if (!small) camera.translateX(-dist * 0.12); // on wide screens the line sits right of centre, words on the left
    else { const e = ease(range(u, HEAD1 - 0.3, END - 0.4)); camera.translateY(dist * (0.1 * (1 - e) - 0.05 * e)); } // on phones the words sit on top, the scene below

    // everyday life: the threads draw down towards the first step
    // on arrival the first threads already begin to draw, before any scrolling
    const tAll = Math.max(range(u, 0.25, 2.7), (small ? 0.12 : 0.22) * ease(Math.min(1, time / 4)));
    threads.forEach((m) => { const d = m.userData; reveal(m, ease(range(tAll, d.delay, d.delay + 0.45))); m.material.opacity = d.base * (1 - 0.55 * range(u, 4.2, 5.6)); });
    tags.forEach((t, i) => { t.show = (small ? range(u, 0.7, 1.0) : 1) * ease(range(tAll, (i / NAMES.length) * 0.55, (i / NAMES.length) * 0.55 + 0.15)) * (1 - range(u, 3.0, 3.6)); });
    const gather = ease(range(u, 2.4, 3.0)), pulse = 1 + 0.08 * Math.sin(time * 2.2);
    firstStep.scale.setScalar(gather * pulse);
    firstRing.lookAt(camera.position);
    firstHalo.material.opacity = firstHalo.userData.base * (gather + 0.6 * Math.max(0, 1 - Math.abs(u - 3.0) * 2.5));
    firstTag.show = gather * (1 - range(u, 3.35, 3.7));

    // the path follows you down
    const sh = headS(u);
    reveal(pathMesh, Math.max(sh + 0.004, gather * 0.01));
    ghost.material.opacity = (light ? 0.35 : 0.3) * ease(range(u, 2.9, 3.6)) * (1 - range(u, HEAD1, HEAD1 + 0.5));
    const head = path.getPoint(sh);
    you.position.copy(head); you.visible = u > HEAD0 - 0.1 && u < END - 0.2;
    youHalo.material.opacity = youHalo.userData.base * (0.85 + 0.15 * Math.sin(time * 3));
    const together = ease(range(u, 4.8, 5.3)) * (1 - range(u, HEAD1, HEAD1 + 0.4));
    friends.forEach((f) => {
      const a = time * 0.9 + f.userData.ph;
      f.position.copy(head).add(tmp.set(Math.cos(a) * 0.42, 0.12 + Math.sin(a * 1.3) * 0.1, Math.sin(a) * 0.42));
      f.scale.setScalar(together); f.visible = together > 0.01;
    });

    knots.forEach((k) => {
      const near = ease(range(u, 2.9, 3.6)) * (0.45 + 0.55 * ease(range(sh, k.s - 0.2, k.s - 0.06)));
      const pass = ease(range(sh, k.s + 0.01, k.s + 0.1));
      k.g.visible = near > 0.001;
      k.g.scale.setScalar(0.85 + 0.15 * near);
      k.scribble.rotation.y = time * 0.25 + pass * 2.5; k.scribble.rotation.x = time * 0.11;
      k.scribble.scale.setScalar(1 + pass * 0.35);
      k.scribble.material.opacity = 0.9 * near * (1 - pass);
      k.fill.material.opacity = (light ? 0.85 : 0.82) * near * (1 - pass * 0.9);
      k.ring.lookAt(camera.position);
      k.ring.scale.setScalar(1 - pass * 0.86); k.ring.material.opacity = near;
      k.glow.material.opacity = pass * (light ? 0.6 : 1);
    });

    const budIn = ease(range(sh, BUD - 0.09, BUD - 0.01));
    bud.visible = budIn > 0.01; budHalo.visible = bud.visible; budHalo.scale.setScalar(1.2 * budIn); bud.scale.set(budIn, 2.8 * budIn * (1 - 0.4 * range(u, 7.9, 8.4)), budIn);

    flowers.forEach((f, k) => {
      const g = ease(range(u, 7.1 + k * 0.1, 7.9 + k * 0.1)), o = ease(range(u, 7.6 + k * 0.12, 8.3 + k * 0.12));
      reveal(f.stem, g);
      f.head.visible = o > 0.01; f.head.quaternion.copy(camera.quaternion);
      f.face.scale.setScalar(o * (1 + 0.04 * Math.sin(time * 1.3 + k)));
      f.face.rotation.z = (1 - o) * 1.2 + Math.sin(time * 0.4 + k) * 0.05;
      f.hl.material.opacity = o * (light ? 0.35 : 0.65);
      flowerTags[k].show = ease(range(u, 7.9 + k * 0.12, 8.4 + k * 0.12));
    });

    renderer.render(scene, camera);

    // names follow their places on screen
    allTags.forEach((t) => {
      if (t.show < 0.01) { if (t.vis !== false) { t.el.style.opacity = "0"; t.vis = false; } return; }
      proj.copy(t.at).project(camera);
      const x = (proj.x * 0.5 + 0.5) * W, y = (-proj.y * 0.5 + 0.5) * H, fade = proj.z < 1 ? t.show : 0;
      t.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; t.el.style.opacity = fade.toFixed(3); t.vis = true;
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
