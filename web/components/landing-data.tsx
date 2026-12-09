"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api, type Stats } from "@/lib/api";
import { ArrowUpRight } from "./ui";

/** "Good morning / afternoon / evening !": local time, so it's only known in the browser. */
export function Greeting() {
  const text = useSyncExternalStore(
    () => () => {},
    () => {
      const h = new Date().getHours();
      return h < 12 ? "Good morning !" : h < 17 ? "Good afternoon !" : "Good evening !";
    },
    () => "Namaste !",
  );
  return <span className="font-serif text-2xl italic tracking-wide">{text}</span>;
}

/** Fresher-job counts per city, each row linking into the filtered feed. */
export function CityRows() {
  const [counts, setCounts] = useState<[string, number][] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.jobs({})
      .then((jobs) => {
        const by = new Map<string, number>();
        for (const j of jobs) by.set(j.city, (by.get(j.city) ?? 0) + 1);
        setCounts([...by].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="px-6 pt-4 text-sm text-muted-foreground">Couldn’t reach the API.</p>;

  return (
    <ul className="divide-y divide-dashed divide-border border-b border-dashed border-border">
      {(counts ?? Array.from({ length: 7 }, (_, i) => [`…${i}`, 0] as [string, number])).map(([city, n], i) => (
        <li key={city}>
          <Link
            href={`/feed?city=${encodeURIComponent(city)}`}
            className={`group flex items-center gap-4 px-6 py-3 text-sm ${counts ? "" : "pointer-events-none animate-pulse"}`}
          >
            <span className="w-6 font-mono text-xs tracking-wider text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <span className="micro-transition font-medium group-hover:text-primary">{counts ? city : " "}</span>
            <span className="text-muted-foreground">{counts ? `${n} fresher role${n === 1 ? "" : "s"}` : ""}</span>
            <ArrowUpRight className="micro-transition ml-auto text-primary opacity-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Stack-table of the cleaning pipeline, with live numbers from GET /stats. */
export function Pipeline() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => { api.stats().then(setS).catch(() => {}); }, []);

  const rows: { label: string; value?: number; text: string }[] = [
    { label: "01 Read", value: s?.raw, text: "fictional posts in data/jobs.json" },
    { label: "02 Filter", value: s?.fresher_raw, text: "accept 0–1 years (lowest number wins)" },
    { label: "03 Dedupe", value: s?.fresher_unique, text: "after dropping re-shared ?utm_ links" },
    { label: "04 Sort", text: "newest first, ties broken by id" },
  ];

  return (
    <div className="divide-y divide-dashed divide-border">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline gap-4 px-6 py-3">
          <span className="w-24 shrink-0 font-mono text-xs tracking-wider text-muted-foreground sm:w-36">{r.label}</span>
          {r.label !== "04 Sort" && (
            <span className="w-12 shrink-0 font-serif text-2xl italic leading-none tabular-nums">{r.value ?? "…"}</span>
          )}
          <span className="text-sm text-muted-foreground">{r.text}</span>
        </div>
      ))}
    </div>
  );
}
