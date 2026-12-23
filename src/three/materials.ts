"use client";
import { useTexture } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { caneTexture, contactTexture, dhurrieTextures, shadeGlow } from "./canvasTextures";
import { ROOM } from "./frame";

const T = (n: string) => `/textures/${n}.webp`;
export const TEXTURES = {
  wallTint: T("concrete_wall_008_tint"),
  wallNor: T("concrete_wall_008_nor"),
  plasterTint: T("clay_plaster_tint"),
  plasterNor: T("clay_plaster_nor"),
  slabTint: T("concrete_floor_02_tint"),
  slabNor: T("concrete_floor_02_nor"),
  teak: T("teak_veneer_diff"),
  teakNor: T("teak_veneer_nor"),
  teakRough: T("teak_veneer_rough"),
  linen: T("rough_linen_tint"),
  linenNor: T("rough_linen_nor"),
};

/** Darkens surfaces towards the edges of the room box: stands in for baked ambient occlusion. */
const AO = /* glsl */ `
float roomAO(vec3 p, vec3 n) {
  float back = float(${(-ROOM.d / 2).toFixed(2)});
  if (p.z < back - 0.02) return (p.x < 1.0 && p.x > -2.0) ? 0.66 : 1.0;
  vec3 an = abs(n);
  float a = 1.0;
  if (an.x < 0.5) a *= (1.0 - 0.34 * exp(-(p.x + ${(ROOM.w / 2).toFixed(2)}) / 0.3)) * (1.0 - 0.34 * exp(-(${(ROOM.w / 2).toFixed(2)} - p.x) / 0.3));
  if (an.y < 0.5) a *= (1.0 - 0.34 * exp(-max(p.y, 0.0) / 0.26)) * (1.0 - 0.3 * exp(-(${ROOM.h.toFixed(2)} - p.y) / 0.3));
  if (an.z < 0.5) a *= 1.0 - 0.36 * exp(-(p.z - back) / 0.32);
  return clamp(a, 0.0, 1.0);
}`;

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return 0.55*vn(p) + 0.28*vn(p*2.1+7.0) + 0.17*vn(p*4.7+19.0); }`;

function worldVaryings(shader: { vertexShader: string }) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN;")
    .replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 wp4 = vec4(transformed, 1.0);
      vec3 wn3 = objectNormal;
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
      #endif
      vW = (modelMatrix * wp4).xyz; vWN = normalize(mat3(modelMatrix) * wn3);`,
    );
}

