# Repository file structure

This is the planned layout of the repo. Folders are created when the phase that needs them begins (see the Phases section of [PRD.md](PRD.md)). Today only `docs/`, `README.md` and `.gitignore` exist.

```
foodDataViz/
├── README.md                  # What this is, how to run it, links to docs
├── CLAUDE.md                  # Working rules for AI agents on this repo (Phase 0)
├── .claude/agents/            # Builder and reviewer subagents: implementer, implementer-light, reviewer
├── .gitignore                 # Keeps secrets (.env) and data/private/ out of git
├── .env.example               # Names of required settings, no real values
├── package.json, tsconfig.json, vite.config.ts, index.html   # Phase 0
├── wrangler.jsonc             # Cloudflare Worker settings (no secrets)
│
├── docs/
│   ├── PRD.md                 # Product requirements
│   ├── file-structure.md      # This file
│   ├── architecture.md        # How the pieces fit together
│   ├── development-process.md # Roles, branches, commits, testing, assumptions
│   ├── testing.md             # Test suites, the local regression command, requirement-to-test map
│   ├── assumptions.md         # Unconfirmed agent assumptions; rows removed once confirmed
│   ├── performance.md         # KPI results over time, no personal data (Phase 6)
│   ├── plans/                 # Implementation plans, one per phase (phases 6-7 share an outline)
│   ├── guides/                # Owner how-tos: laptop-setup.md, account-setup.md, android-install.md, export-backup.md
│   └── decisions/             # One short note per major decision (0001-stack.md, …)
│
├── public/
│   └── manifest.webmanifest   # Makes the site installable and registers it as a share target
│
├── worker/                    # The Cloudflare Worker: serves the site, small helpers, daily timer
│   ├── index.ts               # Routes /api/* requests and runs the daily timer
│   ├── resolveMapsLink.ts     # Turns a maps.app.goo.gl short link into name, coordinates and area
│   └── backup.ts              # Daily keep-alive ping + nightly backup into Workers KV
│
├── src/                       # The website
│   ├── main.tsx, App.tsx      # Entry point and page routing
│   ├── pages/                 # DashboardPage, AddPage (share/paste target), StatsPage, SettingsPage, SignInPage
│   ├── components/
│   │   ├── map/               # PlaceMap (pins, clusters, pan-to-filter)
│   │   ├── table/             # PlaceTable (Airtable-style list)
│   │   ├── filters/           # SearchBox, TagChips (all/any), TypeFilter, AreaDrillDown, ShareLinkButton
│   │   ├── charts/            # RatingHistogram, TagBreakdown, TypeAreaBreakdown, ActivityOverTime
│   │   ├── places/            # QuickAdd, TypePicker, TagPicker, PlaceDetail, PlaceForm, PlaceHistory, Trash
│   │   └── ui/                # Shared buttons, inputs, dialogs
│   ├── lib/                   # Logic with no screen: rating.ts, filters.ts, urlState.ts, tags.ts,
│   │                          #   mapsLink.ts, duplicates.ts, dataStore.ts (the only code that talks to Supabase)
│   ├── hooks/                 # usePlaces, useAuth
│   ├── types/                 # Place, PlaceType, HistoryEntry, Settings
│   └── styles/
│
├── supabase/
│   ├── migrations/            # Database setup in numbered steps (tables, history trigger, security rules)
│   └── seed.sql               # Invented sample places for the staging database and tests only
│
├── scripts/
│   ├── regression.mjs         # `npm run regression`: every test suite, short summary, full log to test-results/
│   ├── smoke-staging.mjs      # `npm run smoke:staging`: a few checks against the real staging site and database
│   ├── merge-gate.mjs         # Decides low/high merge risk from a pull request's changed files (+ its tests)
│   ├── perf/                  # `npm run perf`: KPI measurements and the 5,000-place generator (Phase 6)
│   └── import_excel/          # One-time migration in Python: read xlsx → clean → look up → review files → load
│
├── data/
│   ├── sample/                # Small FAKE dataset, committed (safe for a public repo)
│   └── private/               # Real spreadsheet + import outputs. Git-ignored, never committed
│
├── tests/
│   ├── db/                    # Database rule and history tests on PGlite (local Postgres), plus supabase-shim.sql
│   └── e2e/                   # Browser tests with Playwright on a local build (Phase 2+)
│
└── .github/
    ├── pull_request_template.md   # What every pull request description covers
    └── workflows/checks.yml   # `npm run regression`, build, secrets scan, PR title check, merge gate
```

## Conventions

- **Screens and logic are separate.** `src/lib/` holds pure logic (rating math, filtering, link parsing) with no user interface, so it's easy to test. `src/components/` and `src/pages/` handle what's on screen.
- **Tests sit next to the code they test.** `rating.ts` is tested by `rating.test.ts` in the same folder.
- **Database changes are numbered migration files** in `supabase/migrations/`. The live database is never edited by hand.
- **Real personal data never enters git.** Only `data/sample/` (fake data) is committed.
- **Secrets live only in `.env` files** (git-ignored) and in Cloudflare's secret settings. `.env.example` lists the setting names.
- **Nothing important runs on GitHub's timer.** GitHub switches off scheduled jobs in quiet repos, so the daily ping and backups run on the Cloudflare Worker ([decision 0001](decisions/0001-stack.md)).
