import Image from "next/image";
import Link from "next/link";
import { services } from "@/content/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Interior design services in New Delhi",
  description: "Full home interiors, modular kitchens, renovation, workspaces and custom furniture across New Delhi, Gurugram and Noida.",
  path: "/services",
  image: { src: "/og/services.jpg", alt: "Deep green kitchen cabinets with brass knobs and a kota stone counter" },
});

export default function Services() {
  return (
    <div className="px-5 pb-28 pt-16 md:px-[4.5vw] md:pb-40 md:pt-24">
      <div className="wrap">
        <h1 className="display text-6xl md:text-8xl">Services</h1>
        <p className="mt-6 max-w-[50ch] text-lg">Take one room or the whole home. Every job starts the same way, with a visit and a measured plan.</p>
        <nav aria-label="Services on this page" className="mt-8 flex flex-wrap gap-x-6 gap-y-1">
          {services.map((s) => <a key={s.slug} className="link tap" href={`#${s.slug}`}>{s.title}</a>)}
        </nav>
        {services.map((s, i) => (
          <section key={s.slug} id={s.slug} className="service" data-flip={i % 2 === 1}>
            <Image quality={85} src={s.image.src} alt={s.image.alt} width={s.image.width} height={s.image.height} sizes="(min-width: 48rem) 50vw, 100vw" preload={i === 0} />
            <div>
              <h2 className="display text-4xl md:text-6xl">{s.title}</h2>
              <p className="mt-5 max-w-[46ch] text-lg">{s.description}</p>
              <h3 className="mt-8 font-medium">What it covers</h3>
              <ul className="covers">{s.covers.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          </section>
        ))}
        <div className="mt-28 border-t border-ink/25 pt-10 md:mt-40">
          <h2 className="display max-w-[18ch] text-4xl md:text-6xl">Not sure which one you need?</h2>
          <p className="mt-4 max-w-[46ch] text-lg">Describe the room and what bothers you about it. We will tell you what we would do first.</p>
          <Link href="/contact" className="btn mt-7">Book a consultation</Link>
        </div>
      </div>
    </div>
  );
}
