"use client";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { ROOM, lerp, outCubic, range, smooth, type RoomFrame } from "./frame";
import type { V3 } from "./geometry";
import type { RoomMaterials } from "./materials";
import { RUG, chairGeometry, fringeGeometry, lampGeometry, sofaGeometry, tableGeometry } from "./pieces";

type Props = { frame: RefObject<RoomFrame>; mats: RoomMaterials; lite: boolean };
const FLOOR = 0.02;

/** Lowers a piece into place between two points of the furnishing phase. */
function Settle({ frame, from, to, drop = 0.35, grow = false, position = [0, 0, 0], rotation, children }: {
  frame: RefObject<RoomFrame>; from: number; to: number; drop?: number; grow?: boolean;
  position?: V3; rotation?: V3; children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = range(frame.current.furnish, from, to);
    const g = ref.current!;
    g.visible = t > 0;
    const land = outCubic(range(t, 0.1, 0.82));
    // a small give on landing, then rest
    const give = Math.sin(range(t, 0.74, 1) * Math.PI) * 0.018;
    g.position.y = position[1] + (1 - land) * drop;
    const s = smooth(range(t, 0, grow ? 1 : 0.42));
    g.scale.set(s * (1 + give * 0.5), s * (1 - give), s * (1 + give * 0.5));
  });
  return <group ref={ref} position={position} rotation={rotation}>{children}</group>;
}

