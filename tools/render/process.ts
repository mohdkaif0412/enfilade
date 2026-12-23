import * as THREE from "three";
import { block, cushion, merge, type V3 } from "@src/three/geometry";
import { ROOM } from "@src/three/frame";
import type { Stage } from "./kit";

/** The hero room as a cutaway model, once for each step of the process on the home page. */
export const STEPS = ["visit", "layout", "materials", "build", "handover"] as const;
const H = 2.62; // walls are cut below ceiling height so you can look in
const view = { from: [8.6, 7.7, 10.4] as V3, to: [-0.12, 0.72, -0.1] as V3, fov: 23.4, w: 1500, h: 1060 };

export const process = {
  exposure: 0.98, fill: 0.62,
  views: Object.fromEntries(STEPS.map((s) => [s, view])) as Record<string, typeof view>,
  async build(s: Stage, name: string) {
    const step = STEPS.indexOf(name as (typeof STEPS)[number]);
    const { m } = s, { w, d, arch, niche, window: win } = ROOM, T = 0.24;
    const card = new THREE.MeshPhysicalMaterial({ color: "#f4f1e8", roughness: 0.95 });
    const real = step >= 2, built = step >= 3, home = step >= 4;
    const wall = built ? m.lime : m.concrete;
    s.wall(w + T * 2, H, wall, [0, 0, -d / 2], 0, [
      { x: arch.x, y: 0, w: arch.w, h: arch.spring + arch.w / 2, arch: true },
      { x: niche.x, y: niche.y, w: niche.w, h: niche.spring + niche.w / 2, arch: true },
    ], T);
    s.put(block(niche.w + 0.1, 0.8, 0.05, 0.002), wall, [niche.x, niche.y + 0.33, -d / 2 - 0.19]);
    s.wall(d, H, wall, [-w / 2, 0, 0], Math.PI / 2, [{ x: 0.25, y: win.y0, w: win.z1 - win.z0, h: win.y1 - win.y0 - 0.25 }], T);
    s.shell(new THREE.BoxGeometry(w + T * 2, 0.22, d + T), m.slab, m.slab, [0, -0.111, -T / 2]);
    // the cut face, filled the way an architect draws a section
    const cut = new THREE.MeshPhysicalMaterial({ color: "#2c3a33", roughness: 0.9 });
    s.put(new THREE.BoxGeometry(w + T * 2, 0.012, T), cut, [0, H + 0.006, -d / 2 - T / 2]);
    s.put(new THREE.BoxGeometry(T, 0.012, d), cut, [-w / 2 - T / 2, H + 0.006, 0]);

    if (built) {
      const floor = m.teak.clone(); floor.color.set("#86705f");
      s.boards(w, d, floor);
      s.window([-w / 2 - 0.12, win.y0, -0.25], Math.PI / 2, win.z1 - win.z0, win.y1 - win.y0 - 0.25, m.teak, 2, 0.7);
    }
    if (step >= 1) {
      const y = built ? 0.016 : 0;
      const wood = real ? m.teak : card, cloth = real ? m.linen : card;
      s.rug([-0.5, y, -0.02], 0.02, real ? undefined : card);
      s.sofa([-0.98, y, -1.42], 0, wood, cloth, home ? [m.rust, m.ochre, m.kotaCloth] : []);
      s.coffee([-0.62, y + 0.012, -0.12], 0, wood);
      if (real) s.chair([1.25, y, 0.25], -0.92, m.teak);
      else { const cane = m.cane; m.cane = card as typeof cane; (card as THREE.Material).side = THREE.DoubleSide; s.chair([1.25, y, 0.25], -0.92, card); m.cane = cane; }
    }
    if (home) {
      s.standLamp([-2.3, 0.016, -1.62], 5);
      s.books([-0.36, 0.383, -0.09], 0.35, [m.kotaCloth, m.paper]);
      s.bowl([-0.86, 0.383, -0.15], 0.11, m.brass);
      await s.model("brass_vase_03", [niche.x, niche.y + 0.002, -d / 2 - 0.09], 0.3);
      await s.model("potted_plant_02", [2.28, 0.016, -1.55], 1.0, 0.6);
      await s.model("potted_plant_01", [-2.2, 0.016, 1.45], 1.35, 2.1);
      s.put(merge([block(0.5, 0.66, 0.025, 0.004)]), m.teak, [-1.35, 1.72, -d / 2 + 0.016]);
      s.put(merge([block(0.44, 0.6, 0.01, 0.002)]), m.paper, [-1.35, 1.72, -d / 2 + 0.03]);
      s.put(cushion(0.24, 0.24, 0.012, 0.005, 0.002, 1), m.rust, [-1.35, 1.78, -d / 2 + 0.036]);
      s.put(merge([block(0.62, 0.42, 0.025, 0.004)]), m.teak, [-0.62, 1.84, -d / 2 + 0.016]);
      s.put(merge([block(0.56, 0.36, 0.01, 0.002)]), m.kotaCloth, [-0.62, 1.84, -d / 2 + 0.03]);
    }
    s.sun([-4.2, 8, 4.6], home ? 6.2 : 6.6, home ? "#ffe2ba" : "#fff2de");
  },
};
