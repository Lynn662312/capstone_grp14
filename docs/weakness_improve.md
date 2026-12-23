# Weaknesses and improvement tracker

A self-review of CareBridge from an examiner's point of view, with the fixes we
plan. Update the **Status** column and add a line to the [log](#log) whenever
something changes.

- **Context:** Capstone 1 (report stage). Capstone 2 next semester is the
  implementation stage. Deployment is not required (no funding); the Render
  setup is kept as optional, "deployment-ready" work.
- **Created:** 2026-12-23 · **Maintainer:** Lynn (Role 5, Deployment, Operations & Integration)
- **Status values:** `Open` · `In progress` · `Done` · `Won't fix` (say why in the log)

## Summary

| # | Weakness | Priority | When | Owner | Status |
|---|---|---|---|---|---|
| W1 | No evidence from real users | High | Capstone 1 report → Capstone 2 | All | Open |
| W2 | AI evaluation is too easy to prove much | High | Capstone 2 | Role 3 (PF) | Open |
| W3 | Personalized search needs vector search; no reliable demo setup | Medium | Sem break | Role 5 (Lynn), Role 3 | In progress |
| W4 | Frontend source does not match the shipped JavaScript | High | Before Capstone 2 coding | Role 1 (Kean Fong) | Open |
| W5 | Backend is one 3,500-line file | Medium | Capstone 2 | Role 2 (Eian) | Open |
| W6 | Operations: shared database, manual checks, no integration checklist | Medium | Sem break | Role 5 (Lynn) | Open |
| W7 | Documentation scattered, mostly Chinese, partly outdated | Medium | Sem break | Role 5 (Lynn) + doc owners | In progress |
| W8 | Individual contributions not evenly visible in Git | Medium | Ongoing | All | Open |

---

## W1. No evidence from real users

**Problem:** There are no user interviews, surveys or usability tests in `docs/`
or `reports/`. The tutorials are not reviewed by any clinician.

**Why it matters:** A care-support project is judged on whether it solves the
problem for its users. Right now only the team says it does. Expect the
question "Which caregiver used this, and what changed for them?"

**Improve:**
- [ ] Capstone 1 report: a short requirements study (survey or 3–5 interviews
  with caregivers, family members or nursing students). Summarise the pain
  points and link them to features.
- [ ] Capstone 2: a usability test with 5–8 people on fixed tasks (log a meal,
  find a day-care centre, ask the chatbot about night waking). Record task
  success, time taken and a SUS score.
- [ ] Optional: ask a nurse or lecturer to review about 10 tutorials.

## W2. AI evaluation is too easy to prove much

**Problem:** `reports/retrieval_evaluation.json` scores Hit@1 0.967 and Hit@3 1.0
on 30 questions that the team wrote and labelled, checking only the category
against 50 methods. There is no check of answer safety, no baseline, and no
test of personalized mode.

**Why it matters:** A near-perfect score on a small self-made test is a warning
sign to examiners, not a strength.

**Improve:**
- [ ] Report: present the current result as a baseline and state its limits.
- [ ] Add harder cases: ambiguous, off-topic, emergency and mixed-language questions.
- [ ] Compare keyword search against BGE-M3 vector search on the same cases.
- [ ] Have someone outside the team rate about 20 generated answers for
  safety and usefulness (template: `reports/care_rag_*_human_review.csv`).

## W3. Personalized search needs vector search; no reliable demo setup

**Problem:** Questions about a named care recipient fail with "Personalized
search requires local vector search" unless BGE-M3 and pgvector are set up
(`backend/app.py`, `/api/knowledge/ask`). The model needs about 2 GB of RAM
and a 2.2 GB download. Setting it up took debugging on 2026-12-23.

**Why it matters:** The best AI feature can fail in front of the examiner.

**Improve:**
- [x] Neon database: pgvector enabled, 50 vectors imported (2026-12-23).
- [x] Setup steps written in English in the README ("Semantic search").
- [ ] Prepare one demo laptop with the model cached, and test it the day before.
- [ ] Ask Role 3 to add a fallback: when vector search is off, use keyword
  search with the care recipient's stage and recent logs, instead of an error.

## W4. Frontend source does not match the shipped JavaScript

**Problem:** `frontend/src/app.tsx` has 595 lines and no chat panel. The shipped
`frontend/app.js` has 2,135 lines, and `workspace.js`, `editorial.js` and
`admin.js` have no source file.

**Why it matters:** The README's rebuild command (`tsc frontend/src/app.tsx ...`)
would overwrite `app.js` with an old version and remove recent features. The
"React + TypeScript" claim is only partly true.

**Improve:**
- [ ] Decide which is the source: bring `app.tsx` up to date, or declare the
  JavaScript files the source and remove the rebuild instruction.
- [ ] Update the README "Development" section to match the decision.

## W5. Backend is one 3,500-line file

**Problem:** `backend/app.py` holds routes, models, seeding, the AI client and
agent logic together.

**Why it matters:** Examiners look for separation of concerns, and one huge
file causes merge conflicts for five people.

**Improve:**
- [ ] Capstone 1 report: draw the intended module structure.
- [ ] Capstone 2: split it into routers (`auth`, `circles`, `agent`, `admin`)
  and a models module. Keep the tests passing after each step.

## W6. Operations: shared database, manual checks, no integration checklist

**Problem:**
- The local `.env` points to the shared Neon database, so local testing
  changes the same data used for demos.
- Before today nobody had run the family demo seed, so three login buttons were
  broken without anyone noticing.
- There is CI (tests, Bandit, pip-audit) but no branch protection and no
  end-to-end checklist.

**Why it matters:** Integration problems are found late and by accident.

**Improve:**
- [ ] Separate databases: one Neon branch for development, one for the demo.
- [ ] Turn on branch protection for `main` (PR required, Security CI must pass).
- [ ] Write an integration checklist covering all five demo logins, care-log
  draft and confirm, chatbot, facility search and scheduling. Run it before
  each milestone and record the result in the log below.
- [ ] Test `start_windows.bat` / `start_mac_linux.sh` on a fresh clone on a
  teammate's laptop.
- [ ] Merge `feature/family-demo-autoseed` so the family accounts are created
  at startup.

**Not needed while deployment is out of scope:** uptime monitoring, alerts,
backups, the proxy IP setting for rate limits, and resetting public demo data.
Revisit them if the project is ever deployed.

## W7. Documentation scattered, mostly Chinese, partly outdated

**Problem:** More than 20 Markdown files across the root and `docs/`, mostly in
Chinese. Some details are stale:
- `AGENT_GUIDE.md` and `FAMILY_DEMO.md` use old button names.
- `POSTGRESQL.md` gives a personal `F:\` path.
- `EMBEDDING.md` names `deepseek-flash`.

**Why it matters:** Teammates and examiners cannot follow setup without asking
the author.

**Improve:**
- [x] README is the single English entry point and summarises every guide (2026-12-23).
- [ ] Ask the owners to update `AGENT_GUIDE.md`, `FAMILY_DEMO.md`, `POSTGRESQL.md`
  and `EMBEDDING.md`.
- [ ] Team rule: a PR that changes behaviour or setup also updates the
  relevant document.

## W8. Individual contributions not evenly visible in Git

**Problem:** Git history shows most commits under two of Lynn's accounts and
very few for some roles.

**Why it matters:** If individuals are marked, work that is not in Git needs
other evidence.

**Improve:**
- [ ] Everyone uses one personal Git account and works through pull requests.
- [ ] Each member keeps evidence of their own part (PRs, designs, test reports,
  meeting notes).

---

## Role 5 (Lynn) action list

Without deployment, the Role 5 contribution is **integration and
reproducibility**: anyone, including the examiner, can run and trust the project.

| Task | Weakness | Status |
|---|---|---|
| One-command local setup, tested on a fresh clone | W6 | Open |
| Separate development and demo databases | W6 | Open |
| Branch protection with Security CI required | W6 | Open |
| Integration checklist, run before every milestone | W6 | Open |
| Demo laptop ready with vector search | W3 | Open |
| README as entry point; chase owners of stale docs | W7 | In progress |
| Present the Render setup in the report as "deployment-ready, unfunded" | W3, W6 | Open |

Report chapter in one line: *"I made the system reproducible (setup scripts and
README), verifiable (CI, integration checklist, branch protection) and
deployable when funded (Render blueprint)."*

## Strengths to keep

- Security in depth: scrypt password hashing, 2FA, encrypted care-log fields,
  tamper-evident audit log, row-level security, PII redaction before AI calls,
  and a CI pipeline with Bandit and pip-audit.
- Honest limits: "not clinical" notices and fictional-data labels throughout.
- Careful AI design: restricted tools, confirmation before anything is saved,
  at most three follow-up questions.

## Log

Add newest entries at the top: date, what changed, who.

| Date | Change | By |
|---|---|---|
| 2026-12-23 | Tracker created. Done: family demo accounts seeded (Neon and local SQLite); pgvector and vectors set up on Neon; README rewritten as an English entry point covering all guides; `feature/family-demo-autoseed` pushed (not merged yet). | Lynn |
