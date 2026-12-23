// Draws tileable floor and cork textures: colour plus a normal map from the drawn height.
import sharp from "sharp";
const dir = new URL("../public/textures/", import.meta.url).pathname;
const N = 1024;
const hash = (x, y, s) => { let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + s * 7919, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (u, v, f, s) => { // periodic value noise, u and v in 0..1
  const x = u * f, y = v * f, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi;
  const sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b), w = (i) => ((i % f) + f) % f;
  const p = hash(w(xi), w(yi), s), q = hash(w(xi + 1), w(yi), s), r = hash(w(xi), w(yi + 1), s), t = hash(w(xi + 1), w(yi + 1), s);
  return (p + (q - p) * sa) * (1 - sb) + (r + (t - r) * sa) * sb;
};
const fbm = (u, v, f, s, o = 5) => { let t = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { t += a * noise(u, v, f << i, s + i); n += a; a *= 0.55; } return t / n; };
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Nearest cell point: returns distance and the id of the stone chip. */
function chips(u, v, f, s) {
  const x = u * f, y = v * f, xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (((xi + i) % f) + f) % f, cy = (((yi + j) % f) + f) % f;
    const px = xi + i + 0.1 + 0.8 * hash(cx, cy, s), py = yi + j + 0.1 + 0.8 * hash(cx, cy, s + 1);
    const d = Math.hypot(px - x, py - y);
    if (d < d1) { d2 = d1; d1 = d; id = hash(cx, cy, s + 2); } else if (d < d2) d2 = d;
  }
  return { edge: d2 - d1, id };
}
const joint = (u, v, n, w) => { const e = (t) => { const f = (t * n) % 1; return Math.min(f, 1 - f); }; return Math.min(e(u), e(v)) / n < w ? 1 : 0; };
const jointSoft = (u, v, n, w) => { const e = (t) => { const f = (t * n) % 1; return Math.min(f, 1 - f) / n; }; return 1 - ss(w * 0.5, w * 1.6, Math.min(e(u), e(v))); };

const recipes = {
  terracotta(u, v) {
    const n = 8, tu = Math.floor(u * n), tv = Math.floor(v * n), id = hash(tu, tv, 5), id2 = hash(tu, tv, 9);
    const wob = (noise(u, v, 64, 3) - 0.5) * 0.0022, j = jointSoft(u + wob, v + wob, n, 0.0028);
    let c = mix(hex("#b5694a"), hex("#c98560"), id);
    c = mix(c, hex("#9d5238"), id2 > 0.78 ? 0.5 : 0);
    const m = fbm(u + id, v + id2, 16, 21), fine = fbm(u, v, 128, 31, 3);
    c = c.map((x) => x * (0.84 + 0.24 * m + 0.1 * (fine - 0.5)));
    return [mix(c, hex("#a89a86"), j), 150 + 50 * (m - 0.5) + 26 * (id - 0.5) - 90 * j];
  },
  terrazzo(u, v) {
    const j = joint(u, v, 4, 0.0011);
    let c = hex("#d8d3c6").map((x) => x * (0.95 + 0.1 * fbm(u, v, 16, 3)));
    const tones = ["#f1ede2", "#c6bfb0", "#aaa699", "#b98468", "#8b9488", "#e6dcc6", "#d5bb98", "#ece6da", "#cdc7b9", "#f4f1e8"].map(hex);
    for (const [f, s, cut] of [[34, 3, 0.35], [70, 13, 0.52], [130, 23, 0.6]]) {
      const k = chips(u, v, f, s);
      if (k.id > cut) c = mix(c, tones[Math.floor(k.id * 977) % tones.length], ss(0.1, 0.2, k.edge));
    }
    return [j ? hex("#8d887c") : c, j ? 70 : 150];
  },
  kota(u, v) {
    const n = 4, tu = Math.floor(u * n), tv = Math.floor(v * n), id = hash(tu, tv, 15), j = jointSoft(u, v, n, 0.0012);
    const a = fbm(u + id * 3, v + id * 5, 8, 41, 6), b = fbm(u + id, v, 32, 51, 4);
    let c = mix(hex("#6f7d72"), hex("#8b978a"), a);
    c = mix(c, hex("#7f7f6c"), ss(0.5, 0.75, b) * 0.4).map((x) => x * (0.92 + 0.16 * id));
    return [mix(c, hex("#5a625a"), j), 140 + 70 * (a - 0.5) + 40 * (b - 0.5) - 80 * j];
  },
  cork(u, v) {
    const k = chips(u, v, 90, 61), k2 = chips(u, v, 200, 71);
    let c = mix(hex("#a87b4d"), hex("#c79a67"), k.id);
    c = mix(c, hex("#6d4a2b"), k2.id > 0.86 ? ss(0.05, 0.25, k2.edge) * 0.8 : 0);
    c = c.map((x) => x * (0.9 + 0.2 * fbm(u, v, 32, 81)));
    return [c, 120 + 60 * k.id - (k.edge < 0.08 ? 40 : 0)];
  },
};
await Promise.all(Object.entries(recipes).map(async ([name, fn]) => {
  const rgb = Buffer.alloc(N * N * 3), h = Buffer.alloc(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [c, k] = fn(x / N, y / N), i = y * N + x;
    for (let q = 0; q < 3; q++) rgb[i * 3 + q] = Math.max(0, Math.min(255, c[q]));
    h[i] = Math.max(0, Math.min(255, k));
  }
  await sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 80 }).toFile(`${dir}${name}_diff.webp`);
  const nor = Buffer.alloc(N * N * 3), H = (x, y) => h[((y + N) % N) * N + ((x + N) % N)] / 255, k = 5;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 3;
    nor[i] = (dx / l) * 127 + 128; nor[i + 1] = (dy / l) * 127 + 128; nor[i + 2] = (1 / l) * 127 + 128;
  }
  await sharp(nor, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 82 }).toFile(`${dir}${name}_nor.webp`);
}));
