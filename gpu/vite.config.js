// Builds the WebGPU (vgpu) pieces into public/assets/js/gpu/ so the static site can load them.
import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite";
import { fileURLToPath } from "node:url";

export default {
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [wgslVitePlugin()],
  build: {
    outDir: fileURLToPath(new URL("../public/assets/js/gpu", import.meta.url)),
    emptyOutDir: true,
    lib: { entry: fileURLToPath(new URL("./glow.js", import.meta.url)), formats: ["es"], fileName: "glow" }
  }
};
