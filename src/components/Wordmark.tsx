/** Three doorways in line, each further away than the last. Drawn on an 84 x 82 grid, all sharing one vanishing point. */
export const DOORWAYS = [
  { d: "M9 77 V35 A31 31 0 0 1 71 35 V77", width: 7 },
  { d: "M23.6 65.2 V39.2 A19.2 19.2 0 0 1 62 39.2 V65.2", width: 5.2 },
  { d: "M35.1 56.5 V43 A10 10 0 0 1 55.1 43 V56.5 Z", width: 0 },
];

export function Doorways({ className }: { className?: string }) {
  return (
    <svg viewBox="4 0 72 80" className={className} aria-hidden="true" focusable="false">
      {DOORWAYS.map((a) => <path key={a.d} d={a.d} fill={a.width ? "none" : "currentColor"} stroke={a.width ? "currentColor" : "none"} strokeWidth={a.width} />)}
    </svg>
  );
}

export function Wordmark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-baseline">
      <Doorways className="mr-[0.34em] h-[0.92em] w-auto translate-y-[0.1em]" />
      {name}
    </span>
  );
}
