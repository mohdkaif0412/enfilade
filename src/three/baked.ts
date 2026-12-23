import * as THREE from "three";
import { ROOM, ENFILADE as E } from "./frame";
import scales from "./light.json";

/**
 * One shader for every surface. Light was worked out in Blender (tools/bake) and stored in layers:
 * daylight, sun, the glow of the next room, and each lamp. The site only mixes the layers, so day can turn into
 * evening, lamps can come on one by one, and walls, floors and cloth can take any colour.
 */
const v3 = (a: readonly number[]) => `vec3(${a.map((n) => n.toFixed(4)).join(", ")})`;
const X = ROOM.arch.x, [A, B, C] = E.rooms;
export const LAMP_AT = { pendant: [-0.62, 1.76, -0.12], floor: [-2.3, 1.5, -1.56], sconce: [0.52, 1.885, -2.0] } as const;
const ROOM_KEY = [[X - 1.3, 1.71, (A.z0 + A.z1) / 2 - 0.1], [X + 1.72, 1.5, B.z1 + 0.72], [X, 1.6, C.z1 - 0.3]];
const ROOM_BOX = [A, B, C].map((r) => [[X - E.w / 2, 0, r.z1], [X + E.w / 2, ROOM.h, r.z0], [X + 0.2, 1.3, r === A ? -4.4 : r === B ? -9 : -13]]);

/** Shared by every material in one scene. */
export function lightRig() {
  const c = () => ({ value: new THREE.Color(0, 0, 0) });
  return {
    /** whether the rooms behind the arch are ready to be seen */
    beyond: { value: 0, at: 0, to: 0 },
    uAmb: c(), uSun: c(), uSpill: c(), uPendant: c(), uFloorLamp: c(), uSconce: c(),
    /** 0 day, 1 evening: which reflections to show */
    uDusk: { value: 0 }, uTime: { value: 0 },
    /** how far the window frame and the furniture have arrived, and where each large piece stands: x, z, reach, arrival */
    uWindow: { value: 1 }, uFurnish: { value: 1 }, uHung: { value: new THREE.Vector2(1, 1) }, uPieces: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 1)) },
    /** plaster going over concrete, and one colour going over another */
    uSpread: { value: 1 }, uPlaster: { value: new THREE.Color("#efeade") }, uUnder: { value: new THREE.Color("#efeade") }, uRecoat: { value: 0 },
  };
}
export type Rig = ReturnType<typeof lightRig>;

type Kind = "surface" | "wall" | "slab" | "plank" | "tile" | "rug" | "leaf" | "sheer" | "shade" | "glow";
export type BakedOptions = {
  kind?: Kind;
  /** undefined: living room. 0 to 2: one of the rooms beyond. */
  room?: number;
  light?: { a?: THREE.Texture; b?: THREE.Texture; bare?: THREE.Texture };
  probes: THREE.Texture; wear: THREE.Texture;
  color?: string | THREE.Color; tinted?: boolean;
  map?: THREE.Texture; normal?: THREE.Texture; map2?: THREE.Texture; normal2?: THREE.Texture;
  /** repeats per metre, for textures laid by the metre; leave out when the model brings its own coordinates */
  repeat?: number; bump?: number; rough?: number; metal?: number; sheen?: number; cutout?: boolean; dado?: boolean; arrives?: boolean; vertexLight?: boolean; ownLight?: boolean; wood?: boolean; solid?: boolean;
  uniforms?: Record<string, THREE.IUniform>;
};