function Contact({ frame, mats, at, size, from, strength = 0.6 }: { frame: RefObject<RoomFrame>; mats: RoomMaterials; at: V3; size: [number, number]; from: number; strength?: number }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    ref.current!.opacity = strength * smooth(range(frame.current.furnish, from + 0.06, from + 0.2));
  });
  return (
    <mesh position={at} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={size} />
      <meshBasicMaterial ref={ref} color="#1a120b" map={mats.contact} transparent depthWrite={false} opacity={0} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

function Sofa({ frame, mats, lite }: Props) {
  const g = useMemo(() => sofaGeometry(), []);
  return (
    <group position={[-0.98, FLOOR, -1.42]}>
      <Contact frame={frame} mats={mats} at={[0, 0.004, 0]} size={[3.1, 1.6]} from={0.14} strength={0.72} />
      <Settle frame={frame} from={0.14} to={0.4}><mesh geometry={g.frameG} material={mats.teak} castShadow receiveShadow /></Settle>
      {g.seat.map((s, i) => (
        <Settle key={i} frame={frame} from={0.26 + i * 0.05} to={0.48 + i * 0.05}><mesh geometry={s} material={mats.sofa} castShadow receiveShadow /></Settle>
      ))}
      {g.back.map((s, i) => (
        <Settle key={i} frame={frame} from={0.34 + i * 0.05} to={0.56 + i * 0.05}><mesh geometry={s} material={mats.sofa} castShadow receiveShadow /></Settle>
      ))}
      <Settle frame={frame} from={0.5} to={0.7} position={[-0.79, 0.665, -0.04]} rotation={[-0.3, 0.22, 0.05]}>
        <mesh geometry={g.pillow} material={mats.rust} castShadow receiveShadow />
      </Settle>
      {!lite && (
        <Settle frame={frame} from={0.54} to={0.74} position={[-0.42, 0.6, 0.05]} rotation={[-0.36, -0.08, -0.03]}>
          <mesh geometry={g.bolster} material={mats.kota} castShadow receiveShadow />
        </Settle>
      )}
      <Settle frame={frame} from={0.56} to={0.76} position={[0.78, 0.665, -0.03]} rotation={[-0.3, -0.26, -0.04]}>
        <mesh geometry={g.pillow} material={mats.ochre} castShadow receiveShadow />
      </Settle>
    </group>
  );
}

/** Teak and cane easy chair with the crossed legs of mid-century Chandigarh. */
function CaneChair({ frame, mats }: Props) {
  const g = useMemo(() => chairGeometry(), []);
  return (
    <group position={[1.02, FLOOR, 0.12]} rotation-y={-0.92}>
      <Contact frame={frame} mats={mats} at={[0, 0.006, 0]} size={[1.0, 1.1]} from={0.5} strength={0.5} />
      <Settle frame={frame} from={0.48} to={0.74} drop={0.45}>
        <mesh geometry={g.wood} material={mats.teak} castShadow receiveShadow />
        <mesh geometry={g.cane} material={mats.cane} castShadow receiveShadow />
      </Settle>
    </group>
  );
}

function Table({ frame, mats, lite }: Props) {
  const g = useMemo(() => tableGeometry(), []);
  return (
    <group position={[-0.62, FLOOR + 0.012, -0.12]}>
      <Contact frame={frame} mats={mats} at={[0, 0.006, 0]} size={[1.6, 1.15]} from={0.34} strength={0.6} />
      <Settle frame={frame} from={0.32} to={0.52}><mesh geometry={g.legs} material={mats.teak} castShadow receiveShadow /></Settle>
      <Settle frame={frame} from={0.38} to={0.6}><mesh geometry={g.top} material={mats.teak} castShadow receiveShadow /></Settle>
      <Settle frame={frame} from={0.62} to={0.8} position={[0.26, 0.367, 0.03]} rotation={[0, 0.35, 0]}>
        <mesh geometry={g.books[0]} material={mats.kota} castShadow receiveShadow />
        <mesh geometry={g.books[1]} material={mats.paper} castShadow receiveShadow />
      </Settle>
      <Settle frame={frame} from={0.66} to={0.86} position={[-0.22, 0.367, -0.03]}>
        <Model src="brass_pot_01" height={lite ? 0.15 : 0.16} />
      </Settle>
    </group>
  );
}

/** Rug that unrolls: vertices past the roll line wrap around a shrinking spiral. */
function Rug({ frame, mats }: Props) {
  const { L, W: Wd } = RUG, N = 120;
  const geo = useMemo(() => new THREE.PlaneGeometry(L, Wd, N, 1), [L, Wd]);
  const mat = useMemo(() => {
    const bump = mats.rug.bump.clone();
    bump.repeat.set(11, 7);
    return new THREE.MeshStandardMaterial({ map: mats.rug.map, bumpMap: bump, bumpScale: 1.4, roughness: 1, side: THREE.DoubleSide });
  }, [mats]);
  const fringe = useMemo(() => fringeGeometry(), []);
  const tassels = useRef<THREE.Mesh>(null), body = useRef<THREE.Mesh>(null), last = useRef(-1);
  useFrame(() => {
    const t = smooth(range(frame.current.furnish, 0.0, 0.3));
    if (t === last.current) return;
    last.current = t;
    body.current!.visible = t > 0;
    tassels.current!.visible = t > 0.985;
    const p = geo.attributes.position, edge = L * t, left = L - edge;
    const R = Math.sqrt((left * 0.014) / Math.PI + 0.0009) * smooth(range(1 - t, 0, 0.06));
    for (let row = 0; row < 2; row++) for (let i = 0; i <= N; i++) {
      const s = (i / N) * L, k = row * (N + 1) + i;
      let x = s, y = 0.012;
      if (s > edge && R > 0.002) {
        const q = (s - edge) / Math.max(left, 1e-4);
        const r = R * (1 - 0.6 * q), turns = left / (R * 0.8);
        x = edge + Math.sin(q * turns) * r;
        y = 0.012 + R - Math.cos(q * turns) * r;
      }
      p.setXYZ(k, x - L / 2, y, row ? Wd / 2 : -Wd / 2);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <group position={[-0.5, FLOOR, -0.02]} rotation-y={0.02}>
      <mesh ref={body} geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />
      <mesh ref={tassels} geometry={fringe} material={mats.paper} receiveShadow />
    </group>
  );
}

function Model({ src, height }: { src: string; height: number }) {
  const { scene } = useGLTF(`/models/${src}.glb`, false, true);
  const { object, scale } = useMemo(() => {
    const o = scene.clone(true);
    const box = new THREE.Box3().setFromObject(o);
    const c = box.getCenter(new THREE.Vector3());
    o.position.set(-c.x, -box.min.y, -c.z);
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) {
        m.castShadow = m.receiveShadow = true;
      }
    });
    return { object: o, scale: height / (box.max.y - box.min.y) };
  }, [scene, height]);
  return <group scale={scale}><primitive object={object} /></group>;
}

const LAMPS = { floor: [-2.32, FLOOR, -1.5] as V3, pendant: [-0.62, 0, -0.12] as V3, sconce: [0.52, 1.95, -2.1] as V3 };

