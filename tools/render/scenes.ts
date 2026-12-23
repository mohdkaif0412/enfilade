import * as THREE from "three";
import { archPath, beam, block, cushion, lathe, merge, type V3 } from "@src/three/geometry";
import type { Stage } from "./kit";

type View = { from: V3; to: V3; fov: number; w: number; h: number };
type Scene = { build: (s: Stage) => Promise<void> | void; exposure: number; fill: number; views: Record<"main" | "detail" | "wide", View> };
const P = Math.PI;

export const scenes: Record<string, Scene> = {
  "the-courtyard-flat": {
    exposure: 1.0, fill: 0.5,
    views: {
      main: { from: [0.7, 1.4, 4.1], to: [-0.15, 1.18, -2], fov: 46, w: 1500, h: 1000 },
      detail: { from: [1.7, 1.15, 0.9], to: [-0.5, 0.72, -1.0], fov: 38, w: 960, h: 1200 },
      wide: { from: [-1.9, 1.25, 1.9], to: [1.7, 0.75, -1.7], fov: 44, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 5.6, d = 5, h = 3.1;
      s.room({ w, d, h, wall: m.lime, floor: m.terracotta, backOpen: [{ x: 0.2, y: 0, w: 2.3, h: 2.55, arch: true }], leftOpen: [{ x: 0.2, y: 0.85, w: 1.3, h: 1.45 }] });
      s.window([-w / 2 - 0.14, 0.85, -0.2], P / 2, 1.3, 1.45, m.teak, 1, 0.68);
      // the courtyard
      s.shell(new THREE.BoxGeometry(5, 0.2, 3), m.terracotta, m.slab, [0.2, -0.13, -d / 2 - 1.74]);
      s.wall(5, 2.7, m.lime, [0.2, 0, -d / 2 - 2.9], 0);
      await s.model("potted_plant_01", [0.95, -0.03, -d / 2 - 1.5], 1.95, 0.5);
      await s.model("potted_plant_02", [-0.45, -0.03, -d / 2 - 2.1], 0.95, 1.2);
      // jhoola: teak seat on brass rods
      const g = s.group([-0.5, 0, -0.75], 0.12), sw = 1.55, sd = 0.62, y = 0.44;
      s.into(g, merge([block(sw, 0.05, sd, 0.012, [0, y, 0]), block(sw + 0.02, 0.05, 0.05, 0.01, [0, y + 0.42, -sd / 2 + 0.03]), ...[-0.72, -0.36, 0, 0.36, 0.72].map((x) => beam([x, y, -sd / 2 + 0.03], [x, y + 0.42, -sd / 2 + 0.03], 0.028, 0.028))]), m.teak);
      const rod = (x: number, z: number) => new THREE.CylinderGeometry(0.008, 0.008, h - y, 12).translate(x, (h + y) / 2, z);
      s.into(g, merge([-1, 1].flatMap((a) => [-1, 1].map((b) => rod(a * (sw / 2 - 0.05), b * (sd / 2 - 0.05))))), m.brass);
      s.into(g, merge([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0.62, 1.1, 1.58, 2.06, 2.54].map((q) => new THREE.SphereGeometry(0.019, 16, 12).translate(a * (sw / 2 - 0.05), q, b * (sd / 2 - 0.05)))))), m.brass);
      s.into(g, cushion(sw - 0.12, 0.09, sd - 0.1, 0.035, 0.016, 2), m.linen, [0, y + 0.075, 0.02]);
      s.into(g, cushion(0.42, 0.42, 0.09, 0.04, 0.055, 1), m.rust, [-0.48, y + 0.31, -0.13], [-0.25, 0.2, 0.05]);
      s.into(g, cushion(0.5, 0.3, 0.08, 0.036, 0.05, 4), m.ochre, [0.44, y + 0.26, -0.13], [-0.28, -0.12, 0]);
      s.rug([-0.45, 0.001, -0.35], 0.12);
      s.chair([1.75, 0, -0.35], -0.95, m.teak);
      const t = s.group([0.98, 0, 0.35], 0);
      s.into(t, lathe([[0, 0], [0.17, 0], [0.19, 0.02], [0.14, 0.2], [0.16, 0.36], [0.23, 0.42], [0.23, 0.445], [0, 0.445]], 56), m.clayPot);
      s.bowl([0.98, 0.445, 0.35], 0.12, m.brass);
      await s.model("brass_vase_03", [-2.35, 0, -2.05], 0.62);
      s.sun([-2.3, 7, -4.4], 9);
      s.daylight([0.2, 1.4, -d / 2 - 0.35], P, 2.2, 2.4, 7);
      s.daylight([-w / 2 - 0.3, 1.6, -0.2], -P / 2, 1.2, 1.4, 6);
    },
  },

  "monsoon-kitchen": {
    exposure: 1.05, fill: 0.55,
    views: {
      main: { from: [0.75, 1.5, 3.5], to: [-0.25, 1.12, -2], fov: 48, w: 1500, h: 1000 },
      detail: { from: [0.45, 1.5, 0.15], to: [-1.5, 1.18, -1.0], fov: 40, w: 960, h: 1200 },
      wide: { from: [-0.5, 1.45, 1.6], to: [0.55, 1.0, -2.4], fov: 46, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 3.4, d = 4.9, h = 2.85, bz = -d / 2, lx = -w / 2;
      s.room({ w, d, h, wall: m.white, floor: m.kota, backOpen: [{ x: 0.1, y: 1.08, w: 1.5, h: 1.15 }] });
      s.window([0.1, 1.08, bz - 0.13], 0, 1.5, 1.15, m.teak, 2);
      const front = (fw: number, fh: number) => merge([block(fw - 0.006, fh - 0.006, 0.018, 0.002, [0, 0, 0]), ...[-1, 1].flatMap((a) => [block(0.055, fh - 0.006, 0.012, 0.002, [a * (fw / 2 - 0.031), 0, 0.013]), block(fw - 0.116, 0.055, 0.012, 0.002, [0, a * (fh / 2 - 0.031), 0.013])])]);
      const knob = lathe([[0, 0], [0.006, 0], [0.006, 0.014], [0.015, 0.02], [0.016, 0.028], [0, 0.033]], 24).rotateX(P / 2);
      const run = (at: V3, ry: number, n: number, uw: number, drawers: number[]) => {
        const g = s.group(at, ry), L = n * uw;
        s.into(g, block(L, 0.76, 0.56, 0.002, [0, 0.48, -0.3]), m.green);
        s.into(g, block(L, 0.1, 0.5, 0.002, [0, 0.05, -0.32]), m.dark);
        for (let i = 0; i < n; i++) {
          const x = -L / 2 + (i + 0.5) * uw;
          if (drawers.includes(i)) for (const [y, fh] of [[0.76, 0.2], [0.53, 0.26], [0.25, 0.3]] as const) { s.into(g, front(uw, fh), m.green, [x, y, -0.01]); s.into(g, merge([beam([-0.07, 0, 0.026], [0.07, 0, 0.026], 0.01, 0.01, 0.004), beam([-0.06, 0, 0], [-0.06, 0, 0.026], 0.008, 0.008, 0.003), beam([0.06, 0, 0], [0.06, 0, 0.026], 0.008, 0.008, 0.003)]), m.brass, [x, y + 0.02, 0.006]); }
          else { s.into(g, front(uw, 0.76), m.green, [x, 0.48, -0.01]); s.into(g, knob, m.brass, [x + (i % 2 ? -1 : 1) * (uw / 2 - 0.045), 0.76, 0.006]); }
        }
        s.into(g, block(L + 0.02, 0.035, 0.63, 0.004, [0, 0.88, -0.29]), m.kotaTop);
      };
      run([lx + 0.6, 0, -0.35], P / 2, 6, 0.5, [1, 4]);
      run([0.3, 0, bz + 0.6], 0, 5, 0.56, [0, 4]);
      s.put(block(0.6, 0.9, 0.62, 0.002), m.green, [lx + 0.31, 0.45, bz + 0.31]);
      s.put(block(0.62, 0.035, 0.64, 0.004), m.kotaTop, [lx + 0.31, 0.88, bz + 0.31]);
      // kota upstand and teak shelves
      s.put(block(0.016, 0.5, 4.0, 0.003), m.kotaTop, [lx + 0.008, 1.15, -0.45]);
      for (const y of [1.55, 1.95]) {
        s.put(block(0.25, 0.035, 2.5, 0.006), m.teak, [lx + 0.125, y, -0.45]);
        s.put(merge([-1.05, 0, 1.05].map((z) => beam([0, y - 0.018, z], [0.17, y - 0.018, z], 0.012, 0.012, 0.004))), m.brass, [lx, -0.006, -0.45]);
      }
      await s.model("brass_pot_01", [lx + 0.13, 1.57, -1.35], 0.19);
      await s.model("brass_pot_01", [lx + 0.13, 1.57, -1.05], 0.15);
      s.vase([lx + 0.13, 1.57, -0.7], 0.26, m.ceramic);
      for (let i = 0; i < 4; i++) s.bowl([lx + 0.13, 1.57 + i * 0.022, -0.32], 0.085, m.ceramic, 0.35);
      for (let i = 0; i < 3; i++) s.bowl([lx + 0.13, 1.57 + i * 0.03, 0.02], 0.095, m.brass, 0.4);
      s.vase([lx + 0.13, 1.57, 0.42], 0.2, m.clayPot);
      for (const [z, r, t] of [[-1.4, 0.05, m.ceramic], [-1.22, 0.05, m.ceramic], [-1.04, 0.05, m.ceramic], [-0.5, 0.07, m.brass], [-0.1, 0.055, m.clayPot], [0.1, 0.055, m.clayPot], [0.5, 0.06, m.steel]] as const) s.put(lathe([[0, 0], [r, 0], [r, r * 2.8], [r * 0.8, r * 3], [r * 0.8, r * 3.3], [0, r * 3.3]], 40), t, [lx + 0.13, 1.968, z]);
      // worktop
      s.put(block(0.3, 0.024, 0.46, 0.008), m.teak, [lx + 0.32, 0.91, 0.45], 0.15);
      s.bowl([lx + 0.3, 0.898, -0.05], 0.15, m.ceramic, 0.5);
      await s.model("brass_vase_01", [lx + 0.28, 0.898, -1.2], 0.34);
      // brass tap and sink
      const tap = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.26, 0], [0, 0.34, 0.05], [0, 0.34, 0.14], [0, 0.27, 0.19]].map((p) => new THREE.Vector3(...(p as V3))));
      s.put(new THREE.TubeGeometry(tap, 48, 0.011, 14), m.brass, [0.1, 0.898, bz + 0.1]);
      s.put(block(0.62, 0.004, 0.4, 0.002), m.steel, [0.1, 0.8985, bz + 0.33]);
      s.put(block(0.56, 0.003, 0.34, 0.001), m.dark, [0.1, 0.9015, bz + 0.33]);
      await s.model("potted_plant_02", [1.2, 0.898, bz + 0.3], 0.42, 0.7);
      // tall units on the right
      const tall = s.group([w / 2 - 0.62, 0, -1.1], -P / 2);
      s.into(tall, block(1.8, 2.35, 0.58, 0.002, [0, 1.225, -0.31]), m.green);
      for (let i = 0; i < 3; i++) for (const [y, fh] of [[0.78, 1.36], [1.93, 0.92]] as const) { s.into(tall, front(0.6, fh), m.green, [-0.6 + i * 0.6, y, -0.01]); s.into(tall, knob, m.brass, [-0.6 + i * 0.6 + 0.25, y === 0.78 ? 1.3 : 1.56, 0.006]); }
      s.pendant([-0.15, 1.95, 0.1], h, m.brass, 0.85, 9);
      s.put(merge([-0.5, 0.5].map((x) => block(0.02, 0.02, 0.02, 0.002, [x, -3, 0]))), m.brass);
      s.sun([1.8, 3.4, -6], 6);
      s.daylight([0.1, 1.66, bz - 0.3], P, 1.45, 1.1, 22);
    },
  },

  "house-of-cane": {
    exposure: 1.0, fill: 0.5,
    views: {
      main: { from: [1.3, 1.45, 5.2], to: [-0.25, 1.5, -2.5], fov: 47, w: 1500, h: 1000 },
      detail: { from: [1.5, 1.25, 1.5], to: [0.15, 0.95, -2.6], fov: 42, w: 960, h: 1200 },
      wide: { from: [-2.6, 1.3, 2.2], to: [1.4, 0.8, -1.9], fov: 44, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 7, d = 6.4, h = 4;
      s.room({ w, d, h, wall: m.lime, floor: m.oak, leftOpen: [{ x: -1.6, y: 0.12, w: 1.35, h: 3.1 }, { x: 0.3, y: 0.12, w: 1.35, h: 3.1 }] });
      s.boards(w, d, m.oak, 0.19);
      for (const z of [1.6, -0.3]) { s.window([-w / 2 - 0.13, 0.12, z], P / 2, 1.35, 3.1, m.oak, 1, 0.72); }
      s.curtain([-w / 2 + 0.12, 0.02, 2.55], P / 2, 0.55, 3.4, m.linen, 5);
      s.curtain([-w / 2 + 0.12, 0.02, 0.66], P / 2, 0.6, 3.4, m.linen, 5);
      s.curtain([-w / 2 + 0.12, 0.02, -1.28], P / 2, 0.55, 3.4, m.linen, 5);
      // full-height cane screens, slightly folded
      const pw = 0.98, ph = 3.3;
      for (let i = 0; i < 6; i++) {
        const g = s.group([-2.45 + i * 0.97, 0.02, -2.72], (i % 2 ? 1 : -1) * 0.13);
        s.into(g, merge([block(pw, 0.07, 0.04, 0.006, [0, 0.035, 0]), block(pw, 0.07, 0.04, 0.006, [0, ph - 0.035, 0]), block(pw, 0.05, 0.036, 0.006, [0, 1.05, 0]), block(0.055, ph, 0.04, 0.006, [-pw / 2 + 0.028, ph / 2, 0]), block(0.055, ph, 0.04, 0.006, [pw / 2 - 0.028, ph / 2, 0])]), m.oak);
        for (const [y, k] of [[0.55, 0.96], [2.15, 2.16]] as const) { const p = new THREE.PlaneGeometry(pw - 0.1, k); const uv = p.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 14, uv.getY(q) * Math.round(k * 16)); s.into(g, p, m.cane, [0, y, 0]); }
      }
      s.rug([0, 0.018, -0.15], 0, m.feltPale, 3.9, 2.7);
      s.sofa([-0.2, 0.028, -1.35], 0, m.oak, m.linen, [m.ochre, m.cotton, m.olive]);
      s.sofa([2.15, 0.028, 0.05], -P / 2, m.oak, m.linen, [m.cotton, m.ochre]);
      s.chair([-1.95, 0.02, 0.25], 1.15, m.oak);
      s.coffee([0.05, 0.03, 0.05], 0.1, m.oak, 1.15);
      s.bowl([-0.2, 0.452, 0.08], 0.16, m.ceramic); s.books([0.4, 0.452, 0.02], 0.4, [m.olive, m.cotton]);
      // paper lantern
      const ribs = Array.from({ length: 90 }, (_, i): [number, number] => { const a = (i / 89) * P; return [Math.sin(a) * 0.46 * (1 + 0.012 * Math.cos(i * 2.8)) + 0.012, -Math.cos(a) * 0.36]; });
      const lit = m.glow.clone(); lit.emissiveIntensity = 0.55; lit.color.set("#fffaf0"); lit.emissive.set("#ffdfb4");
      s.put(lathe(ribs, 72), lit, [0.05, 2.75, -0.2]);
      s.put(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 8), m.dark, [0.05, 3.56, -0.2]);
      await s.model("potted_plant_01", [3.0, 0.02, -2.0], 1.8, 0.8);
      await s.model("wicker_basket_02", [-3.0, 0.02, -2.15], 0.5, 0.5);
      s.sun([-6, 5.2, 0.9], 8);
      for (const z of [1.6, -0.3]) s.daylight([-w / 2 - 0.3, 1.7, z], -P / 2, 1.3, 3, 8);
    },
  },

  "the-quiet-office": {
    exposure: 1.05, fill: 0.6,
    views: {
      main: { from: [1.55, 1.45, 3.1], to: [-0.45, 1.1, -2], fov: 52, w: 1500, h: 1000 },
      detail: { from: [0.75, 1.35, 1.35], to: [-0.95, 0.9, -1.0], fov: 38, w: 960, h: 1200 },
      wide: { from: [-2.4, 1.45, 2.4], to: [1.6, 1.2, -2.5], fov: 46, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 6.8, d = 5.6, h = 3;
      s.room({ w, d, h, wall: m.white, floor: m.ash, leftOpen: [{ x: -0.9, y: 0.85, w: 1.7, h: 1.7 }, { x: 1.2, y: 0.85, w: 1.7, h: 1.7 }] });
      s.boards(w, d, m.ash, 0.2);
      for (const z of [0.9, -1.2]) s.window([-w / 2 - 0.13, 0.85, z], P / 2, 1.7, 1.7, m.ash, 1);
      // cork wall in large sheets
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) s.put(block(1.125, 1.47, 0.02, 0.003, [i * 0.7, j * 1.3, 0]).translate(-i * 0.7, -j * 1.3, 0), m.cork, [-w / 2 + 0.575 + i * 1.13, 0.755 + j * 1.48, -d / 2 + 0.012]);
      // felt baffles
      const tones = [m.feltPale, m.feltDark, m.feltPale, m.feltClay, m.feltPale, m.feltDark, m.feltPale, m.feltPale, m.feltDark];
      tones.forEach((t, i) => s.put(block(4.6, 0.34, 0.035, 0.008), t, [0.1, h - 0.3, -2.2 + i * 0.46]));
      const desk = (at: V3) => {
        const g = s.group(at, 0);
        s.into(g, block(2.3, 0.032, 1.15, 0.008, [0, 0.735, 0]), m.ash);
        s.into(g, merge([-1, 1].flatMap((x) => [beam([x * 0.98, 0, 0.5], [x * 0.86, 0.72, 0.36], 0.05, 0.04, 0.01), beam([x * 0.98, 0, -0.5], [x * 0.86, 0.72, -0.36], 0.05, 0.04, 0.01), block(0.04, 0.06, 0.8, 0.006, [x * 0.86, 0.69, 0])])), m.ash);
        s.into(g, block(2.1, 0.36, 0.03, 0.008), m.feltDark, [0, 0.93, 0]);
        for (const [x, z, f] of [[-0.55, 0.32, 0], [0.55, 0.32, 0], [-0.55, -0.32, P], [0.55, -0.32, P]] as const) {
          s.diner([at[0] + x, at[1], at[2] + z * 2.5], f + P + (x > 0 ? 0.25 : -0.1), m.ash, z > 0 ? m.feltClay : m.feltDark);
        }
        const lap = s.group([at[0] - 0.55, at[1] + 0.752, at[2] + 0.3], 0.08);
        s.into(lap, block(0.31, 0.012, 0.215, 0.004, [0, 0.006, 0]), m.steel); s.into(lap, block(0.31, 0.2, 0.007, 0.003), m.steel, [0, 0.108, -0.135], [-0.28, 0, 0]);
        s.into(lap, block(0.292, 0.182, 0.002, 0.0008), m.dark, [0, 0.109, -0.13], [-0.28, 0, 0]); s.into(lap, block(0.27, 0.002, 0.1, 0.0008), m.dark, [0, 0.0125, -0.03]);
        s.books([at[0] + 0.35, at[1] + 0.752, at[2] + 0.32], 0.2, [m.feltClay, m.cotton, m.feltDark]);
        s.vase([at[0] + 0.86, at[1] + 0.752, at[2] + 0.14], 0.2, m.ceramic);
      };
      desk([-0.75, 0.016, -0.35]);
      // task lamp
      const L = s.group([-0.12, 0.768, -0.12], 0.4);
      s.into(L, merge([lathe([[0, 0], [0.085, 0], [0.085, 0.014], [0, 0.016]], 40), beam([0, 0.01, 0], [-0.12, 0.34, 0], 0.012, 0.012, 0.005), beam([-0.12, 0.34, 0], [0.16, 0.5, 0], 0.012, 0.012, 0.005)]), m.dark);
      s.into(L, lathe([[0.075, 0], [0.078, 0.002], [0.05, 0.09], [0.016, 0.11], [0, 0.11]], 40), m.dark, [0.18, 0.41, 0]);
      s.into(L, new THREE.SphereGeometry(0.028, 20, 14), m.glow, [0.18, 0.43, 0]);
      // shelf wall
      const sh = s.group([2.35, 0.016, -d / 2 + 0.24], 0);
      s.into(sh, merge([...[0.05, 0.55, 1.05, 1.55, 2.05].map((y) => block(1.7, 0.028, 0.34, 0.004, [0, y, 0])), ...[-0.84, 0, 0.84].map((x) => block(0.028, 2.05, 0.34, 0.004, [x, 1.04, 0]))]), m.ash);
      const bx = [m.feltPale, m.feltDark, m.feltClay];
      for (const [i, [x, y]] of ([[-0.42, 0.07], [0.42, 0.07], [0.42, 0.57], [-0.42, 1.57]] as const).entries()) s.into(sh, block(0.6, 0.3, 0.28, 0.012, [0, 0.15, 0]), bx[i % 3], [x, y, 0]);
      for (let i = 0; i < 9; i++) s.into(sh, block(0.03 + (i % 3) * 0.008, 0.24 + (i % 4) * 0.02, 0.17, 0.002), [m.cotton, m.feltClay, m.feltDark, m.ochre][i % 4], [-0.74 + i * 0.05, 0.7 + (i % 4) * 0.01, 0]);
      for (let i = 0; i < 7; i++) s.into(sh, block(0.034, 0.23 + (i % 3) * 0.025, 0.17, 0.002), [m.feltDark, m.cotton, m.ochre][i % 3], [0.1 + i * 0.045, 1.19 + (i % 3) * 0.012, 0]);
      s.vase([1.95, 1.08, -d / 2 + 0.24], 0.3, m.clayPot);
      await s.model("potted_plant_02", [-2.9, 0.016, -2.2], 1.0, 0.4);
      await s.model("potted_plant_02", [2.8, 2.08, -d / 2 + 0.24], 0.42, 2);
      s.sun([-6, 4.4, 1.6], 5.5);
      for (const z of [0.9, -1.2]) s.daylight([-w / 2 - 0.3, 1.7, z], -P / 2, 1.6, 1.6, 13);
    },
  },

  "terracotta-room": {
    exposure: 1.05, fill: 0.45,
    views: {
      main: { from: [0.95, 1.35, 3.5], to: [-0.1, 0.98, -2], fov: 47, w: 1500, h: 1000 },
      detail: { from: [-0.1, 1.1, 0.6], to: [1.35, 0.72, -2], fov: 40, w: 960, h: 1200 },
      wide: { from: [1.9, 1.35, 1.2], to: [-1.3, 0.75, -1.5], fov: 48, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 4.6, d = 4.5, h = 2.9, bz = -d / 2;
      s.room({ w, d, h, wall: m.clay, floor: m.walnut, leftOpen: [{ x: 0.35, y: 0.7, w: 1.45, h: 1.75 }] });
      s.boards(w, d, m.walnut, 0.14);
      s.window([-w / 2 - 0.13, 0.7, -0.35], P / 2, 1.45, 1.75, m.walnut, 1, 0.72);
      s.curtain([-w / 2 + 0.12, 0.03, 0.62], P / 2, 0.5, 2.6, m.cotton, 5);
      s.curtain([-w / 2 + 0.12, 0.03, -1.3], P / 2, 0.45, 2.6, m.cotton, 5);
      // painted arch behind the bed
      const a = archPath(new THREE.Shape(), 0.1, 2.3, 0, 1.15);
      s.put(new THREE.ExtrudeGeometry(a, { depth: 0.004, bevelEnabled: false, curveSegments: 64 }), m.clayDeep, [0, 0.016, bz + 0.001]);
      const b = s.group([0.1, 0.016, bz + 1.12], 0), bw = 1.7, bl = 2.08;
      s.into(b, merge([block(bw + 0.1, 0.13, bl, 0.014, [0, 0.23, 0]), ...[-1, 1].flatMap((x) => [beam([x * 0.76, 0, 0.88], [x * 0.74, 0.18, 0.86], 0.05, 0.05), beam([x * 0.76, 0, -0.88], [x * 0.74, 0.18, -0.86], 0.05, 0.05)]), block(bw + 0.1, 0.05, 0.05, 0.012, [0, 0.98, -bl / 2 + 0.03]), block(bw + 0.1, 0.05, 0.045, 0.012, [0, 0.42, -bl / 2 + 0.03]), ...[-0.875, 0, 0.875].map((x) => block(0.05, 0.98, 0.05, 0.01, [x, 0.5, -bl / 2 + 0.03]))]), m.walnut);
      for (const x of [-0.44, 0.44]) { const p = new THREE.PlaneGeometry(0.83, 0.5); const uv = p.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 14, uv.getY(q) * 8); s.into(b, p, m.cane, [x, 0.7, -bl / 2 + 0.03]); }
      s.into(b, cushion(bw, 0.24, bl - 0.1, 0.06, 0.012), m.cotton, [0, 0.41, 0.03]);
      const quilt = (qw: number, ql: number, seed: number, y0: number, out = 0, z0 = 0) => {
        const g = new THREE.PlaneGeometry(qw, ql, 90, 90), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), over = Math.max(0, Math.abs(x) - (bw / 2 + 0.015)), yy = y - z0;
          const drop = Math.min(over, 0.42), wave = Math.sin(yy * 9 + seed) * 0.02 * Math.min(1, over * 6);
          p.setXYZ(i, Math.sign(x) * (Math.min(Math.abs(x), bw / 2 + 0.015 + out + 0.03 * Math.min(1, over * 8)) + wave), y, y0 - drop + (over ? 0 : 0.012 * Math.sin(x * 5 + seed) * Math.cos(yy * 4 + seed * 2) + 0.005 * Math.sin(x * 17 + yy * 11)));
        }
        g.computeVertexNormals();
        const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * qw, u.getY(i) * ql);
        return g.rotateX(-P / 2);
      };
      const two = (c: THREE.MeshPhysicalMaterial) => { const k = c.clone(); k.side = THREE.DoubleSide; return k; };
      s.into(b, quilt(2.4, 1.42, 1, 0.563), two(m.cotton), [0, 0, 0.36]);
      s.into(b, quilt(2.36, 0.62, 1, 0.58, 0.016, 0.36), two(m.rust), [0, 0, 0.72]);
      for (const x of [-0.42, 0.42]) { s.into(b, cushion(0.68, 0.44, 0.13, 0.055, 0.055, x + 3), m.cotton, [x, 0.72, -0.78], [-0.5, 0, 0]); s.into(b, cushion(0.6, 0.4, 0.11, 0.05, 0.05, x + 7), m.linen, [x, 0.7, -0.6], [-0.62, x * 0.12, 0]); }
      s.into(b, cushion(0.56, 0.3, 0.09, 0.04, 0.05, 2), m.clayPot.clone(), [0, 0.68, -0.42], [-0.7, 0, 0]);
      const table = (x: number) => { const g = s.group([x, 0.016, bz + 0.34], 0); s.into(g, merge([block(0.46, 0.03, 0.4, 0.008, [0, 0.5, 0]), block(0.44, 0.15, 0.38, 0.006, [0, 0.405, 0]), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => beam([i * 0.2, 0, j * 0.17], [i * 0.19, 0.34, j * 0.16], 0.03, 0.03)))]), m.walnut); s.into(g, new THREE.SphereGeometry(0.012, 16, 12), m.brass, [0, 0.41, 0.2]); };
      table(-1.2); table(1.4);
      for (const [x, p] of [[1.45, 1.5], [-1.22, 1.2]] as const) {
        s.put(lathe([[0, 0], [0.075, 0], [0.08, 0.02], [0.1, 0.1], [0.07, 0.2], [0.025, 0.25], [0.02, 0.29], [0, 0.29]], 48), m.clayPot, [x, 0.531, bz + 0.3]);
        s.put(lathe([[0.17, 0], [0.171, 0.002], [0.115, 0.19], [0.113, 0.19]], 48), m.glow, [x, 0.79, bz + 0.3]);
        if (!s.raw) { const l = new THREE.PointLight("#ffc48a", p, 0, 2); l.position.set(x, 0.89, bz + 0.3); s.root.add(l); }
      }
      s.books([1.28, 0.531, bz + 0.46], 0.3, [m.olive, m.cotton]);
      s.rug([0.1, 0.017, 0.75], 0, m.linen, 2.9, 1.7);
      // bench at the foot of the bed
      s.put(merge([block(1.3, 0.04, 0.38, 0.01, [0, 0.42, 0]), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => beam([i * 0.58, 0, j * 0.15], [i * 0.54, 0.4, j * 0.13], 0.036, 0.036)))]), m.walnut, [0.1, 0.03, 1.02]);
      s.put(cushion(0.5, 0.07, 0.34, 0.03, 0.012, 5), m.rust, [0.36, 0.51, 1.02], 0.1);
      await s.model("potted_plant_01", [-1.9, 0.016, -1.8], 1.45, 1.1);
      s.sun([-5.5, 4.2, 1.2], 7.5, "#ffe6c4");
      s.daylight([-w / 2 - 0.3, 1.55, -0.35], -P / 2, 1.4, 1.7, 14);
    },
  },

  "builder-floor-no-2": {
    exposure: 1.0, fill: 0.55,
    views: {
      main: { from: [-0.75, 1.42, 3.5], to: [0.2, 1.08, -2], fov: 50, w: 1500, h: 1000 },
      detail: { from: [1.35, 1.25, 1.6], to: [-0.35, 0.72, -0.9], fov: 40, w: 960, h: 1200 },
      wide: { from: [-2.0, 1.4, 1.4], to: [2.0, 0.95, -1.9], fov: 46, w: 1500, h: 1000 },
    },
    async build(s) {
      const { m } = s, w = 5.6, d = 5.6, h = 3, bz = -d / 2;
      s.room({ w, d, h, wall: m.white, floor: m.terrazzo, backOpen: [{ x: -1.05, y: 0, w: 1.5, h: 2.35 }], rightOpen: [{ x: 0.2, y: 0.8, w: 1.7, h: 1.6 }] });
      s.window([w / 2 + 0.13, 0.8, 0.2], -P / 2, 1.7, 1.6, m.teak, 2, 0.7);
      // teak double doors with louvred upper panels, one leaf open to a lit passage
      s.shell(new THREE.BoxGeometry(2.4, 0.2, 2.2), m.terrazzo, m.slab, [-1.05, -0.1, bz - 1.3]);
      s.wall(2.4, 3, m.lime, [-1.05, 0, bz - 2.1], 0); s.wall(2.2, 3, m.lime, [-2.1, 0, bz - 1.2], P / 2); s.wall(2.2, 3, m.lime, [0, 0, bz - 1.2], -P / 2);
      s.put(merge([block(0.09, 2.38, 0.3, 0.006, [-0.75, 1.19, 0]), block(0.09, 2.38, 0.3, 0.006, [0.75, 1.19, 0]), block(1.6, 0.09, 0.3, 0.006, [0, 2.35, 0])]), m.teak, [-1.05, 0, bz - 0.12]);
      const leaf = merge([block(0.09, 2.27, 0.04, 0.005, [0.045, 1.145, 0]), block(0.09, 2.27, 0.04, 0.005, [0.655, 1.145, 0]), ...[0.08, 0.98, 2.22].map((y) => block(0.7, 0.11, 0.04, 0.005, [0.35, y, 0])), block(0.54, 0.8, 0.018, 0.004, [0.35, 0.53, 0]), ...Array.from({ length: 24 }, (_, i) => block(0.54, 0.05, 0.008, 0.002).rotateX(-0.6).translate(0.35, 1.07 + i * 0.047, 0))]);
      s.put(leaf, m.teak, [-1.76, 0.005, bz + 0.03], -1.15); s.put(leaf, m.teak, [-0.34, 0.005, bz + 0.03], P + 0.22);
      // dining table
      const tz = -0.35, tx = 0.45, g = s.group([tx, 0, tz], 0);
      s.into(g, block(1.95, 0.036, 0.92, 0.012, [0, 0.735, 0]), m.teak);
      s.into(g, merge([-1, 1].flatMap((i) => [-1, 1].map((j) => beam([i * 0.84, 0, j * 0.36], [i * 0.78, 0.72, j * 0.31], 0.062, 0.062, 0.02))).concat([block(1.5, 0.07, 0.03, 0.006, [0, 0.68, 0.3]), block(1.5, 0.07, 0.03, 0.006, [0, 0.68, -0.3])])), m.teak);
      for (const x of [-0.5, 0.5]) { s.diner([tx + x, 0, tz + 0.72], P + x * 0.3, m.teak); s.diner([tx + x, 0, tz - 0.72], -x * 0.2, m.teak); }
      s.diner([tx - 1.35, 0, tz], P / 2 + 0.15, m.teak);
      s.bowl([tx - 0.1, 0.753, tz], 0.19, m.ceramic, 0.4);
      s.vase([tx + 0.42, 0.753, tz - 0.06], 0.3, m.clayPot);
      s.pendant([tx, 1.62, tz], h, m.brass, 1.25, 11);
      // sideboard
      const b = s.group([1.4, 0, bz + 0.27], 0);
      s.into(b, merge([block(1.75, 0.58, 0.42, 0.008, [0, 0.48, 0]), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => beam([i * 0.8, 0, j * 0.16], [i * 0.77, 0.2, j * 0.15], 0.04, 0.04)))]), m.teak);
      for (let i = 0; i < 3; i++) { const x = -0.57 + i * 0.57; s.into(b, merge([block(0.55, 0.045, 0.02, 0.004, [0, 0.235, 0]), block(0.55, 0.045, 0.02, 0.004, [0, -0.235, 0]), block(0.045, 0.43, 0.02, 0.004, [-0.25, 0, 0]), block(0.045, 0.43, 0.02, 0.004, [0.25, 0, 0])]), m.teak, [x, 0.48, 0.222]); const p = new THREE.PlaneGeometry(0.46, 0.43); const uv = p.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 9, uv.getY(q) * 8); s.into(b, p, m.cane, [x, 0.48, 0.22]); }
      s.vase([0.85, 0.77, bz + 0.27], 0.38, m.ceramic);
      await s.model("brass_pot_01", [1.35, 0.77, bz + 0.27], 0.2);
      s.books([1.95, 0.77, bz + 0.27], 0.2, [m.rust, m.cotton, m.olive]);
      const mir = s.group([1.4, 1.75, bz + 0.02], 0);
      s.into(mir, new THREE.TorusGeometry(0.4, 0.014, 16, 80), m.brass); const glass = m.steel.clone(); glass.roughness = 0.02; glass.color.set("#eef0ee"); s.into(mir, new THREE.CircleGeometry(0.4, 80), glass);
      await s.model("potted_plant_01", [2.35, 0, -1.9], 1.6, 0.3);
      s.sun([5.6, 4.3, 1.5], 7);
      s.daylight([w / 2 + 0.3, 1.6, 0.2], P / 2, 1.6, 1.5, 15);
      s.daylight([-1.05, 2.9, bz - 1.2], P, 1.4, 1.4, 4, "#fff0d8");
    },
  },
};