/** Concrete that turns into trowelled lime plaster as uSpread goes from 0 to 1. */
function shellMaterial(tint: THREE.Texture, nor: THREE.Texture, plaster?: { tint: THREE.Texture; nor: THREE.Texture }) {
  const uniforms = {
    uSpread: { value: 0 },
    uPlaster: { value: new THREE.Color("#efeade") },
    /** Previous plaster colour, and whether new plaster goes over it rather than over concrete. */
    uUnder: { value: new THREE.Color("#efeade") },
    uRecoat: { value: 0 },
    uPT: { value: plaster?.tint ?? tint },
    uPN: { value: plaster?.nor ?? nor },
  };
  const m = new THREE.MeshStandardMaterial({ map: tint, normalMap: nor, roughness: 0.92, color: "#f6f6f4" });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    worldVaryings(s);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vW; varying vec3 vWN;
        uniform float uSpread; uniform float uRecoat; uniform vec3 uPlaster; uniform vec3 uUnder; uniform sampler2D uPT; uniform sampler2D uPN;
        ${NOISE}${AO}`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 wn = abs(vWN);
        vec2 wuv = wn.x > 0.6 ? vW.zy : (wn.y > 0.6 ? vW.xz : vW.xy);
        vec2 cuv = wuv * 0.42;
        vec2 puv = wuv * 0.62;
        float run = 0.66 * (vW.x + 2.7) / 5.4 + 0.1 * vW.y / 3.0 + 0.08 * (2.1 - vW.z) / 4.2;
        // long arcs of the trowel, then a ragged fine edge
        vec2 q = wuv + 0.35 * vec2(vn(wuv * 1.3), vn(wuv * 1.3 + 9.0));
        float stroke = fbm(vec2(q.x * 1.6 + q.y * 1.1, q.y * 4.2 - q.x * 2.0));
        float front = uSpread * 1.32 - (run + 0.34 * stroke) - 0.02;
        float laid = smoothstep(0.0, 0.012, front) * step(0.0001, uSpread);
        float wet = laid * (1.0 - smoothstep(0.02, 0.3, front));
        vec3 conc = texture2D(map, cuv).rgb * (0.9 + 0.2 * fbm(wuv * 0.8));
        float mott = 0.93 + 0.13 * fbm(wuv * 1.4 + 3.0);
        float body = mix(1.0, texture2D(uPT, puv).r * 1.12, 0.55) * mott;
        // recolouring is for walls; the ceiling stays lime
        vec3 limeC = vec3(0.86, 0.82, 0.73);
        float ceil_ = uRecoat * step(0.6, wn.y);
        vec3 plas = mix(uPlaster, limeC, ceil_) * body * (1.0 - 0.2 * wet);
        vec3 base = mix(conc * diffuseColor.rgb, mix(uUnder, limeC, ceil_) * body, uRecoat);
        diffuseColor.rgb = mix(base, plas, laid);
        diffuseColor.rgb *= roomAO(vW, vWN);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `float roughnessFactor = mix(mix(roughness, 0.86, uRecoat), mix(0.86, 0.5, wet), laid);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `mat3 wt = getTangentFrame(-vViewPosition, normal, wuv);
        vec3 nc = texture2D(normalMap, cuv).xyz * 2.0 - 1.0; nc.xy *= 0.8;
        vec3 np = texture2D(uPN, puv).xyz * 2.0 - 1.0; np.xy *= 0.42;
        normal = normalize(wt * normalize(mix(nc, np, max(laid, uRecoat))));`,
      );
  };
  return Object.assign(m, { shell: uniforms });
}

/** Tiled floors laid over the teak. Tiles flip from floor A to floor B one by one as uFlip runs 0 to 1. */
export function tileMaterial(blank: THREE.Texture) {
  const uniforms = {
    uA: { value: blank }, uB: { value: blank }, uAN: { value: blank }, uBN: { value: blank },
    /** x: 1 when this floor is a tile (0 shows the teak), y: metres per repeat, z: roughness */
    uAi: { value: new THREE.Vector3(0, 1, 0.7) }, uBi: { value: new THREE.Vector3(0, 1, 0.7) },
    uFlip: { value: 1 },
  };
  const m = new THREE.MeshStandardMaterial({ map: blank, normalMap: blank });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    worldVaryings(s);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vW; varying vec3 vWN;
        uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uAN; uniform sampler2D uBN;
        uniform vec3 uAi; uniform vec3 uBi; uniform float uFlip;
        ${NOISE}${AO}`)
      .replace("#include <map_fragment>", `
        vec2 cell = floor(vW.xz / 0.3 + 0.001);
        float turn = step(0.72 * (cell.x * 0.3 + 2.7) / 5.4 + 0.24 * h21(cell + 40.0), uFlip * 1.05 - 0.02);
        vec3 inf = mix(uAi, uBi, turn);
        if (inf.x < 0.5) discard;
        vec2 fuv = vW.xz / inf.y;
        vec3 ca = texture2D(uA, vW.xz / uAi.y).rgb, cb = texture2D(uB, vW.xz / uBi.y).rgb;
        diffuseColor.rgb = mix(ca, cb, turn) * roomAO(vW, vWN);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = inf.z;")
      .replace("#include <normal_fragment_maps>", `
        mat3 ft = getTangentFrame(-vViewPosition, normal, fuv);
        vec3 fn = mix(texture2D(uAN, vW.xz / uAi.y).xyz, texture2D(uBN, vW.xz / uBi.y).xyz, turn) * 2.0 - 1.0;
        fn.xy *= 0.5;
        normal = normalize(ft * fn);`);
  };
  return Object.assign(m, { tile: uniforms });
}

