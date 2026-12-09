from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_jobs_example_from_the_brief():
    r = client.get("/jobs", params={"city": "Pune", "q": "analyst"})
    assert r.status_code == 200
    jobs = r.json()
    assert jobs and all(j["city"] == "Pune" and "analyst" in j["title"].lower() for j in jobs)


def test_jobs_default_is_whole_fresher_feed_newest_first():
    jobs = client.get("/jobs").json()
    assert len(jobs) == 206
    dates = [j["posted_on"] for j in jobs]
    assert dates == sorted(dates, reverse=True)


def test_jobs_city_alias_and_fresher_only_false():
    assert {j["city"] for j in client.get("/jobs?city=bangalore").json()} == {"Bengaluru"}
    assert len(client.get("/jobs?fresher_only=false").json()) == 300


def test_cities():
    assert "Pune" in client.get("/cities").json()


def test_check_uses_the_lowest_number():
    assert client.get("/check", params={"experience": "0-2 yrs"}).json() == \
        {"experience": "0-2 yrs", "min_years": 0, "is_fresher": True}
    assert client.get("/check", params={"experience": "2+ years"}).json()["is_fresher"] is False
    assert client.get("/check", params={"experience": "not mentioned"}).json()["min_years"] is None
    assert client.get("/check").status_code == 422


def test_stats_pipeline_counts():
    assert client.get("/stats").json() == {"raw": 325, "unique": 300, "fresher_raw": 224, "fresher_unique": 206}


def test_root_points_to_the_api():
    assert client.get("/").json()["docs"] == "/docs"


def test_jobs_extra_filters():
    any_exp = client.get("/jobs", params={"fresher_only": "false", "company": "acme labs", "sort": "oldest"}).json()
    assert any_exp and {j["company"] for j in any_exp} == {"Acme Labs"}
    assert [j["posted_on"] for j in any_exp] == sorted(j["posted_on"] for j in any_exp)
    assert len(client.get("/jobs", params={"max_years": 0}).json()) < 206
    assert client.get("/jobs", params={"sort": "random"}).status_code == 422


def test_facets_endpoint():
    f = client.get("/facets", params={"city": "bangalore"}).json()
    assert f["total"] == len(client.get("/jobs", params={"city": "bangalore"}).json())
    assert {"cities", "roles", "companies", "experience"} <= f.keys()


def test_q_searches_company_too_and_brief_example_is_unchanged():
    acme = client.get("/jobs", params={"q": "Acme"}).json()
    assert acme and {j["company"] for j in acme} == {"Acme Labs"}
    assert [j["id"] for j in client.get("/jobs", params={"city": "Pune", "q": "analyst"}).json()] == ["J156"]
