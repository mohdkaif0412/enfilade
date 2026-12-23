import Link from "next/link";
import { MaterialStudio } from "@/components/MaterialStudio";
import { ProcessModel } from "@/components/ProcessModel";
import { ProjectCard } from "@/components/ProjectCard";
import { ServiceIndex } from "@/components/ServiceIndex";
import { Still } from "@/components/Still";
import { Story } from "@/components/Story";
import { processSteps, projects, services, story, studio } from "@/content/site";
import { whatsappLink } from "@/lib/contact";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({ title: `Interior designer in New Delhi | ${studio.name}`, description: "Interior design for homes, kitchens and small workspaces in New Delhi, Gurugram and Noida, in lime plaster, teak, cane and stone. Book a consultation.", path: "/", image: { src: "/og/home.jpg", alt: "Three rooms seen in a line through an arched doorway" } }),
  title: { absolute: `Interior designer in New Delhi | ${studio.name}` },
};

const STILL_ALT: Record<string, string> = {
  shell: "An empty concrete room with daylight falling through a window and an arched doorway in the back wall",
  surfaces: "The same room with a teak plank floor and lime-plastered walls",
  furniture: "The room furnished with a low linen sofa, a striped dhurrie, a cane chair and terracotta pots",
  evening: "The furnished room in the evening, lit by brass lamps",
  enfilade: "Looking through the arch along three doorways in a line: a green dining room, a terracotta sitting room and a blue bedroom with a tall window",
};

export default function Home() {
  const [courtyard, kitchen, cane] = projects;
  return (
    <>
      <noscript>
        <style>{`.loader{display:none!important}.story{height:auto!important}.stage{position:static!important;height:auto!important}.stage-poster,.stage-canvas,.stage-exit,.story-skip{display:none!important}.beat{position:static!important;opacity:1!important;width:auto!important;max-width:none!important;padding:2rem 1.25rem 0!important}.beat-still{display:block!important;margin-top:1.75rem}`}</style>
      </noscript>
      <Story poster={<Still id="shell" alt="" priority />}>
        {story.map((beat, i) =>
          i === 0 ? (
            <div key={beat.id} className="beat beat-hero">
              <h1 className="display">{studio.name}</h1>
              <p className="mt-5 text-xl font-medium md:text-2xl">{studio.tagline}</p>
              <Link href="/contact" className="btn mt-6">Book a consultation</Link>
              <div className="beat-still"><Still id={beat.id} alt={STILL_ALT[beat.id]} /></div>
            </div>
          ) : (
            <div key={beat.id} className="beat beat-caption" data-beat={beat.id}>
              <h2 className="display">{beat.title}</h2>
              <p>{beat.body}</p>
              <div className="beat-still"><Still id={beat.id} alt={STILL_ALT[beat.id]} /></div>
            </div>
          ),
        )}
      </Story>

      <section id="projects" className="px-5 pt-20 md:px-[4.5vw] md:pt-32">
        <div className="wrap">
          <h2 className="display max-w-[12ch] text-5xl md:text-7xl">Selected projects</h2>
          <div className="trio">
            <ProjectCard project={courtyard} sizes="(min-width: 100rem) 91rem, 100vw" />
            <ProjectCard project={kitchen} view="detail" sizes="(min-width: 48rem) 36vw, 100vw" />
            <ProjectCard project={cane} sizes="(min-width: 48rem) 50vw, 100vw" />
          </div>
          <p className="mt-14"><Link href="/projects" className="btn">See all six projects</Link></p>
        </div>
      </section>

      <section id="studio" className="on-dark mt-28 bg-kota-deep px-5 py-20 text-lime md:mt-40 md:px-[4.5vw] md:py-28">
        <div className="wrap">
          <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <h2 className="display max-w-[13ch] text-5xl md:text-7xl">Try it in your colours</h2>
            <p className="max-w-[42ch] text-lg">Change the plaster, the floor and the sofa, then see the room at night. Drag to look around.</p>
          </div>
          <MaterialStudio poster={<Still id="studio" alt="The furnished living room with lime white walls, a teak floor and a natural linen sofa" />} />
        </div>
      </section>

      <section className="px-5 pt-28 md:px-[4.5vw] md:pt-40">
        <h2 className="display wrap max-w-[14ch] text-5xl md:text-7xl">What we do</h2>
        <ServiceIndex services={services} />
      </section>

      <section className="px-5 pt-28 md:px-[4.5vw] md:pt-40">
        <h2 className="display wrap text-5xl md:text-7xl">From first visit to keys</h2>
        <ProcessModel steps={processSteps} />
      </section>

      <section className="closing">
        <Still id="evening" alt="" />
        <div>
          <h2 className="display text-5xl md:text-6xl">Tell us about your rooms.</h2>
          <p className="mt-5 text-lg">The first conversation is about how you live, not what it will cost.</p>
          <p className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className="btn">Book a consultation</Link>
            <a href={whatsappLink()} className="btn btn-line">Ask on WhatsApp</a>
          </p>
        </div>
      </section>
    </>
  );
}
