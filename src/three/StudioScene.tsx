"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { optionOf, type Look } from "@/content/looks";
import { useRoomAssets } from "./assets";
import { baked, lightRig } from "./baked";
import { ROOM, clamp01, finishedFrame, smooth, type RoomFrame } from "./frame";
import { Enfilade } from "./Enfilade";
import { Breeze, Room } from "./Room";
import { Kick, Ready, RoomCanvas, motion } from "./StoryScene";

/** Angle limits keep the camera in front of the cut-away wall. */
export const TURN_LIMIT = 0.42;
export type View = { turn: number; tilt: number; touched?: boolean };

const FLOORS = {
  terracotta: { size: 2.4, rough: 0.72 },
  terrazzo: { size: 1.2, rough: 0.3 },
  kota: { size: 2.4, rough: 0.45 },
} as const;
type Tile = keyof typeof FLOORS;
/** How long one finish takes to melt into the next, in seconds. */
const MELT = 0.5;

type Props = { look: Look; view: RefObject<View>; kick: RefObject<() => void>; lite: boolean; calm: boolean; onReady: () => void };

function World({ look, view, kick, lite, calm, onReady }: Props) {
  const dusk = look.light === "evening" ? 1 : 0;
  const frame = useRef<RoomFrame>(finishedFrame(dusk));
  const rig = useMemo(() => lightRig(), []);
  const { tex, living } = useRoomAssets(lite, "studio");
  const tiles = useMemo(() => {
    const none = () => new THREE.Vector3(0, 1, 0.5), u = { uA: { value: tex.kota_c }, uB: { value: tex.kota_c }, uAN: { value: tex.kota_n }, uBN: { value: tex.kota_n }, uAi: { value: none() }, uBi: { value: none() }, uFlip: { value: 1 } };
    const m = baked(rig, { kind: "tile", probes: tex.probes, wear: tex.wear_c, light: { a: tex.floor_day, b: tex.floor_eve }, uniforms: u });
    m.transparent = true;
    return { m, u };
  }, [rig, tex]);

  const anim = useRef({ wall: 1, floor: 1, sofa: 1, evening: dusk, turn: 0, tilt: 0, idle: 0 });
  const shown = useRef<Look | null>(null), sofa = useRef<THREE.Color>(null);
  const to = useMemo(() => ({ from: new THREE.Color(), sofa: new THREE.Color() }), []);

  useEffect(() => {
    const prev = shown.current, a = anim.current, t = tiles.u;
    shown.current = look;
    const colour = (key: "walls" | "sofa") => optionOf(key, look[key])!.colour;
    const lay = (id: string, map: { value: THREE.Texture }, nor: { value: THREE.Texture }, info: { value: THREE.Vector3 }) => {
      if (!(id in FLOORS)) return void info.value.setX(0);
      const f = FLOORS[id as Tile];
      map.value = tex[`${id}_c`]; nor.value = tex[`${id}_n`] ?? tex.kota_n; info.value.set(1, f.size, f.rough);
    };
    if (!prev || calm) {
      rig.uRecoat.value = 1;
      rig.uPlaster.value.set(colour("walls")); rig.uUnder.value.copy(rig.uPlaster.value);
      lay(look.floor, t.uB, t.uBN, t.uBi); to.sofa.set(colour("sofa")); to.from.copy(to.sofa); sofa.current?.copy(to.sofa);
      a.wall = a.floor = a.sofa = 1;
      if (calm) a.evening = look.light === "evening" ? 1 : 0;
    } else {
      // each change starts from whatever is showing, even halfway through the last one
      if (prev.walls !== look.walls) { rig.uUnder.value.lerp(rig.uPlaster.value, smooth(a.wall)); rig.uPlaster.value.set(colour("walls")); a.wall = 0; }
      if (prev.sofa !== look.sofa) { to.from.copy(sofa.current!); to.sofa.set(colour("sofa")); a.sofa = 0; }
      if (prev.floor !== look.floor) { lay(prev.floor, t.uA, t.uAN, t.uAi); lay(look.floor, t.uB, t.uBN, t.uBi); a.floor = 0; }
    }
    kick.current();
  }, [look, rig, tiles, tex, to, calm, kick]);

  const aim = useMemo(() => new THREE.Vector3(0, 1.32, -0.7), []);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05), a = anim.current, f = frame.current, v = view.current;
    a.wall = clamp01(a.wall + dt / MELT); a.floor = clamp01(a.floor + dt / MELT); a.sofa = clamp01(a.sofa + dt / MELT);
    // evening comes on over a second and a half, lamps one after another
    if (a.evening !== dusk) a.evening = calm ? dusk : clamp01(a.evening + Math.sign(dusk - a.evening) * Math.min(Math.abs(dusk - a.evening), dt / 1.6));
    f.plaster = smooth(a.wall); tiles.u.uFlip.value = smooth(a.floor);
    f.evening = smooth(clamp01(a.evening * 1.35)); f.lamps = a.evening;
    sofa.current?.lerpColors(to.from, to.sofa, smooth(a.sofa));
    const k = calm ? 1 : 1 - Math.exp(-7 * dt), waiting = !calm && !v.touched;
    if (waiting) a.idle += dt;
    a.turn += (v.turn + (waiting ? Math.sin(a.idle * 0.42) * 0.055 : 0) - a.turn) * k;
    a.tilt += (v.tilt - a.tilt) * k;

    const cam = state.camera as THREE.PerspectiveCamera;
    // one distance for every screen, so the still in public/posters lines up with it exactly
    const dist = 6.53, el = 0.024 + a.tilt;
    cam.position.set(aim.x + Math.sin(a.turn) * Math.cos(el) * dist, aim.y + Math.sin(el) * dist, aim.z + Math.cos(a.turn) * Math.cos(el) * dist);
    cam.fov = 34;
    cam.lookAt(aim);
    cam.updateProjectionMatrix();
    if (a.wall < 1 || a.floor < 1 || a.sofa < 1 || a.evening !== dusk || Math.abs(v.turn - a.turn) + Math.abs(v.tilt - a.tilt) > 0.0008 && !waiting) { motion.busy = true; state.invalidate(); }
  }, -1);

  return (
    <>
      <Enfilade frame={frame} rig={rig} tex={tex} lite={lite} />
      <Room frame={frame} rig={rig} tex={tex} scene={living} sofa={sofa} />
      <mesh material={tiles.m} rotation-x={-Math.PI / 2} position={[0, 0.0212, 0]} renderOrder={-1}><planeGeometry args={[ROOM.w, ROOM.d]} /></mesh>
      <mesh material={tiles.m} rotation-x={-Math.PI / 2} position={[ROOM.arch.x, 0.0212, -ROOM.d / 2 - 0.26]} renderOrder={-1}><planeGeometry args={[ROOM.arch.w, 0.52]} /></mesh>
      <Breeze rig={rig} on={!calm} />
      <Kick kick={kick} />
      <Ready onReady={onReady} />
    </>
  );
}

export default function StudioScene(props: Props) {
  return (
    <RoomCanvas camera={{ fov: 34, position: [0, 1.5, 5.83] }}>
      <World {...props} />
    </RoomCanvas>
  );
}
