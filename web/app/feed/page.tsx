import type { Metadata } from "next";
import { Suspense } from "react";
import { Cutout, icons } from "@/components/cutout";
import { Feed, FeedSkeleton } from "@/components/feed";

export const metadata: Metadata = { title: "Feed" };

export default function FeedPage() {
  return (
    <>
      <section className="flex items-end justify-between gap-4 px-6 pt-12 sm:pt-16">
        <div>
          <p className="font-mono text-xs tracking-wider text-muted-foreground">GET /jobs · newest first</p>
          <h1 className="mt-2 font-serif text-4xl leading-none tracking-wide sm:text-5xl">
            The <em>fresher</em> feed
          </h1>
          <p className="mt-3 max-w-md text-pretty">
            <span className="font-semibold">Freshers (0–1 yrs) by default.</span>{" "}
            <span className="text-muted-foreground">Search a role, or open Filters for city, experience, company and sort.</span>
          </p>
        </div>
        <Cutout {...icons.folder} size={64} accent="var(--primary)" tilt={-6} className="mb-1" />
      </section>

      {/* The feed reads ?city= and ?q= from the URL, so it renders in the browser inside Suspense. */}
      <Suspense fallback={<FeedSkeleton />}>
        <Feed />
      </Suspense>
    </>
  );
}
