/* Lifora opening: a night valley of glowing flowers that blooms as you fly through it,
   parts around the cursor, and turns to dawn as you scroll. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";

const opening = document.querySelector(".opening");
const stage = opening && opening.querySelector(".stage");
const canvas = stage && stage.querySelector("canvas");
const mark = stage && stage.querySelector(".mark");
const dawn = stage && stage.querySelector(".dawn");

function fail() { if (window.__liforaValleyFail) window.__liforaValleyFail(); }

const gaveUp = window.__liforaValleyFail && window.__liforaValleyFail.done;
try { if (canvas && !gaveUp && canvas.isConnected) start(); } catch (e) { fail(); }

function start() {
  const small = window.matchMedia("(max-width: 820px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const sky = document.createElement("canvas"); sky.width = 2; sky.height = 256;
  const sg = sky.getContext("2d"), grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#020909"); grad.addColorStop(0.45, "#06201F"); grad.addColorStop(0.62, "#0B3230"); grad.addColorStop(1, "#041112");
  sg.fillStyle = grad; sg.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 1.0, 0);
  camera.rotation.order = "YXZ";

  /* ---------- the field ---------- */
  const DEPTH = 96, WIDTH = 30;
  const nFlowers = small ? 9000 : 22000, nLeaves = small ? 4500 : 10000, nDust = small ? 400 : 900;
  const N = nFlowers + nLeaves + nDust;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), seed = new Float32Array(N), kind = new Float32Array(N);
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const petals = [[0.95, 0.76, 0.31], [0.98, 0.62, 0.72], [0.96, 0.93, 0.85], [0.73, 0.66, 0.96], [0.5, 0.9, 0.78], [0.99, 0.84, 0.55]];
  const leaves = [[0.13, 0.46, 0.33], [0.2, 0.55, 0.4], [0.08, 0.36, 0.3]];
  for (let i = 0; i < N; i++) {
    const k = i < nFlowers ? 0 : i < nFlowers + nLeaves ? 1 : 2;
    // flowers gather a little towards the path, leaves spread wide
    let x = (rnd() * 2 - 1); x = k === 0 ? Math.sign(x) * Math.pow(Math.abs(x), 1.25) * WIDTH : x * WIDTH * 1.1;
    pos[i * 3] = x; pos[i * 3 + 1] = k === 2 ? rnd() * 3.5 : 0; pos[i * 3 + 2] = rnd() * DEPTH;
    const c = k === 0 ? petals[(rnd() * petals.length) | 0] : k === 1 ? leaves[(rnd() * leaves.length) | 0] : [1, 0.92, 0.75];
    col.set(c, i * 3);
    size[i] = k === 0 ? 0.07 + rnd() * 0.09 : k === 1 ? 0.14 + rnd() * 0.16 : 0.02 + rnd() * 0.025;
    seed[i] = rnd(); kind[i] = k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

  const uniforms = {
    uTime: { value: 0 }, uTravel: { value: 0 }, uDepth: { value: DEPTH },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseOn: { value: 0 }, uAspect: { value: 1 },
    uPixel: { value: 600 }, uCamX: { value: 0 }, uGrow: { value: 0 }, uDisperse: { value: 0 }, uFade: { value: 1 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uTravel, uDepth, uMouseOn, uAspect, uPixel, uGrow, uDisperse, uCamX;
      uniform vec2 uMouse;
      attribute vec3 aColor; attribute float aSize, aSeed, aKind;
      varying vec3 vColor; varying float vAlpha, vGlow, vSeed, vKind;
      const float TAU = 6.2831853;
      float path(float s) { float q = s / uDepth * TAU; return 5.0 * sin(q * 2.0) + 2.0 * sin(q * 3.0 + 1.0); }
      float ground(float x, float zb) {
        float zp = zb / uDepth * TAU;
        return -1.05 + 0.006 * x * x
             + 0.28 * sin(zp * 3.0 + x * 0.21) + 0.18 * sin(zp * 5.0 - x * 0.37) + 0.12 * sin(x * 0.6 + zp * 2.0);
      }
      void main() {
        float zb = position.z;
        float z = mod(zb + uTravel, uDepth) - uDepth + 5.0;
        float x = position.x + path(zb) - uCamX + sin(uTime * 0.7 + aSeed * TAU) * 0.04;
        float y = ground(position.x, mod(zb, uDepth));
        if (aKind < 0.5) y += 0.12 + aSeed * 0.42;
        else if (aKind < 1.5) y += 0.04 + aSeed * 0.12;
        else { y = -0.6 + mod(position.y + uTime * (0.06 + aSeed * 0.08), 3.6); x = position.x * 0.5 + path(zb) - uCamX + sin(uTime * 0.3 + aSeed * 20.0) * 0.4; }
        vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0);
        float dist = max(0.05, -mv.z);
        float grow;
        if (aKind < 0.5) grow = mix(0.18, 1.0, smoothstep(48.0, 7.0, dist));
        else if (aKind < 1.5) grow = mix(0.1, 1.0, smoothstep(85.0, 35.0, dist));
        else grow = 1.0;
        grow *= smoothstep(aSeed * 0.6, aSeed * 0.6 + 0.4, uGrow);
        vec4 p = projectionMatrix * mv;
        vec2 ndc = p.xy / p.w;
        vec2 d = ndc - uMouse; d.x *= uAspect;
        float L = length(d);
        float k = exp(-L * L / 0.045) * uMouseOn;
        vec2 dir = d / (L + 1e-4);
        ndc += vec2(dir.x / uAspect, dir.y) * k * 0.16;
        // drifting apart: flowers lift and float outward
        vec2 out2 = normalize(ndc + vec2(0.0001)) * (0.25 + aSeed * 0.6) * uDisperse;
        ndc += out2 + vec2(0.0, uDisperse * (0.1 + aSeed * 0.25));
        p.xy = ndc * p.w;
        gl_Position = p;
        float px = aSize * grow * uPixel / dist;
        if (aKind > 1.5) px = max(px, 1.5);
        gl_PointSize = clamp(px * (1.0 + k * 0.5), 0.0, 64.0);
        float fog = exp(-dist * 0.032);
        vAlpha = fog * smoothstep(0.8, 3.5, dist) * (aKind > 1.5 ? 0.6 : 1.0) * (1.0 - uDisperse * 0.35);
        vGlow = k + uDisperse * 0.6 * aSeed;
        vColor = aColor; vSeed = aSeed; vKind = aKind;
      }`,
    fragmentShader: `
      uniform float uFade;
      varying vec3 vColor; varying float vAlpha, vGlow, vSeed, vKind;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r = length(c);
        vec3 col; float a;
        if (vKind < 0.5) {
          float ang = atan(c.y, c.x) + vSeed * 6.2831;
          float petal = 0.5 + 0.38 * abs(cos(ang * 2.5));
          float body = smoothstep(petal, petal - 0.18, r);
          float core = smoothstep(0.24, 0.08, r);
          float halo = exp(-r * r * 3.2) * 0.14;
          col = mix(vColor, vec3(1.0, 0.86, 0.5), core * 0.85);
          a = body * 0.62 + halo + core * 0.3;
        } else if (vKind < 1.5) {
          float t = vSeed * 6.2831;
          vec2 q = mat2(cos(t), -sin(t), sin(t), cos(t)) * c;
          float e = length(vec2(q.x * 2.4, q.y));
          a = smoothstep(0.95, 0.6, e) * 0.32;
          col = vColor;
        } else {
          a = exp(-r * r * 5.0);
          col = vColor;
        }
        a *= vAlpha * uFade;
        if (a < 0.003) discard;
        gl_FragColor = vec4(col * a * (1.0 + vGlow * 0.9), 1.0);
      }`
  });
  scene.add(new THREE.Points(geo, mat));

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.6 : 0.7, 0.5, 0.32);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const TAU = Math.PI * 2;
  const pathX = (s) => { const q = (s / DEPTH) * TAU; return 5 * Math.sin(q * 2) + 2 * Math.sin(q * 3 + 1); };

  /* ---------- size, input, scroll ---------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(small ? 1 : Math.min(dpr, 1.25)); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
    uniforms.uPixel.value = (h * dpr * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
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

  let lastY = window.scrollY, boost = 0;
  function onScroll() {
    const y = window.scrollY, vh = window.innerHeight;
    boost += (y - lastY) * 0.02; lastY = y;
    const d = Math.min(1, Math.max(0, (y - vh * 0.36) / (vh * 0.36)));
    if (dawn) dawn.style.opacity = (d * d * (3 - 2 * d)).toFixed(3);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- loop: runs only while the opening is on screen ---------- */
  let visible = true, running = false, last = performance.now(), t0 = last, travel = 0, speed = 0.9, disperse = 0;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !running) loop(); }, { threshold: 0 }).observe(opening);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible && !running) loop(); });

  function loop() {
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    disperse += (disperseTarget - disperse) * Math.min(1, dt * 2.2);
    const cruise = 0.9 * (1 - disperse * 0.92);
    speed += (cruise - speed) * Math.min(1, dt * 1.5);
    boost *= Math.pow(0.04, dt);
    travel += (speed + boost) * dt;
    mouse.tx += ((mouse.on ? mouse.x : 0) - mouse.tx) * Math.min(1, dt * 3);
    mouse.ty += ((mouse.on ? mouse.y : 0) - mouse.ty) * Math.min(1, dt * 3);
    uniforms.uMouseOn.value += (mouse.on - uniforms.uMouseOn.value) * Math.min(1, dt * 4);
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uTime.value = t; uniforms.uTravel.value = travel;
    uniforms.uGrow.value = Math.min(1, t / 2.8);
    uniforms.uDisperse.value = disperse * disperse * (3 - 2 * disperse);
    const sc = (((DEPTH - 5 - travel) % DEPTH) + DEPTH) % DEPTH;
    uniforms.uCamX.value = pathX(sc);
    const slope = (pathX(sc - 2) - pathX(sc + 2)) / 4;
    camera.rotation.y = -Math.atan(slope) * 0.85 - mouse.tx * 0.07;
    camera.rotation.x = -0.15 + mouse.ty * 0.035;
    camera.position.y = 1.0 + Math.sin(t * 0.35) * 0.06;
    composer.render();
    requestAnimationFrame(frame);
  }

  opening.classList.add("ready");
  const img = mark && mark.querySelector("img[data-night]");
  if (img) img.src = img.getAttribute("data-night");
  loop();
}
