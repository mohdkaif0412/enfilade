"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { isTall } from "@/lib/device";
import type { Tex } from "./assets";
import { LAMP_AT, baked, type Rig } from "./baked";
import { ENFILADE, ROOM, lerp, outCubic, range, smooth, type RoomFrame } from "./frame";
import { block, merge, rng } from "./geometry";
import { surfaces } from "./surfaces";

const { w: W, d: D, h: H, wall: T, arch } = ROOM;
const BACK = -D / 2, FRONT = D / 2, FAR = ENFILADE.rooms[0].z0;
const UP = 0.02;

type Props = { sofa?: RefObject<THREE.Color | null>; frame: RefObject<RoomFrame>; rig: Rig; tex: Tex; scene: THREE.Object3D };

/** When each piece arrives within the furnishing phase, and from how high. */
const ARRIVE: Record<string, [from: number, to: number, drop: number]> = {
  curtains: [0.02, 0.34, 0], sofa_frame: [0.12, 0.38, 0.186], sofa_seat_0: [0.24, 0.47, 0.161], sofa_seat_1: [0.29, 0.51, 0.161], sofa_back_0: [0.33, 0.55, 0.161], sofa_back_1: [0.38, 0.59, 0.161],
  table_legs: [0.3, 0.52, 0.174], table_top: [0.36, 0.58, 0.174], frames: [0.44, 0.66, 0.062], chair: [0.46, 0.73, 0.211], sofa_pillow_0: [0.5, 0.71, 0.149], sofa_pillow_1: [0.54, 0.75, 0.149], sofa_pillow_2: [0.57, 0.78, 0.149], sofa_throw: [0.61, 0.82, 0.087],
  lamp: [0.56, 0.82, 0], books: [0.62, 0.8, 0.124], bowl: [0.67, 0.85, 0.124], pot: [0.7, 0.88, 0.124], sconce: [0.68, 0.88, 0], plant_a: [0.7, 0.94, 0.05], plant_b: [0.74, 0.98, 0.05], vase: [0.76, 0.94, 0.074],
};
/** Large pieces bring their shadow with them: x, z, reach, and whose arrival to follow. */
const SHADOWS: [number, number, number, string][] = [[-0.98, -1.42, 1.5, "sofa_frame"], [-0.62, -0.12, 0.85, "table_top"], [1.02, 0.12, 0.75, "chair"], [-2.3, -1.56, 0.4, "lamp"], [2.3, -1.32, 0.6, "plant_a"], [-2.24, 1.42, 0.6, "plant_b"]];

const DAY = { amb: new THREE.Color(2.75, 2.56, 2.24), sun: new THREE.Color(9, 6.7, 4.3) };
const EVE = { amb: new THREE.Color(0.1, 0.125, 0.185), sun: new THREE.Color(0, 0, 0) };
const WARM = new THREE.Color(1, 0.6, 0.3), SPILL = new THREE.Color(1, 0.74, 0.5);

/** The one place that decides how bright each layer is. */
export function useLightLevels(frame: RefObject<RoomFrame>, rig: Rig) {
  useFrame(() => {
    const f = frame.current, e = f.evening, gone = smooth(range(e, 0, 0.72));
    rig.uAmb.value.lerpColors(DAY.amb, EVE.amb, e);
    rig.uSun.value.lerpColors(DAY.sun, EVE.sun, gone);
    // the last sun is lower and redder
    rig.uSun.value.g *= 1 - 0.28 * e; rig.uSun.value.b *= 1 - 0.6 * e;
    const on = lampsOn(f.lamps);
    rig.uFloorLamp.value.copy(WARM).multiplyScalar(2.3 * on[0]);
    rig.uPendant.value.copy(WARM).multiplyScalar(2.7 * on[1]);
    rig.uSconce.value.copy(WARM).multiplyScalar(2.4 * on[2]);
    rig.uSpill.value.copy(SPILL).multiplyScalar(0.55 * f.open);
    rig.uDusk.value = e;
    rig.uSpread.value = f.plaster; rig.uWindow.value = smooth(range(f.floor, 0.05, 0.4)); rig.uFurnish.value = f.furnish;
    const come = (n: string) => { const [a, b] = ARRIVE[n]; return smooth(range(f.furnish, a + (b - a) * 0.3, b)); };
    rig.uHung.value.set(come("frames"), come("sconce"));
    SHADOWS.forEach(([x, z, r, who], i) => { rig.uPieces.value[i].set(x, z, r, come(who)); });
  }, -0.5);
}
/** Standing lamp, then the pendant, then the wall light. */
export const lampsOn = (t: number) => [0, 1, 2].map((i) => smooth(range(t, i * 0.27, i * 0.27 + 0.4)));

