import type { MetadataRoute } from "next";
import { config, projects } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!config.isLive) return [];
  return ["", "/projects", ...projects.map((p) => `/projects/${p.slug}`), "/services", "/about", "/contact"].map((path) => ({ url: `${config.url}${path}` }));
}
