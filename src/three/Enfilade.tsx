"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { useRoomsBeyond, type Tex } from "./assets";
import type { Rig } from "./baked";
import { ENFILADE as E, ROOM, type RoomFrame } from "./frame";
import { Halos } from "./Room";
import { surfaces } from "./surfaces";

/** The three rooms beyond the living room, their doorways in line with its arch: green, terracotta, ink blue. */
const X = ROOM.arch.x, [A, B, C] = E.rooms;
const HALOS = [{ p: [X - 1.3, 1.66, (A.z0 + A.z1) / 2 + 0.2], size: 1.1, k: 0.24 }, { p: [X + 1.72, 1.49, B.z1 + 0.96], size: 1.25, k: 0.36 }, { p: [X + 1.35, 2.2, C.z0 - 1.26], size: 0.8, k: 0.1 }];
/** Exposure of each room, so that each doorway is a step towards the morning. */
const LEVEL = [1.75, 1.75, 1.3];

type Props = { frame: RefObject<RoomFrame>; rig: Rig; tex: Tex; lite: boolean; still?: boolean };

/**
 * Starts fetching once the living room has been drawn, and stays behind the pane in the arch until it can be shown
 * without a stutter.
 */
export function Enfilade(props: Props) {
  const [go, setGo] = useState(false), drawn = useRef(0);
  useFrame(() => { if (!go && ++drawn.current > 4) setGo(true); });
  if (props.still) return <Rooms {...props} />; // captures wait for everything
  return go ? <Suspense fallback={null}><Rooms {...props} /></Suspense> : null;
}

function Rooms({ frame, rig, tex: near, lite, still }: Props) {
  const { scene, tex: far } = useRoomsBeyond(lite), ref = useRef<THREE.Group>(null), { gl, camera, scene: world, invalidate } = useThree();
  const tex = useMemo(() => ({ ...near, ...far }), [near, far]);
  useEffect(() => {
    let live = true;
    const group = ref.current!, beyond = rig.beyond;
    group.visible = true; // hidden things are not compiled
    const done = gl.compileAsync(group, camera, world);
    group.visible = false;
    done.then(() => { if (live) { beyond.to = 1; if (still) beyond.at = 1; invalidate(); } });
    return () => { live = false; beyond.to = beyond.at = 0; };
  }, [gl, camera, world, rig, still, invalidate]);
  const root = useMemo(() => {
    const g = new THREE.Group(), sets = ([0, 1, 2] as const).map((r) => surfaces(tex, rig, r));
    for (const src of scene.children) {
      const o = src.clone(true), r = "abc".indexOf(o.name.slice(-1)), plant = o.name.startsWith("plant");
      sets[r].dress(o, plant ? "plant" : "room");
      g.add(o);
    }
    sets.forEach((s, i) => s.made.forEach((m) => { m.uniforms.uRoomLevel = { value: LEVEL[i] }; }));
    return g;
  }, [scene, tex, rig]);
  useFrame((state, dt) => {
    const b = rig.beyond;
    if (b.at < b.to) { b.at = Math.min(b.to, b.at + Math.min(dt, 0.05) / 0.6); state.invalidate(); }
    ref.current!.visible = frame.current.open * b.at > 0;
  });
  return (
    <group ref={ref}>
      <primitive object={root} />
      {/* the morning, which becomes the page */}
      <mesh position={[X, 1.5, C.z1 - 0.62]}><planeGeometry args={[5, 5]} /><meshBasicMaterial color="#e9e6dc" toneMapped={false} /></mesh>
      <Halos at={HALOS} level={() => 1} />
    </group>
  );
}