function Lamps({ frame, mats, lite }: Props) {
  const g = useMemo(() => lampGeometry(), []);
  const pend = useRef<THREE.Group>(null), l1 = useRef<THREE.PointLight>(null), l2 = useRef<THREE.SpotLight>(null), l3 = useRef<THREE.PointLight>(null), l4 = useRef<THREE.PointLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(LAMPS.pendant[0], 0, LAMPS.pendant[2]);
    return o;
  }, []);
  useFrame(() => {
    const f = frame.current;
    const down = smooth(range(f.furnish, 0.66, 0.94));
    pend.current!.visible = down > 0;
    pend.current!.position.y = lerp(ROOM.h + 0.05, 1.72, down);
    const on = [0, 1, 2].map((i) => smooth(range(f.lamps, i * 0.26, i * 0.26 + 0.42)));
    l2.current!.intensity = on[0] * 20;
    l4.current!.intensity = on[0] * 1.1;
    l1.current!.intensity = on[1] * 3.2;
    l3.current!.intensity = on[2] * 0.9;
    mats.brassIn.emissiveIntensity = on[0] * 1.5;
    mats.shade.emissiveIntensity = on[1] * 1.25;
    mats.bulb.emissiveIntensity = Math.max(...on) * 4;
  });
  return (
    <>
      <group position={LAMPS.floor}>
        <Contact frame={frame} mats={mats} at={[0, 0.004, 0]} size={[0.5, 0.5]} from={0.6} strength={0.55} />
        <Settle frame={frame} from={0.58} to={0.84} grow drop={0}>
          <mesh geometry={g.floor} material={mats.brass} castShadow />
          <mesh geometry={g.shade} material={mats.shade} />
        </Settle>
        <pointLight ref={l1} position={[0, 1.47, 0.06]} color="#ffc68c" distance={5} decay={2} intensity={0} />
      </group>
      <group ref={pend} position={LAMPS.pendant}>
        <mesh geometry={g.dome} material={mats.brass} castShadow />
        <mesh geometry={g.dome} material={mats.brassIn} scale={0.985} />
        <mesh material={mats.bulb} position={[0, 0.06, 0]}><sphereGeometry args={[0.04, 24, 16]} /></mesh>
        <mesh material={mats.brass} position={[0, 0.9, 0]}><cylinderGeometry args={[0.004, 0.004, 1.34, 8]} /></mesh>
        <spotLight ref={l2} position={[0, 0.05, 0]} target={target} angle={0.98} penumbra={0.55} color="#ffd09a" distance={5} decay={2} intensity={0} castShadow={!lite} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-camera-near={0.1} />
        <pointLight ref={l4} position={[0, -0.35, 0]} color="#ffcb94" distance={4.5} decay={2} intensity={0} />
      </group>
      <primitive object={target} />
      <group position={LAMPS.sconce}>
        <Settle frame={frame} from={0.7} to={0.9} drop={0}>
          <mesh geometry={g.sconce} material={mats.brass} castShadow />
          <mesh material={mats.bulb} position={[0, -0.02, 0.105]}><sphereGeometry args={[0.024, 20, 14]} /></mesh>
        </Settle>
        <pointLight ref={l3} position={[0, -0.12, 0.3]} color="#ffc68c" distance={3} decay={2} intensity={0} />
      </group>
    </>
  );
}

export function Furniture(props: Props) {
  const { frame, mats } = props;
  return (
    <group>
      <Rug {...props} />
      <Sofa {...props} />
      <Table {...props} />
      <CaneChair {...props} />
      <Lamps {...props} />
      <Contact frame={frame} mats={mats} at={[2.38, FLOOR + 0.004, -1.35]} size={[0.75, 0.75]} from={0.72} />
      <Settle frame={frame} from={0.72} to={0.95} grow drop={0.1} position={[2.36, FLOOR, -1.35]} rotation={[0, 0.6, 0]}>
        <Model src="potted_plant_02" height={0.92} />
      </Settle>
      <Contact frame={frame} mats={mats} at={[-2.3, FLOOR + 0.004, 0.95]} size={[0.65, 0.65]} from={0.76} />
      <Settle frame={frame} from={0.76} to={1} grow drop={0.1} position={[-2.3, FLOOR, 0.95]} rotation={[0, 2.1, 0]}>
        <Model src="potted_plant_01" height={1.42} />
      </Settle>
      <Settle frame={frame} from={0.78} to={0.96} position={[ROOM.niche.x, ROOM.niche.y + 0.008, -2.17]}>
        <Model src="brass_vase_03" height={0.3} />
      </Settle>
    </group>
  );
}

for (const m of ["brass_pot_01", "potted_plant_01", "potted_plant_02", "brass_vase_03"]) useGLTF.preload(`/models/${m}.glb`, false, true);
