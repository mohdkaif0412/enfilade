/** One snapshot of the room. Every animated thing in the scene reads from this. */
export type RoomFrame = {
  floor: number;
  plaster: number;
  furnish: number;
  lamps: number;
  evening: number;
  /** how far the light beyond the arch has cleared to show the rooms behind it */
  open: number;
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const outCubic = (t: number) => 1 - (1 - t) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The share of the scroll spent in the living room. The rest walks through the rooms beyond. */
export const LIVING = 0.7;

/** Pure function of scroll progress, so scrolling back always undoes the room exactly. */
export function storyFrame(scroll: number, out: RoomFrame): RoomFrame {
  const p = scroll / LIVING;
  out.floor = range(p, 0.1, 0.33);
  out.plaster = range(p, 0.15, 0.4);
  out.furnish = range(p, 0.38, 0.64);
  out.evening = smooth(range(p, 0.62, 0.78));
  out.open = smooth(range(p, 0.46, 0.62));
  out.lamps = range(p, 0.66, 0.8);
  return out;
}

export const finishedFrame = (evening = 0): RoomFrame => ({ floor: 1, plaster: 1, furnish: 1, lamps: evening, evening, open: 1 });

/** Room dimensions in metres. */
export const ROOM = {
  w: 5.4,
  d: 4.2,
  h: 3,
  wall: 0.22,
  arch: { x: 1.6, w: 1.15, spring: 1.72 },
  niche: { x: 0.52, w: 0.4, y: 1.05, spring: 0.42, depth: 0.15 },
  window: { z0: -1.25, z1: 0.75, y0: 0.7, y1: 2.45 },
} as const;

/** Three rooms in line with the arch. z runs away from the living room. */
export const ENFILADE = {
  w: 4.4,
  rooms: [{ z0: -2.62, z1: -7.1 }, { z0: -7.32, z1: -11.1 }, { z0: -11.32, z1: -15.3 }],
  window: { w: 1.7, spring: 1.75 },
} as const;
