"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Picture } from "@/content/site";

type Step = { title: string; body: string; image: Picture };

/** One room, five pictures from the same camera. Each step fades in over the one before. */
function Model({ steps, step }: { steps: Step[]; step: number }) {
  return (
    <div className="model">
      {steps.map((s, i) => (
        <Image quality={85} key={s.title} src={s.image.src} alt={i === step ? s.image.alt : ""} width={s.image.width} height={s.image.height} sizes="(min-width: 64rem) 58vw, 100vw" data-on={i <= step} />
      ))}
      {/* the first visit is for measuring */}
      <svg viewBox="0 0 1500 1060" aria-hidden="true" data-on={step === 0} fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M143 697L853 1063M135 704L151 690M845 1070L861 1056M1015 1076L1418 724M1006 1071L1024 1081M1409 719L1427 729" />
        <g stroke="none" textAnchor="middle"><text transform="translate(478 924) rotate(27.300)">5.4 m</text><text transform="translate(1243 944) rotate(-41.100)">4.2 m</text></g>
      </svg>
    </div>
  );
}

export function ProcessModel({ steps }: { steps: Step[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(steps.length - 1);
  useEffect(() => {
    // read from positions, so jumping past the section still leaves the room finished
    const items = [...list.current!.children];
    const update = () => {
      const line = innerHeight * 0.6;
      setStep(Math.max(0, items.filter((i) => i.getBoundingClientRect().top < line).length - 1));
    };
    let queued = 0;
    const onScroll = () => { queued ||= requestAnimationFrame(() => { queued = 0; update(); }); };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(queued); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);
  return (
    <div className="process wrap">
      <div className="process-plan"><Model steps={steps} step={step} /></div>
      <ol ref={list}>
        {steps.map((s, i) => (
          <li key={s.title} data-active={i === step}>
            <h3 className="display text-4xl md:text-6xl">{s.title}</h3>
            <p className="mt-3 max-w-[38ch]">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
