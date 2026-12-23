// Draws the swatches of the material studio: each colour on the real surface, and each light on the real room.
// node scripts/make-swatches.mjs   (run after render-posters.mjs, which makes the room pictures)
import fs from "node:fs";
import sharp from "sharp";
const root = new URL("..", import.meta.url).pathname, out = `${root}public/swatches/`, W = 320, H = 160;
fs.mkdirSync(out, { recursive: true });
const walls = { "lime-white": "#efeade", "clay-pink": "#d3a08a", "deep-green": "#4b6153", "ink-blue": "#3d4f63" };
const sofa = { linen: "#e6dcc8", rust: "#a9553a", olive: "#7a7c52", charcoal: "#4a4d4c" };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const paint = async (name, hex, shade) => {
  const c = rgb(hex), px = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) px[i * 3 + k] = Math.max(0, Math.min(255, c[k] * shade(i % W, Math.floor(i / W))));
  await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(`${out}${name}.webp`);
};
// plaster: the relief, lit from the upper left
const crop = async (file, size) => sharp(await sharp(file).resize(size, size).toBuffer()).extract({ left: 40, top: 40, width: W, height: H }).removeAlpha().raw().toBuffer();
const n = await crop(`${root}tools/textures/clay_plaster_nor.webp`, 520), l = await crop(`${root}tools/textures/rough_linen_diff.webp`, 760);
const mean = l.reduce((a, b) => a + b, 0) / l.length;
await Promise.all([
  ...Object.entries(walls).map(([id, hex]) => paint(`wall-${id}`, hex, (x, y) => 1 + ((n[(y * W + x) * 3 + 1] - n[(y * W + x) * 3]) / 128) * 0.42)),
  ...Object.entries(sofa).map(([id, hex]) => paint(`sofa-${id}`, hex, (x, y) => 1 + (l[(y * W + x) * 3 + 1] / mean - 1) * 1.1)),
  ...["day", "evening"].map((id) => sharp(id === "day" ? `${root}public/posters/studio-wide.webp` : `${root}tools/textures/studio-evening.webp`).extract({ left: 330, top: 330, width: 560, height: 280 }).resize(W, H).webp({ quality: 80 }).toFile(`${out}light-${id}.webp`)),
]);
