"""Our own tests for the cleaning rules and search(). The original tests are untouched."""
import copy

from jobfeed.feed import canonical_url, dedupe, fresher_feed, is_fresher, load, min_years, normalize_city, search


def job(id, title="Data Analyst", company="Acme Labs", city="Pune", exp="Fresher", posted="2026-11-10", url=None):
    return {"id": id, "title": title, "company": company, "city": city, "experience": exp,
            "posted_on": posted, "url": url or f"https://jobs.example.com/{id}"}


# --- cleaning -------------------------------------------------------------

def test_normalize_city_trims_and_handles_every_alias():
    assert normalize_city("  navi   mumbai ") == "Mumbai"
    assert normalize_city("DELHI") == "New Delhi"
    assert normalize_city("Gurgaon") == "Gurugram"
    assert normalize_city("remote") == "Remote"


def test_min_years_every_format_in_the_data():
    cases = {"Fresher": 0, "Freshers welcome": 0, "Internship": 0, "0 to 1 year": 0, "0-1 years": 0,
             "0-2 yrs": 0, "1-3 years": 1, "2+ years": 2, "3-5 years": 3, "5+ years": 5, "": None}
    for text, want in cases.items():
        assert min_years(text) == want, text


def test_is_fresher_boundary():
    assert is_fresher(job("a", exp="1-3 years"))
    assert not is_fresher(job("a", exp="2+ years"))
    assert not is_fresher(job("a", exp="Not mentioned"))


def test_canonical_url_drops_only_tracking_params():
    assert canonical_url("https://x/1?utm_source=feed&utm_medium=x") == "https://x/1"
    assert canonical_url("https://X/1/?id=7&gclid=abc") == "https://x/1?id=7"


def test_dedupe_keeps_first_and_treats_city_aliases_as_same():
    a = job("1", city="Bangalore")
    b = job("2", city="bengaluru ", title="data analyst", url="https://jobs.example.com/1?utm_source=feed")
    assert dedupe([a, b]) == [a]


def test_dedupe_keeps_different_posts_that_share_company_title_city():
    a, b = job("1", exp="5+ years"), job("2", exp="Fresher")  # different links = different jobs
    assert len(dedupe([a, b])) == 2


def test_senior_post_does_not_hide_its_fresher_twin():
    senior = job("1", exp="5+ years", url="https://x/1")
    fresher = job("2", exp="Fresher", url="https://x/1?utm_source=feed")
    assert [j["id"] for j in fresher_feed([senior, fresher])] == ["2"]


def test_feed_does_not_mutate_input():
    jobs = [job("1", city="PUNE")]
    before = copy.deepcopy(jobs)
    fresher_feed(jobs)
    search(jobs, city="pune")
    assert jobs == before


# --- search ---------------------------------------------------------------

def test_search_filters_city_by_alias_and_case():
    jobs = [job("1", city="bangalore"), job("2", city="Bengaluru", company="B"), job("3", city="Pune")]
    assert {j["id"] for j in search(jobs, city="BANGALORE")} == {"1", "2"}
    assert all(j["city"] == "Bengaluru" for j in search(jobs, city="bengaluru"))


def test_search_role_contains_is_case_insensitive_substring():
    jobs = [job("1", title="Data Analyst"), job("2", title="Backend Engineer", company="B")]
    assert [j["id"] for j in search(jobs, role_contains="  ANALYST ")] == ["1"]


def test_search_empty_filters_mean_no_filter():
    jobs = [job("1"), job("2", company="B", city="Remote")]
    assert len(search(jobs)) == len(search(jobs, city="", role_contains=" ")) == 2


def test_search_fresher_only_flag():
    jobs = [job("1"), job("2", company="B", exp="5+ years")]
    assert [j["id"] for j in search(jobs)] == ["1"]
    assert {j["id"] for j in search(jobs, fresher_only=False)} == {"1", "2"}


def test_search_sorted_newest_first_with_stable_tiebreak():
    jobs = [job("3", posted="2026-11-01", company="C"), job("1", posted="2026-11-20"),
            job("2", posted="2026-11-20", company="B")]
    assert [j["id"] for j in search(jobs)] == ["1", "2", "3"]


def test_search_unknown_city_returns_empty_list():
    assert search([job("1")], city="Atlantis") == []


# --- real data ------------------------------------------------------------

def test_real_data_counts():
    jobs = load()
    assert len(jobs) == 325
    assert len(search(jobs, fresher_only=False)) == 300  # 25 re-shared links removed
    feed = fresher_feed(jobs)
    assert len(feed) == 206
    assert {j["city"] for j in feed} <= {"Bengaluru", "Gurugram", "Hyderabad", "Mumbai", "New Delhi", "Pune", "Remote"}


def test_real_data_example_from_the_brief():
    res = search(load(), city="Pune", role_contains="analyst")
    assert res and all(j["city"] == "Pune" and "analyst" in j["title"].lower() for j in res)


# --- browse / facets (extra filters behind the feed page) ----------------

from jobfeed.feed import browse, facets


def test_search_is_browse_with_fresher_ceiling():
    jobs = load()
    assert search(jobs, city="pune", role_contains="intern") == browse(jobs, city="pune", role_contains="intern", max_years=1)
    assert search(jobs, fresher_only=False) == browse(jobs, max_years=None)


def test_browse_experience_ceiling_company_and_sort():
    jobs = [job("1", exp="0-2 yrs", posted="2026-11-01"), job("2", company="Zeta", exp="2+ years", posted="2026-11-05"),
            job("3", company="beta", exp="5+ years", posted="2026-11-03")]
    assert [j["id"] for j in browse(jobs, max_years=0)] == ["1"]
    assert [j["id"] for j in browse(jobs, max_years=3)] == ["2", "1"]
    assert [j["id"] for j in browse(jobs, max_years=None, company="ZETA ")] == ["2"]
    assert [j["id"] for j in browse(jobs, max_years=None, sort="oldest")] == ["1", "3", "2"]
    assert [j["company"] for j in browse(jobs, max_years=None, sort="company")] == ["Acme Labs", "beta", "Zeta"]


def test_facets_count_each_option_against_the_other_filters():
    jobs = load()
    f = facets(jobs, city="Pune")
    assert f["total"] == len(search(jobs, city="Pune"))
    # city counts ignore the city filter itself, so they add up to the whole fresher feed
    assert sum(c["count"] for c in f["cities"]) == len(fresher_feed(jobs))
    assert sum(r["count"] for r in f["roles"]) == f["total"]
    assert [e["count"] for e in f["experience"]] == sorted(e["count"] for e in f["experience"])


# --- free-text search (the search box): title, company or city ----------

from jobfeed.feed import matches_text


def test_free_text_matches_title_company_or_city_in_any_order():
    j = dict(job("1", title="Data Analyst", company="Acme Labs", city="Bengaluru"))
    for text in ["acme", "ANALYST", "analyst bengaluru", "labs data", "bangalore", "bengaluru acme analyst"]:
        assert matches_text(j, text), text
    for text in ["pune", "acme backend", "zzz"]:
        assert not matches_text(j, text), text


def test_search_role_contains_still_means_title_only():
    jobs = [job("1", title="Sales Executive", company="Quanta AI")]
    assert search(jobs, role_contains="quanta") == []          # the contract in the brief
    assert len(browse(jobs, text="quanta")) == 1               # the search box is broader


def test_free_text_on_real_data():
    jobs = load()
    acme = browse(jobs, text="acme")
    assert acme and all(j["company"] == "Acme Labs" for j in acme)
    assert browse(jobs, text="analyst pune") == search(jobs, city="Pune", role_contains="analyst")
