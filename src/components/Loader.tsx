import type { RefObject } from "react";
import { studio } from "@/content/site";
import { Doorways } from "./Wordmark";

/** Covers the first visit until the 3D rooms are ready. The doorways open one after another with real loading progress. */
export function Loader({ bar, leaving }: { bar: RefObject<HTMLDivElement | null>; leaving: boolean }) {
  return (
    <div className="loader" data-leaving={leaving} role="status">
      <div ref={bar} className="loader-doors"><Doorways /></div>
      <p className="display">{studio.name}</p>
      <p>Preparing the rooms</p>
    </div>
  );
}
