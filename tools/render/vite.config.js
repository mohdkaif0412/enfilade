import path from "node:path";
import { defineConfig } from "vite";
const root = import.meta.dirname;
export default defineConfig({
  root,
  publicDir: path.resolve(root, "../../public"),
  resolve: { dedupe: ["three"], alias: { "@src": path.resolve(root, "../../src") } },
  optimizeDeps: { include: ["three", "three-gpu-pathtracer", "three/examples/jsm/postprocessing/Pass.js", "three/examples/jsm/loaders/GLTFLoader.js", "three/examples/jsm/libs/meshopt_decoder.module.js", "three/examples/jsm/geometries/RoundedBoxGeometry.js", "three/examples/jsm/utils/BufferGeometryUtils.js"] },
  server: { fs: { allow: [path.resolve(root, "../..")] } },
});
