"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cutout, icons } from "./cutout";
import { ThemeToggle } from "./theme-toggle";

const tabs = [
  { href: "/", label: "Home" },
  { href: "/feed", label: "Feed" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="site-header px-3 sm:px-4">
      <nav className="flex h-11 items-center gap-1 rounded-xl border border-border bg-background/85 px-1.5 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-1.5 rounded-xl px-2 py-1" aria-label="Pehla Kadam home">
          <Cutout {...icons.briefcase} size={26} accent="var(--primary)" tilt={-8} />
          <span className="font-serif text-lg italic leading-none">Pehla Kadam</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {tabs.map((t) => {
            const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`micro-transition inline-flex h-9 items-center rounded-xl px-3 text-[11.7px] font-medium leading-none ${
                  active ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
