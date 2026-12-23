import { Suspense } from "react";
import { ProjectBrowser } from "@/components/ProjectBrowser";
import { ProjectCard } from "@/components/ProjectCard";
import { PROJECT_STYLES, PROJECT_TYPES, projects } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Interior design projects in Delhi NCR",
  description: "Six concept projects for homes, a kitchen, a bedroom and an office in New Delhi, Gurugram and Noida. Filter by room type and style.",
  path: "/projects",
  image: { src: "/og/projects.jpg", alt: "A tall living room with a wall of cane screens" },
});

const card = (p: (typeof projects)[number], i: number) => (
  <ProjectCard project={p} heading="h2" priority={i === 0} sizes="(min-width: 100rem) 54rem, (min-width: 48rem) 60vw, 100vw" />
);

export default function Projects() {
  return (
    <div className="px-5 pb-28 pt-16 md:px-[4.5vw] md:pb-40 md:pt-24">
      <div className="wrap">
        <h1 className="display text-6xl md:text-8xl">Projects</h1>
        <p className="mt-6 max-w-[52ch] text-lg">These are concept projects: rooms we designed to show how we think, pictured as renders. Photographs of built work will join them.</p>
      </div>
      <Suspense fallback={<ul className="gallery wrap">{projects.map((p, i) => <li key={p.slug}>{card(p, i)}</li>)}</ul>}>
        <ProjectBrowser types={PROJECT_TYPES} styles={PROJECT_STYLES} items={projects.map((p, i) => ({ slug: p.slug, type: p.type, style: p.style, card: card(p, i) }))} />
      </Suspense>
    </div>
  );
}