const VERTEX = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying vec2 vUv0; varying vec2 vL; varying vec4 vTint; varying vec3 vLA; varying vec3 vLB; varying vec3 vExtra;
uniform float uTime;
#ifdef TINTED
attribute vec4 _tint;
#endif
#ifdef VERTEX_LIGHT
attribute vec3 _la;
#ifndef ROOM
attribute vec3 _lb;
#endif
#endif
#ifdef PLANK
attribute vec3 aPlank;
#endif
#ifdef LM_UV1
attribute vec2 uv1;
#endif
#if defined(RUG) && !defined(ROOM)
uniform float uRoll; uniform vec3 uRugAt;
#endif
void main() {
  vec3 p = position, n = normal; vUv0 = uv; vTint = vec4(1.0); vLA = vLB = vec3(0.0); vExtra = vec3(0.0);
  #ifdef LM_UV1
    vL = uv1;
  #else
    vL = uv;
  #endif
  #ifdef TINTED
    vTint = _tint;
  #endif
  #ifdef VERTEX_LIGHT
    vLA = _la;
    #ifndef ROOM
      vLB = _lb;
    #endif
  #endif
  #ifdef PLANK
    vUv0 = vec2(position.z * aPlank.z, position.x) * 1.1 + aPlank.xy;
    vExtra = vec3(position.x, position.z * aPlank.z, aPlank.z);
    #ifdef USE_INSTANCING_COLOR
      vTint.rgb = instanceColor;
    #endif
  #endif
  vec4 w = vec4(p, 1.0); vec3 wn = n;
  #ifdef USE_INSTANCING
    w = instanceMatrix * w; wn = mat3(instanceMatrix) * wn;
  #endif
  w = modelMatrix * w; wn = mat3(modelMatrix) * wn;
  #if defined(RUG) && !defined(ROOM)
    // the far part of the rug is still wound up: wrap it round a roll that shrinks as it travels
    float L = 2.86, s = w.x - uRugAt.x + L * 0.5, edge = L * uRoll, left = L - edge;
    float R = sqrt(left * 0.016 / 3.1416 + 0.0009) * smoothstep(0.0, 0.06, 1.0 - uRoll), lift = w.y - uRugAt.y;
    if (s > edge && R > 0.002) {
      float q = (s - edge) / max(left, 1e-4), r = R * (1.0 - 0.6 * q) , a = q * left / (R * 0.8);
      w.x = uRugAt.x - L * 0.5 + edge + sin(a) * (r - lift); w.y = uRugAt.y + R - cos(a) * (r - lift) + lift * 0.0;
      wn = vec3(wn.x * cos(a) - wn.y * sin(a), wn.x * sin(a) + wn.y * cos(a), wn.z); vExtra.x = 1.0;
    }
  #endif
  #ifdef LEAF
    float sway = max(0.0, w.y - 0.45) * 0.012;
    w.xz += sway * vec2(sin(uTime * 0.9 + w.x * 3.0 + w.y * 2.0), cos(uTime * 0.7 + w.z * 4.0));
  #endif
  #ifdef SHEER
    float hang = 1.0 - clamp(w.y / 2.6, 0.0, 1.0);
    w.x += hang * hang * 0.022 * sin(uTime * 0.6 + w.z * 2.2 + w.x * 3.0) ; w.z += hang * hang * 0.012 * sin(uTime * 0.45 + 1.7 + w.x);
  #endif
  vW = w.xyz; vN = normalize(wn);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vW; varying vec3 vN; varying vec2 vUv0; varying vec2 vL; varying vec4 vTint; varying vec3 vLA; varying vec3 vLB; varying vec3 vExtra;
uniform vec3 uAmb; uniform vec3 uSun; uniform vec3 uSpill; uniform vec3 uPendant; uniform vec3 uFloorLamp; uniform vec3 uSconce;
uniform float uDusk; uniform float uWindow; uniform float uFurnish; uniform vec2 uHung; uniform vec4 uPieces[6];
uniform sampler2D uLA; uniform sampler2D uLB; uniform sampler2D uLC; uniform sampler2D uProbes; uniform sampler2D uWear;
uniform sampler2D uMap; uniform sampler2D uNor; uniform sampler2D uMap2; uniform sampler2D uNor2;
uniform vec3 uColor; uniform float uRepeat; uniform float uBump; uniform float uRough; uniform float uMetal; uniform float uSheen;
uniform float uSpread; uniform vec3 uPlaster; uniform vec3 uUnder; uniform float uRecoat;
#ifdef TILE
uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uAN; uniform sampler2D uBN; uniform vec3 uAi; uniform vec3 uBi; uniform float uFlip;
#endif
#if defined(SHADE) || defined(GLOW)
uniform float uOn; uniform vec3 uGlow;
#endif
const float PI = 3.14159265;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return 0.55 * vn(p) + 0.28 * vn(p * 2.1 + 7.0) + 0.17 * vn(p * 4.7 + 19.0); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

/** Surface relief without stored tangents. */
vec3 relief(vec3 n, vec2 uv, vec2 xy) {
  vec3 q0 = dFdx(vW), q1 = dFdy(vW); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B)); if (d <= 0.0) return n;
  return normalize((T * xy.x + B * xy.y) * inversesqrt(d) + n);
}
vec2 nor(sampler2D t, vec2 uv) { vec4 c = texture2D(t, uv); return c.ra * 2.0 - 1.0; }

