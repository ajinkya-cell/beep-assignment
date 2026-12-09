"use client";

import { useEffect, useState } from "react";
import { api, type Check } from "@/lib/api";
import { Cutout, icons } from "./cutout";
import { Chip } from "./ui";

const EXAMPLES = ["0-2 yrs", "Freshers welcome", "1-3 years", "Internship", "2+ years", "5+ years"];

/**
 * "Is this for freshers?" Type any experience line and the real Python rule
 * (min_years / is_fresher behind GET /check) stamps a verdict on it.
 */
export function FirstStepChecker() {
  const [text, setText] = useState("0-2 yrs");
  const [latest, setLatest] = useState<Check | null>(null);
  const [error, setError] = useState(false);
  const result = text.trim() ? latest : null; // empty box → no verdict

  useEffect(() => {
    const value = text.trim();
    if (!value) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api.check(value, ctrl.signal)
        .then((r) => { setLatest(r); setError(false); })
        .catch((e) => { if (e.name !== "AbortError") setError(true); });
    }, 220);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [text]);

  const verdict =
    !result ? null
    : result.min_years === null ? { label: "Can't tell", tone: "text-muted-foreground border-muted-foreground", tilt: "-4deg" }
    : result.is_fresher ? { label: "Fresher OK", tone: "text-success border-success", tilt: "-8deg" }
    : { label: `Needs ${result.min_years}+ yrs`, tone: "text-destructive border-destructive", tilt: "6deg" };

  return (
    <div className="px-6 pt-6">
      <p className="max-w-prose text-pretty">
        <span className="font-semibold text-foreground">Paste any experience line.</span>{" "}
        <span className="text-muted-foreground">
          It runs the exact Python rule the feed uses: the <em className="font-serif text-lg">lowest</em> number wins, and anything up to 1 year counts.
        </span>
      </p>

      <label htmlFor="exp" className="mt-5 block font-mono text-xs tracking-wider text-muted-foreground">01 Experience text</label>
      <input
        id="exp"
        value={text}
        maxLength={80}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. 0-2 yrs"
        autoComplete="off"
        className="micro-transition mt-2 h-11 w-full rounded-lg border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
      />
      <div className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none]">
        {EXAMPLES.map((ex) => (
          <Chip key={ex} active={text === ex} onClick={() => setText(ex)}>{ex}</Chip>
        ))}
      </div>

      <div className="mt-5 font-mono text-xs tracking-wider text-muted-foreground">02 Verdict</div>
      <output
        htmlFor="exp"
        aria-live="polite"
        className="relative mt-2 flex min-h-36 items-center justify-between gap-4 overflow-hidden rounded-lg border border-dashed border-border bg-muted/20 px-5 py-4"
      >
        <div>
          <div className="font-serif text-6xl italic leading-none tracking-wide">
            {result?.min_years ?? (result ? "?" : "–")}
          </div>
          <div className="mt-2 font-mono text-xs tracking-wider text-muted-foreground">
            {result?.min_years === null ? "no number found" : "min. years asked"}
          </div>
        </div>

        {verdict && (
          <span
            key={`${result?.experience}-${verdict.label}`}
            className={`stamp-in inline-block rounded-md border-[3px] border-double px-3 py-1.5 font-mono text-sm font-medium uppercase tracking-[0.18em] ${verdict.tone}`}
            style={{ "--stamp-tilt": verdict.tilt, transform: `rotate(${verdict.tilt})` } as React.CSSProperties}
          >
            {verdict.label}
          </span>
        )}
        {error && <span className="text-sm text-destructive">API unreachable. Is the backend running?</span>}

        <Cutout {...icons.stamp} size={56} accent="var(--coral)" tilt={9} className="pointer-events-none absolute -bottom-3 -right-2 opacity-90" />
      </output>

      <p className="mt-3 font-mono text-xs leading-5 tracking-wider text-muted-foreground">
        The bug: the old code read the <span className="text-foreground">last</span> number, so “0-2 yrs” became 2 and those freshers vanished from the feed.
      </p>
    </div>
  );
}
