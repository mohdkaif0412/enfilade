// Compresses the pictures from tools/stills into public/. node scripts/place-stills.mjs <folder>
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const from = process.argv[2], pub = new URL("../public/", import.meta.url).pathname;
const files = fs.readdirSync(from).filter((f) => f.endsWith(".png"));
await Promise.all(files.map(async (f) => {
  const name = f.slice(0, -4), process = name.startsWith("process-");
  const im = sharp(path.join(from, f)); // the process model keeps its clear background and sits directly on the page
  const { size } = await im.webp({ quality: process ? 84 : 86, effort: 6, smartSubsample: true }).toFile(path.join(pub, process ? "process" : "projects", `${name}.webp`));
  console.log(name, Math.round(size / 1024) + " KB");
}));
