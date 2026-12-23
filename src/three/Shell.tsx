"use client";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { ENFILADE, ROOM, lerp, outCubic, range, smooth, type RoomFrame } from "./frame";
import { isTall } from "@/lib/device";
import { archPath, block, merge, rng } from "./geometry";
import type { RoomMaterials } from "./materials";

type Props = { frame: RefObject<RoomFrame>; mats: RoomMaterials };
const { w: W, d: D, h: H, wall: T, arch, niche, window: win } = ROOM;
const BACK = -D / 2;
const FRONT = D / 2;

function useShellGeometry(deep: number) {
  return useMemo(() => {
    // Back wall with the arched doorway and a small arched niche
    const back = new THREE.Shape();
    back.moveTo(-W / 2 - T, 0);
    // the doorway is a notch in the outline, because it reaches the floor
    back.lineTo(arch.x - arch.w / 2, 0);
    back.lineTo(arch.x - arch.w / 2, arch.spring);
    back.absarc(arch.x, arch.spring, arch.w / 2, Math.PI, 0, true);
    back.lineTo(arch.x + arch.w / 2, 0);
    back.lineTo(W / 2 + T, 0);
    back.lineTo(W / 2 + T, H);
    back.lineTo(-W / 2 - T, H);
    back.closePath();
    back.holes.push(archPath(new THREE.Path(), niche.x, niche.w, niche.y, niche.spring));
    const backG = new THREE.ExtrudeGeometry(back, { depth: T, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 40 });
    backG.translate(0, 0, BACK - T - 0.008);

    // Left wall with the window opening. Shape x runs along -z.
    const left = new THREE.Shape();
    left.moveTo(-FRONT, 0);
    left.lineTo(-BACK, 0);
    left.lineTo(-BACK, H);
    left.lineTo(-FRONT, H);
    left.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-win.z1, win.y0);
    hole.lineTo(-win.z0, win.y0);
    hole.lineTo(-win.z0, win.y1);
    hole.lineTo(-win.z1, win.y1);
    hole.closePath();
    left.holes.push(hole);
    const leftG = new THREE.ExtrudeGeometry(left, { depth: T, bevelEnabled: false });
    leftG.rotateY(Math.PI / 2);
    leftG.translate(-W / 2 - T, 0, 0);

    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const v0 = arch.x - 0.72, v1 = arch.x + 0.72, vz = BACK - T;
    const walls = merge([
      backG,
      leftG,
      box(T, H, D, W / 2 + T / 2, H / 2, 0),
      box(W + T * 2, T, D + T, 0, H + T / 2, -T / 2),
      box(niche.w + 0.1, 0.9, 0.02, niche.x, niche.y + 0.35, BACK - niche.depth),
      // passage beyond the arch
      box(0.1, H, deep, v0, H / 2, vz - deep / 2),
      box(0.1, H, deep, v1, H / 2, vz - deep / 2),
      box(v1 - v0, 0.1, deep, arch.x, H, vz - deep / 2),
    ]);
    const slab = box(W + T * 2, 0.24, D + T, 0, -0.12, -T / 2);
    const slabBack = box(v1 - v0, 0.24, deep, arch.x, -0.12, vz - deep / 2);

    // The section cut, filled solid the way an architect draws it
    const z = FRONT + 0.002, t = 0.012;
    const cut = merge([
      box(14, H + T + 3, t, -W / 2 - 7, (H + T - 3) / 2, z),
      box(14, H + T + 3, t, W / 2 + 7, (H + T - 3) / 2, z),
      box(W, T, t, 0, H + T / 2, z),
      box(W, 3, t, 0, -1.5, z),
    ]);
    const above = box(W + 28, 6, t, 0, H + T + 3, z);
    return { walls, slab: merge([slab, slabBack]), cut, above, end: { x: arch.x, z: vz - deep + 0.02, w: v1 - v0 } };
  }, [deep]);
}

