"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { isTall } from "@/lib/device";
import { Enfilade } from "./Enfilade";
import { Furniture } from "./Furniture";
import { LIVING, finishedFrame, smooth, storyFrame, range, type RoomFrame } from "./frame";
import { Lights } from "./Lights";
import { useRoomMaterials } from "./materials";
import { Shell } from "./Shell";

// React Three Fiber still creates a THREE.Clock; drop that one deprecation notice only.
THREE.setConsoleFunction((type, message, ...rest) => {
  if (typeof message === "string" && message.includes("Clock: This module has been deprecated")) return;
  console[type as "log" | "warn" | "error"](message, ...rest);
});

/** [progress, x, y, z, lookX, lookY, lookZ, fov, lens shift x, lens shift y] */
type Key = [number, number, number, number, number, number, number, number, number, number];
/** Living-room keys are written as a share of the time spent there. */
const living = (keys: Key[]) => keys.map(([p, ...k]) => [p * LIVING, ...k] as Key);
/** From facing the arch to the last window, glancing into each room on the way. */
const walk = (fov: number, back: number): Key[] => [
  [0.645, 1.58, 1.42, 1.9 + back, 1.6, 1.4, -4, fov, 0, 0],
  [0.7, 1.6, 1.42, 1.1 + back, 1.6, 1.4, -5, fov, 0, 0],
  [0.785, 1.6, 1.42, -3.1, 1.42, 1.32, -7.4, fov + 9, 0, 0],
  [0.845, 1.6, 1.42, -6.4, 1.6, 1.36, -11, fov + 9, 0, 0],
  [0.89, 1.6, 1.42, -8.6, 1.72, 1.34, -12.6, fov + 9, 0, 0],
  [0.94, 1.6, 1.42, -11.2, 1.6, 1.38, -15.3, fov + 7, 0, 0],
  [1.0, 1.6, 1.42, -14.1, 1.6, 1.42, -18, fov, 0, 0],
];
const WIDE: Key[] = [
  ...living([
    [0.0, 0.0, 1.5, 10.1, 0.0, 1.5, -2, 24, 0, 0],
    [0.12, 0.0, 1.5, 9.7, 0.0, 1.5, -2, 24, 0, 0],
    [0.38, -0.1, 1.45, 7.4, -0.05, 1.32, -2, 25, 0, 0],
    [0.62, 0.7, 1.28, 6.0, -0.35, 0.98, -1.6, 28, 0, 0],
    [0.8, 0.95, 1.26, 5.2, -0.3, 1.02, -1.6, 30, 0, 0],
  ]),
  ...walk(36, 0),
];
const TALL: Key[] = [
  ...living([
    [0.0, 0.45, 1.45, 11.4, 0.45, 1.45, -2, 34, 0, -0.17],
    [0.11, 0.45, 1.45, 11.2, 0.45, 1.45, -2, 34, 0, -0.17],
    [0.22, 0.1, 1.45, 8.2, 0.1, 1.4, -2, 34, 0, 0.07],
    [0.4, -0.3, 1.45, 7.3, -0.35, 1.35, -2, 35, 0, 0.09],
    [0.62, -0.35, 1.45, 6.6, -0.6, 1.15, -1.4, 37, 0, 0.09],
    [0.8, -0.1, 1.42, 6.3, -0.5, 1.15, -1.4, 37, 0, 0.09],
  ]),
  ...walk(44, 0.4),
];

function sample(keys: Key[], p: number, out: number[]) {
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const n = keys.length, at = (k: number) => keys[Math.min(n - 1, Math.max(0, k))];
  const [k0, k1, k2, k3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const span = k2[0] - k1[0], t = range(p, k1[0], k2[0]);
  // monotone cubic: smooth through keys with no overshoot
  for (let c = 1; c < 10; c++) {
    const d = (k2[c] - k1[c]) / span;
    const slope = (a: Key, b: Key, e: number) => {
      if (a === b) return 0;
      const s = (b[c] - a[c]) / (b[0] - a[0]);
      return s * e <= 0 ? 0 : (2 * s * e) / (s + e);
    };
    const m1 = i === 0 ? 0 : slope(k0, k1, d);
    const m2 = i + 2 > n - 1 ? d : slope(k2, k3, d);
    const t2 = t * t, t3 = t2 * t;
    out[c] = (2 * t3 - 3 * t2 + 1) * k1[c] + (t3 - 2 * t2 + t) * span * m1 + (-2 * t3 + 3 * t2) * k2[c] + (t3 - t2) * span * m2;
  }
  return out;
}

function Director({ progress, frame, still }: { progress: RefObject<number>; frame: RefObject<RoomFrame>; still: boolean }) {
  const p = useRef(-1), k = useRef<number[]>([]), ptr = useRef({ x: 0, y: 0 });
  const { gl, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const step = Math.min(dt, 0.05);
    const target = progress.current;
    if (p.current < 0 || still) p.current = target;
    p.current = THREE.MathUtils.damp(p.current, target, 11, step);
    if (Math.abs(target - p.current) < 0.0002) p.current = target;
    storyFrame(p.current, frame.current);

    const aspect = size.width / size.height;
    const tall = isTall();
    const v = sample(tall ? TALL : WIDE, p.current, k.current);
    // on squarer screens, step back so the room keeps its width
    const fit = tall ? Math.max(1, 0.462 / aspect) : Math.max(1, Math.min(1.5, 1.6 / aspect));
    const wide = 1 - smooth(range(p.current, 0.62 * LIVING, 0.64));
    const back = (v[3] - 2) * (fit - 1) * wide;
    const drift = still || tall ? 0 : 1 - smooth(range(p.current, 0.8 * LIVING, 0.66));
    ptr.current.x = THREE.MathUtils.damp(ptr.current.x, state.pointer.x * drift, 3, step);
    ptr.current.y = THREE.MathUtils.damp(ptr.current.y, state.pointer.y * drift, 3, step);
    cam.position.set(v[1] + ptr.current.x * 0.14, v[2] + ptr.current.y * 0.05, v[3] + back);
    cam.lookAt(look.set(v[4], v[5], v[6]));
    cam.fov = v[7];
    cam.setViewOffset(size.width, size.height, v[8] * size.width, v[9] * size.height, size.width, size.height);
    cam.updateProjectionMatrix();

    gl.shadowMap.needsUpdate = true;
    const settling = p.current !== target || Math.abs(ptr.current.x - state.pointer.x * drift) > 0.002 || Math.abs(ptr.current.y - state.pointer.y * drift) > 0.002;
    if (settling) state.invalidate();
  }, -1);
  return null;
}

