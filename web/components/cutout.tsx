import type { CSSProperties, ReactNode } from "react";

/**
 * A paper cut-out icon: shadow → paper edge → tinted wash → ink drawing.
 * Every icon shares this wrapper; only the silhouette and the ink differ.
 */
export function Cutout({
  size = 64,
  accent = "var(--primary)",
  silhouette,
  tilt = -7,
  children,
  className = "",
}: {
  size?: number;
  accent?: string;
  silhouette: string;
  tilt?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`cutout shrink-0 ${className}`}
      style={{ "--cutout-accent": accent } as CSSProperties}
    >
      <g transform={`rotate(${tilt} 32 32)`}>
        <path d={silhouette} transform="translate(1 2)" fill="var(--foreground)" stroke="var(--foreground)" strokeWidth="10" opacity="0.1" />
        <path d={silhouette} fill="var(--cutout-paper)" stroke="var(--cutout-paper)" strokeWidth="9" />
        <path d={silhouette} fill="var(--cutout-wash)" stroke="none" />
        {children}
      </g>
    </svg>
  );
}

/** 3×3 halftone patch for a "printed" texture */
export function Dots({ x, y }: { x: number; y: number }) {
  const pts = [[0, 0], [4, 0], [8, 0], [2, 3.5], [6, 3.5], [0, 7], [4, 7], [8, 7]];
  return (
    <g transform={`translate(${x} ${y})`} fill="currentColor" stroke="none" opacity="0.35">
      {pts.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.8" />)}
    </g>
  );
}

const A = "var(--cutout-accent)";

/** Icon set drawn on a 64×64 grid: one silhouette, a few ink strokes, one accent fill, one dot patch. */
export const icons = {
  briefcase: {
    silhouette: "M10 23Q10 18.5 14.5 18.5H24V13.5Q24 10 27.5 10H36.5Q40 10 40 13.5V18.5H49.5Q54 18.5 54 23V48Q54 52.5 49.5 52.5H14.5Q10 52.5 10 48Z",
    children: (
      <>
        <path d="M14 30H50V36H14Z" fill={A} stroke="none" />
        <path d="M14.5 18.5H49.5Q54 18.5 54 23V48Q54 52.5 49.5 52.5H14.5Q10 52.5 10 48V23Q10 18.5 14.5 18.5Z" />
        <path d="M24 18.5V13.5Q24 10 27.5 10H36.5Q40 10 40 13.5V18.5" />
        <path d="M10 33H54" />
        <rect x="28.5" y="30" width="7" height="7" rx="1.5" fill="var(--cutout-paper)" />
        <Dots x={40} y={40} />
      </>
    ),
  },
  pin: {
    silhouette: "M32 7C21 7 14 15 14 25.5C14 37.5 31 56 32 57C33 56 50 37.5 50 25.5C50 15 43 7 32 7Z",
    children: (
      <>
        <path d="M32 7C21 7 14 15 14 25.5C14 37.5 31 56 32 57C33 56 50 37.5 50 25.5C50 15 43 7 32 7Z" />
        <circle cx="32" cy="25" r="7.5" fill={A} />
        <Dots x={20} y={33} />
      </>
    ),
  },
  search: {
    silhouette: "M28 9A17 17 0 1 1 27.9 9ZM39 39L53 53",
    children: (
      <>
        <circle cx="28" cy="26" r="11" fill={A} stroke="none" opacity="0.85" />
        <circle cx="28" cy="26" r="16" />
        <path d="M40 38L52 50" strokeWidth="6" />
        <path d="M21 20Q24 16 29 16" />
        <Dots x={22} y={27} />
      </>
    ),
  },
  stamp: {
    silhouette: "M24 9H40Q43 9 43 12V25Q43 29 47 30.5L52 32Q56 33.5 56 37.5V45H8V37.5Q8 33.5 12 32L17 30.5Q21 29 21 25V12Q21 9 24 9ZM10 48H54V55H10Z",
    children: (
      <>
        <path d="M8 37.5Q8 33.5 12 32L17 30.5Q21 29 21 25V12Q21 9 24 9H40Q43 9 43 12V25Q43 29 47 30.5L52 32Q56 33.5 56 37.5V45H8Z" />
        <path d="M10 48H54V55H10Z" fill={A} />
        <path d="M26 15H38" />
        <Dots x={28} y={33} />
      </>
    ),
  },
  folder: {
    silhouette: "M8 19Q8 14 12.5 14H25L30.5 20H51.5Q56 20 56 24.5V47.5Q56 52 51.5 52H12.5Q8 52 8 47.5Z",
    children: (
      <>
        <path d="M8 27H56V47.5Q56 52 51.5 52H12.5Q8 52 8 47.5Z" fill={A} stroke="none" />
        <path d="M8 19Q8 14 12.5 14H25L30.5 20H51.5Q56 20 56 24.5V47.5Q56 52 51.5 52H12.5Q8 52 8 47.5Z" />
        <path d="M8 27H56" />
        <Dots x={40} y={34} />
      </>
    ),
  },
} as const;

export type IconName = keyof typeof icons;
