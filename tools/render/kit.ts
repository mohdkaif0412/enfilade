import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { caneTexture, dhurrieTextures } from "@src/three/canvasTextures";
import { archPath, beam, block, cushion, lathe, merge, metreUV, rng, type V3 } from "@src/three/geometry";
import { chairGeometry, fringeGeometry, lampGeometry, sofaGeometry, tableGeometry } from "@src/three/pieces";

const loader = new THREE.TextureLoader();
const cache = new Map<string, Promise<THREE.Texture>>();
/** `size` is how many metres one repeat of the texture covers. */
async function tex(name: string, size: number, srgb: boolean) {
  if (!cache.has(name)) cache.set(name, loader.loadAsync(`/textures/${name}.webp`));
  const t = (await cache.get(name)!).clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / size, 1 / size);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
async function std(map: string | null, nor: string | null, size: number, color: string, roughness: number, bump = 0.5) {
  return new THREE.MeshPhysicalMaterial({
    map: map ? await tex(map, size, true) : null,
    normalMap: nor ? await tex(nor, size, false) : null,
    normalScale: new THREE.Vector2(bump, bump),
    color, roughness,
  });
}

export async function materials() {
  const wood = (c: string, r = 0.5) => std("teak_veneer_diff", "teak_veneer_nor", 0.95, c, r, 0.35);
  const plaster = (c: string) => std("clay_plaster_tint", "clay_plaster_nor", 1.7, c, 0.95, 0.38);
  const fabric = (c: string) => std("rough_linen_tint", "rough_linen_nor", 0.4, c, 1, 0.7);
  const cane = new THREE.MeshPhysicalMaterial({ map: caneTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 });
  const m = {
    lime: await plaster("#fbf5e8"), white: await plaster("#fffdf8"), clay: await plaster("#d99a80"), clayDeep: await plaster("#b0654a"),
    concrete: await std("concrete_wall_008_tint", "concrete_wall_008_nor", 2.4, "#f2f1ec", 0.9, 0.7),
    slab: await std("concrete_floor_02_tint", "concrete_floor_02_nor", 2.4, "#dcdcd8", 0.85, 0.7),
    teak: await wood("#d3a981"), walnut: await wood("#80573d"),
    oak: await std("oak_veneer_01_diff", "oak_veneer_01_nor", 1.1, "#fff0da", 0.55, 0.4),
    ash: await std("oak_veneer_01_diff", "oak_veneer_01_nor", 1.3, "#fff6e6", 0.55, 0.3),
    terracotta: await std("terracotta_diff", "terracotta_nor", 2.4, "#ffffff", 0.72, 0.6),
    terrazzo: await std("terrazzo_diff", "terrazzo_nor", 1.2, "#ffffff", 0.22, 0.3),
    kota: await std("kota_diff", "kota_nor", 2.4, "#ffffff", 0.42, 0.4),
    kotaTop: await std("concrete_wall_008_tint", null, 1.7, "#7f9184", 0.3),
    cork: await std("cork_diff", "cork_nor", 0.9, "#ffffff", 0.95, 0.4),
    linen: await fabric("#fbf2e0"), cotton: await fabric("#fffaf0"), rust: await fabric("#b85c3e"), olive: await fabric("#6b7153"),
    kotaCloth: await fabric("#62756a"), ochre: await fabric("#c39a52"), feltDark: await fabric("#5b6660"), feltPale: await fabric("#c9c6ba"), feltClay: await fabric("#b88069"),
    green: new THREE.MeshPhysicalMaterial({ color: "#2f4b3e", roughness: 0.4 }),
    brass: new THREE.MeshPhysicalMaterial({ color: "#c79b4e", metalness: 1, roughness: 0.26 }),
    steel: new THREE.MeshPhysicalMaterial({ color: "#c4c6c4", metalness: 1, roughness: 0.32 }),
    dark: new THREE.MeshPhysicalMaterial({ color: "#23282a", roughness: 0.5 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: "#efe9dc", roughness: 0.35 }),
    clayPot: new THREE.MeshPhysicalMaterial({ color: "#b9694a", roughness: 0.85 }),
    paper: new THREE.MeshPhysicalMaterial({ color: "#f3ead6", roughness: 0.95, side: THREE.DoubleSide }),
    glow: new THREE.MeshPhysicalMaterial({ color: "#fff2dc", emissive: "#ffc98a", emissiveIntensity: 2.2, roughness: 0.9, side: THREE.DoubleSide }),
    sky: new THREE.MeshBasicMaterial({ color: "#eef3f4" }),
    cane,
  };
  return m;
}
export type Mats = Awaited<ReturnType<typeof materials>>;
type Mat = THREE.Material;

