// Compresses the packed rooms for the site: node encode.mjs <pack dir> <texture sources> <drawn textures> <models dir> <public/room>
// TOKTX points at KTX-Software's toktx. SKIP_TEXTURES=1 leaves the surface textures as they are.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const run = promisify(execFile), [pack, tex, made, models, out] = process.argv.slice(2).map((p) => path.resolve(p));
const sharp = createRequire(import.meta.url)("sharp"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "room-"));
for (const d of ["", "/lite"]) fs.mkdirSync(out + d, { recursive: true });
const full = (f) => path.join(out, f), lite = (f) => path.join(out, "lite", f);

// light: three independent layers per picture, so colour must not be subsampled
const LIGHT = { walls_day: 0.75, walls_eve: 0.75, walls_bare: 0.75, floor_day: 1, floor_eve: 0.66, floor_bare: 1, living_day: 1, living_bare: 0.5, living_eve: 1, rug_day: 1, rug_eve: 1, room_a: 1, room_b: 1, room_c: 1, probes: 1 };
const light = Object.entries(LIGHT).flatMap(([n, k]) => [[full, 1], [lite, n === "probes" ? 1 : 0.5]].map(async ([to, s]) => {
  const im = sharp(path.join(pack, n + ".png")), { width } = await im.metadata();
  await im.resize({ width: Math.round(width * k * s), kernel: "cubic" }).avif({ quality: s === 1 ? 84 : 78, chromaSubsampling: "4:4:4", effort: 5 }).toFile(to(n + ".avif"));
}));

// [name, source, colour?, full size, small size, quality, recipe]
const T = (n) => path.join(tex, n + ".jpg"), M = (n) => path.join(made, n + ".png"), P = (m, f) => path.join(models, m, "textures", f);
/** Keeps a texture's grain but moves its average to white, so any colour can be laid over it. */
const neutral = async (src, size, keep) => {
  const { data, info } = await sharp(src).resize(size, size).greyscale().raw().toBuffer({ resolveWithObject: true });
  const low = await sharp(data, { raw: info }).blur(size / 12).raw().toBuffer();
  return sharp(Buffer.from(data.map((v, i) => Math.max(0, Math.min(255, 200 * (1 + (v / low[i] - 1) * keep))))), { raw: info });
};
const alphaIn = async (rgb, a, size) => sharp(await sharp(rgb).resize(size, size).removeAlpha().raw().toBuffer(), { raw: { width: size, height: size, channels: 3 } }).joinChannel(await sharp(a).resize(size, size).greyscale().raw().toBuffer(), { raw: { width: size, height: size, channels: 1 } });
const list = (m) => fs.readdirSync(path.join(models, m, "textures")), find = (m, re) => P(m, list(m).find((f) => re.test(f)));
const TEX = [
  ["teak_c", T("teak_veneer_diff"), 1, 1024, 512, 120], ["teak_n", T("teak_veneer_nor"), 0, 512, 256, 150], ["oak_c", () => sharp(T("oak_veneer_01_diff")).rotate(90) /* grain along U, like the teak */, 1, 1024, 512, 120],
  ["plaster_n", T("clay_plaster_nor"), 0, 1024, 512, 70], ["linen_c", (s) => neutral(T("rough_linen_diff"), s, 1.1), 1, 512, 512, 120], ["linen_n", T("rough_linen_nor"), 0, 512, 512, 150],
  ["concrete_c", (s) => neutral(T("concrete_wall_008_diff"), s, 1), 1, 1024, 512, 120], ["concrete_n", T("concrete_wall_008_nor"), 0, 512, 256, 120], ["slab_c", (s) => neutral(T("concrete_floor_02_diff"), s, 1), 1, 1024, 512, 90],
  ["cane_c", M("cane_c"), 1, 256, 256, 180], ["cane_n", M("cane_n"), 0, 256, 256, 180], ["rug_c", M("rug_c"), 1, [1536, 960], [1024, 640], 110], ["rug_n", M("rug_n"), 0, 256, 128, 150], ["art_c", M("art_c"), 1, [1024, 512], [512, 256], 120], ["wear_c", M("wear_c"), 0, 512, 256, 100],
  ["terrazzo_c", "public/textures/terrazzo_diff.webp", 1, 1024, 512, 90], ["terracotta_c", "public/textures/terracotta_diff.webp", 1, 1024, 512, 120], ["terracotta_n", "public/textures/terracotta_nor.webp", 0, 512, 256, 150], ["kota_c", "public/textures/kota_diff.webp", 1, 1024, 512, 140], ["kota_n", "public/textures/kota_nor.webp", 0, 512, 256, 150],
  ["leaf_a_c", (s) => leaf("pachira_aquatica_01", /leaves_diff/, /leaves_alpha/, s), 1, 512, 256, 130], ["leaf_b_c", (s) => leaf("potted_plant_02", /leaves_diff/, /leaves_alpha/, s), 1, 512, 512, 130], ["leaf_c_c", (s) => leaf("calathea_orbifolia_01", /diff/, /alpha/, s), 1, 512, 256, 130],
  ["pot_b_c", () => sharp(find("potted_plant_02", /pot_diff/)), 1, 512, 256, 110], ["cabinet_c", () => sharp(find("modern_wooden_cabinet", /diff/)), 1, 512, 256, 110],
];
async function leaf(m, d, a, s) { const al = list(m).some((f) => a.test(f)); return al ? alphaIn(find(m, d), find(m, a), s) : sharp(find(m, d)); }
async function ktx([name, src, colour, big, small, q]) {
  for (const [to, size, qq] of [[full, big, q], [lite, small, Math.round(q * 0.8)]]) {
    const [w, h] = Array.isArray(size) ? size : [size, size], f = path.join(tmp, `${name}-${w}.png`), im = typeof src === "function" ? await src(w) : sharp(src);
    // GLB texture coordinates start at the top; repeating pictures do not mind either way
    await im.resize(w, h, { fit: "fill" }).png().toFile(f);
    await run(process.env.TOKTX, ["--t2", "--encode", "etc1s", "--clevel", "3", "--qlevel", String(qq), "--genmipmap", "--assign_oetf", colour ? "srgb" : "linear", ...(name.endsWith("_n") ? ["--normal_mode"] : []), to(name + ".ktx2"), f]);
  }
}
const queue = [...TEX], worker = async () => { for (let t; (t = queue.shift()); ) await ktx(t); };

