# 0001 — Technology stack

*Status: approved by the owner · 2026-12-20*

## Context

The PRD's technical-approach table set the starting stack. Free-tier terms were re-checked on 2026-12-20 before relying on them. Two findings changed the hosting part:

1. **GitHub switches off scheduled jobs in a public repo after 60 days with no commits.** The planned daily "keep the database awake" job would stop exactly when the project goes quiet, and Supabase would pause a week later. ([GitHub docs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows))
2. **Cloudflare now points new projects to Workers rather than Pages.** Pages isn't deprecated, but new features go to Workers, and Pages helpers can't run on a timer. ([Cloudflare: migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/))

## Decision

| Part | Choice | Change from PRD |
|---|---|---|
| Website | React + TypeScript + Vite, installable (PWA), Android share target | — |
| Database, sign-in, security rules | Supabase (free) | — |
| Hosting + server helpers + daily timer | **One Cloudflare Worker with static assets** (free), auto-deployed from GitHub | Was Cloudflare Pages + Pages Functions + a GitHub Actions timer |
| Backups | **Nightly JSON copy into Workers KV**, 30 days kept, plus owner export | New. The PRD had owner export only. |
| Place lookups | OpenStreetMap Nominatim, Photon as second try | — |
| Map | MapLibre + OpenFreeMap tiles | — |
| Table, charts, styling | TanStack Table, Recharts, Tailwind CSS | — |
| Tests and checks | Vitest, PGlite for database tests and Playwright browser tests from Phase 2, all run locally by `npm run regression`; GitHub Actions runs the same command on every pull request ([decision 0004](0004-agent-workflow-and-branching.md)) | The daily ping no longer runs on GitHub |
| One-time Excel import | **Python 3.13** (pandas, openpyxl, rapidfuzz, httpx), run on the owner's laptop | New. Python's data tools suit Excel reading, fuzzy name matching and review spreadsheets. It never runs in production, and the database enforces tag cleaning either way, so a second language adds no duplicated rules that matter. |

## Hosting options considered

| Option | Verdict |
|---|---|
| A. Cloudflare Pages + GitHub timer (PRD as written) | Rejected: the timer silently stops after 60 quiet days. |
| B. Cloudflare Pages + a separate Worker for the timer | Works, but two deployments to look after. |
| **C. One Cloudflare Worker** | **Chosen:** one deployment serves the site, runs the Maps-link helper and the daily timer. Cloudflare's timer doesn't depend on repo activity. |

Storage alternatives (GitHub files, Google Drive, OneDrive) are covered in [0002](0002-data-kept-out-of-git.md).

## Free-tier facts relied on (checked 2026-12-20)

| Service | Limit | Our expected use |
|---|---|---|
| Supabase | 500 MB database, about 5 GB/month transfer, 2 projects, pauses after about 7 days without activity, no automatic backups | Under 20 MB; well under 1 GB/month |
| Cloudflare Workers | 100,000 requests/day to the Worker code (website files are free and unmetered), 5 timers per account | About 20 requests/day |
| Workers KV | 1,000 writes/day, 100,000 reads/day, 1 GB storage, 25 MB per value | 1 write/day, about 1–2 MB each |
| Nominatim | At most 1 request/second, identifying app name, caching, no large repeated batches | 747 lookups once, then a few per new place |
| OpenFreeMap | No stated limits, no key, offered without guarantees | Light |
| GitHub Actions | Free for public repos | Checks on each push |

**No service has a card on file, so nothing can be billed.** Hitting a limit makes a feature fail or slow down until the limit resets. Free addresses are used (`*.workers.dev`), so no domain cost. Re-check these at the start of each phase.

## Consequences

- `functions/` in the planned layout becomes `worker/`, with a `wrangler.jsonc` settings file at the repo root.
- The `keep-alive.yml` GitHub workflow is dropped.
- The Worker holds the Supabase secret key as a Cloudflare secret, for backups only.
- Since May 2026, new Supabase projects don't expose tables to the website automatically. Every migration must state its table permissions explicitly. ([Supabase changelog](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically))