export function Ready({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  // draw nothing until the shaders have compiled in the background; drawing sooner freezes the page while they finish
  useLayoutEffect(() => {
    scene.visible = false;
    return () => { scene.visible = true; };
  }, [scene]);
  useEffect(() => {
    let live = true;
    // compile everything, including pieces that are still hidden, before showing the canvas
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    const done = gl.compileAsync(scene, camera);
    hidden.forEach((o) => (o.visible = false));
    done.then(() => {
      if (!live) return;
      scene.visible = true;
      // a few frames for the environment map to settle before the canvas is shown
      let n = 0;
      const warm = () => {
        if (!live) return;
        invalidate();
        if (++n < 6) requestAnimationFrame(warm);
        else onReady();
      };
      warm();
    });
    return () => { live = false; };
  }, [gl, scene, camera, invalidate, onReady]);
  return null;
}

/** Hands the page a way to request a frame, without the page importing Three.js itself. */
export function Kick({ kick }: { kick: RefObject<() => void> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    kick.current = () => invalidate();
    invalidate();
    return () => { kick.current = () => {}; };
  }, [invalidate, kick]);
  return null;
}

function World({ progress, kick, lite, still, onReady }: SceneProps) {
  const frame = useRef<RoomFrame>(finishedFrame());
  const mats = useRoomMaterials();
  return (
    <>
      <Director progress={progress} frame={frame} still={still} />
      <Lights frame={frame} lite={lite} />
      <Shell frame={frame} mats={mats} through />
      <Furniture frame={frame} mats={mats} lite={lite} />
      <Enfilade frame={frame} mats={mats} />
      <Kick kick={kick} />
      <Ready onReady={onReady} />
    </>
  );
}

/** Full sharpness by default; steps down once or twice if the device cannot keep up. */
function KeepSmooth() {
  const setDpr = useThree((s) => s.setDpr), seen = useRef({ n: 0, slow: 0, drops: 0, last: 0 });
  useFrame((state) => {
    const s = seen.current, now = performance.now(), dt = now - s.last;
    s.last = now;
    if (dt > 250 || s.drops > 1) return; // a pause between scrolls, not a slow frame
    s.n++;
    if (dt > 26) s.slow++;
    if (s.n < 45) return;
    if (s.slow > 22) { s.drops++; setDpr(Math.max(1, state.viewport.dpr * 0.72)); }
    s.n = s.slow = 0;
  });
  return null;
}

export type SceneProps = { progress: RefObject<number>; kick: RefObject<() => void>; lite: boolean; still: boolean; onReady: () => void; onProgress: (part: number) => void };

export function RoomCanvas({ still = false, camera, children }: { still?: boolean; camera: { fov: number; position: [number, number, number] }; children: ReactNode }) {
  return (
    <Canvas
      frameloop="demand"
      shadows={{ type: THREE.PCFShadowMap, autoUpdate: false }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: still }}
      camera={{ near: 0.05, far: 40, ...camera }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 0.92;
      }}
      aria-hidden
    >
      {!still && <KeepSmooth />}
      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  );
}

export default function StoryScene(props: SceneProps) {
  const { onProgress } = props;
  useEffect(() => {
    const m = THREE.DefaultLoadingManager;
    let most = 0.12;
    onProgress(most);
    // new files join the queue as they are discovered, so never let the bar go backwards
    m.onProgress = (_, loaded, total) => { most = Math.max(most, 0.12 + 0.76 * (loaded / total)); onProgress(most); };
    return () => { m.onProgress = () => {}; };
  }, [onProgress]);
  return (
    <RoomCanvas still={props.still} camera={{ fov: 24, position: [0, 1.5, 9.3] }}>
      <World {...props} />
    </RoomCanvas>
  );
}

