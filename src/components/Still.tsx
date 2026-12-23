/** Art-directed still of the 3D room, rendered from the live scene by scripts/render-posters.mjs. */
export function Still({ id, alt, priority = false }: { id: string; alt: string; priority?: boolean }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={`/posters/${id}-tall.webp`} width={1900} height={1950} />
      <img src={`/posters/${id}-wide.webp`} srcSet={`/posters/${id}-wide.webp 1600w, /posters/${id}-wide-2x.webp 2880w`} sizes="100vw" alt={alt} width={1600} height={930} fetchPriority={priority ? "high" : "auto"} loading={priority ? "eager" : "lazy"} decoding="async" />
    </picture>
  );
}
