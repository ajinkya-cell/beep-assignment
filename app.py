"""HTTP layer: GET /jobs?city=Pune&q=analyst -> JSON list, newest first.

Run locally:  uvicorn app:app --reload   (API on :8000, docs at /docs)
"""
from dataclasses import dataclass
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from jobfeed.feed import browse, dedupe, facets, fresher_feed, is_fresher, load, min_years

JOBS = load()  # 325 posts: small enough to read once at startup

app = FastAPI(title="Pehla Kadam job feed")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])


@dataclass
class Filters:
    """Shared by /jobs and /facets, so both always agree on what a filter means."""
    city: Annotated[str | None, Query(description="City, any case or alias (bangalore = Bengaluru)")] = None
    q: Annotated[str | None, Query(description="Free text: every word must appear in the title, company or city (any order, any case)")] = None
    company: Annotated[str | None, Query(description="Exact company name, any case")] = None
    fresher_only: Annotated[bool, Query(description="Only posts open to 0-1 years (ignored if max_years is set)")] = True
    max_years: Annotated[int | None, Query(ge=0, le=30, description="Experience you have: posts asking for at most this many years")] = None

    def ceiling(self):
        if self.max_years is not None:
            return self.max_years
        return 1 if self.fresher_only else None


@app.get("/jobs")
def get_jobs(f: Annotated[Filters, Depends()], sort: Literal["newest", "oldest", "company"] = "newest"):
    """The feed. Defaults match search(): freshers only, newest first."""
    return browse(JOBS, city=f.city, text=f.q, max_years=f.ceiling(), company=f.company, sort=sort)


@app.get("/facets")
def get_facets(f: Annotated[Filters, Depends()]):
    """Every filter option with how many jobs picking it would return, given the other filters."""
    return facets(JOBS, city=f.city, text=f.q, max_years=f.ceiling(), company=f.company)


@app.get("/cities")
def get_cities():
    return sorted({j["city"] for j in fresher_feed(JOBS)})


@app.get("/check")
def check_experience(experience: str = Query(..., max_length=80, description='e.g. "0-2 yrs"')):
    """Run the real min_years/is_fresher rules on any experience text (powers the landing-page checker)."""
    return {"experience": experience, "min_years": min_years(experience),
            "is_fresher": is_fresher({"experience": experience})}


@app.get("/stats")
def get_stats():
    """How many posts survive each cleaning step."""
    freshers = [j for j in JOBS if is_fresher(j)]
    return {"raw": len(JOBS), "unique": len(dedupe(JOBS)),
            "fresher_raw": len(freshers), "fresher_unique": len(fresher_feed(JOBS))}


@app.get("/", include_in_schema=False)
def index():
    return {"service": "Pehla Kadam job feed", "try": "/jobs?city=Pune&q=analyst", "docs": "/docs"}
