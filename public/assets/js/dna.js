/* Lifora Journey page background: a slow double helix of soft beads behind the page. Scrolling turns it
   and carries you along it, like travelling down a strand. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
try { start(); } catch (e) { console.error(e); }

function start() {
  const small = matchMedia("(max-width: 820px)").matches;
  const cv = document.createElement("canvas");
  cv.className = "dna-bg"; cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const bg = new THREE.Color(getComputedStyle(document.body).backgroundColor || "#F0F8FF");
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(bg, 14, 30);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0, 19);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe0ee, 1.6));
  const key = new THREE.DirectionalLight(0xfff3e0, 2.2); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd9ff, 1.4); rim.position.set(5, -2, -6); scene.add(rim);

  const tilt = new THREE.Group(); scene.add(tilt);
  const helix = new THREE.Group(); tilt.add(helix);
  const TURN = 3.4, RADIUS = 1.35, LEN = 40, PER = small ? 9 : 12;        // beads per turn on each strand
  const steps = Math.round((LEN / TURN) * PER);
  const ball = new THREE.IcosahedronGeometry(1, 2);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.05 });
  const strandA = new THREE.InstancedMesh(ball, mat, steps), strandB = new THREE.InstancedMesh(ball, mat, steps);
  const rungs = new THREE.InstancedMesh(ball, mat, steps * 6);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const cA = new THREE.Color("#0B5550"), cB = new THREE.Color("#D9A13A"), pairs = ["#D9779A", "#2E9469", "#E9B85F", "#8FB8DE"].map((c) => new THREE.Color(c));
  let r = 0;
  for (let i = 0; i < steps; i++) {
    const y = -LEN / 2 + (i / steps) * LEN, a = (y / TURN) * Math.PI * 2;
    const ax = Math.cos(a) * RADIUS, az = Math.sin(a) * RADIUS;
    sc.setScalar(0.14); m.compose(p.set(ax, y, az), q, sc); strandA.setMatrixAt(i, m); strandA.setColorAt(i, cA);
    m.compose(p.set(-ax, y, -az), q, sc); strandB.setMatrixAt(i, m); strandB.setColorAt(i, cB);
    // a base pair joins the strands every other bead: two colours meeting in the middle
    if (i % 2 === 0) {
      const c1 = pairs[(i / 2) % 4], c2 = pairs[(i / 2 + 2) % 4];
      for (let k = 1; k <= 6; k++) {
        const f = k / 7, x = ax * (1 - 2 * f), z = az * (1 - 2 * f);
        sc.setScalar(0.075); m.compose(p.set(x, y, z), q, sc); rungs.setMatrixAt(r, m); rungs.setColorAt(r, k <= 3 ? c1 : c2); r++;
      }
    }
  }
  rungs.count = r;
  [strandA, strandB, rungs].forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; helix.add(im); });

  // dust that drifts around the strand
  const dn = small ? 260 : 500, dp = new Float32Array(dn * 3);
  for (let i = 0; i < dn; i++) dp.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 10], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x6f93b5, size: 0.045, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

  // the strand leans across the page, sitting to the right on wide screens
  tilt.rotation.z = small ? -0.35 : -0.55;
  tilt.position.x = small ? 2.4 : 6.2;
  const WRAP = TURN * (small ? 8 : 2);

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  let mx = 0, my = 0, tx = 0, ty = 0, sy = scrollY, ss = scrollY;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; } }, { passive: true });
  addEventListener("scroll", () => { sy = scrollY; }, { passive: true });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ss += (sy - ss) * Math.min(1, dt * 4);
    mx += (tx - mx) * Math.min(1, dt * 2); my += (ty - my) * Math.min(1, dt * 2);
    const k = ss / innerHeight;
    helix.rotation.y = (reduce ? 0 : now / 1000 * 0.12) + k * 0.9;
    helix.position.y = -((k * 2.2) % WRAP);   // travel along the strand; it repeats every two turns
    dust.rotation.y = now / 1000 * 0.02 + k * 0.2; dust.position.y = (k * 1.4) % 4;
    camera.position.x = mx * 0.8; camera.position.y = -my * 0.6; camera.position.z = 19; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (reduce) addEventListener("scroll", () => requestAnimationFrame(frame), { passive: true });
  cv.classList.add("on");
}
