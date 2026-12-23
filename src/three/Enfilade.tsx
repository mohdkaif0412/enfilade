"use client";
import { useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { ENFILADE as E, ROOM, type RoomFrame } from "./frame";
import { archPath, block, cushion, lathe, merge, type V3 } from "./geometry";
import type { RoomMaterials } from "./materials";
import { chairGeometry, lampGeometry, sofaGeometry } from "./pieces";

/**
 * The three rooms beyond the living room, their doorways in line with its arch.
 * They are lit in the shader, one lamp each plus morning sun in the last, so they add no lights to the main scene.
 */
const X = ROOM.arch.x, X0 = X - E.w / 2, X1 = X + E.w / 2, H = ROOM.h, T = ROOM.wall;
const [A, B, C] = E.rooms;
const END = C.z1;
const FLOORS = { a: "/textures/terrazzo_diff.webp", b: "/textures/terracotta_diff.webp", c: "/textures/oak_veneer_01_diff.webp", teak: "/textures/teak_veneer_diff.webp", weave: "/textures/rough_linen_tint.webp" };
const f = (n: number) => n.toFixed(3);
const v3 = (hex: string) => { const c = new THREE.Color(hex); return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`; };
const at = (p: V3) => `vec3(${p.map(f).join(", ")})`;

const LAMPS: V3[] = [[X - 1.3, 1.72, (A.z0 + A.z1) / 2 - 0.1], [X + 1.72, 1.42, B.z1 + 0.75], [X + 1.35, 2.02, C.z0 - 1.5]];

const LIGHT = /* glsl */ `
varying vec3 vP; varying vec3 vN;
int roomOf(float z) { return z > ${f((A.z1 + B.z0) / 2)} ? 0 : z > ${f((B.z1 + C.z0) / 2)} ? 1 : 2; }
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3.0 - 2.0 * k);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), k.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), k.x), k.y); }
/** Morning sun through the panes of the last window, traced back to the window plane. */
float sunPatch(vec3 p) {
  vec3 d = vec3(0.22, -0.5, 1.0);
  vec2 q = p.xy - d.xy * (p.z - ${f(END)}) - vec2(${f(X)}, 0.0);
  float soft = 0.012 + 0.02 * (p.z - ${f(END)});
  float r = ${f(E.window.w / 2)}, s = ${f(E.window.spring)};
  float edge = q.y < s ? r - abs(q.x) : r - length(q - vec2(0.0, s));
  float pane = smoothstep(-soft, soft, edge) * smoothstep(-soft, soft, q.y - 0.06);
  float bar = min(abs(abs(q.x) - r / 3.0), abs(mod(q.y + 0.27, 0.65) - 0.325));
  return pane * smoothstep(0.02 - soft, 0.02 + soft, bar);
}
vec3 roomLight(vec3 p, vec3 n) {
  int r = roomOf(p.z + n.z * 0.12);
  vec3 lamp = r == 0 ? ${at(LAMPS[0])} : r == 1 ? ${at(LAMPS[1])} : ${at(LAMPS[2])};
  vec3 amb = r == 0 ? vec3(0.36, 0.33, 0.28) : r == 1 ? vec3(0.42, 0.36, 0.30) : vec3(0.40, 0.42, 0.46);
  float power = r == 0 ? 3.4 : r == 1 ? 2.3 : 0.9;
  vec3 l = lamp - p; float d2 = dot(l, l);
  float wrap = max(0.0, (dot(n, l / sqrt(d2)) + 0.25) / 1.25);
  vec3 c = amb * (0.86 + 0.14 * n.y) + vec3(1.0, 0.82, 0.6) * power * wrap / (0.55 + d2);
  if (r == 2) {
    vec3 w = vec3(${f(X)}, 1.5, ${f(END)}) - p; float w2 = dot(w, w);
    c += vec3(1.0, 0.95, 0.84) * 2.6 * max(0.0, (dot(n, w / sqrt(w2)) + 0.2) / 1.2) / (0.9 + w2);
    c += vec3(1.0, 0.86, 0.66) * 1.9 * sunPatch(p) * max(0.0, dot(n, normalize(vec3(-0.22, 0.5, -1.0))) + 0.12);
  }
  return c;
}`;

function light(m: THREE.MeshBasicMaterial, colour: string, uniforms: Record<string, THREE.IUniform> = {}, head = "") {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vN;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${LIGHT}\n${head}`)
      .replace("vec3 outgoingLight = reflectedLight.indirectDiffuse;", `vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);\nvec3 outgoingLight = vec3(0.0);\n${colour}`);
  };
  m.customProgramCacheKey = () => colour.length + head;
  return m;
}

