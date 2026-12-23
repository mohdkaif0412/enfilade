import type { MetadataRoute } from "next";
import { config } from "@/content/site";

/**
 * While config.isLive is false every page carries a noindex tag. Crawling stays allowed so that
 * search engines can read that tag; blocking them here would hide it from them.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, ...(config.isLive && { sitemap: `${config.url}/sitemap.xml`, host: config.url }) };
}
