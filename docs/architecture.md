# foodDataViz — Architecture

*Status: approved by the owner · Last updated: 2026-12-20*

This explains how the pieces of foodDataViz fit together, where the data lives, how it is protected, and where each requirement in the [PRD](PRD.md) is handled. Decisions behind it are recorded in [decisions/](decisions/).

**Plain-language terms used below**

| Term | Meaning |
|---|---|
| Browser app | The website itself. It runs on the visitor's phone or laptop and does the filtering, map and charts there. |
| Supabase | A hosted database service. It stores the places, signs the owner in, and enforces who may change what. |
| Cloudflare Worker | A small program Cloudflare runs for free. It sends the website files to visitors and does the few jobs a browser can't. |
| Row-level security (RLS) | Rules inside the database that decide, row by row, who can read or change data. The website can't skip them. |
| Trigger | A rule that runs inside the database whenever data changes. Used here to record history. |
| Publishable key / secret key | Supabase's two keys. The publishable key (formerly "anon") is safe to put in the website because RLS limits it. The secret key (formerly "service_role") bypasses RLS and must never leave the owner's laptop or Cloudflare's secret settings. |
| Migration | A numbered file that changes the database's structure. The database is only ever changed through these, never by hand. |

## 1. The big picture

```mermaid
flowchart TB
    subgraph Devices
        P["Owner's Pixel<br/>(installed app)<br/>Google Maps → Share"]
        V["Any browser<br/>(read-only)"]
    end

    subgraph CF["Cloudflare Worker (one free deployment)"]
        S["Website files<br/>(React app)"]
        H["/api/resolve-maps-link<br/>short link → name, coordinates, area"]
        C["Daily timer<br/>ping + nightly backup"]
        KV[("Backup store<br/>(Workers KV)")]
    end

    subgraph SB["Supabase (free)"]
        DB[("Postgres database<br/>places · place types · settings · editors · change log")]
        A["Sign-in<br/>(owner, one-time email code)"]
    end

    N["OpenStreetMap Nominatim<br/>coordinates ↔ city / neighborhood"]
    T["OpenFreeMap<br/>map tiles"]
    G["Google Maps<br/>(link expansion only)"]

    P --> S
    V --> S
    S -- "read places (anyone)<br/>write (owner only)" --> DB
    S --> A
    S -- "map tiles" --> T
    P -- "shared link" --> H
    H --> G
    H --> N
    C --> DB
    C --> KV
```

**In words:**

