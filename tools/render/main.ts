import * as THREE from "three";
import { DenoiseMaterial, WebGLPathTracer } from "three-gpu-pathtracer";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { materials, Stage } from "./kit";
import { process } from "./process";
import { scenes } from "./scenes";

declare global { interface Window { __mask?: string; __finish?: () => Promise<void>; __samples: number; __error?: string } }
window.__samples = 0;
const q = new URLSearchParams(location.search);
/** Sends the raw light, surface colours and normals to Open Image Denoise, then tone maps the result. */
async function clean(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget, url: string) {
  const { width: w, height: h } = target, n = w * h;
  const light = new Float32Array(n * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, light);
  const guide = (paint: (m: THREE.MeshPhysicalMaterial) => THREE.Material, clear: string) => {
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), px = new Uint8Array(n * 4), kept = new Map<THREE.Mesh, THREE.Material>();
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { kept.set(m, m.material as THREE.Material); m.material = paint(m.material as THREE.MeshPhysicalMaterial); } });
    const bg = scene.background;
    scene.background = new THREE.Color(clear);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    renderer.setRenderTarget(null);
    scene.background = bg;
    kept.forEach((mat, m) => { m.material = mat; });
    return px;
  };
  const tone = renderer.toneMapping;
  const albedo = guide((m) => new THREE.MeshBasicMaterial({ map: m.map, color: m.color, side: m.side, alphaTest: m.alphaTest, toneMapped: false }), "#ffffff");
  const normal = guide((m) => new THREE.MeshNormalMaterial({ side: m.side, normalMap: m.normalMap ?? null, normalScale: m.normalScale }), "#000000");
  if (q.get("scene") === "process") {
    // coverage of the model, so the picture can sit directly on the page colour
    const px = guide(() => new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, toneMapped: false }), "#000000");
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d")!, img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, v = px[i]; img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0);
    window.__mask = c.toDataURL("image/png");
  }
  const body = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) {
    body[i * 3 + c] = light[i * 4 + c];
    body[n * 3 + i * 3 + c] = albedo[i * 4 + c] / 255;
    body[n * 6 + i * 3 + c] = (normal[i * 4 + c] / 255) * 2 - 1;
  }
  const step = 8 << 20; // in parts: the browser driver cannot log one huge request
  for (let at = 0; at < body.byteLength; at += step) await fetch(`${url}?at=${at}`, { method: "POST", body: new Uint8Array(body.buffer, at, Math.min(step, body.byteLength - at)) });
  const res = await fetch(`${url}?w=${w}&h=${h}`);
  if (!res.ok) throw new Error("denoiser failed: " + (await res.text()));
  const rgb = new Float32Array(await res.arrayBuffer()), rgba = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = 1; }
  const map = new THREE.DataTexture(rgba, w, h, THREE.RGBAFormat, THREE.FloatType);
  map.needsUpdate = true;
  renderer.toneMapping = tone;
  new FullScreenQuad(new THREE.MeshBasicMaterial({ map })).render(renderer);
}

async function go() {
  const name = q.get("view") ?? "main", def = q.get("scene") === "process" ? process : scenes[q.get("scene")!], view = (def.views as typeof process.views)[name], raw = q.has("raw"), k = Number(q.get("scale") ?? 1);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(view.w * k, view.h * k);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = def.exposure * 1.5;
  document.body.append(renderer.domElement);
  const scene = new THREE.Scene();
  const stage = new Stage(await materials(), raw);
  await def.build(stage, name);
  scene.add(stage.root);
  const env = new THREE.DataTexture(new Float32Array(Array.from({ length: 8 }, (_, i) => (i < 4 ? [0.66, 0.56, 0.46, 1] : [0.97, 0.98, 1, 1])).flat()), 4, 2, THREE.RGBAFormat, THREE.FloatType);
  env.mapping = THREE.EquirectangularReflectionMapping; env.magFilter = THREE.LinearFilter; env.needsUpdate = true;
  scene.environment = env; scene.background = env; scene.environmentIntensity = def.fill * 1.2; scene.backgroundIntensity = 2.6;
  const cam = new THREE.PerspectiveCamera(view.fov, view.w / view.h, 0.05, 60);
  cam.fov = 2 * Math.atan(Math.tan((view.fov * Math.PI) / 360)) * (180 / Math.PI);
  cam.position.set(...view.from); cam.lookAt(...view.to); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  if (q.has("raster")) { renderer.render(scene, cam); window.__samples = 1e6; return; }
  const pt = new WebGLPathTracer(renderer);
  pt.bounces = 7; pt.filterGlossyFactor = 0.6; pt.tiles.set(2, 2); pt.renderScale = 1; pt.fadeDuration = 0; pt.renderDelay = 0; pt.minSamples = 1; pt.dynamicLowRes = false;
  pt.textureSize.set(1024, 1024);
  // Cap light that arrives after a bounce: rare paths landing beside a lamp otherwise leave bright specks
  const mat = (pt as unknown as { _pathTracer: { material: THREE.ShaderMaterial } })._pathTracer.material;
  const line = "gl_FragColor.rgb += directLightContribution( - ray.direction, surf, state, hitPoint );";
  if (!mat.fragmentShader.includes(line)) throw new Error("path tracer shader changed: firefly cap not applied");
  mat.fragmentShader = mat.fragmentShader.replace(line, "vec3 direct = directLightContribution( - ray.direction, surf, state, hitPoint ); gl_FragColor.rgb += i > 0 ? min( direct, vec3( 1.2 ) ) : direct;");
  mat.needsUpdate = true;
  pt.setScene(scene, cam);
  let stop = false;
  window.__finish = async () => {
    stop = true;
    const oidn = q.get("oidn");
    if (oidn) return clean(renderer, scene, cam, pt.target, oidn);
    const quad = new FullScreenQuad(new DenoiseMaterial({ map: pt.target.texture, sigma: 2.6, kSigma: 1, threshold: Number(q.get("denoise") ?? 0.055) }));
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    quad.render(renderer);
  };
  const loop = () => { if (stop) return; pt.renderSample(); window.__samples = Math.floor(pt.samples); requestAnimationFrame(loop); };
  loop();
}
go().catch((e) => { window.__error = String(e?.stack ?? e); console.error(e); });
