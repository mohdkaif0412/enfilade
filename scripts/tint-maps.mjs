// Makes neutral, tintable versions of downloaded textures so that colours
// come from the design tokens rather than from the photographs.
import sharp from "sharp";
const dir = new URL("../public/textures/", import.meta.url).pathname;
const jobs = [
  ["rough_linen_diff", 225, 0.55],
  ["concrete_wall_008_diff", 178, 0.9],
  ["concrete_floor_02_diff", 160, 0.55],
  ["clay_plaster_diff", 226, 0.45],
];
await Promise.all(
  jobs.map(async ([name, mean, contrast]) => {
    const src = sharp(dir + name + ".webp").greyscale();
    const m = (await src.clone().stats()).channels[0].mean;
    await src
      .linear(contrast, mean - m * contrast)
      .webp({ quality: 80 })
      .toFile(dir + name.replace("_diff", "_tint") + ".webp");
  }),
);