function Furnishing({ frame, rig, tex, scene, sofa }: Props) {
  const { root, nodes, lamps, made } = useMemo(() => {
    const root = new THREE.Group(), set = surfaces(tex, rig), nodes: Record<string, { o: THREE.Object3D; home: THREE.Matrix4; pivot: THREE.Vector3; show: number }> = {};
    for (const src of [...scene.children]) {
      const o = src.clone(true); set.dress(o, o.name); o.updateMatrix(); o.matrixAutoUpdate = false;
      nodes[o.name] = { o, home: o.matrix.clone(), pivot: new THREE.Vector3(...((src.userData.pivot as number[]) ?? [0, 0, 0])), show: 1 };
      const node = nodes[o.name];
      const meshes: THREE.Mesh[] = [];
      o.traverse((m) => { if (m instanceof THREE.Mesh) meshes.push(m); });
      for (const m of meshes) fades(m, node);
      root.add(o);
    }
    nodes.floor.o.matrix.setPosition(nodes.floor.o.position.clone().setY(nodes.floor.o.position.y - UP));
    return { root, nodes, lamps: set.lamps, made: set.made };
  }, [scene, tex, rig]);
  useLayoutEffect(() => { if (sofa) sofa.current = made.get("sofa")!.uniforms.uColor.value as THREE.Color; }, [sofa, made]);
  const roll = useMemo(() => ({ uRoll: { value: 1 }, uRugAt: { value: new THREE.Vector3(-0.5, UP, -0.02) } }), []);
  useLayoutEffect(() => {
    for (const [k, m] of made) if (k.endsWith(":rug")) { m.defines.RUG = ""; Object.assign(m.uniforms, roll); m.needsUpdate = true; }
  }, [made, roll]);
  const tmp = useMemo(() => ({ a: new THREE.Matrix4(), b: new THREE.Matrix4() }), []);
  const place = (name: string, y: number, s: THREE.Vector3Like) => {
    const n = nodes[name], p = n.pivot;
    n.o.visible = s.x > 0 && s.y > 0;
    n.o.matrix.copy(tmp.a.makeTranslation(p.x, p.y + y, p.z)).multiply(tmp.b.makeScale(s.x, s.y, s.z)).multiply(tmp.b.makeTranslation(-p.x, -p.y, -p.z)).multiply(n.home);
    n.o.matrixWorldNeedsUpdate = true;
  };
  useFrame(() => {
    const f = frame.current;
    for (const [name, [a, b, drop]] of Object.entries(ARRIVE)) {
      if (!nodes[name]) continue;
      const t = range(f.furnish, a, b), land = outCubic(t), s = t > 0 ? lerp(0.955, 1, land) : 0;
      nodes[name].show = smooth(range(t, 0, 0.42));
      nodes[name].o.traverse((m) => m.userData.fade?.(nodes[name].show < 1));
      if (name === "curtains") place(name, 0, { x: t > 0 ? 1 : 0, y: Math.max(0.001, smooth(t)), z: 1 });
      else place(name, (1 - land) * drop, { x: s, y: s, z: s });
    }
    const down = smooth(range(f.furnish, 0.62, 0.92));
    place("pendant", lerp(ROOM.h + 0.1 - 1.72, 0, down), { x: down > 0 ? 1 : 0, y: 1, z: 1 });
    const board = smooth(range(f.plaster, 0.72, 0.95));
    place("skirting", (1 - board) * -0.1, { x: board > 0 ? 1 : 0, y: 1, z: 1 });
    const win = smooth(range(f.floor, 0.05, 0.4)), w = nodes.window; // slides into the opening from outside
    w.o.visible = win > 0; w.o.matrix.makeTranslation((1 - win) * -0.9, 0, 0).multiply(w.home); w.o.matrixWorldNeedsUpdate = true;
    roll.uRoll.value = smooth(range(f.furnish, 0, 0.3)); nodes.rug.o.visible = f.furnish > 0;
    const on = lampsOn(f.lamps);
    lamps.shade.value = on[0]; lamps.enamel.value = on[1]; lamps.bulb.value = Math.max(...on);
  });
  return <primitive object={root} />;
}

