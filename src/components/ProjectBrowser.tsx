"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

type Item = { slug: string; type: string; style: string; card: ReactNode };

function Group({ label, name, options, value, onPick }: { label: string; name: string; options: readonly string[]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset className="filter">
      <legend>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {["All", ...options].map((o) => (
          <label key={o} className="pill"><input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} /><span>{o}</span></label>
        ))}
      </div>
    </fieldset>
  );
}

export function ProjectBrowser({ items, types, styles }: { items: Item[]; types: readonly string[]; styles: readonly string[] }) {
  const params = useSearchParams(), router = useRouter(), path = usePathname();
  const pick = (allowed: readonly string[], key: string) => allowed.find((o) => o === params.get(key)) ?? "All";
  const type = pick(types, "room"), style = pick(styles, "style");
  const set = (key: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v === "All") next.delete(key); else next.set(key, v);
    router.replace(next.size ? `${path}?${next}` : path, { scroll: false });
  };
  const shown = items.filter((i) => (type === "All" || i.type === type) && (style === "All" || i.style === style));
  return (
    <>
      <div className="wrap mt-12 grid gap-6 md:grid-cols-2">
        <Group label="Room type" name="room" options={types} value={type} onPick={(v) => set("room", v)} />
        <Group label="Style" name="style" options={styles} value={style} onPick={(v) => set("style", v)} />
      </div>
      <p className="wrap mt-8" role="status">{shown.length === items.length ? `All ${items.length} projects` : `${shown.length} of ${items.length} projects`}</p>
      {shown.length ? (
        <ul className="gallery wrap" data-filtered={shown.length !== items.length}>{shown.map((i) => <li key={i.slug}>{i.card}</li>)}</ul>
      ) : (
        <div className="wrap py-16">
          <p className="text-lg">No project matches both filters yet.</p>
          <button type="button" className="btn mt-5" onClick={() => router.replace(path, { scroll: false })}>Clear filters</button>
        </div>
      )}
    </>
  );
}
