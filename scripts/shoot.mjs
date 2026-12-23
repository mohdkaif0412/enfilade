// Real-scroll screenshots: node scripts/shoot.mjs <wide|tall> <comma-separated progress> [outDir]
import { chromium } from "playwright";
import fs from "node:fs";
const [size = "wide", list = "0,0.25,0.5,0.75", out = "screenshots"] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3417";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const tall = size === "tall";
const ctx = await b.newContext(tall ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
page.on("pageerror", (e) => console.log("pageerror", e.message.slice(0, 600)));
await page.goto(base, { waitUntil: "load" });
await page.waitForSelector('.stage-canvas[data-ready="true"]', { timeout: 45000 }).catch(() => console.log("canvas never became ready"));
await page.waitForTimeout(700);
for (const p of list.split(",").map(Number)) {
  await page.evaluate((p) => {
    const s = document.querySelector(".story");
    window.scrollTo(0, p * (s.offsetHeight - (innerHeight - 64)));
  }, p);
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${out}/${size}-${String(p).padEnd(4, "0")}.png` });
}
await b.close();
