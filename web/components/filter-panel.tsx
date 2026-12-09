"use client";

import type { ReactNode, Ref } from "react";
import { EXP_FROM_YEARS, SORT_LABEL, type Facet, type Facets, type Filters } from "@/lib/api";
import { Cutout, icons } from "./cutout";

/**
 * Every filter in one place: a bottom sheet on phones, a side panel on wider screens.
 * Built on native <dialog> (focus trap, Esc to close and the backdrop come free).
 * Changes apply instantly; each option shows how many jobs it would give (GET /facets).
 */
export function FilterPanel({
  ref,
  filters,
  facets,
  onChange,
  onReset,
}: {
  ref: Ref<HTMLDialogElement>;
  filters: Filters;
  facets: Facets | null;
  onChange: (next: Partial<Filters>) => void;
  onReset: () => void;
}) {
  const close = (el: HTMLDialogElement | null) => el?.close();
  const total = facets?.total;

  return (
    <dialog
      ref={ref}
      aria-labelledby="filters-title"
      onClick={(e) => { if (e.target === e.currentTarget) close(e.currentTarget); }} // backdrop click
      className="fixed inset-0 m-0 mt-auto max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-xl border border-border bg-background p-0 text-foreground open:flex backdrop:bg-black/60 backdrop:backdrop-blur-[2px] sm:my-0 sm:ml-auto sm:mr-0 sm:h-dvh sm:max-h-dvh sm:w-[420px] sm:rounded-none sm:rounded-l-xl"
    >
      {/* header */}
      <div className="flex items-center gap-3 border-b border-dashed border-border px-5 py-3">
        <Cutout {...icons.search} size={34} accent="var(--primary)" tilt={-8} />
        <h2 id="filters-title" className="text-xl font-semibold">Filters</h2>
        <form method="dialog" className="ml-auto">
          <button aria-label="Close filters" className="grid size-9 place-items-center rounded-lg text-xl text-muted-foreground hover:bg-secondary hover:text-foreground">×</button>
        </form>
      </div>

      {/* body */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
        <Section n="01" title="Experience" hint="what you have today">
          <div className="grid grid-cols-2 gap-2">
            {(facets?.experience ?? []).map((e) => {
              const value = EXP_FROM_YEARS(e.value);
              const on = filters.exp === value;
              return (
                <button
                  key={e.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ exp: value })}
                  className={`micro-transition rounded-lg border px-3 py-2 text-left ${on ? "border-primary bg-primary/10" : "border-dashed border-border hover:border-ring"}`}
                >
                  <span className={`block text-sm font-medium ${on ? "text-primary" : ""}`}>{e.label}</span>
                  <span className="font-mono text-xs tracking-wider text-muted-foreground">{e.count} job{e.count === 1 ? "" : "s"}</span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section n="02" title="City">
          <Options all="Any city" selected={filters.city} options={facets?.cities} onPick={(city) => onChange({ city })} />
        </Section>

        <Section n="03" title="Role" hint="or type anything in the search box">
          <Options
            all="Any role"
            selected={filters.q}
            options={facets?.roles}
            onPick={(q) => onChange({ q })}
            extra={[{ value: "intern", label: "Any internship" }]}
          />
        </Section>

        <Section n="04" title="Company">
          <Options all="Any company" selected={filters.company} options={facets?.companies} onPick={(company) => onChange({ company })} />
        </Section>

        <Section n="05" title="Sort">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SORT_LABEL) as Filters["sort"][]).map((s) => (
              <Pill key={s || "newest"} on={filters.sort === s} onClick={() => onChange({ sort: s })}>{SORT_LABEL[s]}</Pill>
            ))}
          </div>
        </Section>
      </div>

      {/* footer */}
      <div className="flex items-center gap-3 border-t border-dashed border-border px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onReset} className="h-11 whitespace-nowrap px-2 font-mono text-xs tracking-wider text-muted-foreground hover:text-foreground">
          Reset all
        </button>
        <form method="dialog" className="ml-auto">
          <button className="micro-transition h-11 whitespace-nowrap rounded-lg bg-foreground px-5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50" disabled={total === 0}>
            {total === undefined ? "Show jobs" : total === 0 ? "No jobs match" : `Show ${total} job${total === 1 ? "" : "s"}`}
          </button>
        </form>
      </div>
    </dialog>
  );
}

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-5 min-w-0">
      <legend className="flex w-full items-baseline gap-2">
        <span className="font-mono text-xs tracking-wider text-muted-foreground">{n}</span>
        <span className="font-semibold">{title}</span>
        {hint && <span className="ml-auto text-xs text-muted-foreground">{hint}</span>}
      </legend>
      <div className="mt-2.5">{children}</div>
    </fieldset>
  );
}

function Pill({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`micro-transition inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${
        on ? "border-primary bg-primary/10 text-primary" : "border-dashed border-border text-muted-foreground hover:border-ring hover:text-foreground"
      }`}
    >
      {children}
      {count !== undefined && <span className="font-mono text-[11px] tracking-wider opacity-70">{count}</span>}
    </button>
  );
}

/** "Any" + one pill per option (with its count). Clicking the active one turns it off. */
function Options({ all, selected, options, onPick, extra = [] }: {
  all: string;
  selected: string;
  options?: Facet[];
  onPick: (value: string) => void;
  extra?: { value: string; label: string }[];
}) {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  // keep the current choice visible even if no job has it under the other filters
  const list = options ?? [];
  const shown = selected && ![...list.map((o) => o.value), ...extra.map((e) => e.value)].some((v) => same(v, selected))
    ? [{ value: selected, count: 0 }, ...list]
    : list;

  return (
    <div className="flex flex-wrap gap-2">
      <Pill on={!selected} onClick={() => onPick("")}>{all}</Pill>
      {extra.map((e) => (
        <Pill key={e.value} on={same(selected, e.value)} onClick={() => onPick(same(selected, e.value) ? "" : e.value)}>{e.label}</Pill>
      ))}
      {options === undefined && <span className="self-center font-mono text-xs text-muted-foreground">loading…</span>}
      {shown.map((o) => (
        <Pill key={o.value} on={same(selected, o.value)} count={o.count} onClick={() => onPick(same(selected, o.value) ? "" : o.value)}>
          {o.value}
        </Pill>
      ))}
    </div>
  );
}
