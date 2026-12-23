import * as THREE from "three";
import { beam, block, cushion, lathe, merge, rng } from "./geometry";

/** Furniture geometry in metres, shared by the live room and the path-traced project images. */

function sofaShapes() {
  const w = 2.16, d = 0.9;
  const leg = (x: number, z: number) => beam([x * 1.01, 0, z * 1.02], [x, 0.17, z], 0.042, 0.042);
  const frameG = merge([
    block(w, 0.07, d, 0.01, [0, 0.2, 0]),
    leg(-w / 2 + 0.09, d / 2 - 0.09), leg(w / 2 - 0.09, d / 2 - 0.09), leg(-w / 2 + 0.09, -d / 2 + 0.09), leg(w / 2 - 0.09, -d / 2 + 0.09),
    // teak arms: slim frame with a flat rest
    ...[-1, 1].flatMap((s) => [
      block(0.1, 0.034, d - 0.06, 0.012, [s * (w / 2 + 0.02), 0.565, 0]),
      beam([s * (w / 2 + 0.02), 0.2, d / 2 - 0.12], [s * (w / 2 + 0.02), 0.55, d / 2 - 0.12], 0.05, 0.05),
      beam([s * (w / 2 + 0.02), 0.2, -d / 2 + 0.12], [s * (w / 2 + 0.02), 0.55, -d / 2 + 0.12], 0.05, 0.05),
    ]),
    beam([-w / 2 + 0.03, 0.62, -d / 2 + 0.03], [w / 2 - 0.03, 0.62, -d / 2 + 0.03], 0.045, 0.045),
    ...[-0.9, -0.45, 0, 0.45, 0.9].map((x) => beam([x, 0.22, -d / 2 + 0.05], [x, 0.62, -d / 2 + 0.03], 0.03, 0.024)),
  ]);
  const seat = [-1, 1].map((s) => cushion(w / 2 - 0.045, 0.19, d - 0.14, 0.05, 0.026, s + 2).translate(s * (w / 4 - 0.008), 0.33, 0.04));
  const back = [-1, 1].map((s) => cushion(w / 2 - 0.06, 0.42, 0.19, 0.07, 0.036, s + 5).rotateX(-0.2).translate(s * (w / 4 - 0.008), 0.6, -d / 2 + 0.2));
  return { frameG, seat, back, pillow: cushion(0.46, 0.46, 0.09, 0.04, 0.06, 1.3), bolster: cushion(0.56, 0.32, 0.08, 0.036, 0.055, 3.1) };
}

function chairShapes() {
  const w = 0.56;
  const side = (s: number) => {
    const x = s * (w / 2 + 0.02);
    return [
      beam([x, 0, 0.33], [x, 0.6, 0.06], 0.036, 0.062),
      beam([x, 0, -0.36], [x, 0.6, 0.0], 0.036, 0.062),
      block(0.062, 0.03, 0.62, 0.01, [x, 0.61, 0.0]),
      beam([x * 0.93, 0.37, 0.31], [x * 0.93, 0.3, -0.25], 0.03, 0.05),
      beam([x * 0.93, 0.3, -0.25], [x * 0.93, 0.86, -0.44], 0.03, 0.05),
    ];
  };
  const cross = (y: number, z: number) => beam([-w / 2, y, z], [w / 2, y, z], 0.032, 0.046);
  const wood = merge([...side(-1), ...side(1), cross(0.37, 0.31), cross(0.3, -0.24), cross(0.86, -0.44), cross(0.44, -0.3)]);
  const sag = (len: number, dip: number) => {
    const p = new THREE.PlaneGeometry(w - 0.04, len, 12, 12);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i) / ((w - 0.04) / 2), b = pos.getY(i) / (len / 2);
      pos.setZ(i, -dip * (1 - a * a) * (1 - b * b));
    }
    const uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 13, uv.getY(i) * Math.round((len / 0.52) * 13));
    p.computeVertexNormals();
    return p;
  };
  const seat = sag(0.55, 0.02).rotateX(-Math.PI / 2 + 0.124).translate(0, 0.35, 0.03);
  const back = sag(0.44, 0.022).rotateX(-0.327).translate(0, 0.655, -0.35);
  return { wood, cane: merge([seat, back]) };
}

