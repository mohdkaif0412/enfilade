// Renders the story stills from the live scene. Needs a running server and Google Chrome.
// BASE=http://localhost:3000 node scripts/render-posters.mjs
import { chromium } from "playwright";
import sharp from "sharp";
const base = process.env.BASE ?? "http://localhost:3417";
const dir = new URL("../public/posters/", import.meta.url).pathname;
const shots = { shell: 0, surfaces: 0.266, furniture: 0.434, evening: 0.56, enfilade: 0.68 };
const sizes = { wide: { width: 1600, height: 930, scale: 1.8, quality: 80 }, tall: { width: 760, height: 780, scale: 2.5, quality: 76 } /* wide enough for any upright screen */ };
// wide stills are saved twice: 1600 px, and 2880 px for high-density screens
const save = async (buf, id, name, quality) => {
  const file = (suffix) => `${dir}${id}-${name}${suffix}.webp`;
  if (name === "tall") return sharp(buf).webp({ quality, effort: 6 }).toFile(file(""));
  await sharp(buf).resize({ width: 1600 }).webp({ quality, effort: 6 }).toFile(file(""));
  return sharp(buf).webp({ quality, effort: 6 }).toFile(file("-2x"));
};
const only = process.argv[2]; // "story" or "studio"
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all(
  Object.entries(sizes).map(async ([name, s]) => {
    const ctx = await b.newContext({ viewport: { width: s.width, height: s.height + 64 }, deviceScaleFactor: s.scale });
    if (only !== "story" && name === "wide") {
      const page = await ctx.newPage();
      await page.goto(base, { waitUntil: "load" });
      // one picture, wide enough for every screen; the CSS crops it exactly as the camera would
      await page.addStyleTag({ content: ".studio-stage{position:relative!important;top:0!important;width:1500px!important;height:850px!important;min-height:0!important}.site-header,.loader,.studio-board{display:none!important}" });
      await page.locator(".studio-stage").scrollIntoViewIfNeeded();
      await page.waitForSelector('.studio-canvas[data-ready="true"]', { timeout: 45000 });
      await page.waitForTimeout(1500);
      const shot = await page.locator(".studio-canvas").screenshot(), { width, height } = await sharp(shot).metadata();
      const buf = await sharp(shot).extract({ left: 4, top: 4, width: width - 8, height: height - 8 }).png().toBuffer(); // without the half pixels of page at its edges
      await save(buf, "studio", "wide", s.quality);
      await sharp(buf).resize({ width: 1500 }).webp({ quality: 78, effort: 6 }).toFile(`${dir}studio-tall.webp`);
      // the evening room is only needed for its swatch
      await page.evaluate(() => document.querySelector('input[name=studio-light][value=evening]').click());
      await page.waitForTimeout(3000);
      await sharp(await page.locator(".studio-canvas").screenshot()).resize({ width: 1600 }).webp({ quality: 85 }).toFile(new URL("../tools/textures/studio-evening.webp", import.meta.url).pathname);
      await page.close();
    }
    if (only === "studio") return;
    for (const [id, p] of Object.entries(shots)) {
      const page = await ctx.newPage();
      await page.goto(`${base}/?still=${p}`, { waitUntil: "load" });
      await page.waitForSelector('.stage-canvas[data-ready="true"]', { timeout: 45000 });
      await page.waitForTimeout(900);
      const buf = await page.screenshot({ clip: { x: 0, y: 65, width: s.width, height: s.height - 1 } });
      const info = await save(buf, id, name, s.quality);
      console.log(id, name, info.size);
      await page.close();
    }
  }),
);
await b.close();
