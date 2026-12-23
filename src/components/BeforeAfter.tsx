"use client";
import Image from "next/image";
import { useState } from "react";
import type { Picture } from "@/content/site";

/** A native range input drives the divider, so drag, touch and arrow keys all work. */
export function BeforeAfter({ before, after }: { before: Picture; after: Picture }) {
  const [at, setAt] = useState(38);
  return (
    <figure className="compare" style={{ "--at": `${at}%` } as React.CSSProperties}>
      <div className="compare-frame">
        <Image quality={85} src={after.src} alt={after.alt} width={after.width} height={after.height} sizes="(min-width: 100rem) 91rem, 100vw" preload fetchPriority="high" />
        <Image quality={85} className="compare-before" src={before.src} alt={before.alt} width={before.width} height={before.height} sizes="(min-width: 100rem) 91rem, 100vw" preload fetchPriority="high" />
        <div className="compare-line" aria-hidden="true"><span /></div>
        <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Compare before and after" aria-valuetext={`${at}% of the picture shows the room before`} />
      </div>
      <figcaption><span>Before</span><span>Drag the line to compare</span><span>After</span></figcaption>
    </figure>
  );
}
