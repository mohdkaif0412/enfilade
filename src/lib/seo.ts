import type { Metadata } from "next";
import { config, studio } from "@/content/site";

export function pageMeta({ title, description, path, image }: { title: string; description: string; path: string; image: { src: string; alt: string } }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, url: path, siteName: studio.name, locale: "en_IN", type: "website",
      images: [{ url: image.src, width: 1200, height: 630, alt: image.alt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.src] },
  };
}

/** Published only when config.isLive is true. */
export function businessSchema() {
  const { address: a, hours: h } = studio;
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": `${config.url}/#studio`,
    name: studio.name,
    description: studio.about,
    url: config.url,
    image: `${config.url}/og/home.jpg`,
    telephone: studio.phone,
    email: studio.email,
    address: { "@type": "PostalAddress", streetAddress: a.line, addressLocality: a.city, addressRegion: a.region, ...(a.postalCode && { postalCode: a.postalCode }), addressCountry: a.country },
    areaServed: studio.areas.map((name) => ({ "@type": "City", name })),
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes }],
    ...(studio.instagram.url && { sameAs: [studio.instagram.url] }),
  };
}
