# Testing strategy

*Status: draft for owner review · 2026-12-20*

The goal: before any change reaches the live site, automated tests show the product still does what the PRD says. This is a lower priority than the product itself, so it grows phase by phase. The foundations come in Phase 0, browser tests in Phase 2.

## The regression suite: one local command, no AI

```
npm run regression
```

`scripts/regression.mjs` (written in P0-T2) runs the suites below in order: type check, lint, unit, database, Python import (once it exists), end-to-end (once it exists). It prints one line per suite (`PASS unit 42 tests 3.1 s`) and the names of failing tests, writes everything else to `test-results/regression.log` (git-ignored), and exits with an error if anything failed.

- **No AI tokens.** Every test is an ordinary program that calls no AI. An agent's only cost is starting the command and reading the short summary. On a failure it reads only that test's section of the log.
- **Fully local.** No accounts, keys, Docker or internet. The owner can run it in a terminal too.
- **Same command on GitHub.** The pull request check runs `npm run regression` on GitHub's free computers and blocks merging if it fails. GitHub needs no secrets for it.
- **Fast enough to run often:** target under 2 minutes on the laptop. Over that, the orchestrator flags it.

## Suites

| Suite | Where the tests live | Command | Runs against |
|---|---|---|---|
| Unit (TypeScript) | Next to the code: `src/**/*.test.ts`, `worker/**/*.test.ts` | `npm test` | Nothing external |
| Unit (Python import) | `scripts/import_excel/tests/` | `python -m pytest scripts/import_excel` (inside `.venv`) | Nothing external (network is faked) |
| Database | `tests/db/*.test.ts` | `npm run test:db` | **PGlite**, a throwaway in-memory Postgres created for each test file from `supabase/migrations/` |
| End-to-end (from Phase 2) | `tests/e2e/*.spec.ts` | `npm run test:e2e` | The built site served locally by `wrangler dev`. Requests to Supabase are answered by Playwright from `data/sample/` |
| Staging smoke check (not part of the regression suite) | `scripts/smoke-staging.mjs` | `npm run smoke:staging` | The real staging site and database, using the public values in `.env` |

### How the database tests run without Supabase

PGlite is the real Postgres engine, so table rules, triggers, permissions and row-level security behave as they do in production. Supabase adds a few things of its own on top of Postgres, so a small test-only file, `tests/db/supabase-shim.sql`, recreates just those: the roles `anon`, `authenticated` and `service_role`, an `auth.users` table, and `auth.uid()`, which returns the signed-in user's id. A test "signs in" by switching role and setting that id. Each test file gets a fresh database, so tests never clean up after themselves or collide.

The shim could drift from what Supabase really does. Two backstops: the migrations are applied to staging before production, and the **staging smoke check** then confirms over the real API that the public can read and can't write, and that the site answers. It's a plain script too, run by the orchestrator on the laptop, so it costs no tokens beyond reading its few output lines. That PGlite handles roles and row-level security as needed is assumption [A-017](assumptions.md). If it doesn't, the same database tests point at staging instead, still run from the local script.

## Rules

1. **A bug fix starts with a failing test** that reproduces the bug. That test stays forever.
2. **Each finished feature adds at least one end-to-end "golden path" test** (from Phase 2).
3. **Tests check what a person would notice:** results, saved data, what the screen shows. Never internal details.
4. **No real personal data in tests.** Fixtures use invented places (`data/sample/`).
5. **The map below is kept current.** A requirement with no test is a gap, listed under "Not yet covered".

## Requirement-to-test map

Rows are added as phases deliver.

| PRD requirement | Test |
|---|---|
| §7, §9: only the owner can write; the public is read-only | `tests/db/access.test.ts` |
| §7: trashed places hidden from the public; no permanent deletes | `tests/db/access.test.ts` |
| §7: full change history with before and after values | `tests/db/history.test.ts` |
| §2: tags stored lowercase without duplicates | `tests/db/places.test.ts` |
| §2: scores are 0–5 in half points | `tests/db/places.test.ts` |
| §9: hidden from search engines | `worker/index.test.ts` (noindex header) |
| §12: database kept awake; nightly backup | `worker/backup.test.ts` |
| §8: import cleaning (AVOID flag, n/a, tags, Pre-2024) | `scripts/import_excel/tests/test_clean.py` |
| §8: suggested place type | `scripts/import_excel/tests/test_types.py` |
| §8: tag report of likely duplicates | `scripts/import_excel/tests/test_tag_report.py` |
| §8: lookup with review list | `scripts/import_excel/tests/test_lookup.py`, `test_match.py` |
| §8: re-running the import doesn't duplicate places | `scripts/import_excel/tests/test_load.py` |

**Not yet covered** (later phases): dashboard, filters, shareable links, add-from-share, edit, trash UI, stats. Performance targets are measured by separate local scripts after the MVP ([Phase 6](plans/phase-6-7-measure-and-refactor.md)), not by the regression suite.