import { NodeIO } from "@gltf-transform/core";
import { weld, simplifyPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
/** Drops what a material never reads and stores the rest in as few bits as it needs. The shader undoes the UV scale (UV_SPAN). */
const UV_SPAN = 16, OWN_UV = new Set(["art", "rug", "cane", "leaf_a", "leaf_b", "leaf_c", "pot_b", "cabinet"]), NO_UV = /^(wall|floor|ceiling|reveal|solid|brass|bulb|enamel|shade)/;
async function slim(from, to) {
  const io = new NodeIO(), doc = await io.read(from);
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const m = p.getMaterial().getName(), drop = (k) => p.getAttribute(k) && p.setAttribute(k, null);
    if (m !== "cloth" && m !== "solid") drop("_TINT");
    if (NO_UV.test(m)) { const lm = p.getAttribute("TEXCOORD_1"); p.setAttribute("TEXCOORD_1", null); p.setAttribute("TEXCOORD_0", lm); }
    else if (!OWN_UV.has(m)) { const a = p.getAttribute("TEXCOORD_0").clone(), v = a.getArray(); a.setArray(new Int16Array(v.map((x) => Math.round((x / UV_SPAN) * 32767)))).setNormalized(true); p.setAttribute("TEXCOORD_0", a); }
    for (const k of ["_TINT", "_LA", "_LB"]) { const a = p.getAttribute(k)?.clone(); if (a) p.setAttribute(k, a.setArray(new Uint8Array(a.getArray().map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)))).setNormalized(true)); }
  }
  await doc.transform(weld()); await io.write(to, doc);
}
/** Frames, arches and walls have few triangles and long straight edges: thinning them bends the edge and slides the light along it. */
const KEEP = /^(wall|reveal|ceiling|floor|teak|oak|rug)/;
async function lighten(from, to) {
  await MeshoptSimplifier.ready; const io = new NodeIO(), doc = await io.read(from);
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) if (!KEEP.test(p.getMaterial().getName())) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.0012 });
  await io.write(to, doc);
}
const cli = path.resolve("node_modules/@gltf-transform/cli/bin/cli.js");
const glb = ["living", "rooms"].map(async (n) => {
  const a = path.join(tmp, n + "-1.glb"), b = path.join(tmp, n + "-2.glb");
  await slim(path.join(pack, n + ".glb"), a);
  await run("node", [cli, "meshopt", a, b, "--level", "high", "--quantize-position", "14", "--quantize-normal", "8", "--quantize-texcoord", "12", "--quantize-generic", "8"]);
  fs.copyFileSync(b, full(n + ".glb"));
  // phones get about half the triangles
  const c = path.join(tmp, n + "-3.glb"), d = path.join(tmp, n + "-4.glb");
  await lighten(a, c);
  await run("node", [cli, "meshopt", c, d, "--level", "high", "--quantize-position", "13", "--quantize-normal", "8", "--quantize-texcoord", "12", "--quantize-generic", "8"]);
  fs.copyFileSync(d, lite(n + ".glb"));
});
fs.copyFileSync(path.join(pack, "light.json"), "src/three/light.json");
await Promise.all([...light, ...glb, ...(process.env.SKIP_TEXTURES ? [] : [worker(), worker(), worker()])]);
fs.rmSync(tmp, { recursive: true });
