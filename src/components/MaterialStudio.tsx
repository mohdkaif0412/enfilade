"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { SceneGuard } from "./SceneGuard";
import { LOOK_KEYS, defaultLook, looks, type Look } from "@/content/looks";
import { hasWebGL, isLite, prefersStill } from "@/lib/device";

const StudioScene = dynamic(() => import("@/three/StudioScene"), { ssr: false });
const LIMIT = 0.42;

export function MaterialStudio({ poster }: { poster: ReactNode }) {
  const [look, setLook] = useState<Look>(defaultLook);
  const [mode, setMode] = useState<"poster" | "live" | "ask" | "none">("poster");
  const [device, setDevice] = useState({ lite: false, calm: false });
  const [ready, setReady] = useState(false);
  const [turn, setTurn] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<{ turn: number; tilt: number; touched?: boolean }>({ turn: 0, tilt: 0 });
  const kick = useRef<() => void>(() => {});
  const drag = useRef<{ x: number; y: number; turn: number; tilt: number } | null>(null);

  useEffect(() => {
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        const calm = prefersStill();
        setDevice({ lite: isLite(), calm });
        setMode(!hasWebGL() ? "none" : calm ? "ask" : "live");
      },
      { rootMargin: "500px 0px" },
    );
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, []);

  const aim = (t: number, tilt = view.current.tilt) => {
    view.current.touched = true;
    view.current.turn = Math.min(LIMIT, Math.max(-LIMIT, t));
    view.current.tilt = Math.min(0.24, Math.max(-0.03, tilt));
    setTurn(view.current.turn);
    kick.current();
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (mode !== "live") return;
    drag.current = { x: e.clientX, y: e.clientY, ...view.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // vertical drags on touch stay with the page, so scrolling is never trapped
    aim(d.turn - (e.clientX - d.x) * 0.0028, e.pointerType === "touch" ? undefined : d.tilt + (e.clientY - d.y) * 0.0014);
  };
  const up = () => { drag.current = null; };
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className="studio">
      <div ref={stage} className="studio-stage" data-live={mode === "live"} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="studio-poster" data-covered={ready}>{poster}</div>
        {mode === "live" && (
          <div className="studio-canvas" data-ready={ready} aria-hidden="true">
            <SceneGuard onFail={() => setMode("none")}><StudioScene look={look} view={view} kick={kick} lite={device.lite} calm={device.calm} onReady={onReady} /></SceneGuard>
          </div>
        )}
        {mode === "ask" && <button type="button" className="btn studio-ask" onClick={() => setMode("live")}>Open the interactive room</button>}
        {mode === "none" && <p className="studio-ask studio-note">The interactive room cannot open in this browser right now. Your choices below still go with your enquiry.</p>}
      </div>

      <div className="studio-board">
        {LOOK_KEYS.map((key) => (
          <fieldset key={key}>
            <legend>{looks[key].label}</legend>
            <div className="swatches">
              {looks[key].options.map((o) => (
                <label key={o.id} className="swatch">
                  <input type="radio" name={`studio-${key}`} value={o.id} checked={look[key] === o.id} onChange={() => setLook((l) => ({ ...l, [key]: o.id }))} />
                  <span className="chip" style={{ backgroundColor: o.colour, backgroundImage: "image" in o ? `url(${o.image})` : undefined }} />
                  <span className="chip-name">{o.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {mode === "live" && (
          <label className="turn">
            <span>Turn the room</span>
            <input type="range" min={-LIMIT} max={LIMIT} step={0.02} value={turn} onChange={(e) => aim(Number(e.target.value))} aria-valuetext={turn === 0 ? "Straight on" : `${Math.round(Math.abs(turn) * 57)} degrees ${turn < 0 ? "left" : "right"}`} />
          </label>
        )}
        <Link className="btn studio-cta" href={`/contact?${new URLSearchParams(look)}`}>Book a consultation with this look</Link>
      </div>
    </div>
  );
}
