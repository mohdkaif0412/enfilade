import Image from "next/image";
import Link from "next/link";
import { principles, projects, studio } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About the studio",
  description: "Enfilade is a small New Delhi studio working in lime plaster, teak, terracotta, cane and brass with local craftspeople.",
  path: "/about",
  image: { src: "/og/about.jpg", alt: "Clay-coloured bedroom with a walnut bed" },
});

const palette = [
  { name: "Lime plaster", note: "Breathes through the monsoon, and softens with every coat.", image: "/textures/clay_plaster_tint.webp", colour: "#e4dccb" },
  { name: "Teak", note: "Moves very little with the seasons. Oil it once a year.", image: "/textures/teak_veneer_diff.webp", colour: "#8a5a35" },
  { name: "Terracotta", note: "Cool under bare feet in May.", image: "/textures/terracotta_diff.webp", colour: "#b5694a" },
  { name: "Kota stone", note: "Hard, honest and quarried in Rajasthan.", image: "/textures/kota_diff.webp", colour: "#7a877b" },
];

export default function About() {
  const picture = projects[4].images.wide;
  return (
    <div className="pb-28 pt-16 md:pb-40 md:pt-24">
      <div className="px-5 md:px-[4.5vw]">
        <div className="wrap">
          <h1 className="display max-w-[15ch] text-5xl md:text-8xl">A small studio that works by hand.</h1>
          <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] md:gap-16">
            <Image quality={85} src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(min-width: 48rem) 56vw, 100vw" preload fetchPriority="high" />
            <div className="max-w-[46ch] space-y-5 self-end text-lg">
              <p>{studio.name} designs warm, practical homes in {studio.areas.slice(0, -1).join(", ")} and {studio.areas.at(-1)}.</p>
              <p>An enfilade is a row of rooms with their doorways in line, so you can stand in the first and see through to the last. It is how we plan a home: each room has its own character, and one leads to another.</p>
              <p>We keep the studio small so the people who draw your home are the ones who visit it. The making is done with local carpenters, plasterers, weavers and metalworkers.</p>
            </div>
          </div>
        </div>
      </div>

      <section className="px-5 pt-28 md:px-[4.5vw] md:pt-40">
        <div className="wrap">
          <h2 className="display text-4xl md:text-6xl">How we think</h2>
          <ul className="mt-10">
            {principles.map((p) => (
              <li key={p.title} className="grid gap-3 border-t border-ink/25 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
                <h3 className="display max-w-[18ch] text-3xl md:text-4xl">{p.title}</h3>
                <p className="max-w-[52ch] text-lg">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5 pt-24 md:px-[4.5vw] md:pt-32">
        <div className="wrap">
          <h2 className="display text-4xl md:text-6xl">What we reach for</h2>
          <ul className="materials">
            {palette.map((m) => (
              <li key={m.name}>
                <span className="sample" style={{ backgroundColor: m.colour, backgroundImage: `url(${m.image})`, backgroundBlendMode: m.name === "Lime plaster" ? "multiply" : undefined }} />
                <h3 className="display mt-4 text-2xl">{m.name}</h3>
                <p className="mt-1 text-ink-soft">{m.note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-16"><Link href="/contact" className="btn">Book a consultation</Link></p>
        </div>
      </section>
    </div>
  );
}
