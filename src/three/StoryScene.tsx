"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { isTall } from "@/lib/device";
import { Enfilade } from "./Enfilade";
import { LIVING, finishedFrame, smooth, storyFrame, range, type RoomFrame } from "./frame";
import { useRoomAssets } from "./assets";
import { lightRig } from "./baked";
import { Breeze, Room } from "./Room";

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
const walk = (fov: number, back: number, wide: number): Key[] => [
  [0.645, 1.6, 1.48, 1.75 + back, 1.6, 1.42, -4, fov, 0, 0],
  [0.7, 1.62, 1.5, 0.9 + back, 1.6, 1.42, -5, fov, 0, 0],
  [0.785, 1.6, 1.5, -3.05, 1.5, 1.38, -7.4, fov + wide, 0, 0],
  [0.845, 1.6, 1.5, -6.3, 1.6, 1.42, -11, fov + wide, 0, 0],
  [0.89, 1.6, 1.5, -8.5, 1.66, 1.4, -12.6, fov + wide, 0, 0],
  [0.94, 1.6, 1.5, -11.2, 1.6, 1.42, -15.3, fov + wide * 0.8, 0, 0],
  [1.0, 1.6, 1.5, -14.0, 1.6, 1.5, -18, fov, 0, 0],
];
/** Lenses run from about 40 mm at the start to 28 mm among the rooms, at standing eye level. */
const WIDE: Key[] = [
  ...living([
    [0.0, 0.0, 1.5, 7.76, 0.0, 1.5, -2, 33.5, 0, 0],
    [0.12, 0.0, 1.5, 7.5, 0.0, 1.5, -2, 33.5, 0, 0],
    [0.38, -0.05, 1.5, 5.6, -0.05, 1.32, -2, 34, 0, 0],
    [0.62, 0.55, 1.45, 4.82, -0.3, 1.02, -1.6, 35.5, 0, 0],
    [0.8, 0.85, 1.45, 4.3, -0.22, 1.05, -1.6, 36.5, 0, 0],
  ]),
  ...walk(38, 0, 5),
];
const TALL: Key[] = [
  ...living([
    [0.0, 0.45, 1.45, 11.4, 0.45, 1.45, -2, 34, 0, -0.17],
    [0.11, 0.45, 1.45, 11.2, 0.45, 1.45, -2, 34, 0, -0.17],
    [0.22, 0.1, 1.47, 8.2, 0.1, 1.4, -2, 34, 0, 0.07],
    [0.4, -0.3, 1.48, 7.3, -0.35, 1.33, -2, 35, 0, 0.09],
    [0.62, -0.35, 1.48, 6.6, -0.6, 1.13, -1.4, 37, 0, 0.09],
    [0.8, -0.1, 1.46, 6.3, -0.5, 1.13, -1.4, 37, 0, 0.09],
  ]),
  ...walk(44, 0.4, 5),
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
  const size = useThree((s) => s.size);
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
    // on squarer screens, use a wider lens so the room keeps its width. The still scales by exactly the same amount.
    const fit = tall ? Math.max(1, 0.462 / aspect) : Math.max(1, Math.min(1.5, 1.6 / aspect));
    const wide = 1 - smooth(range(p.current, 0.62 * LIVING, 0.64));
    const drift = still || tall ? 0 : 1 - smooth(range(p.current, 0.8 * LIVING, 0.66));
    ptr.current.x = THREE.MathUtils.damp(ptr.current.x, state.pointer.x * drift, 3, step);
    ptr.current.y = THREE.MathUtils.damp(ptr.current.y, state.pointer.y * drift, 3, step);
    cam.position.set(v[1] + ptr.current.x * 0.14, v[2] + ptr.current.y * 0.05, v[3]);
    cam.lookAt(look.set(v[4], v[5], v[6]));
    cam.fov = THREE.MathUtils.RAD2DEG * 2 * Math.atan(Math.tan((v[7] * THREE.MathUtils.DEG2RAD) / 2) * (1 + (fit - 1) * wide));
    cam.setViewOffset(size.width, size.height, v[8] * size.width, v[9] * size.height, size.width, size.height);
    cam.updateProjectionMatrix();

    const settling = p.current !== target || Math.abs(ptr.current.x - state.pointer.x * drift) > 0.002 || Math.abs(ptr.current.y - state.pointer.y * drift) > 0.002;
    if (settling) { motion.busy = true; state.invalidate(); }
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
  const rig = useMemo(() => lightRig(), []);
  const { tex, living: scene } = useRoomAssets(lite, "story");
  return (
    <>
      <Director progress={progress} frame={frame} still={still} />
      <Room frame={frame} rig={rig} tex={tex} scene={scene} />
      <Enfilade frame={frame} rig={rig} tex={tex} lite={lite} still={still} />
      <Breeze rig={rig} on={!still && !lite} />
      <Kick kick={kick} />
      <Ready onReady={onReady} />
    </>
  );
}

/** Frame times only say something about the device while the picture is moving; the idle breeze is drawn slowly on purpose. */
export const motion = { busy: false };

/** Full sharpness by default; steps down once or twice if the device cannot keep up. */
function KeepSmooth() {
  const setDpr = useThree((s) => s.setDpr), seen = useRef({ n: 0, slow: 0, drops: 0, last: 0 });
  useFrame((state) => {
    const s = seen.current, now = performance.now(), dt = now - s.last, moving = motion.busy;
    s.last = now;
    motion.busy = false;
    if (!moving || dt > 250 || s.drops > 1) return; // a pause between scrolls, not a slow frame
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
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: still }}
      camera={{ near: 0.05, far: 40, ...camera }}
      onCreated={({ gl }) => {
        gl.setClearColor("#e9e6dc"); // the page colour, which shows above the room on upright screens
        gl.toneMapping = THREE.AgXToneMapping;
        gl.toneMappingExposure = 1.25;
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
    <RoomCanvas still={props.still} camera={{ fov: 33.5, position: [0, 1.5, 7.76] }}>
      <World {...props} />
    </RoomCanvas>
  );
}

