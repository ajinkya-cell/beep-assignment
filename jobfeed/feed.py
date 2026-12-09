"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json, re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"

CITY_ALIASES = {"bangalore": "Bengaluru", "gurgaon": "Gurugram", "delhi": "New Delhi", "navi mumbai": "Mumbai"}

# Query params that only say where a click came from, not which job it is.
TRACKING_PARAMS = {"gclid", "fbclid"}


def load(path=DATA_PATH):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def normalize_city(city):
    c = " ".join(city.split())  # trim + collapse inner spaces
    return CITY_ALIASES.get(c.lower(), c.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = experience.lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return min(int(n) for n in nums) if nums else None


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job["experience"])
    return y is not None and y <= 1


def canonical_url(url):
    """Drop tracking params (utm_*, gclid, ...) so re-shared links compare equal."""
    parts = urlsplit((url or "").strip())
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
             if not (k.lower().startswith("utm_") or k.lower() in TRACKING_PARAMS)]
    path = parts.path.rstrip("/") or "/"
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, urlencode(query), ""))


def _key(job):
    return (
        " ".join(job["company"].split()).casefold(),
        " ".join(job["title"].split()).casefold(),
        normalize_city(job["city"]),
        canonical_url(job.get("url", "")),
    )


def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city, and same link
    once tracking params are dropped). Case and city spelling are ignored.
    Posts that share company/title/city but point to different links are different jobs."""
    seen, out = set(), []
    for j in jobs:
        k = _key(j)
        if k not in seen:
            seen.add(k)
            out.append(j)
    return out


def _within(job, max_years):
    """Does the post accept someone with `max_years` of experience? None = any post."""
    if max_years is None:
        return True
    y = min_years(job["experience"])
    return y is not None and y <= max_years


def _clean(jobs, max_years=1):
    # Filter BEFORE dedupe, so a senior post can never hide its fresher twin.
    kept = [j for j in jobs if _within(j, max_years)]
    return [dict(j, city=normalize_city(j["city"])) for j in dedupe(kept)]


def _squash(text):
    return " ".join((text or "").split()).casefold()


def fresher_feed(jobs):
    return _clean(jobs, max_years=1)


SORTS = {
    "newest": lambda j: (_desc(j.get("posted_on", "")), j.get("id", "")),
    "oldest": lambda j: (j.get("posted_on", ""), j.get("id", "")),
    "company": lambda j: (_squash(j["company"]), _desc(j.get("posted_on", "")), j.get("id", "")),
}


def _desc(iso_date):
    # YYYY-MM-DD -> a key that sorts newest first
    return tuple(-int(p) for p in iso_date.split("-")) if iso_date else (0,)


def _haystack(job):
    """Everything free-text search looks at: title, company, city (+ its old names, so 'bangalore' finds Bengaluru)."""
    old_names = [alias for alias, city in CITY_ALIASES.items() if city == job["city"]]
    return _squash(" ".join([job["title"], job["company"], job["city"], *old_names]))


def matches_text(job, text):
    """Every word must appear somewhere in title/company/city, in any order: 'acme pune analyst'."""
    hay = _haystack(job)
    return all(word in hay for word in _squash(text).split())


def browse(jobs, city=None, role_contains=None, max_years=1, company=None, sort="newest", text=None):
    """search() with more knobs: an experience ceiling (None = any), an exact company
    (case-insensitive), free text over title/company/city, and a sort order
    ("newest", "oldest", "company")."""
    out = _clean(jobs, max_years=max_years)
    if city and city.strip():
        want = normalize_city(city)
        out = [j for j in out if j["city"] == want]
    if role_contains and role_contains.strip():
        q = _squash(role_contains)
        out = [j for j in out if q in _squash(j["title"])]
    if company and company.strip():
        want = _squash(company)
        out = [j for j in out if _squash(j["company"]) == want]
    if text and text.strip():
        out = [j for j in out if matches_text(j, text)]
    return sorted(out, key=SORTS.get(sort, SORTS["newest"]))


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Clean feed filtered by city (alias/case-insensitive) and a title substring
    (case-insensitive). Empty filters are ignored. Newest first."""
    return browse(jobs, city=city, role_contains=role_contains, max_years=1 if fresher_only else None)


EXPERIENCE_LEVELS = [(0, "0 yrs"), (1, "Fresher (0-1 yrs)"), (3, "Up to 3 yrs"), (None, "Any experience")]


def _count(items, key):
    counts, label = {}, {}
    for j in items:
        k = _squash(j[key])
        counts[k] = counts.get(k, 0) + 1
        label.setdefault(k, j[key])  # first spelling seen (feed is newest-first)
    return sorted(({"value": label[k], "count": n} for k, n in counts.items()),
                  key=lambda f: (-f["count"], f["value"].casefold()))


def facets(jobs, city=None, role_contains=None, max_years=1, company=None, text=None):
    """Counts for every filter option, given the other active filters
    (so each option shows how many jobs you'd get by picking it)."""
    def run(**override):
        args = dict(city=city, role_contains=role_contains, max_years=max_years, company=company, text=text)
        args.update(override)
        return browse(jobs, **args)

    return {
        "total": len(run()),
        "experience": [{"value": v, "label": label, "count": len(run(max_years=v))} for v, label in EXPERIENCE_LEVELS],
        "cities": _count(run(city=None), "city"),
        # picking a role replaces the search text, so role counts ignore it
        "roles": _count(run(role_contains=None, text=None), "title"),
        "companies": _count(run(company=None), "company"),
    }