/** Baked light knows how much, not from where; relief is lit by comparing the bumpy surface with the flat one. */
float lean(vec3 nm, vec3 ng, vec3 l, float soft) { return clamp((max(dot(nm, l), 0.0) + soft) / (max(dot(ng, l), 0.0) + soft), 0.25, 2.2); }

vec3 look(vec3 d, float rough, float row) {
  vec2 uv = vec2(0.5 + atan(d.x, -d.z) / (2.0 * PI), 0.5 + asin(clamp(d.y, -1.0, 1.0)) / PI);
  uv = clamp(uv, vec2(0.004, 0.008), vec2(0.996, 0.992));
  float l = clamp(rough < 0.3 ? rough / 0.3 : rough < 0.55 ? 1.0 + (rough - 0.3) / 0.25 : 2.0 + (rough - 0.55) / 0.35, 0.0, 3.0), i = min(floor(l), 2.0);
  vec2 at = vec2(uv.x / 4.0, 1.0 - (row + uv.y) / 5.0);
  vec3 a = texture2D(uProbes, at + vec2(i / 4.0, 0.0)).rgb, b = texture2D(uProbes, at + vec2((i + 1.0) / 4.0, 0.0)).rgb, c = mix(a, b, l - i);
  return c * c * ${scales.probe.toFixed(1)};
}
vec3 inside(vec3 r, vec3 lo, vec3 hi, vec3 c) { // where a reflected ray meets the room's walls
  vec3 p = clamp(vW, lo + 0.02, hi - 0.02), t = max((hi - p) / r, (lo - p) / r); return normalize(p + r * min(min(t.x, t.y), t.z) - c);
}
float shine(vec3 n, vec3 v, vec3 l, float rough) {
  vec3 h = normalize(v + l); float a = max(rough * rough, 0.02), a2 = a * a, nh = max(dot(n, h), 0.0), d = nh * nh * (a2 - 1.0) + 1.0;
  return min(a2 / (PI * d * d), 24.0) * smoothstep(-0.05, 0.15, dot(n, l)) * 0.8;
}
float arrived() {
  float m = smoothstep(0.86, 1.0, uFurnish);
  for (int i = 0; i < 6; i++) { vec4 p = uPieces[i]; m = max(m, p.w * (1.0 - smoothstep(p.z * 0.55, p.z * 1.5, distance(vW.xz, p.xy)))); }
  return m;
}

