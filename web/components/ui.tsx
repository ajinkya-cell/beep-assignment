import type { ReactNode } from "react";

/** Full-bleed heading strip: dashed top/bottom rules on a faint muted wash. */
export function SectionHeading({ children, aside, id }: { children: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="mt-8 flex items-center justify-between gap-3 border-y border-dashed border-border bg-muted/20 px-6 py-2">
      <h2 id={id} className="text-xl font-semibold leading-7">{children}</h2>
      {aside && <span className="font-mono text-xs tracking-wider text-muted-foreground">{aside}</span>}
    </div>
  );
}

/** lucide-style arrow-up-right: the only utility glyph the design allows besides plus/image. */
export function ArrowUpRight({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M7 7h10v10M7 17 17 7" />
    </svg>
  );
}

/** Dashed chip, used for filters and examples. */
export function Chip({ active, children, ...props }: { active?: boolean; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...props}
      className={`micro-transition inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-dashed px-3 py-1 text-sm ${
        active ? "border-primary text-primary" : "border-border text-muted-foreground hover:border-ring hover:text-foreground"
      } ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}
