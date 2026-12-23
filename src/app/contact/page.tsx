import { EnquiryForm } from "@/components/EnquiryForm";
import { form, studio } from "@/content/site";
import { whatsappLink } from "@/lib/contact";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Book an interior design consultation",
  description: "Book a consultation with Enfilade for a home, kitchen, renovation or workspace in New Delhi, Gurugram or Noida.",
  path: "/contact",
  image: { src: "/og/contact.jpg", alt: "Living room in the evening, lit by brass lamps" },
});

export default function Contact() {
  const { address } = studio;
  return (
    <>
      <h1 className="sr-only">Book a consultation</h1>
      <EnquiryForm />
      <section className="px-5 py-24 md:px-[4.5vw] md:py-36" aria-labelledby="after">
        <div className="wrap">
          <h2 id="after" className="display text-4xl md:text-6xl">What happens next</h2>
          <ol className="next">
            {form.nextSteps.map((n) => <li key={n.title}><h3 className="display text-2xl md:text-3xl">{n.title}</h3><p>{n.body}</p></li>)}
          </ol>
        </div>
      </section>
      <section className="talk" aria-labelledby="talk">
        <div>
          <h2 id="talk" className="display text-4xl md:text-6xl">Rather just talk?</h2>
          <p className="mt-5 max-w-[36ch] text-lg">Send a photo of the room on WhatsApp and tell us what bothers you about it.</p>
          <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a className="btn btn-large" href={whatsappLink()}>WhatsApp {studio.phone}</a>
            <a className="link tap" href={`mailto:${studio.email}`}>{studio.email}</a>
          </p>
        </div>
        {/* Replace with a real map embed or static map once the address is confirmed */}
        <div className="map">
          <address className="display not-italic">{address.line},<br />{address.city}</address>
          <p>{studio.hours.label}</p>
          <p>A map will go here once the address is confirmed.</p>
        </div>
      </section>
    </>
  );
}