/** Everything that stands in the rooms: cloth, wood, brass, leaves. */
const thing = (o: THREE.MeshBasicMaterialParameters, metal = 0) =>
  light(new THREE.MeshBasicMaterial(o), `
    outgoingLight = diffuseColor.rgb * roomLight(vP, n);
    if (uMetal > 0.0) {
      vec3 r = reflect(normalize(vP - cameraPosition), n);
      float sky = smoothstep(-0.3, 0.9, r.y) * 0.7 + pow(max(0.0, r.x * 0.6 + r.y * 0.5), 6.0) * 1.6;
      outgoingLight = diffuseColor.rgb * (roomLight(vP, n) * 0.45 + sky * vec3(0.95, 0.8, 0.6));
    }`, { uMetal: { value: metal } }, "uniform float uMetal;");

function useThings() {
  const tex = useTexture(FLOORS);
  const gl = useThree((s) => s.gl);
  const set = useMemo(() => {
    for (const t of Object.values(tex)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
    const shell = light(new THREE.MeshBasicMaterial(), `
      int r = roomOf(vP.z + n.z * 0.12);
      float inside = r == 0 ? min(${f(A.z0)} - vP.z, vP.z - ${f(A.z1)}) : r == 1 ? min(${f(B.z0)} - vP.z, vP.z - ${f(B.z1)}) : min(${f(C.z0)} - vP.z, vP.z - ${f(C.z1)});
      vec2 w = abs(n.x) > 0.6 ? vP.zy : vP.xy;
      float mottle = 0.9 + 0.2 * (0.6 * vn2(w * 1.4 + 3.0) + 0.4 * vn2(w * 5.0));
      vec3 lime = ${v3("#e9e0cd")};
      vec3 col = r == 0 ? ${v3("#6d7d70")} : r == 1 ? mix(${v3("#d3a992")}, ${v3("#a5705a")}, 1.0 - smoothstep(1.03, 1.036, vP.y)) : ${v3("#73819a")};
      col *= mottle;
      if (n.y < -0.6) col = lime * mottle;
      if (inside < 0.003 && abs(n.z) < 0.6 && abs(vP.x - ${f(X)}) < 1.2) col = lime * mottle; // the depth of each doorway
      if (n.y > 0.6) {
        if (r == 0) col = texture2D(uA, vP.xz / 1.3).rgb;
        else if (r == 1) col = texture2D(uB, vP.xz / 1.2).rgb;
        else {
          float k = floor(vP.x / 0.16), u = fract(vP.x / 0.16), v = fract(vP.z / 1.7 + h2(vec2(k, 3.0)));
          col = texture2D(uC, vec2(vP.z * 0.8 + k * 0.37, vP.x * 0.8)).rgb * (0.86 + 0.24 * h2(vec2(k, floor(vP.z / 1.7 + h2(vec2(k, 3.0))))));
          col *= 0.55 + 0.45 * smoothstep(0.0, 0.02, min(min(u, 1.0 - u), min(v, 1.0 - v) * 8.0));
        }
      }
      // darker where surfaces meet, standing in for bounced light
      float ao = 1.0;
      if (abs(n.x) < 0.5) ao *= (1.0 - 0.36 * exp(-(vP.x - ${f(X0)}) / 0.3)) * (1.0 - 0.36 * exp(-(${f(X1)} - vP.x) / 0.3));
      if (abs(n.y) < 0.5) ao *= (1.0 - 0.36 * exp(-max(vP.y, 0.0) / 0.26)) * (1.0 - 0.3 * exp(-(${f(H)} - vP.y) / 0.3));
      if (abs(n.z) < 0.5 && inside > 0.003) ao *= 1.0 - 0.36 * exp(-max(inside, 0.0) / 0.3);
      outgoingLight = col * ao * roomLight(vP, n);`,
      { uA: { value: tex.a }, uB: { value: tex.b }, uC: { value: tex.c } }, "uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uC;");
    const cloth = (color: string) => thing({ color, map: tex.weave });
    return {
      shell,
      teak: thing({ color: "#cdbba6", map: tex.teak }), oak: thing({ color: "#e2d8c8", map: tex.c }),
      linen: cloth("#f3ead8"), white: cloth("#fbf8f0"), green: cloth("#6f8673"), rust: cloth("#b57a63"), ochre: cloth("#c9a76c"), ink: cloth("#4e6383"),
      brass: thing({ color: "#d2a552" }, 1), clay: thing({ color: "#c27a58" }), paper: thing({ color: "#efe7d6" }),
      glow: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffdfae").multiplyScalar(1.5), side: THREE.DoubleSide }),
      day: new THREE.MeshBasicMaterial({ color: "#e9e6dc", toneMapped: false }),
    };
  }, [tex]);
  // upload now, behind the loader, so walking in never stutters
  useEffect(() => { for (const t of Object.values(tex)) gl.initTexture(t); }, [gl, tex]);
  return set;
}

function useGeometry() {
  return useMemo(() => {
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    /** A wall across the line of rooms, with a doorway at its centre. */
    const across = (z: number, w: number, spring: number, square = false) => {
      const s = new THREE.Shape(), a = X - w / 2, b = X + w / 2;
      s.moveTo(X0, 0); s.lineTo(a, 0);
      if (square) { s.lineTo(a, spring); s.lineTo(b, spring); } else { s.lineTo(a, spring); s.absarc(X, spring, w / 2, Math.PI, 0, true); }
      s.lineTo(b, 0); s.lineTo(X1, 0); s.lineTo(X1, H); s.lineTo(X0, H); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, z - T);
    };
    const long = A.z0 - END, mid = (A.z0 + END) / 2, { w: ww, spring: ws } = E.window;
    const shell = merge([
      box(0.1, H, long, X0 - 0.05, H / 2, mid), box(0.1, H, long, X1 + 0.05, H / 2, mid),
      box(E.w, 0.1, long, X, H + 0.05, mid), box(E.w, 0.1, long + T, X, -0.05, mid - T / 2),
      across(A.z1, ROOM.arch.w, 2.28, true), across(B.z1, ROOM.arch.w, ROOM.arch.spring), across(END, ww, ws),
    ]);
    // timber lining for the square doorway
    const dw = ROOM.arch.w / 2, dz = A.z1 - T / 2;
    const lining = merge([
      ...[-1, 1].map((s) => block(0.045, 2.28, T + 0.05, 0.004, [X + s * (dw - 0.02), 1.14, dz])),
      block(dw * 2, 0.045, T + 0.05, 0.004, [X, 2.26, dz]),
      ...[-1, 1].map((s) => block(0.1, 2.38, 0.03, 0.006, [X + s * (dw + 0.04), 1.19, A.z1 + 0.012])),
      block(dw * 2 + 0.18, 0.1, 0.03, 0.006, [X, 2.33, A.z1 + 0.012]),
    ]);
    const r = ww / 2, zf = END - T / 2;
    const frame = new THREE.Shape();
    archPath(frame, X, ww, 0.0, ws);
    frame.holes.push(archPath(new THREE.Path(), X, ww - 0.12, 0.06, ws - 0.06));
    const windowG = merge([
      new THREE.ExtrudeGeometry(frame, { depth: 0.06, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, zf - 0.03),
      ...[-1, 1].map((s) => block(0.035, ws + r * 0.93, 0.04, 0.004, [X + (s * r) / 3, (ws + r * 0.93) / 2, zf])),
      ...[0.65, 1.3, 1.95].map((y) => block(ww - 0.1, 0.035, 0.04, 0.004, [X, y, zf])),
    ]);

    // dining room
    const top = merge([block(0.86, 0.035, 1.7, 0.01, [0, 0.735, 0]), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => block(0.055, 0.72, 0.055, 0.008, [sx * 0.35, 0.36, sz * 0.74])))]);
    const seat = merge([
      block(0.44, 0.03, 0.44, 0.01, [0, 0.45, 0]),
      ...[-1, 1].flatMap((s) => [block(0.035, 0.45, 0.035, 0.006, [s * 0.19, 0.225, 0.19]), block(0.035, 0.84, 0.035, 0.006, [s * 0.19, 0.42, -0.19])]),
      ...[0.58, 0.82].map((y) => block(0.4, 0.05, 0.022, 0.006, [0, y, -0.19])),
    ]);
    const chairBack = block(0.35, 0.2, 0.008, 0.002, [0, 0.7, -0.19]);
    const board = merge([block(0.42, 0.56, 1.7, 0.008, [0, 0.46, 0]), ...[-1, 1].map((s) => block(0.36, 0.18, 0.05, 0.006, [0, 0.09, s * 0.7]))]);
    const doors = merge([-1, 0, 1].map((i) => block(0.012, 0.46, 0.5, 0.004, [-0.214, 0.46, i * 0.55])));
    const knobs = merge([-1, 0, 1].map((i) => new THREE.SphereGeometry(0.014, 12, 8).translate(-0.232, 0.5, i * 0.55 + 0.18)));
    const bowl = lathe([[0, 0], [0.07, 0], [0.09, 0.012], [0.17, 0.075], [0.18, 0.1], [0.172, 0.1], [0.16, 0.078], [0.08, 0.02], [0, 0.016]]);
    const jar = lathe([[0, 0], [0.06, 0], [0.095, 0.07], [0.1, 0.13], [0.07, 0.21], [0.038, 0.25], [0.045, 0.29], [0.036, 0.29], [0.03, 0.25], [0, 0.24]]);
    const picture = (w: number, h: number) => ({ rim: merge([block(0.025, h, 0.03, 0.004, [0, 0, -w / 2]), block(0.025, h, 0.03, 0.004, [0, 0, w / 2]), block(0.025, 0.03, w + 0.03, 0.004, [0, h / 2, 0]), block(0.025, 0.03, w + 0.03, 0.004, [0, -h / 2, 0])]), sheet: block(0.008, h, w, 0.002) });

    // bedroom
    const bed = merge([block(2.05, 0.2, 1.7, 0.02, [0, 0.2, 0]), block(0.05, 0.95, 1.8, 0.012, [-1.03, 0.52, 0]), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => block(0.06, 0.12, 0.06, 0.006, [sx * 0.9, 0.06, sz * 0.72])))]);
    return {
      shell, lining, windowG, top, seat, chairBack, board, doors, knobs, bowl, jar,
      art: picture(0.62, 0.82), art2: picture(0.46, 0.6), dot: new THREE.CylinderGeometry(0.17, 0.17, 0.004, 40).rotateZ(Math.PI / 2), slab: block(0.004, 0.3, 0.5, 0.001),
      shelf: block(0.24, 0.035, 1.5, 0.006), bed, mattress: cushion(1.95, 0.22, 1.62, 0.07, 0.015, 2), cover: cushion(1.15, 0.07, 1.74, 0.03, 0.012, 5), pillow: cushion(0.42, 0.16, 0.68, 0.07, 0.05, 1), small: cushion(0.2, 0.34, 0.46, 0.07, 0.04, 3),
      stool: merge([block(0.42, 0.04, 0.42, 0.01, [0, 0.44, 0]), ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => block(0.04, 0.42, 0.04, 0.006, [sx * 0.16, 0.21, sz * 0.16])))]),
      cord: new THREE.CylinderGeometry(0.004, 0.004, 1.4, 6).translate(0, 0.7, 0), lantern: new THREE.SphereGeometry(0.27, 40, 28).scale(1, 0.82, 1),
      sofa: sofaGeometry(), chair: chairGeometry(), lamp: lampGeometry(),
    };
  }, []);
}

