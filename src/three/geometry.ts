import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Axis = 0 | 1 | 2;
export type V3 = [number, number, number];

/** Box-projects UVs in metres. `grain` is the axis that runs along the texture's U direction. */
export function metreUV(source: THREE.BufferGeometry, grain: Axis = 0, offset = 0) {
  const g = source.index ? source.toNonIndexed() : source;
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1).sub(a);
    c.fromBufferAttribute(pos, i + 2).sub(a);
    const n = b.cross(c).toArray().map(Math.abs);
    const drop = n.indexOf(Math.max(...n));
    const rest = [0, 1, 2].filter((x) => x !== drop);
    const u = rest.includes(grain) ? grain : rest[0];
    const v = rest.find((x) => x !== u)!;
    for (let k = 0; k < 3; k++) {
      uv[(i + k) * 2] = pos.getComponent(i + k, u) + offset;
      uv[(i + k) * 2 + 1] = pos.getComponent(i + k, v) + offset * 0.37;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export function block(w: number, h: number, d: number, r = 0.008, at: V3 = [0, 0, 0], grain?: Axis) {
  const radius = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const longest = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  const g = metreUV(new RoundedBoxGeometry(w, h, d, 3, radius), grain ?? longest, at[0] + at[1] * 3 + at[2] * 7);
  return g.translate(...at);
}

/** A timber member between two points. */
export function beam(p: V3, q: V3, w: number, d: number, r = 0.006) {
  const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q);
  const dir = b.clone().sub(a);
  const g = metreUV(new RoundedBoxGeometry(w, dir.length(), d, 3, r), 1, p[0] * 5 + p[2] * 3);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const m = a.add(b).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}

export function merge(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    return g;
  });
  return mergeGeometries(flat);
}

/** A stuffed cushion: rounded edges, crowned faces and slight unevenness so it reads as upholstery. */
export function cushion(w: number, h: number, d: number, r: number, crown: number, seed = 0) {
  const seg = (v: number) => Math.max(6, Math.round(v / 0.045));
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(w, h, d, seg(w), Math.max(6, seg(h)), seg(d));
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g.clearGroups();
  g = mergeVertices(g, 1e-4);
  const pos = g.attributes.position;
  const half = [w / 2, h / 2, d / 2];
  const thin = half.indexOf(Math.min(...half));
  const [s, t] = [0, 1, 2].filter((x) => x !== thin);
  const v = new THREE.Vector3(), inner = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    inner.set(
      THREE.MathUtils.clamp(v.x, -half[0] + r, half[0] - r),
      THREE.MathUtils.clamp(v.y, -half[1] + r, half[1] - r),
      THREE.MathUtils.clamp(v.z, -half[2] + r, half[2] - r),
    );
    const n = v.clone().sub(inner);
    if (n.lengthSq() > 0) v.copy(inner).add(n.setLength(r));
    const a = v.getComponent(s) / half[s], b = v.getComponent(t) / half[t];
    const dome = (1 - a * a) * (1 - b * b);
    const side = v.getComponent(thin) / half[thin];
    const lump = Math.sin(a * 4.1 + seed * 2.3) * Math.cos(b * 3.7 + seed) * 0.12;
    v.setComponent(thin, v.getComponent(thin) + side * crown * dome * (1 + lump));
    // corners pull in a little, the way a filled cover does
    const pinch = 1 - 0.035 * a * a * b * b;
    v.setComponent(s, v.getComponent(s) * pinch);
    v.setComponent(t, v.getComponent(t) * pinch);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return metreUV(g, 0, seed * 0.31);
}

export function lathe(points: [number, number][], segments = 48) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

export function archPath<T extends THREE.Path>(path: T, cx: number, w: number, base: number, spring: number) {
  const r = w / 2;
  path.moveTo(cx - r, base);
  path.lineTo(cx + r, base);
  path.lineTo(cx + r, base + spring);
  path.absarc(cx, base + spring, r, 0, Math.PI, false);
  path.lineTo(cx - r, base);
  return path;
}

/** Deterministic pseudo-random numbers, so posters and the live scene always match. */
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
