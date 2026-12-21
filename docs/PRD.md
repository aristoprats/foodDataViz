# foodDataViz — Product Requirements Document

*Status: approved for MVP planning · Last updated: 2026-12-20 (changes since approval are recorded in [decisions/](decisions/) 0001–0003; phases 6–7 added at the owner's request)*

## 0. Background

**History.** The owner's list of restaurants, bars and other food spots started as a Google Drive / OneDrive spreadsheet shared with friends through a public view link. Editing it was easy on a laptop, but keeping it up was tedious, and typing tags into a spreadsheet on a phone was painful. The spreadsheet stopped being updated in 2023 at 747 places. Since then, about 1,500 more places have been saved in Google Maps and Beli.

**What each existing tool taught us**

| Tool | Works well | Falls short |
|---|---|---|
| Google Maps lists | Saving is effortless because it happens during a search you are already doing. Easy to share. | You can't search or filter within a list, see ratings at a glance, or filter by mood, vibe or cost. Finding the right spot means zooming in and checking pins one by one. |
| Beli | Ratings, a hierarchy and search work well. The owner pastes Google Maps comments into it. | Sequential ranking forces comparisons between places that aren't comparable, like an airport lounge and a city cocktail bar. |
| Excel (v1) | Flexible search (state → city → up to 5 tags, and/or) and stats pages | Not user-friendly, and especially hard to use on a phone |

**Goal.** A website that is as easy to save to as Google Maps and as easy to share, with the flexible search and stats of the Excel version. Ratings are absolute and compared like-for-like.

**Context.** This is a personal, non-commercial learning project, used at small scale. It explores how far AI agents can take full-code development. The owner acts as product director, and AI agents write and maintain the code.

## 1. Purpose and users

- **Top priority: saving a place from a phone in the moment**, as easily as pinning in Google Maps. If saving isn't effortless, the list stops being maintained, which is what happened to v1.
- **Main uses**
  1. Pull up recommendations to send friends.
  2. Search the list by type, vibe, area and rating, which Google Maps can't do.
  3. Explore personal stats and patterns.
- **Not a priority:** "near me right now," trip-planning features, offline use.
- **Users**
  - **Owner:** full control, including settings.
  - **Co-editors:** a few invited friends who can add and edit places. *Later, not in the MVP ([decision 0003](decisions/0003-owner-only-editing-in-mvp.md)).*
  - **Public:** anyone with the link can view everything, read-only.

## 2. Data model

One record is one place the owner has visited. There is no want-to-try list. Places without scores are "visited, unrated".

| Field | Notes |
|---|---|
| Name | Required. Filled from the Google Maps link when possible. |
| Google Maps link | The main way a viewer gets to a place ("Open in Google Maps"). |
| Place type | Exactly one per place, from a short owner-managed list (cocktail bar, airport lounge, café, restaurant, bakery, brewery…). Imported rows get a suggested type from their tags, which the owner reviews. |
| Tags | Free tags for cuisine, dishes, vibe and occasion. Stored lowercase, with duplicates removed. |
| Food, Service/Experience, Value scores | 0–5 in half-points, each optional. Value means worth the money or underpriced. |
| Avoid flag | Replaces the v1 text value "AVOID". |
| Permanently closed flag | Closed places stay in the list, greyed out and hidden by default. |
| Notes | Free text, publicly visible. Can be pasted from Google Maps comments. |
| Country, State/Region, City, Neighborhood | Filled automatically from the location and used by the area filters. v1 values of "n/a" or blank become empty. |
| Coordinates | Behind the scenes only: map pins and area filtering. Never shown as text. |
| Address | Not displayed. Stored only if a lookup returns it anyway. |
| Date added | v1 imports are labeled "Pre-2024". New places record the real date. |
| Source | `excel-2023`, `manual`; later `google-maps`, `beli`. |
| Created/updated by, timestamps, deleted-at | Support co-editors, history and the trash. |

### Rating approach

- **Scores are absolute,** with no sequential ranking. A score means how good the place is *for what it is*, so a 4.5 airport lounge and a 4.5 cocktail bar are each great of their kind.
- **Rankings and "top places" views stay within a place type by default.**
- **The MVP formula is unchanged from v1:** a weighted average of the scores present, with Food 45%, Service 20% and Value 35%. Missing scores drop out of the average. Stars are the overall rating rounded to a whole number.
- **"Recommended" badge:** overall rating ≥ 4.5 by default.
- **Weights and threshold are stored as settings,** so they can be refined without code changes.
- **No separate cost field.** The Value score covers it.

## 3. Saving a place from a phone (core flow)

1. In Google Maps, tap **Share** on a place and choose **foodDataViz**.
   - **Android:** install the site to the home screen once, and it then appears in the share menu.
   - **iPhone:** set up an Apple Shortcut once (guide provided), and it then appears in the share menu. *Later: in the MVP only the owner saves, from Android ([decision 0003](decisions/0003-owner-only-editing-in-mvp.md)).*
   - **Fallback on any device:** copy the Maps link and paste it into the app's Add box.
2. The app reads the name and location from the link, fills in city and neighborhood, and warns about duplicates.
3. The user taps a **place type** and taps **tags** from recent and popular ones, typing only when a tag is new. Scores (optional) are taps too, and a note can be pasted.
4. Tap **Save**. **Target: under 30 seconds with no typing required** for a typical add.

## 4. Dashboard (first screen)

- **Layout:** map and table side by side on laptops; a Map | List toggle on phones. Filters update both.
- **Table:** Airtable/Notion style. Columns: name, type, neighborhood, city, stars/overall, scores, tags and Maps link. Sortable; the default sort is rating, high to low.
- **Map:** pins cluster when zoomed out and are colored by rating. Panning or zooming narrows the list to the visible area.
- **Look:** clean and data-forward, like Airtable/Notion: light surfaces, thin borders, restrained color.

## 5. Search and filtering

- **Search box + tag chips:** the search box matches names, tags, neighborhoods and notes. Tag chips match tags exactly, have a **Has all / Has any** toggle, and autocomplete with counts.
- **Place type filter:** select one or more types.
- **Area drill-down:** Country/State → City → Neighborhood, plus **Jump to** a typed city or neighborhood.
- **Other filters:** minimum rating, Recommended only, show/hide closed.
- **Shareable views:** all filters are saved in the page's address, so "Copy link" shares the exact view (for example *Chicago · cocktail bars · 4★+*).

## 6. Stats page

All charts follow the current filters.

1. **Rating distribution:** histogram.
2. **Tag breakdown:** count and average rating per tag.
3. **Places by type and by area:** counts and average ratings.
4. **Activity over time:** places added per month, with a "Pre-2024" bucket.

## 7. Editing and history

- **Who can edit:** the owner, after signing in (invited co-editors later). Everyone else is read-only, and the database enforces this, not just the interface.
- **Edit and delete:** any field can be edited. Deleting moves a place to Trash, where it can be restored.
- **Full change history:** who changed what, when, and the before/after values. Editors can restore an earlier version.
- **Owner settings:** manage the place-type list; export all data as CSV/JSON. Managing co-editors comes with co-editors, later.

## 8. Data migration (MVP: Excel only)

- **Import the 747 v1 rows:** map columns, clean tags, convert AVOID to the Avoid flag, label every row "Pre-2024", and suggest a place type from tags.
- **Locate each place by name + city** and find its coordinates and Google Maps link. Uncertain matches go to a **review list**.
- **Produce a tag report** of likely duplicates and typos (`coffee`/`cafe`, `dessert`/`desert`, `sandwhiches`/`sandwhich`) for the owner to decide on. Nothing is merged automatically.
- **Later phase:** import Google Maps saved lists (Google Takeout exports name, link and comments) and Beli.

### v1 spreadsheet facts (for the importer)

- **Columns:** Place, Neighborhood, State, City, Tags (comma-separated), Food, Service/Experience, Price (= Value).
- **Computed columns,** ignored on import: Rounded/definite rating, match helpers.
- **Size and spread:** 747 rows across 16 states and 67 cities, mostly Minneapolis and Chicago.
- **Scores:** 159 rows have no scores. Scores use half-points, and "AVOID" appears in the score columns.
- **Tags:** 627 distinct values, with visible drift.

## 9. Non-functional requirements

| Area | Requirement |
|---|---|
| Devices | iPhone (Safari) and Android (Chrome) first, for adding. Windows laptop (Chrome/Edge) for browsing and stats. Installable to the home screen. No offline support in the MVP. |
| Performance | First load under ~3 s on a phone. Filtering feels instant (<100 ms) with up to 5,000 places. Add-from-share opens pre-filled in under ~3 s. |
| Cost | **$0/month:** free tiers only, with usage caps wherever billing is possible. |
| Privacy | All place data is public-read, including notes (accepted by the owner). Addresses are not displayed. The site is hidden from search engines. Editor emails are never public. No analytics. |
| Security | Only signed-in editors can write, enforced by the database. No secrets in the public repo. |
| Data safety | Soft delete, full history, and owner export. |
| Maintenance | Ongoing iteration is welcome. Prefer managed services and few moving parts. |
| Repo | Public. Real data lives only in the git-ignored `data/private/` folder; a small fake sample is committed. |

## 10. Phases

| Phase | Delivers |
|---|---|
| 0. Foundations | Repo tooling, automated checks, hosting, database and security rules |
| 1. Migration | 747 places imported with locations and Maps links; review list and tag report |
| 2. Read-only dashboard | Map, table, search/filters and shareable links: **the first link for friends** |
| 3. Phone saving + editing | Owner sign-in, share-from-Maps add (Android), paste fallback, edit, trash, history |
| 4. Stats | The four charts |
| 5. Polish | Phone refinements, accessibility. **End of the MVP (`v1.0.0`)** |
| 6. Measure | Performance KPIs measured on the finished MVP: speed, download size, free-tier use, code health ([outline](plans/phase-6-7-measure-and-refactor.md)) |
| 7. Refactor and optimize | Cleanup of code built across phases 0–5 and fixes for KPI misses, with behavior unchanged, then a second measurement |
| Later | Co-editors and the iPhone Shortcut; Google Maps/Beli import; grouped tags (Type/Cuisine/Vibe/Occasion) as an A/B-tested enhancement; tag cleanup tools; rating refinement UI; near-me; photos |

## 11. Open decisions

1. ~~Lookup service for the 747 v1 places~~ **Decided:** free OpenStreetMap search (Nominatim, then Photon) plus a review list. Google Places stays an optional later fallback.
2. **Tag drift:** the MVP uses autocomplete and tap-to-pick. Grouped tags are a future A/B idea.
3. ~~Starting place-type list~~ **Decided:** the list in [architecture.md §6](architecture.md#6-starting-place-types), approved 2026-12-20. More can be added in Settings.
4. **Rating refinement and Recommended threshold:** revisit once real data is loaded.

## 12. Risks and trade-offs

- **iPhone sharing needs a one-time Shortcut setup.** Safari doesn't let websites appear in the share menu on their own. Android supports this natively. (Moot for the MVP: only the owner saves, from Android.)
- **Google Maps short links need a small server helper to expand them.** That's one extra moving part, at no cost. It is tested with real shares in Phase 0, before anything depends on it.
- **The free database tier pauses after about a week of inactivity and has no automatic backups.** Mitigations: a daily automated ping and a nightly backup (both run by the Cloudflare Worker's timer, because GitHub stops scheduled jobs in quiet repos), change history, and owner export. Free-tier terms were checked on 2026-12-20; re-check at each phase.
- **Some v1 places will fail lookup or have closed since 2023,** so expect a manual review.
- **Notes are public.**

## 13. Technical approach

| Choice | What it is | Why | Alternatives considered |
|---|---|---|---|
| React + TypeScript + Vite | The website runs in the browser; TypeScript catches mistakes early | Best ecosystem for maps, tables and charts; AI agents write it reliably | Next.js (unneeded server features), Svelte (smaller ecosystem) |
| Installable web app (PWA) | The site can be added to the home screen and opens like an app | Lets Android list it as a share target; no app store | Native apps (far more work and cost) |
| Supabase | Hosted Postgres database with built-in sign-in and row-level security rules | The database records every change for history; the free tier fits | Google Sheet as storage (slower, weaker security, coarse history); single HTML file (no phone add); Firebase (history and stats harder) |
| Cloudflare Worker with static assets | Free hosting plus small server helpers and a daily timer, in one deployment | Deploys automatically from GitHub; a helper expands Maps short links; the timer keeps the database awake and takes backups ([decision 0001](decisions/0001-stack.md)) | Cloudflare Pages (no timer), Vercel, Netlify, GitHub-only hosting ([decision 0002](decisions/0002-data-kept-out-of-git.md)) |
| OpenStreetMap lookups (Nominatim/Photon) | Free coordinates → city/neighborhood lookup | No card needed; low volume fits the usage policy | Google Geocoding (needs card) |
| Client-side data | All places (<1 MB) load once; filtering runs on the device | Instant filters and charts; no per-search cost | A server query per filter |
| MapLibre + OpenFreeMap | Open-source map with free tiles | $0, no account, smooth clustering | Google Maps JS (billing), Leaflet |
| TanStack Table, Recharts, Tailwind CSS | Table engine, charts, styling | Lightweight; suit the Airtable look | AG Grid, D3 |
| Vitest + GitHub Actions | Automated tests and checks on every change | Protects the rating formula, filters, link parsing and import mapping as the code changes | none |

See [file-structure.md](file-structure.md) for the repo layout.