export function tableGeometry() {
  const top = lathe([[0, 0.325], [0.4, 0.325], [0.455, 0.34], [0.47, 0.352], [0.47, 0.36], [0.462, 0.367], [0, 0.367]], 72);
  // planar UVs so the grain runs straight across the top
  const pos = top.attributes.position, uv = top.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 1.32, pos.getZ(i));
  top.scale(1.32, 1, 0.86);
  const legs = merge([0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.52;
    return beam([Math.cos(a) * 0.43, 0, Math.sin(a) * 0.28], [Math.cos(a) * 0.32, 0.335, Math.sin(a) * 0.21], 0.06, 0.05, 0.016);
  }));
  const books = [
    block(0.27, 0.028, 0.2, 0.003, [0, 0.014, 0]),
    block(0.24, 0.022, 0.175, 0.003, [0.008, 0.039, 0.004]),
  ];
  return { top, legs, books };
}

export const RUG = { L: 2.75, W: 1.75 };

export function fringeGeometry(L = RUG.L, Wd = RUG.W) {
  const r = rng(9), parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 58; i++) {
    const z = -Wd / 2 + ((i + 0.5) / 58) * Wd;
    parts.push(beam([s * (L / 2 - 0.005), 0.007, z], [s * (L / 2 + 0.055 + r() * 0.014), 0.004, z + (r() - 0.5) * 0.02], 0.009, 0.007, 0.002));
  }
  return merge(parts);
}

function lampShapes() {
  const floor = merge([
    lathe([[0, 0], [0.145, 0], [0.15, 0.008], [0.145, 0.018], [0.03, 0.026], [0.012, 0.045], [0, 0.045]]),
    new THREE.CylinderGeometry(0.009, 0.009, 1.36, 20).translate(0, 0.72, 0),
    lathe([[0, 1.395], [0.022, 1.4], [0.026, 1.42], [0.012, 1.45], [0, 1.45]], 24),
    lathe([[0, 0.66], [0.016, 0.662], [0.02, 0.675], [0.016, 0.69], [0, 0.692]], 24),
  ]);
  const shade = lathe([[0.215, 1.34], [0.217, 1.345], [0.135, 1.62], [0.133, 1.62]], 56);
  const uv = shade.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 0.3);
  const bowl = new THREE.SplineCurve([[0.236, 0], [0.24, 0.004], [0.234, 0.034], [0.204, 0.09], [0.14, 0.14], [0.07, 0.166], [0.028, 0.176]].map(([x, y]) => new THREE.Vector2(x, y)));
  const dome = lathe([...bowl.getPoints(40).map((p): [number, number] => [p.x, p.y]), [0.025, 0.18], [0.024, 0.225], [0.012, 0.236], [0, 0.236]], 72);
  const sconce = merge([
    lathe([[0, 0], [0.05, 0], [0.054, 0.006], [0.05, 0.014], [0, 0.016]], 40).rotateX(Math.PI / 2),
    new THREE.CylinderGeometry(0.007, 0.007, 0.1, 14).rotateX(Math.PI / 2).translate(0, 0, 0.055),
    lathe([[0.028, -0.05], [0.032, -0.05], [0.036, 0], [0.014, 0.016], [0, 0.016]], 32).translate(0, 0.04, 0.105),
  ]);
  return { floor, shade, dome, sconce };
}

/** These appear in more than one room and take a moment to build, so each is made once and shared. */
const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
export const sofaGeometry = once(sofaShapes), chairGeometry = once(chairShapes), lampGeometry = once(lampShapes);
