# Repository file structure

This is the planned layout of the repo. Folders are created when the phase that needs them begins (see the Phases section of [PRD.md](PRD.md)). Today only `docs/`, `README.md` and `.gitignore` exist.

```
foodDataViz/
├── README.md                  # What this is, how to run it, links to docs
├── CLAUDE.md                  # Working rules for AI agents on this repo (Phase 0)
├── .gitignore                 # Keeps secrets (.env) and data/private/ out of git
├── .env.example               # Names of required settings, no real values
├── package.json, tsconfig.json, vite.config.ts, index.html   # Phase 0
│
├── docs/
│   ├── PRD.md                 # Product requirements
│   ├── file-structure.md      # This file
│   ├── architecture.md        # How the pieces fit together (Phase 0)
│   ├── guides/                # Owner how-tos: iphone-shortcut.md, android-install.md, export-backup.md
│   └── decisions/             # One short note per major decision (0001-stack.md, …)
│
├── public/
│   └── manifest.webmanifest   # Makes the site installable and registers it as a share target
│
├── functions/                 # Small server helpers (Cloudflare Pages Functions)
│   └── api/expand-maps-link.ts   # Turns a maps.app.goo.gl short link into name + coordinates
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
│   │                          #   mapsLink.ts, reverseLookup.ts, supabaseClient.ts
│   ├── hooks/                 # usePlaces, useAuth
│   ├── types/                 # Place, PlaceType, HistoryEntry, Settings
│   └── styles/
│
├── supabase/
│   ├── migrations/            # Database setup in numbered steps (tables, history trigger, security rules)
│   └── seed.sql               # Fake sample places for local testing
│
├── scripts/
│   └── import-excel/          # One-time migration: read xlsx → clean → look up → review files → load
│
├── data/
│   ├── sample/                # Small FAKE dataset, committed (safe for a public repo)
│   └── private/               # Real spreadsheet + import outputs. Git-ignored, never committed
│
├── tests/                     # Shared test helpers; unit tests sit next to the code (*.test.ts)
│
└── .github/workflows/
    ├── checks.yml             # Type-check + tests on every change
    └── keep-alive.yml         # Daily ping so the free database tier doesn't pause
```

## Conventions

- **Screens and logic are separate.** `src/lib/` holds pure logic (rating math, filtering, link parsing) with no user interface, so it's easy to test. `src/components/` and `src/pages/` handle what's on screen.
- **Tests sit next to the code they test.** `rating.ts` is tested by `rating.test.ts` in the same folder.
- **Database changes are numbered migration files** in `supabase/migrations/`. The live database is never edited by hand.
- **Real personal data never enters git.** Only `data/sample/` (fake data) is committed.
- **Secrets live only in `.env` files** (git-ignored) and in the hosting provider's settings. `.env.example` lists the setting names.