function Planks({ frame, mats, deep }: Props & { deep: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geo, list } = useMemo(() => {
    const r = rng(41);
    const pw = 0.142;
    const out: { x: number; z: number; len: number; at: number; tone: number; yaw: number }[] = [];
    const lay = (x0: number, x1: number, zA: number, zB: number, late: number) => {
      const n = Math.round((x1 - x0) / pw), w = (x1 - x0) / n;
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * w;
        let z = zA;
        let len = 0.5 + r() * 1.1;
        while (z < zB - 0.01) {
          if (zB - z - len < 0.35) len = zB - z;
          const run = 0.72 * ((x + W / 2) / W) + 0.28 * ((z - BACK) / D);
          out.push({ x, z: z + len / 2, len, at: late || run * 0.74 + r() * 0.05, tone: r(), yaw: (r() - 0.5) * 0.5 });
          z += len;
          len = 1.05 + r() * 0.75;
        }
      }
    };
    lay(-W / 2, W / 2, BACK, FRONT, 0);
    lay(arch.x - 0.72, arch.x + 0.72, BACK - T - deep, BACK, 0.7);
    const g = block(pw - 0.003, 0.02, 1, 0.002);
    const a = new Float32Array(out.length * 3);
    out.forEach((p, i) => a.set([r() * 7, Math.floor(r() * 12) * 0.31, p.len], i * 3));
    g.setAttribute("aPlank", new THREE.InstancedBufferAttribute(a, 3));
    return { geo: g, list: out };
  }, [deep]);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    list.forEach((p, i) => ref.current!.setColorAt(i, c.setHSL(0.075, 0.16, 0.74 + p.tone * 0.24)));
    ref.current!.instanceColor!.needsUpdate = true;
  }, [list]);

  const last = useRef(-1);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const m = ref.current!, f = frame.current.floor;
    if (f === last.current) return;
    last.current = f;
    list.forEach((p, i) => {
      const t = range(f, p.at, p.at + 0.21);
      const e = outCubic(t);
      tmp.position.set(p.x, 0.01 + (1 - e) * 0.42, p.z + (1 - e) * 0.25);
      tmp.rotation.set((1 - e) * 0.32, (1 - e) * p.yaw, 0);
      const s = smooth(range(t, 0, 0.35));
      tmp.scale.set(s, s, s * p.len * 0.9985);
      if (t === 0) tmp.scale.setScalar(0);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mats.plank, list.length]} castShadow receiveShadow frustumCulled={false} />;
}

/** Teak frame with a jaali transom: it throws the pattern across the floor. */
function WindowUnit({ frame, mats }: Props) {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const zc = (win.z0 + win.z1) / 2, w = win.z1 - win.z0, h = win.y1 - win.y0, t = 0.07, dp = 0.09;
    const tr = 1.86;
    const parts = [
      block(dp, t, w, 0.006, [0, win.y0 + t / 2, zc]),
      block(dp, t, w, 0.006, [0, win.y1 - t / 2, zc]),
      block(dp, h, t, 0.006, [0, win.y0 + h / 2, win.z0 + t / 2]),
      block(dp, h, t, 0.006, [0, win.y0 + h / 2, win.z1 - t / 2]),
      block(dp, 0.05, w, 0.006, [0, tr, zc]),
      block(dp * 0.8, tr - win.y0, 0.04, 0.005, [0, (tr + win.y0) / 2, zc - w / 6]),
      block(dp * 0.8, tr - win.y0, 0.04, 0.005, [0, (tr + win.y0) / 2, zc + w / 6]),
      block(0.3, 0.035, w + 0.1, 0.006, [0.06, win.y0 - 0.01, zc]),
    ];
    // eight-pointed star lattice
    const x0 = win.z0 + t, x1 = win.z1 - t, y0 = tr + 0.025, y1 = win.y1 - t;
    const s = new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]);
    const nx = 14, ny = 4, cx = (x1 - x0) / nx, cy = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const p = new THREE.Path();
      const R = Math.min(cx, cy) * 0.47;
      for (let k = 0; k <= 16; k++) {
        const a = (k / 16) * Math.PI * 2, rr = k % 2 ? R * 0.74 : R;
        const px = x0 + (i + 0.5) * cx + Math.cos(a) * rr, py = y0 + (j + 0.5) * cy + Math.sin(a) * rr;
        if (k) p.lineTo(px, py); else p.moveTo(px, py);
      }
      s.holes.push(p);
    }
    const jaali = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false });
    jaali.rotateY(-Math.PI / 2).translate(0.01, 0, 0);
    return merge([...parts, jaali]).translate(-W / 2 - T * 0.55, 0, 0);
  }, []);
  useFrame(() => {
    const t = smooth(range(frame.current.floor, 0.05, 0.4));
    ref.current!.visible = t > 0;
    // slides into the opening from outside
    ref.current!.position.x = (1 - t) * -0.9;
  });
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={mats.teak} castShadow receiveShadow />
    </group>
  );
}

const DAY_SKY = new THREE.Color("#dfe9ee"), EVE_SKY = new THREE.Color("#6d6a86"), LIME = new THREE.Color("#e9e6dc");
const HALL = new THREE.Color("#8c5d3a"); // the passage by lamplight

/**
 * What stands in the arch until evening: a passage with a lit end, traced inside a flat pane so that the whole of it
 * can fade and show the rooms behind.
 */