1. Every visitor loads the website from the Cloudflare Worker. The site downloads all places from Supabase in one request (well under 1 MB) and does all searching, filtering, map drawing and charts on the device. That's what makes filters instant.
2. Anyone can read. Only the owner, after signing in, can add or change places. The database enforces this, not the website.
3. When the owner shares a place from Google Maps, the app sends the shared link to the Worker. The Worker opens the short link (a browser isn't allowed to), reads the place name and coordinates, asks OpenStreetMap for the city and neighborhood, and hands the result back to the add form.
4. Once a day the Worker's timer touches the database so the free tier doesn't pause it, and saves a full backup copy into Cloudflare's private storage.

Nothing in this design puts real place data into git. The repo holds code, numbered database migrations and a small fake sample.

## 2. Components

### 2.1 Browser app (React + TypeScript + Vite)

- **Pages:** Dashboard (map + table + filters), Add (the share and paste target), Place detail/edit, Stats, Settings (owner), Sign-in, Trash.
- **Loads all places once** using the publishable key, then keeps them in memory. Filters, rankings, the rating formula and charts run on the device.
- **Filters live in the page address** (for example `?type=cocktail-bar&city=chicago&min=4`), so copying the address shares the exact view.
- **Installable** through a web app manifest. On Android the manifest also registers the app as a **share target**, so it appears in Google Maps' Share menu after installing.
- **Map:** MapLibre with OpenFreeMap tiles, pins clustered and colored by rating.
- **Table:** TanStack Table. **Charts:** Recharts. **Styling:** Tailwind CSS.
- **All data access goes through one module** (`src/lib/dataStore.ts`). The rest of the app never talks to Supabase directly. This keeps a future change of storage contained to one file.

### 2.2 Cloudflare Worker

Deployed automatically from GitHub by Cloudflare's built-in Git integration, so no Cloudflare password is stored in GitHub. There are two copies, one per environment ([development-process §3](development-process.md#3-branches-and-environments)): **production** from `main` with the production database, and **staging** from feature branches with the staging database and fake data. It does three jobs:

| Job | How |
|---|---|
| Serve the website | Cloudflare's static-asset hosting. Free and unmetered. Unknown paths fall back to the app so links like `/add` work. Sends `X-Robots-Tag: noindex` so search engines skip the site. |
| `/api/resolve-maps-link` | Accepts the text Google Maps shared. Follows the short link (`maps.app.goo.gl/…`), **only ever to Google-owned addresses**, then reads the name and exact coordinates from the final address. Asks Nominatim for country, state, city and neighborhood, with an identifying app name and caching. **Only answers signed-in editors** (it checks the Supabase sign-in token), so strangers can't use it to flood OpenStreetMap through us. |
| Daily timer (cron) | (a) Runs a tiny database query so Supabase sees activity and never pauses the project. (b) Exports every table, including trash and the change log, as one JSON file into Workers KV (Cloudflare's private key-value storage), keeping the last 30 days. |

The Worker holds the Supabase secret key as a Cloudflare **secret** (entered by the owner in the Cloudflare dashboard, never in the repo) for the backup job only.

### 2.3 Supabase

- **Postgres database** with the tables in section 3.
- **Sign-in:** email one-time code for the owner. **New sign-ups are switched off**, so no one else can create an account. Supabase's built-in email can send codes to the owner's address because the owner is a member of the Supabase organization.
- **Security rules (RLS)** on every table, plus explicit table permissions. Since May 2026, new Supabase projects don't open tables to the website until a migration grants access, so every migration states its grants.

### 2.4 Outside services (no accounts)

| Service | Used for | Rules we follow |
|---|---|---|
| Nominatim (OpenStreetMap) | One-time import lookups (from the owner's laptop) and the area lookup for each new place (from the Worker) | At most 1 request per second, an identifying app name, results cached. The 747-row import is a small one-off batch, about 13 minutes. |
| Photon (OpenStreetMap, run by Komoot) | Second try in the import when Nominatim finds nothing | Same courtesy limits |
| OpenFreeMap | Map tiles | Free, no key. Offered without guarantees. |
| Google Maps | Only to follow a shared short link to its full address, and as the "Open in Google Maps" destination | No API, no key, no cost |

## 3. Data model

```mermaid
erDiagram
    places }o--|| place_types : "has one"
    places ||--o{ change_log : "history"
    editors ||--o{ change_log : "made by"

    places {
        uuid id
        text name
        text google_maps_url
        text maps_link_kind
        uuid place_type_id
        text_array tags
        numeric food_score
        numeric service_score
        numeric value_score
        bool avoid
        bool closed
        text notes
        text country
        text region
        text city
        text neighborhood
        float lat
        float lng
        text source
        text import_key
        timestamptz added_at
        uuid created_by
        uuid updated_by
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    place_types {
        uuid id
        text name
        text slug
        int sort_order
        bool archived
    }
    settings {
        int id
        numeric weight_food
        numeric weight_service
        numeric weight_value
        numeric recommended_threshold
    }
    editors {
        uuid user_id
        text role
        timestamptz added_at
    }
    change_log {
        bigint id
        text table_name
        text row_id
        text action
        uuid changed_by
        timestamptz changed_at
        jsonb before
        jsonb after
    }
```

### 3.1 Tables

**`places`**: one row per visited place.

| Column | Rules |
|---|---|
| `name` | Required. |
| `google_maps_url` | The "Open in Google Maps" link. |
| `maps_link_kind` | `place` (an exact link from a share) or `search` (built from name + city for imported rows; opens a Google Maps search). A later share of the same place upgrades it to `place`. |
| `place_type_id` | Exactly one, from `place_types`. |
| `tags` | A list of text. The database cleans it on every save: trims spaces, lowercases, removes duplicates. |
| `food_score`, `service_score`, `value_score` | Optional. 0 to 5 in steps of 0.5, enforced by the database. |
| `avoid`, `closed` | True/false flags. |
| `notes` | Free text, public. |
| `country`, `region`, `city`, `neighborhood` | Filled from the location. Empty rather than "n/a". |
| `lat`, `lng` | Coordinates for pins and area filtering. Never shown as text. |
| `source` | `excel-2023`, `manual`, `google-maps`, later `beli`. |
| `import_key` | Stable id for imported rows, so re-running an import updates instead of duplicating. Empty for places added in the app. |
| `added_at` | Real date for new places. Empty for imports, which the app shows as "Pre-2024". |
| `created_by`, `updated_by`, `created_at`, `updated_at` | Set by the database, not the browser. |
| `deleted_at` | Set when moved to Trash. Empty means live. |

**Addresses are not stored.** The PRD allowed storing them if a lookup returned one, but everything in `places` is publicly readable through the database's web interface, so storing addresses would make them public even though the site never shows them.

**`place_types`**: the owner-managed list. Archiving hides a type from pickers without breaking places that use it.

**`settings`**: exactly one row holding the rating weights (Food 0.45, Service 0.20, Value 0.35) and the Recommended threshold (4.5). The browser reads them and computes ratings, so changing a weight needs no code change.

**`editors`**: who may write. In the MVP it has one row: the owner, with role `owner`. It holds only the account's id. **Emails stay in Supabase's private sign-in tables and are never readable by the public.** Adding a co-editor later is one new row plus switching invites on.

**`change_log`**: the full history. See 3.2.

### 3.2 Change history

A database trigger on `places`, `place_types` and `settings` writes one `change_log` row for every insert, update and delete: which table and row, what kind of change, who made it, when, and a full before and after copy of the row. Because the database does it, no bug in the website can skip it.

- **Show history:** the place page lists its `change_log` rows and highlights fields that changed.
- **Restore a version:** the app writes the chosen `before` copy back as a normal update. That update is itself logged, so restoring can be undone too.
- **Trash:** delete sets `deleted_at`. Restore clears it. The database refuses permanent deletes from the website.

### 3.3 Who can do what

| Data | Public (not signed in) | Owner / editors |
|---|---|---|
| Live places (`deleted_at` empty) | Read | Read, add, edit, move to Trash |
| Trashed places | No access | Read, restore |
| Place types, settings | Read | Change (settings: owner only) |
| Change log | No access | Read (written only by the trigger) |
| Editors list | No access | Owner manages |
| Permanent delete of anything | No | No (only the owner, by hand in Supabase, if ever needed) |

The publishable key in the website can only do what the "Public" column allows. Writes need a signed-in session whose account is in `editors`.

## 4. Key flows

### 4.1 Saving a place from the Pixel

```mermaid
sequenceDiagram
    actor O as Owner
    participant M as Google Maps app
    participant A as foodDataViz (installed)
    participant W as Worker /api/resolve-maps-link
    participant D as Supabase
    O->>M: Share → foodDataViz
    M->>A: opens /add with the shared text and link
    A->>W: shared text + sign-in token
    W->>W: follow short link (Google addresses only)
    W->>W: read name + coordinates
    W->>W: Nominatim: country, state, city, neighborhood
    W-->>A: name, coordinates, area, exact Maps link
    A->>A: duplicate check against loaded places
    O->>A: tap type, tags, scores, paste note, Save
    A->>D: insert (owner's session)
    D->>D: clean tags, stamp who/when, log history
```

- **Duplicate check** (on the phone, instant): same Google link, or a similar name within about 150 m.
- **Paste fallback:** the Add page has a box for a copied Maps link. Same path from step 3.
- **If the Worker can't read a link,** the form opens with whatever the shared text contained (usually the name) and the owner can still save. The place gets a "needs location" marker to fix later.
- **iPhone:** in the MVP iPhones only view. The Apple Shortcut that adds iPhone sharing moves to "Later" along with co-editors. See [decision 0003](decisions/0003-owner-only-editing-in-mvp.md).

**Unproven assumptions, tested in Phase 0** (see section 7): what text Google Maps puts in a share, whether Google answers short-link requests from Cloudflare's servers with the real address rather than a consent page, and whether Nominatim answers requests coming from Cloudflare's servers.

### 4.2 Viewing and filtering

1. The browser loads the website, then fetches all live places, place types and settings. Supabase returns at most 1,000 rows per request by default, so the data module fetches places in pages of 1,000 until it has them all. A single request would silently cut the list off once it passes 1,000 places.
2. Filters (search, tag chips with Has all / Has any, type, area drill-down, minimum rating, Recommended, show closed) run in memory and update the map and table together. Moving the map narrows the table to what's visible.
3. Every filter change rewrites the page address, so "Copy link" shares the exact view.

### 4.3 One-time Excel import (Phase 1)

Runs on the owner's laptop, never in the cloud, with all inputs and outputs in the git-ignored `data/private/`.

```mermaid
flowchart LR
    X["v1 spreadsheet<br/>data/private/"] --> R[Read + clean]
    R --> L["Look up each place<br/>Nominatim, then Photon<br/>1 per second, cached"]
    L --> F["Review files<br/>review.csv · tag-report.csv · types.csv"]
    F --> O{{"Owner reviews<br/>in Excel"}}
    O --> I["Load into Supabase<br/>dry run first, safe to re-run"]
```

- **Clean:** map the columns, split and normalize tags, turn "AVOID" into the Avoid flag, turn "n/a" and blanks into empty, check scores are half-points between 0 and 5, mark every row `excel-2023` / Pre-2024, suggest a place type from tags (section 6).
- **Look up:** search "name, city, state" restricted to food and drink places. A match is **confident** when the name is very similar and the result is in the right city; otherwise it goes to the **review list** with the best candidates. Keep v1 neighborhoods; fill the 134 blank ones from the lookup when possible.
- **Google Maps link:** imported places get a Maps *search* link built from name and city. If the owner pastes an exact Maps link into the review file, that's used instead.
- **Tag report:** likely duplicates and typos (`coffee`/`cafe`, `dessert`/`desert`, `sandwhiches`/`sandwhich`) found by spelling similarity and known pairs. **Nothing is merged automatically.** The owner marks decisions in the file and the loader applies them.
- **Load:** uses the secret key from the owner's local `.env`. Each row gets a stable import id, so re-running updates instead of duplicating.

## 5. Where each PRD requirement lives

| PRD section | Requirement | Where it lives |
|---|---|---|
| §1 | Public read, owner edits | RLS rules (3.3), Supabase sign-in |
| §2 | Data fields, one type, clean tags, half-point scores | `places` table and its checks (3.1) |
| §2 | Rating formula, Recommended badge, weights as settings | `src/lib/rating.ts` + `settings` table |
| §3 | Share from Google Maps (Android) | Manifest share target + `/add` page + Worker helper (4.1) |
| §3 | Paste fallback | `/add` page |
| §3 | Duplicate warning | `src/lib/duplicates.ts` (on device) |
| §3 | Under 30 s, no typing | Add page design: type and tag taps, recent/popular tags |
| §4 | Map + table, Map/List toggle on phones | Dashboard page; MapLibre + TanStack Table |
| §5 | Search, tag chips, filters, area drill-down | `src/lib/filters.ts` (on device) |
| §5 | Shareable views | `src/lib/urlState.ts` |
| §6 | Four charts following filters | Stats page; Recharts over the filtered list |
| §7 | Edit, Trash, restore | `deleted_at` + RLS (3.2) |
| §7 | Full change history, restore a version | `change_log` + trigger (3.2) |
| §7 | Owner settings, place-type list, export CSV/JSON | Settings page; export reads every table with the owner's session |
| §8 | Excel import, review list, tag report | `scripts/import_excel/` (4.3) |
| §9 | Phone-first, installable | Manifest + responsive layout |
| §9 | First load < 3 s, filters < 100 ms at 5,000 places | Data on device; map code loads after the table; measured in Phase 6 (KPIs K1, K2) |
| §9 | $0/month | Free tiers only, no card on file anywhere (see 0001) |
| §9 | Hidden from search engines, no analytics | `noindex` header + `robots.txt`; no analytics scripts; Cloudflare Web Analytics left off |
| §9 | Editor emails never public | Emails only in Supabase's private sign-in tables (3.1) |
| §9 | No secrets in repo | Section 8 |
| §9 | Data safety | Soft delete + change log + nightly KV backup + owner export |
| §12 | Database pause risk | Worker daily timer (2.2) |

## 6. Starting place types

Approved by the owner on 2026-12-20. Drafted from the spreadsheet's tags. The count is how many of the 747 imported places would be suggested that type. The importer applies the rules top to bottom and stops at the first match, so a place tagged both `bar` and `cocktails` becomes a cocktail bar.

| Type | Count | Suggested when tags include |
|---|---|---|
| Food hall | 10 | food hall |
| Food truck | 5 | food truck |
| Brewery / cidery / distillery | 46 | brewery, cider, distillery |
| Cocktail bar | 96 | cocktails, speakeasy, mocktails |
| Bar | 60 | bar, dive bar, irish bar, trivia, wine, whiskey, lounge |
| Bubble tea / tea shop | 71 | boba, tea, chai |
| Bakery | 52 | bakery, bagels, donuts, pastries, croissant, bread, scones, biscuits |
| Dessert / ice cream | 28 | ice cream, dessert, desert, crepe, chocolate |
| Café / coffee shop | 90 | coffee, cafe |
| Restaurant | 289 | anything else (cuisines and dishes) |

Every suggestion appears in `types.csv` for the owner to confirm or change before loading. Types can be added any time in Settings (an airport lounge, for example; only 3 rows mention airports today).

## 7. Risks and how the plan handles them

| Risk | Handling |
|---|---|
| Google Maps share text or short links don't behave as expected | **Phase 0 throwaway test** on the owner's Pixel with about 10 real places, before anything depends on it. Fallback: read the name from the shared text and look it up on OpenStreetMap. |
| Supabase free project pauses | Worker daily timer. A pause also sends a warning email and can be undone with one click within 90 days. |
| No automatic backups on the free tier | Nightly JSON backup into Workers KV (30 days) + owner export from Settings. |
| GitHub stops scheduled jobs in quiet repos (60 days) | Nothing important runs on GitHub's timer. GitHub only runs checks when code changes. |
| Nominatim blocks us | 1 request per second, identifying app name, caching, only signed-in calls. Photon as a second source. |
| Imported places fail lookup or have closed | Review list. Places can be loaded without coordinates and fixed later. |
| OpenFreeMap goes away | Tiles are a single setting. Other free vector tile hosts can replace it. |
| Free-tier terms change | Re-checked at the start of each phase. |

## 8. Accounts and secrets

**The owner creates the accounts.** The Phase 0 plan has a short step-by-step guide. Each environment (staging, production) has its own set of the values below. GitHub holds none of them: automated tests run without accounts or keys ([testing.md](testing.md)).

| Value | Secret? | Where it goes | How it gets there |
|---|---|---|---|
| Supabase project address and publishable key | No | `.env` locally and the Worker's settings | Owner can paste them in chat |
| Supabase secret key | **Yes** | Owner's local `.env` (for the import) and a Cloudflare secret (for backups) | **Owner pastes it themselves** into the `.env` file in Notepad and into the Cloudflare dashboard. Never in chat, never in the repo. |
| Supabase database password | **Yes** | Typed by the owner when the migration tool asks | Owner types it into the prompt |
| Supabase and Cloudflare command-line sign-ins | **Yes** | The tools' own login | Owner completes the browser sign-in the tool opens |

`.env.example` lists the names with no values. `.env` is git-ignored. A check in GitHub Actions fails the build if anything that looks like a key appears in committed files.

## 9. What's left to the builder

These are build-time details that don't change what the owner gets:

- Exact library choices inside the chosen stack (for example which Excel reader the import uses).
- Exact name-similarity thresholds for import matches; tuned against the real data.
- Exact clustering and color scale for pins.
- Component layout details within the Airtable/Notion look.
