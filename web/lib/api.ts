// All data comes from the FastAPI service via the /api rewrite in next.config.ts.
// No filtering or cleaning happens here: Python's search()/browse() is the single source of truth.

export type Job = {
  id: string;
  title: string;
  company: string;
  city: string;
  experience: string;
  posted_on: string; // YYYY-MM-DD
  url: string;
};

/** Everything the feed can be filtered by. Lives in the URL; empty = default. */
export type Filters = {
  city: string;
  q: string;
  company: string;
  exp: "" | "0" | "3" | "any"; // "" = fresher (0-1 yrs), the default
  sort: "" | "oldest" | "company"; // "" = newest first
};
export const FILTER_KEYS = ["city", "q", "company", "exp", "sort"] as const;
export const EXP_LABEL: Record<Filters["exp"], string> = { "": "Fresher (0–1 yrs)", "0": "0 yrs only", "3": "Up to 3 yrs", any: "Any experience" };
export const SORT_LABEL: Record<Filters["sort"], string> = { "": "Newest first", oldest: "Oldest first", company: "Company A–Z" };
/** API experience ceiling (facets.experience[].value) ↔ URL value */
export const EXP_FROM_YEARS = (v: number | null): Filters["exp"] => (v === null ? "any" : v === 0 ? "0" : v === 3 ? "3" : "");

export type Facet = { value: string; count: number };
export type Facets = {
  total: number;
  experience: { value: number | null; label: string; count: number }[];
  cities: Facet[];
  roles: Facet[];
  companies: Facet[];
};

/** UI filters → API query params (experience level maps to max_years / fresher_only). */
function toParams(f: Partial<Filters>, withSort: boolean): Record<string, string | undefined> {
  return {
    city: f.city,
    q: f.q,
    company: f.company,
    max_years: f.exp === "0" || f.exp === "3" ? f.exp : undefined,
    fresher_only: f.exp === "any" ? "false" : undefined,
    sort: withSort ? f.sort : undefined,
  };
}

export type Check = { experience: string; min_years: number | null; is_fresher: boolean };
export type Stats = { raw: number; unique: number; fresher_raw: number; fresher_unique: number };

async function get<T>(path: string, params: Record<string, string | undefined> = {}, signal?: AbortSignal): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  const res = await fetch(`/api${path}${qs.size ? `?${qs}` : ""}`, { signal });
  if (!res.ok) throw new Error(`${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  jobs: (f: Partial<Filters>, signal?: AbortSignal) => get<Job[]>("/jobs", toParams(f, true), signal),
  facets: (f: Partial<Filters>, signal?: AbortSignal) => get<Facets>("/facets", toParams(f, false), signal),
  cities: () => get<string[]>("/cities"),
  check: (experience: string, signal?: AbortSignal) => get<Check>("/check", { experience }, signal),
  stats: () => get<Stats>("/stats"),
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function splitDate(iso: string) {
  const [, m, d] = iso.split("-");
  return { day: String(Number(d)), month: MONTHS[Number(m) - 1] ?? "" };
}
