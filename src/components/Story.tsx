"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import dynamic from "next/dynamic";
import { hasWebGL, isLite } from "@/lib/device";
import { LIVING } from "@/three/frame";
import { Loader } from "./Loader";
import { SceneGuard } from "./SceneGuard";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const StoryScene = dynamic(() => import("@/three/StoryScene"), { ssr: false });

// the loader is for the first visit only; coming back to this page skips it
let visited = false;
const LONGEST_WAIT = 9000;

/** Owns scrolling only. All text arrives as server-rendered children. */
export function Story({ poster, children }: { poster: ReactNode; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const kick = useRef<() => void>(() => {});
  const [mode, setMode] = useState<"poster" | "live" | "static">("poster");
  const [lite, setLite] = useState(false);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);
  const [loader, setLoader] = useState<"on" | "leaving" | "gone">(visited ? "gone" : "on");
  const bar = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => {
      if (calm.matches || !hasWebGL()) return setMode("static");
      setLite(isLite());
      setStill(new URLSearchParams(window.location.search).has("still"));
      setMode("live");
    };
    // let the poster paint first; the scene is an upgrade
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const start = () => idle(decide, { timeout: 1500 });
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    calm.addEventListener("change", decide);
    return () => {
      window.removeEventListener("load", start);
      calm.removeEventListener("change", decide);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    const capture = new URLSearchParams(window.location.search).get("still");
    if (capture !== null) {
      // used by scripts/render-posters.mjs
      progress.current = Number(capture);
      el.dataset.capture = "";
      return;
    }
    const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -64 } });
    lenisRef.current = lenis;
    // no scrolling behind the loader
    if (!visited && !("seen" in document.documentElement.dataset)) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el, start: "top top+=64", end: "bottom bottom", scrub: true,
          onUpdate: (s) => { progress.current = s.progress; kick.current(); },
          onRefresh: (s) => { progress.current = s.progress; kick.current(); },
        },
      });
      tl.set({}, {}, 1);
      tl.fromTo(".beat-hero", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.05 }, 0.09 * LIVING);
      const spans: [string, number, number][] = [["surfaces", 0.18 * LIVING, 0.36 * LIVING], ["furniture", 0.43 * LIVING, 0.6 * LIVING], ["evening", 0.68 * LIVING, 0.82 * LIVING], ["enfilade", 0.64, 0.76]];
      for (const [id, a, b] of spans) {
        const card = `[data-beat="${id}"]`;
        gsap.set(card, { opacity: 1 });
        tl.fromTo(card, { yPercent: 100, y: 60 }, { yPercent: 0, y: 0, duration: 0.03 }, a);
        tl.to(card, { yPercent: 100, y: 60, duration: 0.03 }, b);
      }
      tl.fromTo(".story-skip", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.03 }, 0.93);
      tl.fromTo(".stage-exit", { opacity: 0 }, { opacity: 1, duration: 0.035 }, 0.965);
    }, el);
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode("static"), []);
  const onProgress = useCallback((part: number) => { if (bar.current) bar.current.style.setProperty("--part", String(part)); }, []);

  // lift the loader once the room is drawn, or straight away if there will be no 3D room
  const done = ready || mode === "static";
  useEffect(() => {
    let gone = 0;
    const lift = window.setTimeout(() => {
      visited = true;
      try { sessionStorage.setItem("visited", "1"); } catch {}
      onProgress(1);
      lenisRef.current?.start();
      setLoader((l) => (l === "on" ? "leaving" : l));
      gone = window.setTimeout(() => setLoader("gone"), 900);
    }, done ? 250 : LONGEST_WAIT);
    return () => { clearTimeout(lift); clearTimeout(gone); };
  }, [done, onProgress]);

  return (
    <>
    {loader !== "gone" && <Loader bar={bar} leaving={loader === "leaving"} />}
    <section ref={root} className="story" data-mode={mode} aria-label="A room taking shape">
      <div className="stage">
        <div className="stage-poster" data-covered={ready}>{poster}</div>
        {mode === "live" && (
          <div className="stage-canvas" data-ready={ready} aria-hidden="true">
            <SceneGuard onFail={onFail}><StoryScene progress={progress} kick={kick} lite={lite} still={still} onReady={onReady} onProgress={onProgress} /></SceneGuard>
          </div>
        )}
        <div className="stage-exit" />
        {children}
        <a href="#projects" className="story-skip link">Skip to projects</a>
      </div>
    </section>
    </>
  );
}
