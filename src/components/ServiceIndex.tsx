"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Service } from "@/content/site";

export function ServiceIndex({ services }: { services: Service[] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="wrap mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
      <ul className="border-b border-ink/25">
        {services.map((s, i) => (
          <li key={s.slug} className="border-t border-ink/25">
            <Link href={`/services#${s.slug}`} className="service-row" data-active={i === active} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)}>
              <span className="display text-3xl md:text-[2.75rem]">{s.title}</span>
              <span>{s.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="service-pictures" aria-hidden="true">
        {services.map((s, i) => (
          <Image quality={85} key={s.slug} src={s.image.src} alt="" fill sizes="(min-width: 64rem) 38vw, 1px" data-active={i === active} />
        ))}
      </div>
    </div>
  );
}