export type ShellMaterial = ReturnType<typeof shellMaterial>;

function repeat(t: THREE.Texture, k: number) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(k, k);
  t.anisotropy = 8;
}

export function useRoomMaterials() {
  const tex = useTexture(TEXTURES);
  return useMemo(() => {
    for (const t of Object.values(tex)) repeat(t, 1);
    for (const t of [tex.wallTint, tex.plasterTint, tex.slabTint, tex.teak, tex.linen]) t.colorSpace = THREE.SRGBColorSpace;
    for (const t of [tex.teak, tex.teakNor, tex.teakRough]) repeat(t, 1.1);
    for (const t of [tex.linen, tex.linenNor]) repeat(t, 2.6);

    const wall = shellMaterial(tex.wallTint, tex.wallNor, { tint: tex.plasterTint, nor: tex.plasterNor });
    const slab = shellMaterial(tex.slabTint, tex.slabNor);

    const wood = (color: string, rough = 0.62) =>
      new THREE.MeshStandardMaterial({
        map: tex.teak, normalMap: tex.teakNor, roughnessMap: tex.teakRough, roughness: rough / 0.62, color,
        normalScale: new THREE.Vector2(0.5, 0.5),
      });
    const teak = wood("#cbaa85");
    const plank = wood("#d2b48f", 0.55);
    plank.onBeforeCompile = (s) => {
      worldVaryings(s);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aPlank;")
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>
          vec2 pk = vec2(position.z * aPlank.z, position.x) * 1.1 + aPlank.xy;
          vMapUv = pk; vNormalMapUv = pk; vRoughnessMapUv = pk;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vWN;${AO}`)
        .replace("#include <map_fragment>", `#include <map_fragment>\ndiffuseColor.rgb *= roomAO(vW, vWN);`);
    };

    const fabric = (color: string) =>
      new THREE.MeshStandardMaterial({
        map: tex.linen, normalMap: tex.linenNor, roughness: 0.96, color, normalScale: new THREE.Vector2(0.7, 0.7),
      });

    const cane = caneTexture();
    const rug = dhurrieTextures();
    return {
      wall, slab, teak, plank, rug,
      sofa: fabric("#e6dcc8"),
      rust: fabric("#a9553a"),
      kota: fabric("#5f6d5f"),
      ochre: fabric("#b98f4c"),
      brass: new THREE.MeshStandardMaterial({ color: "#b98f45", metalness: 1, roughness: 0.3 }),
      brassIn: new THREE.MeshStandardMaterial({ color: "#e9d3a0", metalness: 0.3, roughness: 0.6, side: THREE.BackSide, emissive: "#ffb45e", emissiveIntensity: 0 }),
      shade: new THREE.MeshStandardMaterial({ color: "#efe3c9", roughness: 0.95, side: THREE.DoubleSide, emissive: "#ffb56b", emissiveMap: shadeGlow(), emissiveIntensity: 0, map: tex.linen }),
      bulb: new THREE.MeshStandardMaterial({ color: "#fff4df", emissive: "#ffc98a", emissiveIntensity: 0, roughness: 0.4 }),
      paper: new THREE.MeshStandardMaterial({ color: "#e4dccb", roughness: 0.9 }),
      cane: new THREE.MeshStandardMaterial({ map: cane, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, bumpMap: cane, bumpScale: 0.6 }),
      cut: new THREE.MeshBasicMaterial({ color: "#2c3a33", toneMapped: false }),
      contact: contactTexture(),
    };
  }, [tex]);
}
export type RoomMaterials = ReturnType<typeof useRoomMaterials>;