/**
 * Lets a piece fade in. Materials are shared, so each mesh sets them up just before it is drawn. While it fades, its
 * depth is drawn first, so it blends with the room behind it and never with its own far side.
 */
function fades(m: THREE.Mesh, node: { show: number }) {
  const mat = m.material as THREE.ShaderMaterial, coverage = mat.alphaToCoverage;
  const show = (v: number) => { mat.uniforms.uShow.value = v; mat.uniformsNeedUpdate = true; };
  const depth = new THREE.Mesh(m.geometry, mat);
  depth.frustumCulled = m.frustumCulled; depth.renderOrder = 1; depth.visible = false;
  depth.onBeforeRender = () => { show(1); mat.colorWrite = false; };
  depth.onAfterRender = () => { mat.colorWrite = true; };
  m.add(depth);
  m.onBeforeRender = () => { show(node.show); mat.transparent = node.show < 1; mat.alphaToCoverage = coverage && node.show === 1; };
  m.onAfterRender = () => { mat.transparent = false; mat.alphaToCoverage = coverage; };
  m.userData.fade = (on: boolean) => { depth.visible = on; m.renderOrder = on ? 2 : 0; };
}

function Planks({ frame, rig, tex }: Omit<Props, "scene" | "sofa">) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => baked(rig, { kind: "plank", probes: tex.probes, wear: tex.wear_c, light: { a: tex.floor_day, b: tex.floor_eve, bare: tex.floor_bare }, map: tex.teak_c, normal: tex.teak_n, color: "#b39a82", rough: 0.4, bump: 0.45 }), [rig, tex]);
  const { geo, list } = useMemo(() => {
    const r = rng(41), pw = 0.142, out: { x: number; z: number; len: number; at: number; tone: number; yaw: number }[] = [];
    const lay = (x0: number, x1: number, zA: number, zB: number, late: number) => {
      const n = Math.round((x1 - x0) / pw), w = (x1 - x0) / n;
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5) * w;
        let z = zA, len = 0.5 + r() * 1.1;
        while (z < zB - 0.01) {
          if (zB - z - len < 0.35) len = zB - z;
          // the wave crosses from the window wall and bends as it goes
          const u = (x + W / 2) / W, v = (z - BACK) / D, run = 0.74 * u + 0.2 * v + 0.06 * Math.sin(v * 5 + u * 3);
          out.push({ x, z: z + len / 2, len, at: late || Math.max(0, run) * 0.72 + r() * 0.025, tone: r(), yaw: (r() - 0.5) * 0.24 });
          z += len; len = 1.05 + r() * 0.75;
        }
      }
    };
    lay(-W / 2, W / 2, BACK, FRONT, 0);
    lay(arch.x - arch.w / 2, arch.x + arch.w / 2, FAR, BACK, 0.7);
    const g = block(pw - 0.0025, UP, 1, 0.002), a = new Float32Array(out.length * 3);
    // each board is cut from its own part of the veneer, some of them end for end
    out.forEach((p, i) => a.set([r() * 7, Math.floor(r() * 24) * 0.157, p.len], i * 3));
    g.setAttribute("aPlank", new THREE.InstancedBufferAttribute(a, 3));
    return { geo: g, list: out };
  }, []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    list.forEach((p, i) => ref.current!.setColorAt(i, c.setHSL(0.07 + p.tone * 0.02, 0.2, 0.68 + ((p.tone * 7) % 1) * 0.3)));
    ref.current!.instanceColor!.needsUpdate = true;
  }, [list]);
  const last = useRef(-1), tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const m = ref.current!, f = frame.current.floor;
    if (f === last.current) return;
    last.current = f;
    list.forEach((p, i) => {
      const t = range(f, p.at, p.at + 0.26), e = smooth(outCubic(t)), s = smooth(range(t, 0, 0.3));
      tmp.position.set(p.x, UP / 2 + (1 - e) * 0.3, p.z + (1 - e) * 0.12);
      tmp.rotation.set((1 - e) * 0.2, (1 - e) * p.yaw, (1 - e) * -0.24);
      tmp.scale.set(s, s, s * p.len * 0.9985);
      if (t === 0) tmp.scale.setScalar(0);
      tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} frustumCulled={false} />;
}