const PASSAGE = {
  vertexShader: "varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: /* glsl */ `
    varying vec3 vP; uniform vec3 uEnd; uniform float uFloor; uniform float uPlaster; uniform float uEvening; uniform float uOpen;
    void main() {
      vec3 d = normalize(vP - cameraPosition);
      float side = d.x > 0.0 ? ${(arch.x + 0.67).toFixed(2)} : ${(arch.x - 0.67).toFixed(2)};
      float tx = abs(d.x) < 1e-4 ? 1e3 : (side - vP.x) / d.x, tz = (-4.7 - vP.z) / d.z;
      float ty = abs(d.y) < 1e-4 ? 1e3 : ((d.y > 0.0 ? 2.95 : 0.0) - vP.y) / d.y;
      vec3 c = uEnd;
      if (min(tx, ty) < tz) {
        float t = min(tx, ty); vec3 p = vP + d * max(t, 0.0);
        float far = clamp((vP.z - p.z) / 2.08, 0.0, 1.0);
        if (ty < tx && d.y < 0.0) c = mix(vec3(0.2, 0.2, 0.19), vec3(0.13, 0.055, 0.025), uFloor) * (0.75 + 0.7 * far);
        else {
          c = mix(vec3(0.33, 0.33, 0.32), vec3(0.52, 0.49, 0.42), uPlaster) * (0.8 + 0.35 * far);
          float band = p.y - 2.32 - 0.42 * (p.z + 3.0);
          c += 0.38 * vec3(1.0, 0.95, 0.85) * (1.0 - uEvening) * smoothstep(0.0, 0.03, band) * (1.0 - smoothstep(0.2, 0.23, band)) * step(0.0, d.x);
        }
        c *= mix(vec3(1.0), vec3(0.34, 0.2, 0.12), uEvening);
      }
      gl_FragColor = vec4(c, 1.0 - uOpen);
      #include <colorspace_fragment>
    }`,
};

/** `through` when the rooms beyond the arch are part of the scene. */
export function Shell({ frame, mats, through = false }: Props & { through?: boolean }) {
  const deep = through ? BACK - T - ENFILADE.rooms[0].z0 : 2.4;
  const g = useShellGeometry(deep);
  const pane = useMemo(() => new THREE.ShaderMaterial({ ...PASSAGE, transparent: true, uniforms: { uEnd: { value: new THREE.Color() }, uFloor: { value: 0 }, uPlaster: { value: 0 }, uEvening: { value: 0 }, uOpen: { value: 0 } } }), []);
  const paneMesh = useRef<THREE.Mesh>(null);
  const sky = useRef<THREE.MeshBasicMaterial>(null);
  const end = useRef<THREE.MeshBasicMaterial>(null);
  const above = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const f = frame.current;
    // on upright screens the page shows above the room, behind the heading
    above.current!.visible = !isTall();
    mats.wall.shell.uSpread.value = f.plaster;
    sky.current!.color.lerpColors(DAY_SKY, EVE_SKY, f.evening);
    const u = (paneMesh.current?.material as THREE.ShaderMaterial | undefined)?.uniforms;
    const glow = u ? (u.uEnd.value as THREE.Color) : end.current!.color;
    glow.copy(LIME).multiplyScalar(lerp(0.93, 1, f.evening)).lerp(HALL, f.evening);
    if (!u) return;
    u.uFloor.value = range(f.floor, 0.7, 0.95);
    u.uPlaster.value = range(f.plaster, 0.7, 0.95);
    u.uEvening.value = f.evening;
    u.uOpen.value = f.open;
    paneMesh.current!.visible = f.open < 1;
  });
  return (
    <group>
      <mesh geometry={g.walls} material={mats.wall} castShadow receiveShadow />
      <mesh geometry={g.slab} material={mats.slab} receiveShadow />
      <mesh geometry={g.cut} material={mats.cut} />
      <mesh ref={above} geometry={g.above} material={mats.cut} />
      {through ? <mesh ref={paneMesh} material={pane} position={[g.end.x, 1.5, g.end.z]}><planeGeometry args={[g.end.w, 3.6]} /></mesh> : <mesh position={[g.end.x, 1.5, g.end.z]}>
        <planeGeometry args={[g.end.w, 3.6]} />
        <meshBasicMaterial ref={end} toneMapped={false} />
      </mesh>}
      <mesh position={[-W / 2 - 1.2, 1.6, -5.95]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[16, 4.5]} />
        <meshBasicMaterial ref={sky} toneMapped={false} />
      </mesh>
      {/* keeps the sun from leaking in through the cut-away side */}
      <mesh position={[-W / 2 - T, 5, FRONT + 4]} castShadow>
        <boxGeometry args={[0.05, 12, 8]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <Planks frame={frame} mats={mats} deep={deep} />
      <WindowUnit frame={frame} mats={mats} />
    </group>
  );
}
