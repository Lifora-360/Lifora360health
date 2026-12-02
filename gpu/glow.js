// vgpu (WebGPU) cursor glow. Not loaded by the site yet: a starting point for GPU effects.
import { clock, effect, frameLoop, init, surface } from "vgpu";
import glowShader from "./shaders/glow.wgsl";

export async function startGlow(canvas) {
  if (!("gpu" in navigator)) return null; // WebGPU missing: the three.js valley keeps working on its own
  const gpu = await init();
  const target = surface(gpu, canvas, { dpr: [1, 2] });
  const mouse = [0.5, 0.5];
  const glow = effect(gpu, glowShader, { set: { params: { time: 0, aspect: 1, mouse, strength: 0 } } });
  const fit = () => glow.set({ params: { aspect: target.size[0] / Math.max(1, target.size[1]) } });
  target.onResize(fit); fit();
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    glow.set({ params: { mouse: [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height], strength: 0.9 } });
  });
  const time = clock(gpu);
  frameLoop(gpu, (frame) => { glow.set({ params: { time: time.time } }); frame.pass(target, glow); });
  return gpu;
}
