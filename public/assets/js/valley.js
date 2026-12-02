/* Lifora opening: a night valley of glowing flowers that blooms as you fly through it,
   parts around the cursor, and turns to dawn as you scroll. Original work, built on three.js. */
import * as THREE from "./vendor/three.module.min.js";
import { EffectComposer } from "./vendor/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/postprocessing/OutputPass.js";
import { ShaderPass } from "./vendor/postprocessing/ShaderPass.js";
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
  camera.position.set(0, 2.6, 0);
  camera.rotation.order = "YXZ";

  /* ---------- the field: clumps of real-looking blooms on a dark carpet of leaves ---------- */
  const DEPTH = 72, WIDTH = 17;
  const nFlowers = small ? 17000 : 36000, nLeaves = small ? 48000 : 110000, nDust = small ? 160 : 320;
  const N = nFlowers + nLeaves + nDust;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), seed = new Float32Array(N), kind = new Float32Array(N), cellA = new Float32Array(N);
  let s0 = 7; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  // saturated garden colours
  const C = { violet: [0.56, 0.36, 0.98], yellow: [1.0, 0.8, 0.14], orange: [1.0, 0.44, 0.12], coral: [1.0, 0.52, 0.42], pink: [1.0, 0.42, 0.62], magenta: [0.9, 0.22, 0.55], white: [1.0, 0.9, 0.82] };
  // drifts: neighbouring bushes share a mix, like a planted border
  const drifts = [[C.violet, C.yellow], [C.orange, C.coral], [C.pink, C.violet, C.white], [C.yellow, C.orange], [C.magenta, C.pink], [C.violet, C.white], [C.orange, C.yellow, C.pink]];
  const greens = [[0.1, 0.2, 0.09], [0.15, 0.28, 0.12], [0.07, 0.15, 0.07], [0.2, 0.32, 0.13], [0.12, 0.24, 0.15]];
  const flowerCells = [0, 1, 2, 3, 4, 3, 4, 5, 6, 7, 8, 10, 11, 0, 1];
  const leafCells = [12, 13, 15, 12, 13, 15, 14];
  // bushes: soft mounds either side of a winding dark path
  const bushes = [];
  for (let b = 0; b < 620; b++) {
    let x = (rnd() * 2 - 1) * WIDTH;
    const gap = small ? 0.5 : 1.1; if (Math.abs(x) < gap) x += Math.sign(x || 1) * (gap + rnd() * 0.6);
    const z = rnd() * DEPTH, r = 0.8 + rnd() * 1.2, h = 0.3 + rnd() * 0.6 * r;
    const drift = drifts[(((Math.sin(x * 0.19 + z * 0.11) + Math.sin(z * 0.23 - x * 0.07)) * 1.75 + 3.5) | 0) % drifts.length];
    bushes.push({ x, z, r, h, drift, bloom: rnd() < 0.82 });
  }
  const onBush = (bu, frac, out) => {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * frac;
    out[0] = bu.x + Math.cos(a) * d * bu.r; out[2] = (((bu.z + Math.sin(a) * d * bu.r) % DEPTH) + DEPTH) % DEPTH;
    out[1] = bu.h * Math.sqrt(Math.max(0, 1 - d * d)) + (rnd() - 0.5) * 0.08;
  };
  const tmp = [0, 0, 0];
  let i = 0;
  const flowering = bushes.filter((b) => b.bloom);
  while (i < nFlowers) {
    const bu = flowering[(rnd() * flowering.length) | 0], count = 10 + ((rnd() * 40) | 0);
    const cl = flowerCells[(rnd() * flowerCells.length) | 0];
    for (let j = 0; j < count && i < nFlowers; j++, i++) {
      onBush(bu, 0.92, tmp); pos.set(tmp, i * 3); pos[i * 3 + 1] += 0.04;
      const fam = bu.drift[(rnd() * bu.drift.length) | 0], v = 0.85 + rnd() * 0.25;
      col[i * 3] = Math.min(1, fam[0] * v); col[i * 3 + 1] = Math.min(1, fam[1] * v); col[i * 3 + 2] = Math.min(1, fam[2] * v);
      size[i] = (0.085 + rnd() * 0.065) * (cl === 7 || cl === 8 ? 1.4 : 1); seed[i] = rnd(); kind[i] = 0; cellA[i] = cl;
    }
  }
  for (; i < nFlowers + nLeaves; i++) {
    if (rnd() < 0.97) onBush(bushes[(rnd() * bushes.length) | 0], 1.05, tmp);
    else { tmp[0] = (rnd() * 2 - 1) * WIDTH; tmp[1] = rnd() * 0.06; tmp[2] = rnd() * DEPTH; }
    pos.set(tmp, i * 3);
    const g = greens[(rnd() * greens.length) | 0], lift = 0.75 + tmp[1] * 0.5;
    col[i * 3] = g[0] * lift; col[i * 3 + 1] = g[1] * lift; col[i * 3 + 2] = g[2] * lift;
    size[i] = 0.15 + rnd() * 0.15; seed[i] = rnd(); kind[i] = 1; cellA[i] = leafCells[(rnd() * leafCells.length) | 0];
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
        if (aKind < 1.5) y += position.y;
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
        float blur = clamp(smoothstep(3.0, 1.0, dist) + edge * 0.3 + smoothstep(25.0, 50.0, dist) * 0.3, 0.0, 1.0);
        float px = aSize * grow * uPixel / dist * (1.0 + blur * 0.25) * (aKind < 0.5 ? 1.0 + k * 0.7 : 1.0);
        if (aKind > 1.5) px = max(px, 1.5);
        gl_PointSize = clamp(px, 0.0, 90.0);
        float fog = exp(-dist * 0.055);
        vAlpha = smoothstep(0.5, 2.0, dist) * (aKind > 1.5 ? 0.7 : 1.0) * (1.0 - uDisperse * 0.3);
        vLight = (0.42 + 0.45 * fog) * (1.0 - edge * 0.35) + k * (aKind < 0.5 ? 1.5 : 0.55) + spill * (aKind < 0.5 ? 0.5 : 0.25) + uDisperse * 0.5 * aSeed;
        vLight *= fog * 0.85 + 0.15 + k;
        vBlur = blur; vColor = aColor; vSeed = aSeed; vKind = aKind; vCell = aCell;
        // tulips and grass stand upright; open blooms face the sky, so we see them foreshortened
        bool upright = abs(aCell - 9.0) < 0.5 || abs(aCell - 14.0) < 0.5;
        vRot = upright ? (fract(aSeed * 3.1) - 0.5) * 0.4 : aSeed * TAU * 3.0;
        vSquash = upright ? 1.0 : (aKind < 0.5 ? 0.62 + 0.3 * fract(aSeed * 5.3) : 0.8);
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
            vec3 petals = vColor * (0.3 + 1.1 * t.r);
            vec3 heart = mix(vec3(0.95, 0.72, 0.22), vec3(0.42, 0.26, 0.1), step(0.65, fract(vSeed * 13.0))) * (0.3 + 0.9 * t.r);
            col = mix(petals, heart, t.g);
          } else {
            col = vColor * (0.18 + 0.8 * t.r);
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
  // lens: a sharp band through the middle, soft bokeh below and above, like a tilt-shift macro shot
  const lens = new ShaderPass({
    defines: { TAPS: small ? 24 : 44 },
    uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uMax: { value: 16 }, uFocus: { value: 0.5 }, uAspect: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uMax, uFocus, uAspect; varying vec2 vUv;
      float coc(vec2 uv) {
        float dy = uv.y - uFocus;
        float below = smoothstep(0.1, 0.5, -dy), above = smoothstep(0.16, 0.55, dy) * 0.75;
        float side = smoothstep(0.42, 0.85, abs(uv.x - 0.5) * 2.0 * min(uAspect, 1.6) / 1.6) * 0.55;
        return clamp(below + above + side, 0.0, 1.0);
      }
      void main() {
        float c = coc(vUv) * uMax;
        vec4 base = texture2D(tDiffuse, vUv);
        if (c < 0.6) { gl_FragColor = base; return; }
        vec3 acc = vec3(0.0); float w = 0.0;
        float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i), r = sqrt((fi + 0.5) / float(TAPS)), a = fi * 2.39996 + jit;
          vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * c / uRes).rgb;
          float ww = 1.0 + 3.0 * smoothstep(0.25, 0.9, max(s.r, max(s.g, s.b)));
          acc += s * ww; w += ww;
        }
        gl_FragColor = vec4(acc / w, base.a);
      }`
  });
  composer.addPass(lens);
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
    const cpr = small ? 1 : Math.min(dpr, 1.25);
    lens.uniforms.uRes.value.set(w * cpr, h * cpr); lens.uniforms.uMax.value = Math.min(w, h) * cpr * (small ? 0.034 : 0.022); lens.uniforms.uAspect.value = w / h;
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
    camera.rotation.x = -0.62 + mouse.ty * 0.03;
    camera.position.y = 2.6 + Math.sin(t * 0.35) * 0.05;
    composer.render();
    requestAnimationFrame(frame);
  }

  opening.classList.add("ready");
  const img = mark && mark.querySelector("img[data-night]");
  if (img) img.src = img.getAttribute("data-night");
  loop();
}
