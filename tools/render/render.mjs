// node render.mjs [--scenes a,b] [--views main,detail] [--raw] [--samples 200] [--scale 1] [--denoise 0.07] [--raster] [--out dir]
// --views none --raw renders only the "before" image
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer } from "vite";
const require = createRequire(new URL("../../package.json", import.meta.url));
const { chromium } = require("playwright"), sharp = require("sharp");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : (process.argv[i + 1]?.startsWith("--") ?? true) ? true : process.argv[i + 1]; };
const ALL = ["the-courtyard-flat", "monsoon-kitchen", "house-of-cane", "the-quiet-office", "terracotta-room", "builder-floor-no-2"];
const list = arg("scenes", ALL.join(",")).split(","), views = arg("views", "main,detail,wide").split(",").filter((v) => v !== "none"), samples = Number(arg("samples", 200)), scale = arg("scale", 1);
const out = path.resolve(arg("out", new URL("../../public/projects", import.meta.url).pathname));
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: new URL("./vite.config.js", import.meta.url).pathname, server: { port: 0 }, logLevel: "error" });
await server.listen();
const base = server.resolvedUrls.local[0];
// Optional: OIDN=/path/to/oidnDenoise gives much cleaner, sharper images from fewer samples
let oidn = "";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "render-")), run = promisify(execFile);
let parts = []; // one image at a time, so use --jobs 1
const cleaner = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  try {
    const u = new URL(req.url, "http://x"), w = Number(u.searchParams.get("w")), h = Number(u.searchParams.get("h")), size = w * h * 12;
    const got = []; for await (const c of req) got.push(c);
    if (req.method === "POST") { if (u.searchParams.get("at") === "0") parts = []; parts.push(...got); return res.end(); }
    const data = Buffer.concat(parts), id = path.join(tmp, String(Date.now())), head = Buffer.from(`PF\n${w} ${h}\n-1.0\n`);
    ["color", "alb", "nrm"].forEach((n, i) => fs.writeFileSync(`${id}-${n}.pfm`, Buffer.concat([head, data.subarray(i * size, (i + 1) * size)])));
    await run(process.env.OIDN, ["--hdr", `${id}-color.pfm`, "--alb", `${id}-alb.pfm`, "--nrm", `${id}-nrm.pfm`, "--clean_aux", "-q", "high", "-o", `${id}-out.pfm`]);
    const done = fs.readFileSync(`${id}-out.pfm`);
    res.end(done.subarray(done.length - size));
  } catch (e) { res.statusCode = 500; res.end(String(e?.stderr || e)); }
});
if (process.env.OIDN) { await new Promise((r) => cleaner.listen(0, "127.0.0.1", r)); oidn = `&oidn=http://127.0.0.1:${cleaner.address().port}/`; }
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const jobs = list.flatMap((s) => [...views.map((v) => [s, v, false]), ...(arg("raw", false) ? [[s, "main", true]] : [])]);
async function shoot([s, v, raw]) {
  const t = Date.now(), page = await b.newPage({ viewport: { width: 1500, height: 1200 } });
  page.on("pageerror", (e) => console.log("  pageerror", e.message.slice(0, 300)));
  page.on("console", (m) => m.type() === "error" && console.log("  ", m.text().slice(0, 300)));
  await page.goto(`${base}?scene=${s}&view=${v}&scale=${scale}&denoise=${arg("denoise", 0.07)}${oidn}${raw ? "&raw" : ""}${arg("raster", false) ? "&raster" : ""}`);
  await page.waitForFunction((n) => window.__samples >= n || window.__error, samples, { timeout: Number(arg("timeout", 600)) * 1000, polling: 300 }).catch(() => console.log("  timeout"));
  await page.evaluate(() => window.__finish?.());
  const data = await page.evaluate(() => document.querySelector("canvas").toDataURL("image/png"));
  const file = `${s}-${raw ? "before" : v}.webp`;
  await sharp(Buffer.from(data.split(",")[1], "base64")).modulate({ saturation: 1.08 }).linear([1.09, 1.075, 1.045], [-10, -10, -10]).sharpen({ sigma: 0.7, m1: 0.4, m2: 1.2 }).removeAlpha().png().toBuffer().then(async (buf) => {
    const mask = await page.evaluate(() => window.__mask);
    const img = mask ? sharp(buf).joinChannel(await sharp(Buffer.from(mask.split(",")[1], "base64")).extractChannel(0).toBuffer()) : sharp(buf);
    await img.webp({ quality: 84, effort: 6 }).toFile(path.join(out, file));
  });
  console.log(file, ((Date.now() - t) / 1000).toFixed(1) + "s", await page.evaluate(() => window.__samples));
  await page.close();
}
const queue = [...jobs];
// first page alone so Vite finishes bundling dependencies, then a small pool
if (queue.length) await shoot(queue.shift());
await Promise.all(Array.from({ length: Number(arg("jobs", 2)) }, async () => { while (queue.length) await shoot(queue.shift()); }));
await b.close();
await server.close();
cleaner.close();
fs.rmSync(tmp, { recursive: true, force: true });
