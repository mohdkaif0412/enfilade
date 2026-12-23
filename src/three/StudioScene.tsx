"use client";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { optionOf, type Look } from "@/content/looks";
import { Furniture } from "./Furniture";
import { ROOM, clamp01, finishedFrame, smooth, type RoomFrame } from "./frame";
import { Lights } from "./Lights";
import { tileMaterial, useRoomMaterials } from "./materials";
import { Shell } from "./Shell";
import { Kick, Ready, RoomCanvas } from "./StoryScene";

/** Angle limits keep the camera in front of the cut-away wall. */
export const TURN_LIMIT = 0.42;
export type View = { turn: number; tilt: number };

const FLOORS = {
  terracotta: { size: 2.4, rough: 0.72 },
  terrazzo: { size: 1.2, rough: 0.3 },
  kota: { size: 2.4, rough: 0.45 },
} as const;
type Tile = keyof typeof FLOORS;
// a constant, so the loader returns the same object on every render
const TILE_MAPS = {
  terracotta: "/textures/terracotta_diff.webp", terracottaN: "/textures/terracotta_nor.webp",
  terrazzo: "/textures/terrazzo_diff.webp", terrazzoN: "/textures/terrazzo_nor.webp",
  kota: "/textures/kota_diff.webp", kotaN: "/textures/kota_nor.webp",
};
/** Dark walls bounce less light, so the evening room needs a little help to stay readable. */
const depth = (id: string) => {
  const c = new THREE.Color(optionOf("walls", id)!.colour);
  return clamp01(1 - (0.3 * c.r + 0.6 * c.g + 0.1 * c.b) * 2.2);
};

type Props = { look: Look; view: RefObject<View>; kick: RefObject<() => void>; lite: boolean; calm: boolean; onReady: () => void };

function World({ look, view, kick, lite, calm, onReady }: Props) {
  const frame = useRef<RoomFrame>(finishedFrame(look.light === "evening" ? 1 : 0));
  const mats = useRoomMaterials();
  const tex = useTexture(TILE_MAPS);
  const tiles = useMemo(() => {
    for (const [k, t] of Object.entries(tex)) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (!k.endsWith("N")) t.colorSpace = THREE.SRGBColorSpace;
    }
    return tileMaterial(tex.kota);
  }, [tex]);

  const anim = useRef({ wall: 1, floor: 1, evening: look.light === "evening" ? 1 : 0, turn: 0, tilt: 0 });
  const shown = useRef<Look | null>(null);
  const sofa = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const prev = shown.current, w = mats.wall.shell, t = tiles.tile;
    shown.current = look;
    sofa.set(optionOf("sofa", look.sofa)!.colour);
    const setFloor = (id: string, map: { value: THREE.Texture }, nor: { value: THREE.Texture }, info: { value: THREE.Vector3 }) => {
      if (!(id in FLOORS)) return void info.value.setX(0);
      const f = FLOORS[id as Tile];
      map.value = tex[id as Tile];
      nor.value = tex[`${id as Tile}N`];
      info.value.set(1, f.size, f.rough);
    };
    if (!prev || calm) {
      w.uRecoat.value = 1;
      w.uPlaster.value.set(optionOf("walls", look.walls)!.colour);
      w.uUnder.value.copy(w.uPlaster.value);
      setFloor(look.floor, t.uB, t.uBN, t.uBi);
      mats.sofa.color.copy(sofa);
      anim.current.wall = anim.current.floor = 1;
      if (calm) anim.current.evening = look.light === "evening" ? 1 : 0;
    } else {
      if (prev.walls !== look.walls) {
        // finish whatever was on the wall, then trowel the new colour over it
        w.uUnder.value.set(optionOf("walls", prev.walls)!.colour);
        w.uPlaster.value.set(optionOf("walls", look.walls)!.colour);
        anim.current.wall = 0;
      }
      if (prev.floor !== look.floor) {
        setFloor(prev.floor, t.uA, t.uAN, t.uAi);
        setFloor(look.floor, t.uB, t.uBN, t.uBi);
        anim.current.floor = 0;
      }
    }
    kick.current();
  }, [look, mats, tiles, tex, sofa, calm, kick]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05), a = anim.current, f = frame.current;
    a.wall = clamp01(a.wall + dt / 1.7);
    a.floor = clamp01(a.floor + dt / 1.3);
    const dusk = look.light === "evening" ? 1 : 0;
    a.evening = calm ? dusk : THREE.MathUtils.damp(a.evening, dusk, 3.2, dt);
    if (Math.abs(a.evening - dusk) < 0.002) a.evening = dusk;
    f.plaster = smooth(a.wall);
    tiles.tile.uFlip.value = a.floor;
    f.evening = f.lamps = a.evening;
    mats.sofa.color.lerp(sofa, calm ? 1 : 1 - Math.exp(-5 * dt));
    const k = calm ? 1 : 1 - Math.exp(-9 * dt);
    a.turn += (view.current.turn - a.turn) * k;
    a.tilt += (view.current.tilt - a.tilt) * k;

    const cam = state.camera as THREE.PerspectiveCamera;
    // one distance for every screen, so the still in public/posters lines up with it exactly
    const target = new THREE.Vector3(0, 1.32, -0.7), dist = 8.65;
    const el = 0.02 + a.tilt;
    cam.position.set(target.x + Math.sin(a.turn) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(a.turn) * Math.cos(el) * dist);
    cam.fov = 26;
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    state.gl.shadowMap.needsUpdate = true;

    const busy = a.wall < 1 || a.floor < 1 || a.evening !== dusk || Math.abs(view.current.turn - a.turn) + Math.abs(view.current.tilt - a.tilt) > 0.0008
      || Math.abs(mats.sofa.color.r - sofa.r) + Math.abs(mats.sofa.color.g - sofa.g) + Math.abs(mats.sofa.color.b - sofa.b) > 0.004;
    if (busy) state.invalidate();
  }, -1);

  return (
    <>
      <Lights frame={frame} lite={lite} lift={depth(look.walls)} />
      <Shell frame={frame} mats={mats} />
      <mesh material={tiles} rotation-x={-Math.PI / 2} position={[0, 0.0212, 0]} receiveShadow>
        <planeGeometry args={[ROOM.w, ROOM.d]} />
      </mesh>
      <mesh material={tiles} rotation-x={-Math.PI / 2} position={[ROOM.arch.x, 0.0212, -ROOM.d / 2 - 1.2]} receiveShadow>
        <planeGeometry args={[1.44, 2.4]} />
      </mesh>
      <Furniture frame={frame} mats={mats} lite={lite} />
      <Kick kick={kick} />
      <Ready onReady={onReady} />
    </>
  );
}

export default function StudioScene(props: Props) {
  return (
    <RoomCanvas camera={{ fov: 26, position: [0, 1.5, 7.6] }}>
      <World {...props} />
    </RoomCanvas>
  );
}
