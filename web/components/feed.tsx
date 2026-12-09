"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, EXP_LABEL, FILTER_KEYS, SORT_LABEL, splitDate, type Facets, type Filters, type Job } from "@/lib/api";
import { Cutout, icons } from "./cutout";
import { FilterPanel } from "./filter-panel";
import { ArrowUpRight, Chip } from "./ui";

type Status = "loading" | "ready" | "error";


function readFilters(params: URLSearchParams): Filters {
  const exp = params.get("exp") ?? "";
  const sort = params.get("sort") ?? "";
  return {
    city: params.get("city") ?? "",
    q: params.get("q") ?? "",
    company: params.get("company") ?? "",
    exp: (["0", "3", "any"].includes(exp) ? exp : "") as Filters["exp"],
    sort: (["oldest", "company"].includes(sort) ? sort : "") as Filters["sort"],
  };
}

export function Feed() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // The URL is the state: shareable, survives reloads, back button works.
  const filters = readFilters(new URLSearchParams(params));
  const { city, q, company, exp, sort } = filters;

  const [draft, setDraft] = useState(q); // what's in the box, before the debounce
  const [retry, setRetry] = useState(0);
  const [newest, setNewest] = useState("");
  const panel = useRef<HTMLDialogElement>(null);

  // Each response remembers which request it answers; "loading" = we don't have that answer yet.
  const filterKey = `${city}|${q}|${company}|${exp}`;
  const requestKey = `${filterKey}|${sort}|${retry}`;
  const [res, setRes] = useState<{ key: string; jobs: Job[]; error: boolean }>({ key: "", jobs: [], error: false });
  const [facets, setFacets] = useState<Facets | null>(null);
  const jobs = res.jobs;
  const status: Status = res.key !== requestKey ? "loading" : res.error ? "error" : "ready";

  function setFilters(next: Partial<Filters>) {
    // Read the live URL, not the render-time copy: a debounced call may run after another update.
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    if ("q" in next) setDraft(next.q ?? "");
    router.replace(p.size ? `${pathname}?${p}` : pathname, { scroll: false });
  }
  const clearAll = () => setFilters(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])));

  // Once: the newest date in the whole feed. The "new" badge is relative to it,
  // so a filtered list of old posts doesn't call its own oldest post "new".
  useEffect(() => {
    api.jobs({}).then((all) => setNewest(all[0]?.posted_on ?? "")).catch(() => {});
  }, []);

  // Debounce typing → URL.
  useEffect(() => {
    if (draft.trim() === q) return;
    const t = setTimeout(() => setFilters({ q: draft.trim() }), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // URL → jobs. Aborting stops a slow old response from overwriting a newer one.
  useEffect(() => {
    const ctrl = new AbortController();
    api.jobs(filters, ctrl.signal)
      .then((data) => {
        setRes({ key: requestKey, jobs: data, error: false });
        // The API resolves aliases (?city=bangalore → Bengaluru); adopt its spelling.
        if (city && data.length && data[0].city !== city) setFilters({ city: data[0].city });
      })
      .catch((e) => { if (e.name !== "AbortError") setRes((r) => ({ ...r, key: requestKey, error: true })); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  // URL → option counts (sort doesn't change counts, so it isn't part of the key).
  useEffect(() => {
    const ctrl = new AbortController();
    api.facets(filters, ctrl.signal).then(setFacets).catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  // ---------- active filters as removable pills ----------
  const active: { label: string; clear: Partial<Filters> }[] = [];
  if (q) active.push({ label: `“${q}”`, clear: { q: "" } });
  if (city) active.push({ label: city, clear: { city: "" } });
  if (exp) active.push({ label: EXP_LABEL[exp], clear: { exp: "" } });
  if (company) active.push({ label: company, clear: { company: "" } });
  if (sort) active.push({ label: SORT_LABEL[sort], clear: { sort: "" } });
  const panelCount = active.filter((a) => !("q" in a.clear)).length;

  // ---------- "try" suggestions: real options from the data, minus what's already on ----------
  const suggestions: { label: string; set: Partial<Filters> }[] = [
    ...(q.toLowerCase() === "intern" ? [] : [{ label: "Internships", set: { q: "intern" } }]),
    ...(facets?.roles ?? []).filter((r) => r.value.toLowerCase() !== q.toLowerCase()).slice(0, 3).map((r) => ({ label: r.value, set: { q: r.value } })),
    ...(city === "Remote" ? [] : [{ label: "Remote", set: { city: "Remote" } }]),
    ...(exp === "3" ? [] : [{ label: "Up to 3 yrs", set: { exp: "3" as const } }]),
  ];

  const noun = exp === "" ? "fresher job" : "job";
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);

  return (
    <>
      {/* ---------- controls (sticky under the nav) ---------- */}
      <div className="sticky top-[60px] z-20 mt-6 border-y border-dashed border-border bg-background/90 px-6 py-3 backdrop-blur-md sm:top-[68px]">
        <div className="flex gap-2">
          <div role="search" className="relative flex-1">
            <label htmlFor="q" className="sr-only">Search job titles</label>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
            <input
              id="q"
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search role, company or city…"
              autoComplete="off"
              enterKeyHint="search"
              className="micro-transition h-11 w-full rounded-lg border border-input bg-transparent pl-9 pr-10 text-base outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
            />
            {draft && (
              <button type="button" onClick={() => setFilters({ q: "" })} aria-label="Clear search"
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground">
                ×
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => panel.current?.showModal()}
            aria-haspopup="dialog"
            className="micro-transition relative inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-input px-3 text-sm font-medium hover:border-ring"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" />
            </svg>
            Filters
            {panelCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-primary font-mono text-[11px] text-background">{panelCount}</span>
            )}
          </button>
        </div>

        {/* active filters, then suggestions to try */}
        <div className="-mx-6 mt-3 flex items-center gap-2 overflow-x-auto px-6 [scrollbar-width:none]" aria-label="Active filters and suggestions">
          {active.map((a) => (
            <Chip key={a.label} active onClick={() => setFilters(a.clear)} aria-label={`Remove filter ${a.label}`}>
              {a.label} <span aria-hidden className="-mr-1 text-base leading-none">×</span>
            </Chip>
          ))}
          {active.length > 1 && (
            <button type="button" onClick={clearAll} className="shrink-0 px-1 font-mono text-xs tracking-wider text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Clear all
            </button>
          )}
          <span className="shrink-0 font-mono text-xs tracking-wider text-muted-foreground">{active.length ? "· try" : "Try"}</span>
          {suggestions.map((s) => (
            <Chip key={s.label} onClick={() => setFilters(s.set)}>+ {s.label}</Chip>
          ))}
        </div>
      </div>

      <FilterPanel ref={panel} filters={filters} facets={facets} onChange={setFilters} onReset={clearAll} />

      {/* ---------- results ---------- */}
      <p aria-live="polite" className="px-6 pb-2 pt-5 font-mono text-xs tracking-wider text-muted-foreground">
        {status === "ready" &&
          `${jobs.length} ${noun}${jobs.length === 1 ? "" : "s"}${city ? ` in ${city}` : ""}${company ? ` at ${company}` : ""}${q ? ` matching “${q}”` : ""}`}
        {status === "loading" && "Loading…"}
      </p>

      {status === "error" ? (
        <EmptyState title="Couldn’t load jobs" text="The API didn’t answer. Check your connection and try again." action={{ label: "Retry", run: () => setRetry((n) => n + 1) }} />
      ) : status === "ready" && jobs.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          text={exp === "" ? "No fresher jobs match. Try widening experience or clearing a filter." : "No jobs match these filters."}
          action={exp === "" && facets && facets.experience[2].count > 0
            ? { label: "Show up to 3 yrs", run: () => setFilters({ exp: "3" }) }
            : { label: "Clear filters", run: clearAll }}
        />
      ) : status === "loading" && jobs.length === 0 ? (
        <FeedSkeleton bare />
      ) : (
        <ul aria-busy={status === "loading"} className={`divide-y divide-dashed divide-border border-y border-dashed border-border ${status === "loading" ? "opacity-60" : ""}`}>
          {jobs.map((j, i) => <JobRow key={j.id} job={j} words={words} fresh={!!newest && daysBetween(j.posted_on, newest) <= 3} index={i} />)}
        </ul>
      )}
    </>
  );
}

function JobRow({ job, words, fresh, index }: { job: Job; words: string[]; fresh: boolean; index: number }) {
  const { day, month } = splitDate(job.posted_on);
  return (
    <li className="rise-in" style={{ animationDelay: `${Math.min(index, 10) * 25}ms` }}>
      <a href={job.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 px-6 py-3.5">
        {/* date chip: serif day over mono month */}
        <span className="grid w-11 shrink-0 place-items-center rounded-lg border border-dashed border-border py-1.5" aria-hidden>
          <span className="font-serif text-xl italic leading-none">{day}</span>
          <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{month}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="micro-transition truncate font-medium group-hover:text-primary"><Highlight text={job.title} words={words} /></span>
            {fresh && <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary">new</span>}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            <Highlight text={job.company} words={words} /> · <Highlight text={job.city} words={words} />
            <span className="sr-only">, posted {day} {month}</span>
          </span>
          <span className="mt-1 block font-mono text-xs tracking-wider text-muted-foreground">{job.experience}</span>
        </span>
        <ArrowUpRight className="micro-transition shrink-0 text-primary opacity-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 group-focus-visible:opacity-100" />
      </a>
    </li>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action: { label: string; run: () => void } }) {
  return (
    <div className="mx-6 mt-2 grid place-items-center rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <Cutout {...icons.search} size={64} accent="var(--coral)" tilt={-9} />
      <p className="mt-3 font-serif text-2xl italic">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      <button type="button" onClick={action.run} className="micro-transition mt-4 h-10 rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:opacity-90">
        {action.label}
      </button>
    </div>
  );
}

export function FeedSkeleton({ bare = false }: { bare?: boolean }) {
  return (
    <div className={bare ? "" : "mt-6 border-t border-dashed border-border pt-[124px]"}>
      <ul className="divide-y divide-dashed divide-border border-y border-dashed border-border" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex animate-pulse items-center gap-4 px-6 py-3.5">
            <span className="h-12 w-11 rounded-lg bg-muted" />
            <span className="flex-1 space-y-2"><span className="block h-3.5 w-1/2 rounded bg-muted" /><span className="block h-3 w-1/3 rounded bg-muted" /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Marks the searched words inside a piece of text (case-insensitive). */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return text;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return parts.map((part, i) =>
    i % 2 ? <mark key={i} className="rounded-[3px] bg-primary/20 px-px text-inherit">{part}</mark> : part,
  );
}

function daysBetween(a: string, b: string) {
  return (Date.parse(b) - Date.parse(a)) / 864e5;
}
