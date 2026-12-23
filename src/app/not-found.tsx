import Link from "next/link";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (
    <div className="px-5 py-28 md:px-[4.5vw] md:py-44">
      <div className="wrap">
        <h1 className="display max-w-[14ch] text-5xl md:text-8xl">There is no room here.</h1>
        <p className="mt-6 text-lg">The page may have moved, or the address has a typo.</p>
        <p className="mt-8 flex flex-wrap gap-3"><Link className="btn" href="/">Go home</Link><Link className="btn btn-line" href="/projects">See projects</Link></p>
      </div>
    </div>
  );
}
