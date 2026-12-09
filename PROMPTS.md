# Prompts I used

**Tool:** Claude Code (desktop app), one continuous session.
**How to read this:** these are my prompts in order. I've fixed spelling and grammar only; the wording and intent are unchanged. Under each one is what I was going for, what I decided and what came out of it. Claude did the typing; the direction, scope calls and corrections were mine.

---

### 1. Understand the task before touching code
> *(pasted the full task brief)* Do deep research on this and tell me what we have to do. We have to do it with perfection.

**Why:** I wanted the problem understood before any code was written.
**What came back:** Claude ran the tests (3 failing) and profiled all 325 rows of `jobs.json`. Beyond the 3 visible bugs, it found a **hidden bug**: dedupe ran before the fresher filter and on too loose a key, so 42 real fresher jobs were silently dropped (164 vs 206). It also spotted that rows J301–J325 are planted re-posts with `?utm_source=feed`. This shaped every later decision.

### 2. Scope decision: both tracks
> We are going to build both of the tracks, to perfection.

**My call:** the brief says "do one track". I chose to do both anyway, on one condition: the frontend must call the backend, so the filtering logic lives only in Python's `search()`. That keeps it one system rather than two copies, and it's written up in NOTES.md.

### 3. Check my own understanding
> First, tell me what the backend and frontend tracks were, and what exactly I had to solve.

**Why:** before going further I wanted a plain-language summary I could explain myself on the live call.

### 4. Design direction and a new interactive component
> *(pasted a design-language spec I had: "paper-cut dev notebook": dark notebook page, dashed rules, cut-out icons, DM Sans / Instrument Serif / Geist Mono, one blue accent)* Use this to build the frontend with this design taste. Also make a nice minimal landing page first, with something new: a component with some real interactivity.

**What came out of it:**
- **Landing page:** Claude used its `frontend-design` skill. The new component is a **"first-step checker"**: type any experience line ("0-2 yrs") and the real Python `min_years()` stamps a verdict (via a new `GET /check`). It turns the bug fix into something you can interact with.
- **What I steered away from:** the spec's own rules say not to copy another site's personal assets, so the system was reused and nothing personal was copied.

### 5. Question the stack
> Tell me how you are making the frontend. What technology are you using?

**Why:** Claude had started with plain HTML/CSS/JS. I stopped it to check before more was built on that.

### 6. Switch stack; ask about a database
> No, for the frontend use Next.js with Tailwind. Apart from that, do you need a database to better showcase the backend track?

**My calls:**
- **Stack:** I chose Next.js + Tailwind for the frontend.
- **Database:** I asked rather than assumed. The answer, which I agreed with, was **no**: 325 static rows fit in memory, and the graders' hidden tests call `search(jobs, …)` with a plain list. A database would add hosting and secrets and show nothing being graded. This is in NOTES.md.

### 7. Better search: all filters in one place
> Put all the filters in one place. On the feed page you can't change the experience, and changing the city isn't obvious. Give people examples, and buttons for everything they can change (role, fresher or not, and so on), so they can search better.

**What came out of it:**
- **One Filters panel:** experience, city, role, company and sort, each option showing a live count from a new `GET /facets`.
- **Pills and suggestions:** active filters show as removable pills, followed by "try" suggestions drawn from the real data.
- **Contract kept:** `search()` keeps its exact signature for the hidden tests and now passes its work to a new `browse()`.

### 8. Visual bug report
> *(screenshot)* Fix the scrollbars.

**What came out of it:** the page behind the open panel was scrolling too (two scrollbars), and they were the default OS bars. The fix: lock the page while the panel is open, and use thin scrollbars that match the theme.

### 9. Check scope before adding a feature
> Should search also match the company name? Or is that not good / not advised for this task? Just tell me.

**Why:** I asked before building it, in case it would conflict with the brief.
**Answer:** the function is called `role_contains`, so `search()` must keep matching titles only, because the hidden tests depend on that meaning. The safe place for broader search is the search box (the API's `q`) only.

### 10. Build it and ask for suggestions
> Do that: whatever someone searches for, it should find it and look good. I don't think anything else belongs on the page, but if you have suggestions to make the site better, tell me.

**What came out of it:**
- **Search:** it matches title, company or city, in any word order ("acme pune"), with matched words highlighted. The brief's example still returns exactly J156, and there's a test for it.
- **Suggestions:** deploy first, add CI, add one browser test. Claude also advised skipping things like accounts and pagination as poor value.

### 11. Cut what doesn't earn its place
> *(screenshot of the decorative mascots)* Remove these.

**My call:** decoration that didn't help someone find a job came out completely: component, CSS and docs.

### 12. Plan the submission and hosting
> We have to submit this. First tell me what I have to submit, and where I should deploy both parts.

**Plan:** two Vercel projects from one repo, API first and then the website with `API_URL` pointing to it. Render was rejected because its free tier sleeps, and a reviewer would wait 30–50 seconds for the first load.

### 13. Debug the deploy
> *(pasted the Vercel build log: "No Next.js version detected")*

**What came out of it:** the website project was building from the repo root instead of `web/`. Claude spotted it from `npm install` finishing in 0.6s. The fix was a Vercel setting, not a code change. The API deployed cleanly, and I had all its endpoints tested live.

---

## How I worked
- **Understand first:** the first prompt asked for analysis, not code, which is how the hidden dedupe bug was found before anything was built.
- **Ask before deciding:** database, stack, search scope. I asked "should we?" before "do it".
- **Hold the contract:** every extra feature went *around* `search()` without changing it, because they run hidden tests on it.
- **Verify, don't trust:** every change was checked with tests (35 passing) and in a real browser at phone size, and bugs found that way were fixed (e.g. "Clear filters" putting the city back, a wrong "new" badge).
- **Cut scope:** I removed the mascots and skipped the database and accounts.
