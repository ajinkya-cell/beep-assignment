import Link from "next/link";
import { FirstStepChecker } from "@/components/checker";
import { Cutout, icons } from "@/components/cutout";
import { CityRows, Greeting, Pipeline } from "@/components/landing-data";
import { ArrowUpRight, SectionHeading } from "@/components/ui";

export default function Home() {
  return (
    <>
      {/* ---------- hero ---------- */}
      <section className="relative px-6 pb-2 pt-14 sm:pt-20">
        <div className="pointer-events-none absolute right-4 top-10 hidden gap-1 sm:flex" aria-hidden>
          <span className="cutout-lift pointer-events-auto"><Cutout {...icons.briefcase} size={72} accent="var(--primary)" tilt={-9} /></span>
          <span className="cutout-lift pointer-events-auto mt-8"><Cutout {...icons.pin} size={60} accent="var(--coral)" tilt={4} /></span>
          <span className="cutout-lift pointer-events-auto -ml-2 mt-1"><Cutout {...icons.search} size={56} accent="var(--tone-sun)" tilt={-7} /></span>
        </div>

        <p className="font-mono text-xs tracking-wider text-muted-foreground">Fresher feed · 0–1 yrs</p>
        <h1 className="mt-3 font-serif text-5xl leading-none tracking-wide sm:text-6xl">
          Pehla <em>Kadam</em>
        </h1>
        <p className="mt-1 font-serif text-lg italic text-muted-foreground">your first step</p>

        <p className="mt-6 max-w-md text-lg font-semibold leading-[1.15] tracking-tight text-balance">
          Your first job, without the fine print.{" "}
          <span className="font-normal text-muted-foreground">
            Every role here takes freshers. No “2+ years” surprises, no duplicate links.
          </span>
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/feed" className="micro-transition inline-flex h-10 items-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-medium text-background hover:opacity-90">
            Open the feed <ArrowUpRight />
          </Link>
          <a href="/api/docs" className="micro-transition inline-flex h-10 items-center gap-1.5 rounded-lg border border-dashed border-border px-4 text-sm text-muted-foreground hover:border-ring hover:text-primary">
            API docs
          </a>
        </div>
      </section>

      {/* ---------- the interactive bit ---------- */}
      <SectionHeading aside="GET /check">
        <Greeting />
      </SectionHeading>
      <FirstStepChecker />

      {/* ---------- cities ---------- */}
      <SectionHeading aside="tap to filter">Pick a city</SectionHeading>
      <CityRows />

      {/* ---------- pipeline ---------- */}
      <SectionHeading aside="GET /stats">How the feed is cleaned</SectionHeading>
      <Pipeline />
    </>
  );
}
