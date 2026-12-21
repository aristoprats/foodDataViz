# foodDataViz: rules for agents

foodDataViz is a personal dashboard of restaurants, bars and other food spots. Saving a place is as easy as pinning it in Google Maps (share it from Maps on a phone). It adds filtering by type, tags, vibe, area and rating on a map and in a table, stats about the list, and shareable links for friends. It is a non-commercial learning project, built at $0/month by AI agents and a non-coding owner. React + TypeScript site on a Cloudflare Worker, Supabase Postgres for data.

Full method: [docs/development-process.md](docs/development-process.md). This file is the short version.

## Read before changing behavior

Read [PRD](docs/PRD.md), [architecture](docs/architecture.md), [decisions](docs/decisions/) and [assumptions](docs/assumptions.md) first. The current phase plan is in `docs/plans/`.

## Branches, commits, pull requests

- Never commit to `main`. One short-lived branch per work package, named `<type>/p<phase>-<topic>` (`feat`, `fix`, `chore`, `docs`, `test`, `spike`).
- Builders never commit, push or merge. The orchestrator commits after review.
- Commit subject and pull request title: `<component>: <lowercase imperative>`, at most 72 characters, no trailing period, completing "If applied, this commit will ...". Add the `Co-Authored-By` trailer of the model that wrote the change (development-process §4).
- Each pull request must be reviewable in 30 minutes: about 400 changed lines of hand-written code and tests, one purpose (§3). Check `git diff --stat main...HEAD` before opening it, and split if over.

## Merging

The orchestrator turns on auto-merge (`gh pr merge --auto --squash`) on every pull request except `spike` branches, which are never merged. Never click Merge, never merge around a failing check, never add or remove the `owner-approved` label. In the summary, say whether `merge-gate` will see the pull request as low or high risk (§3). Until Phase 0 work package A3 builds the `merge-gate` check and the owner switches on auto-merge, the owner merges by hand.

## Minimum required development

Every agent follows these rules, and the reviewer rejects changes that break them:

1. Write only what the current task's test needs. No "might need later" options, settings or layers.
2. Prefer what the platform or an existing library already does over new code.
3. No wrapper functions around a single call, no copies of existing helpers.
4. No comments that repeat the code. Comment only a reason that isn't obvious.
5. Remove dead code and unused files in the same change that makes them unused.
6. Touch only the files the task lists. Anything else goes to the orchestrator as a note.
7. Tests check behavior, not internal details, and only the cases the task names plus its Review Focus cases.
8. **Edit in blocks.** Work out the whole change to a file before touching it, then make it in as few writes as possible: one write for a new file, one edit per changed block of an existing file, or one rewrite of a small file that changes in many places. No chains of small edits to the same lines, and no "fix-up" edit straight after the first.
9. **Commits are atomic.** One commit is one complete change, normally one plan task with its tests, and the regression suite passes at that commit. Never mix unrelated changes in a commit, and never split one change across commits that only work together.

## Secrets

Secrets live only in `.env` (git-ignored), Cloudflare secrets and GitHub Actions secrets. Never ask for a secret in chat, never print one, never commit one. Real place data never enters git: only invented data goes in `data/sample/` and `supabase/seed.sql`.

## Assumptions log

If you rely on something the PRD, architecture, decisions or owner have not settled, add a row to [docs/assumptions.md](docs/assumptions.md) in the same commit as the work. Never delete a row without owner confirmation or a passing test, and name that evidence in the commit message (§7).

## Tests

- Builders run only their own task's tests.
- The orchestrator runs `npm run regression` once per work package.
- Read the summary lines. On a failure, read only the failing test's part of `test-results/regression.log`, never the whole log.
- Every bug fix starts with a test that fails because of the bug. Details: [docs/testing.md](docs/testing.md).

## Other rules

- Database changes only through numbered files in `supabase/migrations/`, each stating its own table permissions.
- TypeScript `strict: true`, no `any` in committed code.
- Subagents: `implementer` (Sonnet), `implementer-light` (Haiku), `reviewer` (Sonnet, read-only), defined in `.claude/agents/`.