void main() {
  vec3 ng = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), nm = ng, v = normalize(cameraPosition - vW);
  #ifdef LEAF
    if (dot(ng, v) < 0.0) ng = -ng;
    nm = ng;
  #endif
  vec3 col = uColor * vTint.rgb; float rough = uRough, metal = uMetal, alpha = 1.0, wet = 0.0, dim = 1.0;
  #ifdef SOLID
    rough = vTint.a;
  #endif
  vec2 lm = vL;
  vec3 an = abs(ng); vec2 wuv = an.x > 0.6 ? vW.zy : (an.y > 0.6 ? vW.xz : vW.xy);
  vec3 wear = texture2D(uWear, wuv * 0.37 + vW.yx * 0.11).rgb;

  #ifdef WALL
    #ifdef ROOM
      col *= (0.93 + 0.13 * fbm(wuv * 1.4 + 3.0)) * (0.965 + 0.07 * wear.g);
      #ifdef DADO
        float dado = 1.0 - smoothstep(1.03, 1.034, vW.y); if (an.y < 0.6) { col = mix(col, vec3(0.392, 0.157, 0.094) * (0.93 + 0.13 * fbm(wuv * 1.4)), dado); rough = mix(rough, 0.6, dado); }
      #endif
      nm = relief(ng, wuv, nor(uNor, wuv * 0.62) * 0.55); rough += (wear.r - 0.5) * 0.12;
    #else
      vec2 cuv = wuv * 0.42, puv = wuv * 0.62;
      float run = 0.66 * (vW.x + 2.7) / 5.4 + 0.1 * vW.y / 3.0 + 0.08 * (2.1 - vW.z) / 4.2;
      vec2 q = wuv + 0.35 * vec2(vn(wuv * 1.3), vn(wuv * 1.3 + 9.0));
      float stroke = fbm(vec2(q.x * 1.6 + q.y * 1.1, q.y * 4.2 - q.x * 2.0));
      // the wet edge feathers out the way a trowel leaves it
      float front = uSpread * 1.36 - (run + 0.3 * stroke) - 0.03, laid = smoothstep(0.0, 0.075, front + (wear.g - 0.5) * 0.05) * step(0.0001, uSpread);
      laid = mix(laid, uSpread, uRecoat); // in the material studio one colour simply melts into the next
      wet = (1.0 - uRecoat) * laid * (1.0 - smoothstep(0.03, 0.36, front));
      vec3 conc = texture2D(uMap2, cuv).rgb * (0.92 + 0.16 * fbm(wuv * 0.8)) * vec3(0.80, 0.80, 0.785);
      float body = (0.93 + 0.12 * fbm(wuv * 1.4 + 3.0)) * (0.965 + 0.07 * wear.g);
      vec3 limeC = vec3(0.86, 0.82, 0.73); float up = uRecoat * step(0.6, an.y);
      vec3 plas = mix(uPlaster, limeC, up) * body * (1.0 - 0.18 * wet), base = mix(conc, mix(uUnder, limeC, up) * body, uRecoat);
      col = mix(base, plas, laid); float lime = max(laid, uRecoat);
      rough = mix(mix(0.9, 0.84, uRecoat), mix(0.84, 0.42, wet), laid) + (wear.r - 0.5) * 0.14;
      nm = relief(ng, wuv, mix(nor(uNor2, cuv) * 0.9, nor(uNor, puv) * 0.6, lime));
    #endif
  #elif defined(SLAB)
    lm = vec2((vW.x + 2.7) / 5.4, 1.0 - (2.1 - vW.z) / 4.72);
    col = texture2D(uMap, vW.xz * 0.42).rgb * (0.86 + 0.24 * fbm(vW.xz * 0.9)) * vec3(0.70, 0.70, 0.68); nm = relief(ng, vW.xz, nor(uNor2, vW.xz * 0.42) * 0.6); rough = 0.72 + (wear.r - 0.5) * 0.3;
  #elif defined(PLANK)
    lm = vec2((vW.x + 2.7) / 5.4, 1.0 - (2.1 - vW.z) / 4.72);
    vec3 wood = texture2D(uMap, vUv0).rgb; float grain = lum(wood);
    col *= wood; nm = relief(ng, vUv0, nor(uNor, vUv0) * uBump);
    float side = 0.0695 - abs(vExtra.x), tip = vExtra.z * 0.5 - abs(vExtra.y);
    dim = 0.55 + 0.45 * smoothstep(0.0, 0.0025, side) * smoothstep(0.0, 0.004, tip); if (ng.y < 0.5) dim *= 0.55;
    rough = uRough + (0.16 - grain) * 0.35 + (wear.r - 0.5) * 0.3 + (wear.g - 0.5) * 0.08;
  #elif defined(TILE)
    #ifdef ROOM
      vec2 fuv = vW.xz * uRepeat;
      #if ROOM == 2
        // boards, each cut from a different part of the log
        float k = floor(vW.x / 0.165), u = fract(vW.x / 0.165), off = h21(vec2(k, 3.0)), z = vW.z / 1.75 + off, m = floor(z), t = fract(z), id = h21(vec2(k, m));
        fuv = vec2(vW.z * 0.85 + id * 7.0, vW.x * 0.85 + id * 3.0); col = texture2D(uMap, fuv).rgb * uColor * (0.84 + 0.26 * id);
        dim = 0.45 + 0.55 * smoothstep(0.0, 0.012, min(u, 1.0 - u)) * smoothstep(0.0, 0.0016, min(t, 1.0 - t)); rough = uRough + (wear.r - 0.5) * 0.26;
      #else
        col = texture2D(uMap, fuv).rgb * uColor; rough = uRough + (wear.r - 0.5) * 0.22;
        #if ROOM == 1
          nm = relief(ng, fuv, nor(uNor, fuv) * 0.7);
        #endif
      #endif
    #else
      lm = vec2((vW.x + 2.7) / 5.4, 1.0 - (2.1 - vW.z) / 4.72);
      vec2 ua = vW.xz / uAi.y, ub = vW.xz / uBi.y; float pa = uAi.x * (1.0 - uFlip), pb = uBi.x * uFlip; alpha = pa + pb;
      float k = alpha > 0.0 ? pb / alpha : 0.0;
      col = mix(texture2D(uA, ua).rgb, texture2D(uB, ub).rgb, k); rough = mix(uAi.z, uBi.z, k) + (wear.r - 0.5) * 0.22; nm = relief(ng, vW.xz, mix(nor(uAN, ua), nor(uBN, ub), k) * 0.6);
    #endif
  #else
    #ifdef HAS_MAP
      vec4 t = texture2D(uMap, vUv0 * uRepeat); col *= t.rgb;
      #ifdef CUTOUT
        alpha = clamp((t.a - 0.5) / max(fwidth(t.a), 0.08) + 0.5, 0.0, 1.0); if (alpha < 0.02) discard;
      #endif
      #ifdef WOOD
        rough += (0.16 - lum(t.rgb)) * 0.3;
      #endif
    #endif
    #ifdef HAS_NORMAL
      #ifdef RUG
        nm = relief(ng, vUv0, nor(uNor, vUv0 * vec2(9.0, 5.7)) * uBump);
      #else
        nm = relief(ng, vUv0, nor(uNor, vUv0 * uRepeat) * uBump);
      #endif
    #endif
    rough += (wear.r - 0.5) * 0.16 + (wear.b - 0.5) * 0.16 * metal;
  #endif
  rough = clamp(rough, 0.06, 1.0);

  vec3 la, lb; float hard = 0.0;
  #ifdef VERTEX_LIGHT
    la = vLA; lb = vLB;
  #else
    la = texture2D(uLA, lm).rgb;
    #ifndef ROOM
      lb = texture2D(uLB, lm).rgb;
    #endif
  #endif
  vec3 e, spec = vec3(0.0); vec3 f0 = mix(vec3(0.04), col, metal);
  float nv = clamp(dot(nm, v), 0.0, 1.0); vec3 r = reflect(-v, nm);
  #ifdef ROOM
    e = la * la * ${scales.rooms[0].toFixed(3)};
    vec3 lk = normalize((ROOM == 0 ? ${v3(ROOM_KEY[0])} : ROOM == 1 ? ${v3(ROOM_KEY[1])} : ${v3(ROOM_KEY[2])}) - vW);
    e *= lean(nm, ng, lk, 0.45) * uRoomLevel;
    #ifdef SHEER
      e = e * 1.15 + vec3(0.30, 0.285, 0.26) * uRoomLevel; // daylight coming through the cloth
    #endif
    spec += e * shine(nm, v, lk, rough) * f0 * 0.6;
    vec3 env = look(inside(r, ROOM == 0 ? ${v3(ROOM_BOX[0][0])} : ROOM == 1 ? ${v3(ROOM_BOX[1][0])} : ${v3(ROOM_BOX[2][0])}, ROOM == 0 ? ${v3(ROOM_BOX[0][1])} : ROOM == 1 ? ${v3(ROOM_BOX[1][1])} : ${v3(ROOM_BOX[2][1])}, ROOM == 0 ? ${v3(ROOM_BOX[0][2])} : ROOM == 1 ? ${v3(ROOM_BOX[1][2])} : ${v3(ROOM_BOX[2][2])}), rough, float(ROOM) + 2.0) * uRoomLevel;
  #else
    la = la * la * ${v3(scales.day)}; lb = lb * lb * ${v3(scales.eve)};
    #ifdef BARE
      #if defined(WALL) || defined(SLAB) || defined(PLANK)
        float m = arrived();
      #else
        float m = smoothstep(0.5, 0.86, uFurnish);
      #endif
      #ifdef WALL
        // what hangs on the wall brings its own shadow with it
        if (vW.z < -1.9 && vW.y > 1.25) {
          vec2 q = abs(vW.xy - vec2(-1.445, 1.66)) - vec2(0.6, 0.38);
          float hide = max((1.0 - uHung.x) * (1.0 - smoothstep(0.0, 0.32, length(max(q, 0.0)))), (1.0 - uHung.y) * (1.0 - smoothstep(0.12, 0.3, distance(vW.xy, vec2(0.52, 1.885)))));
          vec3 b = texture2D(uLC, lm).rgb; la.r = mix(la.r, max(la.r, b.r * b.r * 3.0 * 0.69), hide);
        }
      #endif
      vec3 c = texture2D(uLC, lm).rgb; c = c * c * ${v3([scales.day[0], scales.day[1], scales.day[1]])}; 
      #if !defined(WALL) && !defined(SLAB) && !defined(PLANK)
        // the skirting is up before the sofa, and the sofa's frame before its cushions, so neither is in their shadow yet
        c.r = max(c.r, 0.2 * (1.0 - smoothstep(0.34, 0.56, uFurnish)));
      #endif
      la = mix(vec3(c.r, mix(c.g, c.b, uWindow), la.b), la, m);
    #endif
    #ifdef RUG
      // the underside was baked lying on the floor, so what is still rolled up gets plain room light instead
      la = mix(la, vec3(0.2 * (0.72 + 0.28 * ng.y), 0.0, la.b), vExtra.x);
    #endif
    vec3 lw = normalize(vec3(-2.9, 1.7, -0.25) - vW), ls = normalize(vec3(-6.0, 4.5, 1.5)), l1 = normalize(${v3(LAMP_AT.pendant)} - vW), l2 = normalize(${v3(LAMP_AT.floor)} - vW), l3 = normalize(${v3(LAMP_AT.sconce)} - vW), l4 = normalize(vec3(${X.toFixed(2)}, 1.3, -2.9) - vW);
    vec3 e0 = uAmb * la.r * lean(nm, ng, lw, 0.45), e1 = uSun * la.g * lean(nm, ng, ls, 0.3), e2 = uPendant * lb.r * lean(nm, ng, l1, 0.4), e3 = uFloorLamp * lb.g * lean(nm, ng, l2, 0.4), e4 = uSconce * lb.b * lean(nm, ng, l3, 0.4);
    e = e0 + e1 + e2 + e3 + e4 + uSpill * la.b * lean(nm, ng, l4, 0.5);
    if (rough < 0.8) spec += (e1 * shine(nm, v, ls, rough) + e2 * shine(nm, v, l1, rough) + e3 * shine(nm, v, l2, rough) + e4 * shine(nm, v, l3, rough)) * f0;
    vec3 d = inside(r, vec3(-2.7, 0.0, -2.1), vec3(2.7, 3.0, 4.6), vec3(0.2, 1.3, 1.2));
    vec3 env = mix(look(d, rough, 0.0) * uProbeDay, look(d, rough, 1.0) * uProbeEve, uDusk);
  #endif
  e *= dim;
  // reflections fade where little light reaches, so nothing shines in a crevice
  float open = clamp(lum(e) * 3.2 + 0.06, 0.0, 1.0);
  vec4 g = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); vec2 ab = vec2(-1.04, 1.04) * (min(g.x * g.x, exp2(-9.28 * nv)) * g.x + g.y) + g.zw;
  spec += env * (1.0 - 0.75 * rough * rough) * (f0 * ab.x + ab.y) * open * dim;
  vec3 outc = col * (1.0 - metal) * e + spec;
  #ifdef CLOTH
    outc += mix(vec3(1.0), col, 0.6) * pow(1.0 - nv, 3.0) * uSheen * e;
  #endif
  #ifdef LEAF
    outc += col * vec3(1.05, 1.2, 0.5) * e * 0.28;
  #endif
  #ifdef SHEER
    outc += col * e * 0.25; 
    #ifndef ROOM
      outc += col * uAmb * 0.05;
    #endif
  #endif
  #ifdef SHADE
    // cloth lit from inside: brightest level with the bulb, the weave just visible
    float h = clamp((vW.y - 1.341) / 0.282, 0.0, 1.0), belly = exp(-pow((h - 0.42) / 0.42, 2.0));
    outc += uGlow * uOn * (0.42 + 0.95 * belly) * (0.9 + 0.2 * h21(floor(vec2(atan(vW.x + 2.3, vW.z + 1.56) * 60.0, vW.y * 420.0)))) * (0.75 + 0.25 * nv);
  #endif
  #ifdef GLOW
    outc += uGlow * uOn;
  #endif
  #ifdef ARRIVES
    alpha *= uShow;
  #endif
  gl_FragColor = vec4(max(outc, 0.0), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const COMMON = "uniform float uShow; uniform float uRoomLevel; uniform float uProbeDay; uniform float uProbeEve;\n";

export type BakedMaterial = THREE.ShaderMaterial;
export function baked(rig: Rig, o: BakedOptions): BakedMaterial {
  const kind = o.kind ?? "surface", d: Record<string, string | number> = {};
  if (o.room !== undefined) d.ROOM = o.room;
  if (kind !== "surface") d[kind.toUpperCase()] = "";
  if (o.map) d.HAS_MAP = "";
  if (o.normal) d.HAS_NORMAL = "";
  if (o.tinted) d.TINTED = "";
  if (o.vertexLight) d.VERTEX_LIGHT = "";
  if (o.cutout) d.CUTOUT = "";
  if (o.dado) d.DADO = "";
  if (o.arrives) d.ARRIVES = "";
  if (o.ownLight) d.LM_UV1 = "";
  if (o.wood) d.WOOD = "";
  if (o.solid) d.SOLID = "";
  if (o.sheen) d.CLOTH = "";
  if (o.light?.bare) d.BARE = "";
  const m = new THREE.ShaderMaterial({
    defines: d, vertexShader: VERTEX, fragmentShader: COMMON + FRAGMENT, side: THREE.DoubleSide,
    uniforms: {
      ...rig,
      uLA: { value: o.light?.a ?? null }, uLB: { value: o.light?.b ?? null }, uLC: { value: o.light?.bare ?? null }, uProbes: { value: o.probes }, uWear: { value: o.wear },
      uMap: { value: o.map ?? null }, uNor: { value: o.normal ?? null }, uMap2: { value: o.map2 ?? null }, uNor2: { value: o.normal2 ?? null },
      uColor: { value: new THREE.Color(o.color ?? "#ffffff") }, uRepeat: { value: o.repeat ?? 1 }, uBump: { value: o.bump ?? 0.6 }, uRough: { value: o.rough ?? 0.7 }, uMetal: { value: o.metal ?? 0 }, uSheen: { value: o.sheen ?? 0 },
      uShow: { value: 1 }, uRoomLevel: { value: 1.6 }, uProbeDay: { value: 1 }, uProbeEve: { value: 1 },
      ...o.uniforms,
    },
  });
  if (o.cutout || o.arrives) m.alphaToCoverage = true;
  return m;
}
/** The exporter stores metre coordinates divided by this, to fit 16 bits. See tools/bake/encode.mjs. */
export const UV_SPAN = 16;
