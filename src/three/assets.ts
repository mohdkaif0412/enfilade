"use client";
import { useGLTF } from "@react-three/drei";
import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

const SURFACES = ["teak_c", "teak_n", "oak_c", "plaster_n", "linen_c", "linen_n", "concrete_c", "concrete_n", "slab_c", "cane_c", "cane_n", "rug_c", "rug_n", "art_c", "wear_c", "leaf_a_c", "leaf_b_c", "pot_b_c"] as const;
const BEYOND = ["terrazzo_c", "terracotta_c", "terracotta_n", "leaf_c_c", "cabinet_c"] as const;
const FLOORS = ["kota_c", "kota_n"] as const;
const LIGHT = ["walls_day", "walls_eve", "walls_bare", "floor_day", "floor_eve", "floor_bare", "living_day", "living_eve", "living_bare", "rug_day", "rug_eve", "probes"] as const;
const LIGHT_BEYOND = ["room_a", "room_b", "room_c"] as const;
export type Tex = Record<string, THREE.Texture>;

const folder = (lite: boolean) => (lite ? "/room/lite/" : "/room/");

function useTextures(at: string, surfaces: readonly string[], lights: readonly string[]) {
  const gl = useThree((s) => s.gl);
  const s = useLoader(KTX2Loader, surfaces.map((n) => `${at}${n}.ktx2`), (l) => { l.setTranscoderPath("/basis/"); l.detectSupport(gl); });
  const l = useLoader(THREE.TextureLoader, lights.map((n) => `${at}${n}.avif`));
  const tex = useMemo(() => {
    const t: Tex = {};
    surfaces.forEach((n, i) => { const x = s[i]; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; x.needsUpdate = true; t[n] = x; });
    lights.forEach((n, i) => { const x = l[i]; x.flipY = false; x.colorSpace = THREE.NoColorSpace; x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; t[n] = x; });
    return t;
  }, [s, l, surfaces, lights]);
  // upload now, so nothing stutters when it first comes into view
  useEffect(() => { for (const t of Object.values(tex)) gl.initTexture(t); }, [gl, tex]);
  return tex;
}
const STUDIO = [...SURFACES, ...FLOORS];

/** The living room. Phones get the smaller set. */
export function useRoomAssets(lite: boolean, scene: "story" | "studio") {
  const at = folder(lite), tex = useTextures(at, scene === "story" ? SURFACES : STUDIO, LIGHT);
  return { tex, living: useGLTF(`${at}living.glb`, false, true).scene };
}
/** The three rooms behind the arch, fetched once the living room is on screen. */
export function useRoomsBeyond(lite: boolean) {
  const at = folder(lite), tex = useTextures(at, BEYOND, LIGHT_BEYOND);
  return { tex, scene: useGLTF(`${at}rooms.glb`, false, true).scene };
}
