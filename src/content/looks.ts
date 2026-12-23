/** Options in the material studio. `colour` drives both the swatch and the 3D room. */
export const looks = {
  walls: {
    label: "Walls",
    options: [
      { id: "lime-white", name: "Lime white", colour: "#efeade", image: "/swatches/wall-lime-white.webp" },
      { id: "clay-pink", name: "Clay pink", colour: "#d3a08a", image: "/swatches/wall-clay-pink.webp" },
      { id: "deep-green", name: "Deep green", colour: "#4b6153", image: "/swatches/wall-deep-green.webp" },
      { id: "ink-blue", name: "Ink blue", colour: "#3d4f63", image: "/swatches/wall-ink-blue.webp" },
    ],
  },
  floor: {
    label: "Floor",
    options: [
      { id: "teak", name: "Teak", colour: "#8a5a35", image: "/textures/teak_veneer_diff.webp" },
      { id: "terracotta", name: "Terracotta tile", colour: "#b4664a", image: "/textures/terracotta_diff.webp" },
      { id: "terrazzo", name: "Terrazzo", colour: "#d8d3c6", image: "/textures/terrazzo_diff.webp" },
      { id: "kota", name: "Kota stone", colour: "#7a877b", image: "/textures/kota_diff.webp" },
    ],
  },
  sofa: {
    label: "Sofa",
    options: [
      { id: "linen", name: "Natural linen", colour: "#e6dcc8", image: "/swatches/sofa-linen.webp" },
      { id: "rust", name: "Rust", colour: "#a9553a", image: "/swatches/sofa-rust.webp" },
      { id: "olive", name: "Olive", colour: "#7a7c52", image: "/swatches/sofa-olive.webp" },
      { id: "charcoal", name: "Charcoal", colour: "#4a4d4c", image: "/swatches/sofa-charcoal.webp" },
    ],
  },
  light: {
    label: "Light",
    options: [
      { id: "day", name: "Day", colour: "#dfe9ee", image: "/swatches/light-day.webp" },
      { id: "evening", name: "Evening", colour: "#e8a45c", image: "/swatches/light-evening.webp" },
    ],
  },
} as const;

export type LookKey = keyof typeof looks;
export type Look = Record<LookKey, string>;
export const LOOK_KEYS = Object.keys(looks) as LookKey[];
export const defaultLook: Look = { walls: "lime-white", floor: "teak", sofa: "linen", light: "day" };

export const optionOf = (key: LookKey, id: string | null | undefined) =>
  (looks[key].options as readonly { id: string; name: string; colour: string; image?: string }[]).find((o) => o.id === id);

/** Reads a look from query parameters; returns null unless every part is valid. */
export function parseLook(get: (key: string) => string | null): Look | null {
  const entries = LOOK_KEYS.map((k) => [k, get(k)] as const);
  return entries.every(([k, v]) => optionOf(k, v)) ? (Object.fromEntries(entries) as Look) : null;
}
export const describeLook = (look: Look) =>
  LOOK_KEYS.map((k) => `${looks[k].label}: ${optionOf(k, look[k])?.name}`).join(", ");
