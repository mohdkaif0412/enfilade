export function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
/**
 * Upright screens get their own camera path, poster and layout. Matches `max-aspect-ratio: 4/5` in the CSS.
 * Poster captures (?still=) are wider than a phone so that one picture covers every upright screen.
 */
export const isTall = () => (location.search.includes("still=") ? innerWidth < 1000 : innerWidth / innerHeight <= 0.8);
export const isLite = () => window.matchMedia("(max-width: 53rem), (pointer: coarse)").matches;
export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
