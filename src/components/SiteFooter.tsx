import Link from "next/link";
import { studio } from "@/content/site";
import { whatsappLink } from "@/lib/contact";
import { Wordmark } from "./Wordmark";

export function SiteFooter() {
  const { address, instagram } = studio;
  return (
    <footer className="on-dark bg-kota-deep px-5 pb-10 pt-20 text-lime md:px-[4.5vw] md:pt-28">
      <div className="wrap grid gap-12 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="max-w-[30ch] text-lg">{studio.about}</p>
          <p className="mt-4">Working in {studio.areas.slice(0, -1).join(", ")} and {studio.areas.at(-1)}.</p>
        </div>
        <address className="space-y-1 not-italic">
          <p>{address.line}, {address.city}</p>
          <p>{studio.hours.label}</p>
          <p><a className="link tap" href={`mailto:${studio.email}`}>{studio.email}</a></p>
          <p><a className="link tap" href={whatsappLink()}>WhatsApp {studio.phone}</a></p>
          <p>Instagram {instagram.url ? <a className="link tap" href={instagram.url}>{instagram.handle}</a> : instagram.handle}</p>
        </address>
        <ul className="space-y-1">
          {[["Projects", "/projects"], ["Services", "/services"], ["About", "/about"], ["Contact", "/contact"]].map(([l, h]) => (
            <li key={h}><Link className="link tap" href={h}>{l}</Link></li>
          ))}
        </ul>
      </div>
      <p className="display wrap mt-20 text-[clamp(2.4rem,9.6vw,10.5rem)]"><Wordmark name={studio.name} /></p>
    </footer>
  );
}