/** The world outside the window: pale sky over soft trees, sinking to blue. */
const OUTSIDE = {
  vertexShader: "varying vec3 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
  fragmentShader: /* glsl */ `varying vec3 vP; uniform float uDusk;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float y = vP.y, tree = smoothstep(-0.25, 0.3, 1.25 + 0.75 * n(vec2(vP.z * 0.55, 2.0)) + 0.3 * n(vec2(vP.z * 1.7, 5.0)) - y);
      float leaf = 0.75 + 0.5 * n(vP.zy * 2.6);
      vec3 day = mix(vec3(0.80, 0.88, 0.91), vec3(0.47, 0.56, 0.41) * leaf, tree * 0.72), eve = mix(mix(vec3(0.075, 0.12, 0.25), vec3(0.15, 0.17, 0.28), smoothstep(2.4, 0.9, y)), vec3(0.016, 0.028, 0.05) * leaf, tree * 0.85);
      gl_FragColor = vec4(mix(day, eve, uDusk), 1.0);
      #include <colorspace_fragment>
    }`,
};
const LIME = new THREE.Color("#e9e6dc"), HALL = new THREE.Color("#8c5d3a");
/**
 * What stands in the arch until evening: a passage with a lit end, traced inside a flat pane so that the whole of it
 * can fade and show the rooms behind.
 */
