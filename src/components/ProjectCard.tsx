import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { Project } from "@/content/site";

export function ProjectCard({ project: p, sizes, view = "main", heading: H = "h3", priority = false }: { project: Project; sizes: string; view?: keyof Project["images"]; heading?: "h2" | "h3"; priority?: boolean }) {
  const image = p.images[view];
  return (
    <article className="card">
      <ViewTransition name={`room-${p.slug}`} share="room" default="none">
        <div className="card-image"><Image quality={85} src={image.src} alt={image.alt} width={image.width} height={image.height} sizes={sizes} preload={priority} fetchPriority={priority ? "high" : undefined} /></div>
      </ViewTransition>
      <div className="card-text">
        <H className="display text-2xl md:text-[2rem]"><Link href={`/projects/${p.slug}`}>{p.title}</Link></H>
        <p>{p.descriptor}, {p.location.replace(", New Delhi", "")}, {p.areaSqFt.toLocaleString("en-IN")} sq ft</p>
        <p className="text-ink-soft">{p.palette}</p>
        <p className="tag">Concept project</p>
      </div>
    </article>
  );
}
