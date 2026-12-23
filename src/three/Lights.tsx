"use client";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { lerp, type RoomFrame } from "./frame";

const SUN_DAY = new THREE.Color("#fff3df"), SUN_EVE = new THREE.Color("#ff8a45");
const AIR_DAY = new THREE.Color("#e8eef2"), AIR_EVE = new THREE.Color("#a19a9c");
const BOUNCE_DAY = new THREE.Color("#cfc6b8"), BOUNCE_EVE = new THREE.Color("#96704f");

export function Lights({ frame, lite, lift = 0 }: { frame: RefObject<RoomFrame>; lite: boolean; lift?: number }) {
  const sun = useRef<THREE.DirectionalLight>(null), air = useRef<THREE.HemisphereLight>(null), win = useRef<THREE.PointLight>(null);
  const scene = useThree((s) => s.scene);
  const size = lite ? 1024 : 2048;
  useFrame(() => {
    const e = frame.current.evening;
    sun.current!.color.lerpColors(SUN_DAY, SUN_EVE, e);
    sun.current!.intensity = lerp(5.2, 1.5, e);
    // the sun drops, so the patch of light climbs the far wall
    sun.current!.position.set(-6, lerp(4.5, 2.7, e), lerp(1.5, 0.4, e));
    air.current!.color.lerpColors(AIR_DAY, AIR_EVE, e);
    air.current!.groundColor.lerpColors(BOUNCE_DAY, BOUNCE_EVE, e);
    air.current!.intensity = lerp(1.75, 0.42 + lift * 1.1, e) + lift * 0.5;
    win.current!.intensity = lerp(5.5, 0.8, e);
    win.current!.color.lerpColors(AIR_DAY, SUN_EVE, e);
    scene.environmentIntensity = lerp(0.8, 0.24 + lift * 0.4, e);
  });
  return (
    <>
      <directionalLight ref={sun} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.025} shadow-radius={3}>
        <orthographicCamera attach="shadow-camera" args={[-5.5, 5.5, 5.5, -5.5, 0.5, 18]} />
      </directionalLight>
      <hemisphereLight ref={air} />
      {/* soft skylight spilling from the window */}
      <pointLight ref={win} position={[-2.2, 1.7, -0.25]} distance={7} decay={1.6} />
      <Environment resolution={lite ? 64 : 128} frames={1}>
        <color attach="background" args={["#5c5a54"]} />
        <Lightformer form="rect" intensity={5} color="#eaf1f5" position={[-5, 2, 0]} scale={[4, 3, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#fff1dc" position={[0, 2, 7]} scale={[9, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#e2c9a2" position={[5, 1, 1]} scale={[3, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={0.8} color="#8a5a35" position={[0, -4, 0]} scale={[8, 8, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}
