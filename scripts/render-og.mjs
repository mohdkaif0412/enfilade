// Builds the 1200x630 social images in public/og from the project renders and posters.
// Needs a running server (for the site's fonts and wordmark) and Google Chrome.
import fs from "node:fs";
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3417";
const dir = new URL("../public/og/", import.meta.url).pathname;
fs.mkdirSync(dir, { recursive: true });
const cards = {
  home: ["/posters/enfilade-wide.webp", "One room leads to another."],
  projects: ["/projects/house-of-cane-main.webp", "Projects"],
  services: ["/projects/monsoon-kitchen-main.webp", "Services"],
  about: ["/projects/terracotta-room-main.webp", "About the studio"],
  contact: ["/posters/evening-wide.webp", "Book a consultation"],
  "the-courtyard-flat": ["/projects/the-courtyard-flat-main.webp", "The Courtyard Flat"],
  "monsoon-kitchen": ["/projects/monsoon-kitchen-main.webp", "Monsoon Kitchen"],
  "house-of-cane": ["/projects/house-of-cane-main.webp", "House of Cane"],
  "the-quiet-office": ["/projects/the-quiet-office-main.webp", "The Quiet Office"],
  "terracotta-room": ["/projects/terracotta-room-main.webp", "Terracotta Room"],
  "builder-floor-no-2": ["/projects/builder-floor-no-2-main.webp", "Builder Floor No. 2"],
};
const b = await chromium.launch({ channel: "chrome" });
const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${base}/about`, { waitUntil: "load" });
await page.waitForTimeout(2000); // let the page finish starting, or it would undo the changes below
await page.evaluate(() => {
  const mark = document.querySelector(".site-header a").innerHTML;
  document.body.innerHTML = `<div style="position:fixed;inset:0;background:#e9e6dc;z-index:99"><img id="i" style="position:absolute;inset:0 0 118px;width:1200px;height:512px;object-fit:cover;object-position:50% 60%"><div style="position:absolute;inset:512px 0 0;display:flex;align-items:center;justify-content:space-between;padding:0 48px"><span id="t" class="display" style="font-size:46px"></span><span class="display" style="font-size:32px">${mark}</span></div></div>`;
});
for (const [name, [src, title]] of Object.entries(cards)) {
  await page.evaluate(async ([src, title]) => {
    document.querySelector("#t").textContent = title;
    const i = document.querySelector("#i");
    i.src = src;
    await i.decode();
  }, [src, title]);
  await page.screenshot({ path: `${dir}${name}.jpg`, type: "jpeg", quality: 82 });
}
await b.close();
