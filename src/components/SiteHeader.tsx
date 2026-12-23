"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { studio } from "@/content/site";
import { Wordmark } from "./Wordmark";

const NAV = [["Projects", "/projects"], ["Services", "/services"], ["About", "/about"]] as const;

export function SiteHeader() {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  // tied to the path, so following a link closes the menu
  const open = openOn === path;

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const links = (cls: string) =>
    NAV.map(([label, href]) => (
      <Link key={href} href={href} className={cls} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>
    ));

  return (
    <header className="site-header">
      <Link href="/" className="display py-2 text-[1.35rem] md:text-2xl"><Wordmark name={studio.name} /></Link>
      <nav aria-label="Main" className="flex items-center gap-7">
        <div className="hidden items-center gap-7 md:flex">{links("nav-link")}</div>
        <Link href="/contact" className="btn btn-small"><span className="sm:hidden">Book</span><span className="hidden sm:inline">Book a consultation</span></Link>
        <button ref={button} type="button" className="menu-button md:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpenOn(open ? null : path)}>
          {open ? "Close" : "Menu"}
        </button>
        <div id="menu" className="menu md:hidden" hidden={!open}>
          {links("display")}
          <Link href="/contact" className="display" aria-current={path === "/contact" ? "page" : undefined}>Contact</Link>
        </div>
      </nav>
    </header>
  );
}
