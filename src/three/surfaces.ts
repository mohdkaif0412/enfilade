import * as THREE from "three";
import type { Tex } from "./assets";
import { UV_SPAN as U, baked, type BakedMaterial, type BakedOptions, type Rig } from "./baked";

/** Colours the living room can change live here, next to every other finish. */
export const SOFA = "#e6dcc8";

/** Turns the exported material names into finished surfaces. */
export function surfaces(tex: Tex, rig: Rig, room?: 0 | 1 | 2) {
  const made = new Map<string, BakedMaterial>(), base = { probes: tex.probes, wear: tex.wear_c, room };
  const glow = { uOn: { value: room === undefined ? 0 : 1 }, uGlow: { value: new THREE.Color("#ff9a4a").multiplyScalar(1.5) } };
  const lamps = { shade: glow.uOn, bulb: { value: glow.uOn.value }, enamel: { value: glow.uOn.value } };
  const layers = (n: string): BakedOptions["light"] => (room === undefined ? { a: tex[`${n}_day`], b: tex[`${n}_eve`] } : { a: tex[`room_${"abc"[room]}`] });
  const here = { ...layers("living"), ...(room === undefined && { bare: tex.living_bare }) }, rug = room === undefined ? layers("rug") : here;
  const metre = (k: number) => ({ repeat: U * k, ownLight: true });
  const recipe = (name: string, mesh: string): Omit<BakedOptions, "probes" | "wear"> => {
    const light = mesh.startsWith("rug") && room === undefined ? rug : here, leafy = mesh.startsWith("plant");
    switch (name) {
      case "wall": return { kind: "wall", light: { ...layers("walls"), bare: tex.walls_bare }, normal: tex.plaster_n, map2: tex.concrete_c, normal2: tex.concrete_n };
      case "floor": return { kind: "slab", light: { ...layers("floor"), bare: tex.floor_bare }, map: tex.slab_c, normal2: tex.concrete_n };
      case "wall_a": return { kind: "wall", light, normal: tex.plaster_n, color: "#5f7365", rough: 0.82 };
      case "wall_b": return { kind: "wall", light, normal: tex.plaster_n, color: "#d09a80", rough: 0.84, dado: true };
      case "wall_c": return { kind: "wall", light, normal: tex.plaster_n, color: "#587099", rough: 0.82 };
      case "ceiling": case "reveal": return { kind: "wall", light, normal: tex.plaster_n, color: "#ebe3d2", rough: 0.88 };
      case "floor_a": return { kind: "tile", light, map: tex.terrazzo_c, repeat: 1 / 1.3, rough: 0.26 };
      case "floor_b": return { kind: "tile", light, map: tex.terracotta_c, normal: tex.terracotta_n, repeat: 1 / 2.4, rough: 0.58 };
      case "floor_c": return { kind: "tile", light, map: tex.oak_c, rough: 0.42 };
      case "teak": return { light, map: tex.teak_c, normal: tex.teak_n, ...metre(1.1), color: "#c9b096", rough: 0.5, bump: 0.5, wood: true };
      case "oak": return { light, map: tex.oak_c, normal: tex.teak_n, ...metre(0.95), color: "#fff1dc", rough: 0.52, bump: 0.35, wood: true };
      case "sofa": return { light, map: tex.linen_c, normal: tex.linen_n, ...metre(2.4), color: SOFA, rough: 0.92, bump: 0.75, sheen: 0.5 };
      case "cloth": return { light, map: tex.linen_c, normal: tex.linen_n, ...metre(2.6), tinted: true, color: "#ffffff", rough: 0.92, bump: 0.75, sheen: 0.55 };
      case "linen_sheer": return { kind: "sheer", light, map: tex.linen_c, normal: tex.linen_n, ...metre(2.4), color: "#f3ecdd", rough: 0.95, bump: 0.5 };
      case "cane": return { light, map: tex.cane_c, normal: tex.cane_n, repeat: 0.5, ownLight: true, rough: 0.55, bump: 0.9, cutout: true };
      case "rug": return { kind: "rug", light, map: tex.rug_c, normal: tex.rug_n, ownLight: true, rough: 0.97, bump: 1.1, sheen: 0.25 };
      case "art": return { light, map: tex.art_c, ownLight: true, rough: 0.85 };
      case "cabinet": return { light, map: tex.cabinet_c, ownLight: true, color: "#fff4e6", rough: 0.5 };
      case "brass": return { light, color: "#c9964a", metal: 1, rough: 0.34 };
      case "solid": return { light, tinted: true, solid: true, vertexLight: leafy };
      case "leaf_a": return { kind: "leaf", map: tex.leaf_a_c, vertexLight: true, color: "#e6f0d8", rough: 0.5 };
      case "leaf_b": return { kind: "leaf", map: tex.leaf_b_c, vertexLight: true, color: "#e2efd8", rough: 0.45 };
      case "leaf_c": return { kind: "leaf", map: tex.leaf_c_c, vertexLight: true, color: "#e2efd8", rough: 0.42 };
      case "pot_b": return { map: tex.pot_b_c, vertexLight: true, rough: 0.85 };
      case "shade": return { kind: "shade", light, color: "#efe3c9", rough: 0.95, uniforms: glow };
      case "bulb": return { kind: "glow", light, color: "#fff4df", rough: 0.3, uniforms: { uOn: lamps.bulb, uGlow: { value: new THREE.Color("#ffd9a0").multiplyScalar(6) } } };
      case "enamel": return { kind: "glow", light, color: "#fff1dc", rough: 0.5, uniforms: { uOn: lamps.enamel, uGlow: { value: new THREE.Color("#ffb062").multiplyScalar(0.9) } } };
      default: return { light, tinted: true, solid: true };
    }
  };
  /** Dresses every mesh under a node. */
  const dress = (o: THREE.Object3D, mesh: string) => o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const name = (m.material as THREE.Material).name, key = `${name}${mesh.startsWith("rug") ? ":rug" : ""}${mesh.startsWith("plant") ? ":plant" : ""}`;
    if (!made.has(key)) { const x = baked(rig, { ...base, arrives: room === undefined && !/^(wall|floor)$/.test(name), ...recipe(name, mesh) }); x.name = name; made.set(key, x); }
    m.material = made.get(key)!;
    // the rug's fringe has to roll up with it
    m.frustumCulled = !mesh.startsWith("rug");
  });
  return { dress, made, lamps };
}
