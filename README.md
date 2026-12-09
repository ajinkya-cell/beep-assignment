# Pehla Kadam: fresher job feed

`jobfeed/feed.py` cleans `data/jobs.json` (325 fictional posts) into a fresher-only feed, `app.py` serves it as a FastAPI API, and `web/` is a Next.js + Tailwind frontend on top of it.

**Live:** site _add URL after deploy_ · API _add URL after deploy_ (`/jobs?city=Pune&q=analyst`, docs at `/docs`)

## Run it

```bash
# API (Python 3.10+)
pip install -r requirements-dev.txt
pytest -q                          # 35 tests
uvicorn app:app --reload           # http://127.0.0.1:8000

# Web (Node 20+), in a second terminal
cd web && npm install && npm run dev   # http://localhost:3000, /api/* is proxied to :8000
```

## API

| Endpoint | Returns |
|---|---|
| `GET /jobs?city=&q=&company=&fresher_only=true&max_years=&sort=newest` | JSON array. `city` accepts any case or alias (`bangalore` → Bengaluru); `q` is free text: every word must appear in the title, company or city, any order (`acme pune`); `max_years` (overrides `fresher_only`) keeps posts asking for at most that many years; `sort` is `newest`, `oldest` or `company`. |
| `GET /facets` (same filters) | Every option for experience, city, role and company, with how many jobs picking it would return |
| `GET /cities` | Cities in the fresher feed |
| `GET /check?experience=0-2%20yrs` | `{min_years, is_fresher}` from the real rule |
| `GET /stats` | Counts at each cleaning step (325 → 224 → 206) |

## Layout

```
jobfeed/feed.py     load, normalize_city, min_years, is_fresher, dedupe, fresher_feed, search, browse, facets
app.py              FastAPI app
tests/              original tests (unchanged) + test_search.py + test_api.py
web/app/            Next.js pages: / (landing) and /feed
web/components/     checker, feed, filter panel, cut-out icons, nav, theme toggle
```

## Deploy (two Vercel projects from this one repo)

1. **API:** import the repo with Root Directory `/`. Vercel detects FastAPI from `app.py` + `requirements.txt`.
2. **Web:** import the repo again with Root Directory `web`, and set the env var `API_URL` to the API's URL.

See `NOTES.md` for what broke, what changed and what was thrown away.