const PASSAGE = {
  vertexShader: OUTSIDE.vertexShader,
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
        if (ty < tx && d.y < 0.0) c = mix(vec3(0.3, 0.3, 0.285), vec3(0.24, 0.115, 0.055), uFloor) * (0.75 + 0.7 * far);
        else {
          c = mix(vec3(0.42, 0.42, 0.40), vec3(0.60, 0.565, 0.485), uPlaster) * (0.72 + 0.45 * far);
          float band = p.y - 2.32 - 0.42 * (p.z + 3.0);
          c += 0.3 * vec3(1.0, 0.95, 0.85) * (1.0 - uEvening) * smoothstep(0.0, 0.05, band) * (1.0 - smoothstep(0.18, 0.23, band)) * step(0.0, d.x);
        }
        c *= mix(vec3(1.0), vec3(0.34, 0.2, 0.12), uEvening);
      }
      gl_FragColor = vec4(c, 1.0 - uOpen);
      #include <colorspace_fragment>
    }`,
};

function Edges({ frame, rig }: { frame: RefObject<RoomFrame>; rig: Rig }) {
  const above = useRef<THREE.Mesh>(null), pane = useRef<THREE.Mesh>(null);
  const g = useMemo(() => {
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), z = FRONT + 0.002, t = 0.012;
    // the section cut, filled solid the way an architect draws it
    return { cut: merge([box(14, H + T + 3, t, -W / 2 - 7, (H + T - 3) / 2, z), box(14, H + T + 3, t, W / 2 + 7, (H + T - 3) / 2, z), box(W + 0.1, T, 0.05, 0, H + T / 2, FRONT + 0.025) /* covers the ends of the walls */, box(W, 3, t, 0, -1.5, z)]), above: box(W + 28, 6, t, 0, H + T + 3, z) };
  }, []);
  const mats = useMemo(() => ({
    cut: new THREE.MeshBasicMaterial({ color: "#2c3a33", toneMapped: false }), sky: new THREE.ShaderMaterial({ ...OUTSIDE, uniforms: { uDusk: { value: 0 } } }),
    pane: new THREE.ShaderMaterial({ ...PASSAGE, uniforms: { uEnd: { value: new THREE.Color() }, uFloor: { value: 0 }, uPlaster: { value: 0 }, uEvening: { value: 0 }, uOpen: { value: 0 } } }),
  }), []);
  const sky = useRef<THREE.Mesh>(null);
  // drawn with the solid things, so a chair fading in front of the arch blends over it
  const blend = useMemo(() => ({ onBeforeRender: () => { mats.pane.transparent = true; }, onAfterRender: () => { mats.pane.transparent = false; } }), [mats]);
  useFrame(() => {
    const f = frame.current, u = (pane.current!.material as THREE.ShaderMaterial).uniforms;
    // on upright screens the page shows above the room, behind the heading
    above.current!.visible = !isTall();
    (sky.current!.material as THREE.ShaderMaterial).uniforms.uDusk.value = f.evening;
    (u.uEnd.value as THREE.Color).copy(LIME).multiplyScalar(lerp(0.93, 1, f.evening)).lerp(HALL, f.evening);
    u.uFloor.value = range(f.floor, 0.7, 0.95); u.uPlaster.value = range(f.plaster, 0.7, 0.95); u.uEvening.value = f.evening; u.uOpen.value = f.open * smooth(rig.beyond.at);
    pane.current!.visible = f.open * rig.beyond.at < 1;
  });
  return (
    <>
      <mesh geometry={g.cut} material={mats.cut} />
      <mesh ref={above} geometry={g.above} material={mats.cut} />
      <mesh ref={pane} {...blend} renderOrder={0.5} material={mats.pane} position={[arch.x, 1.5, FAR + 0.02]}><planeGeometry args={[1.44, 3.6]} /></mesh>
      <mesh ref={sky} material={mats.sky} position={[-W / 2 - 1.6, 1.6, -4.5]} rotation-y={Math.PI / 2}><planeGeometry args={[18, 6]} /></mesh>
    </>
  );
}

function haloTexture() {
  const S = 128, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d")!, img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const r = Math.min(1, Math.hypot(i - S / 2 + 0.5, j - S / 2 + 0.5) / (S / 2)), v = (1 - r) ** 3.2, k = (j * S + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}
/** Bloom, but only where there is a lamp: a soft halo in front of each one. Costs three small quads. */
export function Halos({ at, level }: { at: { p: readonly number[]; size: number; k: number }[]; level: (i: number) => number }) {
  const tex = useMemo(() => haloTexture(), []), refs = useRef<(THREE.SpriteMaterial | null)[]>([]);
  useFrame(() => refs.current.forEach((m, i) => { if (m) { m.opacity = level(i) * at[i].k; } }));
  return at.map((h, i) => (
    <sprite key={i} position={h.p as [number, number, number]} scale={h.size} renderOrder={5}>
      <spriteMaterial ref={(m) => { refs.current[i] = m; }} map={tex} color="#ff9d52" blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0} toneMapped={false} />
    </sprite>
  ));
}
const LIVING_HALOS = [{ p: [-2.3, 1.49, -1.3], size: 1.25, k: 0.4 }, { p: [-0.62, 1.7, 0.16], size: 1.0, k: 0.24 }, { p: [LAMP_AT.sconce[0], 1.87, -1.92], size: 0.7, k: 0.42 }];

/** Curtains and leaves stir a little while the room is on screen. Phones only draw this while something else moves. */
export function Breeze({ rig, on }: { rig: Rig; on: boolean }) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    if (!on) return;
    let seen = false, t = 0;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(gl.domElement);
    t = window.setInterval(() => { if (seen && !document.hidden) invalidate(); }, 40);
    return () => { io.disconnect(); clearInterval(t); };
  }, [gl, invalidate, on]);
  useFrame((_, dt) => { if (on) rig.uTime.value += Math.min(dt, 0.05); });
  return null;
}

export function Room(props: Props) {
  const { frame, rig } = props;
  useLightLevels(frame, rig);
  return (
    <group>
      <Furnishing {...props} />
      <Planks frame={frame} rig={rig} tex={props.tex} />
      <Edges frame={frame} rig={rig} />
      <Halos at={LIVING_HALOS} level={(i) => lampsOn(frame.current.lamps)[i]} />
    </group>
  );
}
