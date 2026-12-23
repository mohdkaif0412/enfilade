import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { BeforeAfter } from "@/components/BeforeAfter";
import { projectBySlug, projects } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">) {
  const p = projectBySlug((await params).slug);
  if (!p) return {};
  return pageMeta({ title: `${p.title}, ${p.descriptor} in ${p.location}`, description: `Concept project. ${p.summary}`, path: `/projects/${p.slug}`, image: { src: `/og/${p.slug}.jpg`, alt: p.images.main.alt } });
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const p = projectBySlug((await params).slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <article className="pb-28 pt-12 md:pb-40 md:pt-20">
      <header className="px-5 md:px-[4.5vw]">
        <div className="wrap grid items-end gap-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <p className="tag">Concept project</p>
            <h1 className="display mt-4 text-6xl md:text-8xl">{p.title}</h1>
          </div>
          <dl className="facts">
            <div><dt>Type</dt><dd>{p.descriptor}</dd></div>
            <div><dt>Location</dt><dd>{p.location}</dd></div>
            <div><dt>Area</dt><dd>{p.areaSqFt.toLocaleString("en-IN")} sq ft</dd></div>
          </dl>
        </div>
      </header>

      <div className="mt-12 md:px-[4.5vw]"><div className="wrap"><ViewTransition name={`room-${p.slug}`} share="room" default="none"><div><BeforeAfter before={p.images.before} after={p.images.main} /></div></ViewTransition></div></div>

      <section className="px-5 pt-20 md:px-[4.5vw] md:pt-28">
        <div className="wrap grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-20">
          <h2 className="display max-w-[16ch] text-3xl md:text-[2.75rem] md:leading-[1.05]">{p.summary}</h2>
          <div className="max-w-[60ch] space-y-5 text-lg">
            <h3 className="font-medium">The brief</h3>
            {p.brief.map((t) => <p key={t}>{t}</p>)}
          </div>
        </div>
      </section>

      <section className="px-5 pt-20 md:px-[4.5vw] md:pt-28" aria-label="Gallery">
        <div className="wrap pair">
          <Image quality={85} src={p.images.detail.src} alt={p.images.detail.alt} width={p.images.detail.width} height={p.images.detail.height} sizes="(min-width: 48rem) 36vw, 100vw" />
          <Image quality={85} src={p.images.wide.src} alt={p.images.wide.alt} width={p.images.wide.width} height={p.images.wide.height} sizes="(min-width: 48rem) 54vw, 100vw" />
        </div>
      </section>

      <section className="px-5 pt-20 md:px-[4.5vw] md:pt-28">
        <div className="wrap">
          <h2 className="display text-4xl md:text-6xl">Materials used</h2>
          <ul className="materials">
            {p.materials.map((m) => (
              <li key={m.name}>
                <span className="sample" style={{ backgroundColor: m.colour, backgroundImage: m.image && `url(${m.image})` }} />
                <h3 className="display mt-4 text-2xl">{m.name}</h3>
                <p className="mt-1 text-ink-soft">{m.use}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <nav aria-label="Next" className="px-5 pt-24 md:px-[4.5vw] md:pt-36">
        <div className="wrap flex flex-wrap items-end justify-between gap-8 border-t border-ink/25 pt-8">
          <div>
            <p>Next project</p>
            <p className="display mt-2 text-4xl md:text-6xl"><Link className="hover:text-teak" href={`/projects/${next.slug}`}>{next.title}</Link></p>
          </div>
          <Link href="/contact" className="btn">Book a consultation</Link>
        </div>
      </nav>
    </article>
  );
}