/** A loaded model, relit to match these rooms. */
function Model({ src, height, position, turn = 0 }: { src: string; height: number; position: V3; turn?: number }) {
  const { scene } = useGLTF(`/models/${src}.glb`, false, true);
  const { object, scale } = useMemo(() => {
    const o = scene.clone(true), box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3());
    o.position.set(-c.x, -box.min.y, -c.z);
    o.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const was = m.material as THREE.MeshStandardMaterial;
      m.material = thing({ color: was.color, map: was.map, alphaTest: was.alphaTest || (was.transparent ? 0.5 : 0), side: was.side }, was.metalness > 0.6 && !was.map ? 1 : 0);
      m.castShadow = m.receiveShadow = false;
    });
    return { object: o, scale: height / (box.max.y - box.min.y) };
  }, [scene, height]);
  return <group position={position} rotation-y={turn} scale={scale}><primitive object={object} /></group>;
}

export function Enfilade({ frame, mats }: { frame: RefObject<RoomFrame>; mats: RoomMaterials }) {
  const root = useRef<THREE.Group>(null);
  const m = useThings(), g = useGeometry();
  const caneMat = useMemo(() => thing({ map: mats.cane.map, alphaTest: 0.45, side: THREE.DoubleSide }), [mats]);
  const rugMat = useMemo(() => thing({ map: mats.rug.map }), [mats]);
  useFrame(() => { root.current!.visible = frame.current.open > 0; });

  const shade = (p: V3, w: number, d: number, o = 0.6) => (
    <mesh position={[p[0], 0.006, p[2]]} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color="#160f0a" map={mats.contact} transparent depthWrite={false} opacity={o} />
    </mesh>
  );
  const [la, lb, lc] = LAMPS, za = la[2], zb = (B.z0 + B.z1) / 2, zc = C.z0 - 2.05;
  const table: V3 = [la[0], 0, za], side: V3 = [X1 - 0.24, 0, za - 0.1], sofa: V3 = [X0 + 0.52, 0, zb], bed: V3 = [X0 + 1.08, 0, zc];
  return (
    <group ref={root} visible={false}>
      <mesh geometry={g.shell} material={m.shell} />
      <mesh geometry={g.lining} material={m.teak} />
      <mesh geometry={g.windowG} material={m.oak} />
      <mesh position={[X, 1.5, END - T - 0.4]} material={m.day}><planeGeometry args={[5, 5]} /></mesh>

      {/* first room: green, for eating */}
      {shade(table, 1.7, 2.6, 0.55)}
      <mesh geometry={g.top} material={m.teak} position={table} />
      {([[0.62, 0.42, -1], [0.62, -0.42, -1], [-0.62, 0.42, 1], [-0.62, -0.42, 1]] as const).map(([dx, dz, s], i) => (
        <group key={i} position={[table[0] + dx, 0, table[2] + dz]} rotation-y={(s * Math.PI) / 2 + (i - 1.5) * 0.05}>
          <mesh geometry={g.seat} material={m.teak} /><mesh geometry={g.chairBack} material={m.linen} />
        </group>
      ))}
      <mesh geometry={g.bowl} material={m.clay} position={[table[0] + 0.05, 0.753, table[2] - 0.1]} />
      <mesh geometry={g.jar} material={m.paper} position={[table[0] - 0.08, 0.753, table[2] + 0.48]} scale={0.8} />
      <group position={la}>
        <mesh geometry={g.lamp.dome} material={m.brass} />
        <mesh geometry={g.lamp.dome} material={m.glow} scale={0.97} position={[0, -0.006, 0]} />
        <mesh geometry={g.cord} material={m.brass} position={[0, 0.2, 0]} />
      </group>
      {shade(side, 0.9, 2.1, 0.6)}
      <group position={side}>
        <mesh geometry={g.board} material={m.teak} /><mesh geometry={g.doors} material={m.oak} /><mesh geometry={g.knobs} material={m.brass} />
        <mesh geometry={g.jar} material={m.clay} position={[0, 0.74, -0.55]} scale={1.15} />
        <mesh geometry={g.jar} material={m.paper} position={[-0.02, 0.74, -0.25]} scale={0.7} />
      </group>
      <group position={[X + 1.36, 1.72, A.z1 + 0.02]} rotation-y={Math.PI / 2}>
        <mesh geometry={g.art.rim} material={m.oak} /><mesh geometry={g.art.sheet} material={m.paper} />
        <mesh geometry={g.dot} material={m.rust} position={[-0.008, 0.1, 0]} /><mesh geometry={g.slab} material={m.ochre} position={[-0.007, -0.24, 0]} />
      </group>
      <Model src="potted_plant_02" height={1.05} position={[X1 - 0.5, 0, A.z1 + 0.5]} turn={0.7} />
      {shade([X1 - 0.5, 0, A.z1 + 0.5], 0.9, 0.9)}

      {/* second room: terracotta, for sitting */}
      {shade(sofa, 1.7, 3.1, 0.65)}
      <group position={sofa} rotation-y={Math.PI / 2}>
        <mesh geometry={g.sofa.frameG} material={m.teak} />
        {g.sofa.seat.map((s, i) => <mesh key={i} geometry={s} material={m.linen} />)}
        {g.sofa.back.map((s, i) => <mesh key={i} geometry={s} material={m.linen} />)}
        <mesh geometry={g.sofa.pillow} material={m.green} position={[-0.79, 0.665, -0.04]} rotation={[-0.3, 0.22, 0.05]} />
        <mesh geometry={g.sofa.pillow} material={m.ochre} position={[0.78, 0.665, -0.03]} rotation={[-0.3, -0.26, -0.04]} />
      </group>
      <mesh position={[X + 0.05, 0.009, zb]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={rugMat}><planeGeometry args={[2.6, 1.65]} /></mesh>
      {[1.35, 1.85].map((y, i) => (
        <group key={y} position={[X1 - 0.12, y, zb + 0.35]}>
          <mesh geometry={g.shelf} material={m.teak} />
          <mesh geometry={g.jar} material={i ? m.green : m.paper} position={[-0.01, 0.018, -0.5 + i * 0.35]} scale={0.95 - i * 0.2} />
          <mesh geometry={i ? g.jar : g.bowl} material={i ? m.paper : m.brass} position={[-0.01, 0.018, 0.05 + i * 0.2]} scale={0.62} />
          <mesh geometry={g.jar} material={m.ink} position={[-0.01, 0.018, 0.5]} scale={0.6 + i * 0.15} />
        </group>
      ))}
      <group position={[lb[0], 0, lb[2]]}>
        <mesh geometry={g.lamp.floor} material={m.brass} /><mesh geometry={g.lamp.shade} material={m.glow} />
      </group>
      {shade([lb[0], 0, lb[2]], 0.6, 0.6, 0.5)}
      <Model src="potted_plant_01" height={1.5} position={[X0 + 0.45, 0, B.z1 + 0.45]} turn={1.2} />
      {shade([X0 + 0.45, 0, B.z1 + 0.45], 0.8, 0.8)}

      {/* third room: ink blue, for sleeping, with the morning at its window */}
      {shade(bed, 2.8, 2.5, 0.6)}
      <group position={bed}>
        <mesh geometry={g.bed} material={m.oak} />
        <mesh geometry={g.mattress} material={m.white} position={[0.02, 0.4, 0]} />
        <mesh geometry={g.cover} material={m.rust} position={[0.44, 0.52, 0]} />
        {[-0.4, 0.4].map((z) => <mesh key={z} geometry={g.pillow} material={m.white} position={[-0.68, 0.6, z]} rotation-z={0.25} />)}
        <mesh geometry={g.small} material={m.ochre} position={[-0.42, 0.68, 0]} rotation-z={0.35} />
      </group>
      <group position={[X0 + 0.35, 0, zc + 1.2]}><mesh geometry={g.stool} material={m.oak} /><mesh geometry={g.jar} material={m.clay} position={[0, 0.46, 0]} scale={0.85} /></group>
      <group position={[X + 1.35, 0, C.z0 - 2.4]} rotation-y={-1.0}><mesh geometry={g.chair.wood} material={m.oak} /><mesh geometry={g.chair.cane} material={caneMat} /></group>
      {shade([X + 1.35, 0, C.z0 - 2.4], 1.1, 1.1, 0.5)}
      <group position={lc}><mesh geometry={g.lantern} material={m.glow} /><mesh geometry={g.cord} material={m.brass} position={[0, 0.2, 0]} /></group>
      <group position={[X0 + 0.02, 1.62, zc]}><mesh geometry={g.art2.rim} material={m.oak} /><mesh geometry={g.art2.sheet} material={m.paper} /></group>
      <Model src="potted_plant_02" height={0.95} position={[X1 - 0.5, 0, END + 0.5]} turn={2.4} />
      {shade([X1 - 0.5, 0, END + 0.5], 0.8, 0.8)}
    </group>
  );
}