export class Stage {
  root = new THREE.Group();
  constructor(public m: Mats, public raw: boolean) {}

  /** Adds a mesh. Furnishing is skipped in the "before" render unless `shell` is set. */
  put(g: THREE.BufferGeometry, mat: Mat, at: V3 = [0, 0, 0], ry = 0, shell = false, scale: V3 = [1, 1, 1]) {
    if (this.raw && !shell) return;
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(...at);
    mesh.rotation.y = ry;
    mesh.scale.set(...scale);
    mesh.castShadow = mesh.receiveShadow = true;
    this.root.add(mesh);
    return mesh;
  }
  shell(g: THREE.BufferGeometry, mat: Mat, bare: Mat, at: V3 = [0, 0, 0], ry = 0) {
    this.put(metreUV(g), this.raw ? bare : mat, at, ry, true);
  }
  /** A wall lying in its own XY plane, with openings, thickness going backwards. */
  wall(w: number, h: number, mat: Mat, at: V3, ry: number, openings: Opening[] = [], t = 0.24) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    for (const o of openings.filter((o) => o.y === 0).sort((a, b) => a.x - b.x)) {
      s.lineTo(o.x - o.w / 2, 0);
      if (o.arch) { s.lineTo(o.x - o.w / 2, o.h - o.w / 2); s.absarc(o.x, o.h - o.w / 2, o.w / 2, Math.PI, 0, true); }
      else { s.lineTo(o.x - o.w / 2, o.h); s.lineTo(o.x + o.w / 2, o.h); }
      s.lineTo(o.x + o.w / 2, 0);
    }
    s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    for (const o of openings.filter((o) => o.y > 0)) {
      if (o.arch) s.holes.push(archPath(new THREE.Path(), o.x, o.w, o.y, o.h - o.w / 2));
      else s.holes.push(new THREE.Path([new THREE.Vector2(o.x - o.w / 2, o.y), new THREE.Vector2(o.x + o.w / 2, o.y), new THREE.Vector2(o.x + o.w / 2, o.y + o.h), new THREE.Vector2(o.x - o.w / 2, o.y + o.h)]));
    }
    this.shell(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -t), mat, this.m.concrete, at, ry);
  }
  room(o: { w: number; d: number; h: number; wall: Mat; back?: Mat; floor: Mat; ceil?: Mat; backOpen?: Opening[]; leftOpen?: Opening[]; rightOpen?: Opening[] }) {
    const { w, d, h } = o;
    this.wall(w + 0.48, h, o.back ?? o.wall, [0, 0, -d / 2], 0, o.backOpen);
    this.wall(d, h, o.wall, [-w / 2, 0, 0], Math.PI / 2, o.leftOpen);
    this.wall(d, h, o.wall, [w / 2, 0, 0], -Math.PI / 2, o.rightOpen);
    this.shell(new THREE.BoxGeometry(w + 0.48, 0.2, d + 0.3), o.floor, this.m.slab, [0, -0.1, -0.1]);
    this.shell(new THREE.BoxGeometry(w + 0.48, 0.2, d + 0.3), o.ceil ?? this.m.white, this.m.concrete, [0, h + 0.1, -0.1]);
    if (!this.raw) {
      // shadow-gap skirting
      this.put(block(w, 0.07, 0.014, 0.003), o.back ?? o.wall, [0, -1, 0]);
    }
  }
  boards(w: number, d: number, mat: Mat, bw = 0.15) {
    if (this.raw) return;
    const r = rng(17), n = Math.round(w / bw), k = w / n, parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) for (let z = -d / 2, first = true; z < d / 2 - 0.01; first = false) {
      let len = first ? 0.5 + r() : 1.1 + r() * 0.9;
      if (d / 2 - z - len < 0.4) len = d / 2 - z;
      const g = block(k - 0.003, 0.016, len - 0.003, 0.002, [0, 0, 0], 2);
      const uv = g.attributes.uv, a = r() * 9, b = r() * 9;
      for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) + a, uv.getY(q) + b);
      parts.push(g.translate(-w / 2 + (i + 0.5) * k, 0.008, z + len / 2));
      z += len;
    }
    this.put(merge(parts), mat);
  }
  window(x: V3, ry: number, w: number, h: number, mat: Mat, mullions = 2, transom = 0) {
    const t = 0.06, d = 0.08, p = [block(w, t, d, 0.005, [0, t / 2, 0]), block(w, t, d, 0.005, [0, h - t / 2, 0]), block(t, h, d, 0.005, [-w / 2 + t / 2, h / 2, 0]), block(t, h, d, 0.005, [w / 2 - t / 2, h / 2, 0]), block(w + 0.12, 0.035, 0.34, 0.006, [0, -0.012, 0.06])];
    for (let i = 1; i <= mullions; i++) p.push(block(0.04, h, d * 0.8, 0.004, [-w / 2 + (w * i) / (mullions + 1), h / 2, 0]));
    if (transom) p.push(block(w, 0.045, d * 0.8, 0.004, [0, h * transom, 0]));
    this.put(merge(p), mat, x, ry);
  }
  sofa(at: V3, ry: number, wood: Mat, cloth: Mat, pillows: Mat[] = []) {
    const g = sofaGeometry();
    const grp = this.group(at, ry);
    this.into(grp, g.frameG, wood);
    [...g.seat, ...g.back].forEach((c) => this.into(grp, c, cloth));
    if (pillows[0]) this.into(grp, g.pillow, pillows[0], [-0.79, 0.665, -0.04], [-0.3, 0.22, 0.05]);
    if (pillows[1]) this.into(grp, g.pillow, pillows[1], [0.78, 0.665, -0.03], [-0.3, -0.26, -0.04]);
    if (pillows[2]) this.into(grp, g.bolster, pillows[2], [-0.42, 0.6, 0.05], [-0.36, -0.08, -0.03]);
  }
  chair(at: V3, ry: number, wood: Mat) {
    const g = chairGeometry(), grp = this.group(at, ry);
    this.into(grp, g.wood, wood); this.into(grp, g.cane, this.m.cane);
  }
  /** Upright dining chair with a cane back. */
  diner(at: V3, ry: number, wood: Mat, seat: Mat = this.m.cane) {
    const grp = this.group(at, ry), w = 0.44;
    const p = [-1, 1].flatMap((s) => [beam([s * w * 0.46, 0, 0.19], [s * w * 0.44, 0.43, 0.18], 0.032, 0.032, 0.01), beam([s * w * 0.44, 0, -0.22], [s * w * 0.44, 0.44, -0.18], 0.032, 0.036, 0.01), beam([s * w * 0.44, 0.43, -0.18], [s * w * 0.42, 0.82, -0.26], 0.03, 0.034, 0.01), block(0.03, 0.045, 0.38, 0.006, [s * w * 0.44, 0.42, 0])]);
    p.push(block(w, 0.05, 0.03, 0.006, [0, 0.42, 0.18]), block(w, 0.05, 0.03, 0.006, [0, 0.42, -0.18]), beam([-w * 0.43, 0.81, -0.258], [w * 0.43, 0.81, -0.258], 0.03, 0.05, 0.01), beam([-w * 0.43, 0.56, -0.208], [w * 0.43, 0.56, -0.208], 0.026, 0.036, 0.008));
    this.into(grp, merge(p), wood);
    const back = new THREE.PlaneGeometry(w * 0.84, 0.22); back.attributes.uv.array.forEach((v, i, a) => ((a as Float32Array)[i] = v * (i % 2 ? 5 : 9)));
    this.into(grp, back, this.m.cane, [0, 0.685, -0.233], [-0.2, 0, 0]);
    if (seat === this.m.cane) {
      const s = new THREE.PlaneGeometry(w * 0.9, 0.36); s.attributes.uv.array.forEach((v, i, a) => ((a as Float32Array)[i] = v * (i % 2 ? 8 : 9)));
      this.into(grp, s, seat, [0, 0.44, 0], [-Math.PI / 2, 0, 0]);
    } else this.into(grp, cushion(w * 0.95, 0.05, 0.39, 0.02, 0.012), seat, [0, 0.455, 0]);
  }
  coffee(at: V3, ry: number, wood: Mat, k = 1) {
    const g = tableGeometry(), grp = this.group(at, ry); grp.scale.setScalar(k);
    this.into(grp, g.top, wood); this.into(grp, g.legs, wood);
  }
  rug(at: V3, ry: number, cloth?: Mat, L = 2.75, W = 1.75) {
    const grp = this.group(at, ry);
    const mat = cloth ?? new THREE.MeshPhysicalMaterial({ map: dhurrieTextures().map, roughness: 1 });
    const g = new THREE.BoxGeometry(L, 0.012, W); if (cloth) metreUV(g);
    this.into(grp, cloth ? metreUV(new THREE.BoxGeometry(L, 0.012, W)) : g, mat, [0, 0.006, 0]);
    this.into(grp, fringeGeometry(L, W), this.m.paper);
  }
  pendant(at: V3, ceil: number, metal: Mat, k = 1, power = 14) {
    const g = lampGeometry(), grp = this.group(at, 0);
    const outer = this.into(grp, g.dome, metal); outer?.scale.setScalar(k);
    this.into(grp, new THREE.SphereGeometry(0.045 * k, 24, 16), this.m.glow, [0, 0.055 * k, 0]);
    this.into(grp, new THREE.CylinderGeometry(0.004, 0.004, ceil - at[1] - 0.2 * k, 8), metal, [0, (ceil - at[1] + 0.2 * k) / 2, 0]);
    if (!this.raw) { const l = new THREE.SpotLight("#ffd3a1", power, 0, 1.1, 0.7, 2); l.position.set(0, 0.02, 0); l.target.position.set(0, -2, 0); grp.add(l, l.target); }
  }
  standLamp(at: V3, power = 4) {
    const g = lampGeometry(), grp = this.group(at, 0);
    this.into(grp, g.floor, this.m.brass); this.into(grp, g.shade, this.m.glow);
    if (!this.raw) { const l = new THREE.PointLight("#ffcb94", power, 0, 2); l.position.set(0, 1.49, 0); grp.add(l); }
  }
  async model(name: string, at: V3, height: number, ry = 0) {
    if (this.raw) return;
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/models/${name}.glb`);
    gltf.scene.updateMatrixWorld(true);
    const grp = this.group(at, ry), box = new THREE.Box3().setFromObject(gltf.scene), c = box.getCenter(new THREE.Vector3()), k = height / (box.max.y - box.min.y);
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = new THREE.BufferGeometry();
      for (const key of ["position", "normal", "uv"]) {
        const a = o.geometry.attributes[key], arr = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let q = 0; q < a.itemSize; q++) arr[i * a.itemSize + q] = a.getComponent(i, q);
        g.setAttribute(key, new THREE.BufferAttribute(arr, a.itemSize));
      }
      if (o.geometry.index) g.setIndex(Array.from(o.geometry.index.array as Uint32Array));
      g.applyMatrix4(o.matrixWorld).translate(-c.x, -box.min.y, -c.z).scale(k, k, k);
      this.into(grp, g, o.material as Mat);
    });
  }
  curtain(at: V3, ry: number, w: number, h: number, cloth: Mat, folds = 9) {
    const g = new THREE.PlaneGeometry(w, h, folds * 12, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(((p.getX(i) + w / 2) / w) * folds * Math.PI * 2) * 0.035 * (1.1 - 0.35 * ((p.getY(i) + h / 2) / h)));
    g.computeVertexNormals(); metreUV(g);
    const mat = (cloth as THREE.MeshPhysicalMaterial).clone(); mat.side = THREE.DoubleSide;
    const grp = this.group(at, ry);
    this.into(grp, g.index ? g.toNonIndexed() : g, mat, [0, h / 2, 0]);
  }
  bowl(at: V3, r: number, mat: Mat, h = 0.45) {
    this.put(lathe([[0, 0], [r * 0.45, 0], [r * 0.5, r * 0.06], [r * 0.85, r * h], [r, r * h * 1.7], [r * 0.95, r * h * 1.7], [r * 0.8, r * h], [r * 0.4, r * 0.12], [0, r * 0.1]], 56), mat, at);
  }
  vase(at: V3, h: number, mat: Mat) {
    this.put(lathe([[0, 0], [0.16, 0], [0.2, 0.03], [0.32, 0.3], [0.3, 0.52], [0.15, 0.74], [0.11, 0.86], [0.15, 1], [0.12, 1], [0.08, 0.86], [0, 0.8]].map(([x, y]) => [x * h, y * h]), 56), mat, at);
  }
  books(at: V3, ry: number, tones: Mat[]) {
    const grp = this.group(at, ry); let y = 0;
    tones.forEach((t, i) => { const h = 0.022 + (i % 2) * 0.008; this.into(grp, block(0.25 - i * 0.02, h, 0.18 - i * 0.012, 0.003), t, [i * 0.006, y + h / 2, 0], [0, i * 0.12, 0]); y += h; });
  }
  group(at: V3, ry: number) { const g = new THREE.Group(); g.position.set(...at); g.rotation.y = ry; this.root.add(g); return g; }
  into(grp: THREE.Group, g: THREE.BufferGeometry, mat: Mat, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
    if (this.raw) return;
    const mesh = new THREE.Mesh(g, mat); mesh.position.set(...at); mesh.rotation.set(...rot); grp.add(mesh); return mesh;
  }
  sun(dir: V3, power: number, color = "#fff0d8") {
    const l = new THREE.DirectionalLight(this.raw ? "#f2f5f7" : color, this.raw ? power * 0.75 : power); l.position.set(...dir); this.root.add(l, l.target);
  }
  /** Soft daylight coming through an opening. Faces the direction given by ry. */
  daylight(at: V3, ry: number, w: number, h: number, power: number, color = "#eaf1f6") {
    const l = new THREE.RectAreaLight(color, power, w, h); l.position.set(...at); l.rotation.y = ry; this.root.add(l);
  }
}
export type Opening = { x: number; y: number; w: number; h: number; arch?: boolean };
