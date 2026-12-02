/* Lifora opening: a night valley of glowing flowers that blooms as you fly through it,
   parts around the cursor, and turns to dawn as you scroll. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { makeAtlas } from "./flower-atlas.js";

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
  grad.addColorStop(0, "#010202"); grad.addColorStop(0.5, "#050806"); grad.addColorStop(0.7, "#0A120B"); grad.addColorStop(1, "#050805");
  sg.fillStyle = grad; sg.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera.position.set(0, 1.5, 0);
  camera.rotation.order = "YXZ";

  /* ---------- the field: clumps of real-looking blooms on a dark carpet of leaves ---------- */
  const DEPTH = 96, WIDTH = 26;
  const nFlowers = small ? 16000 : 26000, nLeaves = small ? 24000 : 62000, nDust = small ? 200 : 400;
  const N = nFlowers + nLeaves + nDust;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), seed = new Float32Array(N), kind = new Float32Array(N), cellA = new Float32Array(N);
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  const gauss = () => { let u = 0; for (let j = 0; j < 4; j++) u += rnd(); return (u - 2) / 1.15; };
  // petal families: pink, coral-orange, violet, golden yellow, white-peach, magenta
  const families = [[0.94, 0.36, 0.55], [0.98, 0.5, 0.22], [0.56, 0.42, 0.92], [0.99, 0.8, 0.24], [1.0, 0.88, 0.8], [0.86, 0.2, 0.5]];
  const greens = [[0.1, 0.2, 0.09], [0.15, 0.27, 0.12], [0.07, 0.15, 0.08], [0.2, 0.3, 0.12], [0.12, 0.24, 0.16]];
  let i = 0;
  // flowers grow in clumps of one colour, like a planted bed
  while (i < nFlowers) {
    const cx = (rnd() * 2 - 1) * WIDTH, cz = rnd() * DEPTH, rad = 0.7 + rnd() * 2.2;
    const fam = families[(rnd() * families.length) | 0], count = 40 + ((rnd() * 110) | 0);
    // one kind of flower per bed; tulips are rarer
    let cl = (rnd() * 12) | 0; if (cl === 9 && rnd() < 0.6) cl = (rnd() * 9) | 0;
    const big = cl === 7 || cl === 8 ? 1.35 : 1;
    for (let j = 0; j < count && i < nFlowers; j++, i++) {
      pos[i * 3] = cx + gauss() * rad; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = (((cz + gauss() * rad) % DEPTH) + DEPTH) % DEPTH;
      const v = 0.82 + rnd() * 0.3;
      col[i * 3] = Math.min(1, fam[0] * v); col[i * 3 + 1] = Math.min(1, fam[1] * v); col[i * 3 + 2] = Math.min(1, fam[2] * v);
      size[i] = (0.14 + rnd() * 0.11) * big; seed[i] = rnd(); kind[i] = 0; cellA[i] = cl;
    }
  }
  for (; i < nFlowers + nLeaves; i++) {
    pos[i * 3] = (rnd() * 2 - 1) * WIDTH * 1.15; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = rnd() * DEPTH;
    col.set(greens[(rnd() * greens.length) | 0], i * 3);
    size[i] = 0.14 + rnd() * 0.15; seed[i] = rnd(); kind[i] = 1; cellA[i] = 12 + ((rnd() * 4) | 0);
  }
  for (; i < N; i++) {
    pos[i * 3] = (rnd() * 2 - 1) * WIDTH * 0.6; pos[i * 3 + 1] = rnd() * 3.5; pos[i * 3 + 2] = rnd() * DEPTH;
    col.set([1, 0.85, 0.6], i * 3); size[i] = 0.015 + rnd() * 0.02; seed[i] = rnd(); kind[i] = 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  geo.setAttribute("aCell", new THREE.BufferAttribute(cellA, 1));
  const atlas = new THREE.CanvasTexture(makeAtlas(small ? 128 : 256));
  atlas.flipY = false; atlas.colorSpace = THREE.NoColorSpace; atlas.anisotropy = 4;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

  const uniforms = {
    uTime: { value: 0 }, uTravel: { value: 0 }, uDepth: { value: DEPTH },
    uMouse: { value: new THREE.Vector2(9, 9) }, uMouseOn: { value: 0 }, uAspect: { value: 1 },
    uPixel: { value: 600 }, uCamX: { value: 0 }, uGrow: { value: 0 }, uDisperse: { value: 0 }, uFade: { value: 1 }, uAtlas: { value: atlas }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: true, depthTest: true, blending: THREE.NormalBlending,
    vertexShader: `
      uniform float uTime, uTravel, uDepth, uMouseOn, uAspect, uPixel, uGrow, uDisperse, uCamX;
      uniform vec2 uMouse;
      attribute vec3 aColor; attribute float aSize, aSeed, aKind, aCell;
      varying vec3 vColor; varying float vAlpha, vLight, vSeed, vKind, vBlur, vCell, vRot, vSquash;
      const float TAU = 6.2831853;
      float path(float s) { float q = s / uDepth * TAU; return 5.0 * sin(q * 2.0) + 2.0 * sin(q * 3.0 + 1.0); }
      float ground(float x, float zb) {
        float zp = zb / uDepth * TAU;
        return -1.1 + 0.005 * x * x
             + 0.22 * sin(zp * 3.0 + x * 0.21) + 0.15 * sin(zp * 5.0 - x * 0.37) + 0.1 * sin(x * 0.6 + zp * 2.0);
      }
      void main() {
        float zb = position.z;
        float z = mod(zb + uTravel, uDepth) - uDepth + 5.0;
        float x = position.x + path(zb) - uCamX + sin(uTime * 0.6 + aSeed * TAU) * 0.025;
        float y = ground(position.x, mod(zb, uDepth));
        if (aKind < 0.5) y += 0.1 + aSeed * 0.18;
        else if (aKind < 1.5) y += aSeed * 0.12;
        else { y = -0.5 + mod(position.y + uTime * (0.05 + aSeed * 0.06), 3.2); x = position.x + path(zb) - uCamX + sin(uTime * 0.3 + aSeed * 20.0) * 0.4; }
        vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0);
        float dist = max(0.05, -mv.z);
        float grow = aKind < 0.5 ? mix(0.25, 1.0, smoothstep(40.0, 6.0, dist)) : 1.0;
        grow *= smoothstep(aSeed * 0.6, aSeed * 0.6 + 0.4, uGrow);
        vec4 p = projectionMatrix * mv;
        vec2 ndc = p.xy / p.w;
        // the cursor is a warm lantern: everything near it lights up
        vec2 d = ndc - uMouse; d.x *= uAspect;
        float L = length(d);
        float k = exp(-L * L / 0.06) * uMouseOn;
        float spill = exp(-L * L / 0.3) * uMouseOn;
        vec2 dir = d / (L + 1e-4);
        ndc += vec2(dir.x / uAspect, dir.y) * k * 0.035;
        vec2 out2 = normalize(ndc + vec2(0.0001)) * (0.25 + aSeed * 0.6) * uDisperse;
        ndc += out2 + vec2(0.0, uDisperse * (0.1 + aSeed * 0.25));
        p.xy = ndc * p.w;
        gl_Position = p;
        // depth of field: sharp in the middle distance, soft close up and towards the frame edges
        float edge = smoothstep(0.45, 1.25, length(vec2(ndc.x * 0.8, ndc.y)));
        float blur = clamp(smoothstep(5.0, 1.2, dist) + edge * 0.9 + smoothstep(18.0, 45.0, dist) * 0.5, 0.0, 1.0);
        float px = aSize * grow * uPixel / dist * (1.0 + blur * 0.9);
        if (aKind > 1.5) px = max(px, 1.5);
        gl_PointSize = clamp(px, 0.0, 90.0);
        float fog = exp(-dist * 0.055);
        vAlpha = smoothstep(0.5, 2.0, dist) * (aKind > 1.5 ? 0.7 : 1.0) * (1.0 - uDisperse * 0.3);
        vLight = (0.42 + 0.45 * fog) * (1.0 - edge * 0.35) + k * (aKind < 0.5 ? 0.62 : 0.8) + spill * 0.38 + uDisperse * 0.5 * aSeed;
        vLight *= fog * 0.85 + 0.15 + k;
        vBlur = blur; vColor = aColor; vSeed = aSeed; vKind = aKind; vCell = aCell;
        // tulips and grass stand upright; open blooms face the sky, so we see them foreshortened
        bool upright = abs(aCell - 9.0) < 0.5 || abs(aCell - 14.0) < 0.5;
        vRot = upright ? (fract(aSeed * 3.1) - 0.5) * 0.4 : aSeed * TAU * 3.0;
        vSquash = upright ? 1.0 : (aKind < 0.5 ? 0.5 + 0.35 * fract(aSeed * 5.3) : 0.75);
      }`,
    fragmentShader: `
      uniform float uFade; uniform sampler2D uAtlas;
      varying vec3 vColor; varying float vAlpha, vLight, vSeed, vKind, vBlur, vCell, vRot, vSquash;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r = length(c);
        vec3 col; float a;
        if (vKind < 1.5) {
          vec2 q = gl_PointCoord - 0.5;
          q.y /= vSquash;
          float cs = cos(vRot), sn = sin(vRot);
          q = mat2(cs, -sn, sn, cs) * q + 0.5;
          if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;
          vec2 uv = (vec2(mod(vCell, 4.0), floor(vCell / 4.0 + 0.01)) + q * 0.98 + 0.01) / 4.0;
          vec4 t = texture2D(uAtlas, uv, vBlur * 3.0);
          a = t.a;
          if (vKind < 0.5) {
            vec3 petals = vColor * (0.22 + 0.95 * t.r);
            vec3 heart = mix(vec3(0.95, 0.72, 0.22), vec3(0.42, 0.26, 0.1), step(0.65, fract(vSeed * 13.0))) * (0.3 + 0.9 * t.r);
            col = mix(petals, heart, t.g);
          } else {
            col = vColor * (0.16 + 0.62 * t.r);
          }
        } else {
          a = exp(-r * r * 5.0);
          col = vColor * 1.4;
        }
        a *= vAlpha * uFade * (1.0 - vBlur * 0.35);
        if (a < 0.3 - vBlur * 0.16) discard;
        vec3 warm = vec3(1.0, 0.82, 0.6);
        vec3 lit = col * vLight * mix(vec3(0.85, 0.95, 1.0), warm, clamp(vLight - 0.9, 0.0, 1.0));
        gl_FragColor = vec4(lit, a);
      }`
  });
  scene.add(new THREE.Points(geo, mat));

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.5 : 0.6, 0.5, 0.78);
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
  let visible = true, running = false, last = performance.now(), t0 = last, travel = 0, speed = 0.6, disperse = 0;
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
    const cruise = 0.6 * (1 - disperse * 0.92);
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
    camera.rotation.x = -0.32 + mouse.ty * 0.03;
    camera.position.y = 1.5 + Math.sin(t * 0.35) * 0.05;
    composer.render();
    requestAnimationFrame(frame);
  }

  opening.classList.add("ready");
  const img = mark && mark.querySelector("img[data-night]");
  if (img) img.src = img.getAttribute("data-night");
  loop();
}
