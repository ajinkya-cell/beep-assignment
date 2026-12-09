import type { Metadata, Viewport } from "next";
import { DM_Sans, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Nav } from "@/components/nav";
import { ProgressiveBlur } from "@/components/progressive-blur";
import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "Pehla Kadam · Fresher jobs", template: "%s · Pehla Kadam" },
  description: "Jobs that actually take freshers (0–1 years), cleaned and de-duplicated. Filter by city and role.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

// Dark is the default; a saved choice is applied before first paint so there's no flash.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans text-foreground antialiased">
        <div className="mx-auto min-h-dvh max-w-3xl border-x border-border bg-background">
          <Nav />
          <main className="site-main">{children}</main>
          <footer className="site-footer mt-16 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border px-6 pt-6 font-mono text-xs tracking-wider text-muted-foreground">
            <span>325 fictional posts · Pehla Kadam is made up</span>
            <a href="/api/docs" className="micro-transition hover:text-primary">API docs ↗</a>
          </footer>
        </div>
        <ProgressiveBlur />
      </body>
    </html>
  );
}
