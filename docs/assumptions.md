# Assumptions log

Guesses agents have made that the owner or a test hasn't confirmed yet. Rules are in [development-process.md §7](development-process.md#7-the-assumptions-log): add a row in the same commit as the work that relies on it, and delete it once confirmed (the commit message names the evidence). If one is proven wrong, fix what depends on it first.

**Verify by:** *Owner* = a question for the owner. *Test* = an automated test or a recorded check.

| ID | Assumption | Relied on by | Verify by |
|---|---|---|---|
| A-001 | Sharing a place from Google Maps on Android sends text containing the place name and a `maps.app.goo.gl` link. | Add-from-share flow (architecture §4.1) | Test: Phase 0 share spike (P0-T10) |
| A-002 | Following a Maps short link from a Cloudflare Worker reaches a Google Maps place address containing exact coordinates (`!3d…!4d…`), not a consent page. | Worker link helper | Test: Phase 0 share spike (P0-T10) |
| A-003 | Nominatim answers requests coming from Cloudflare Worker addresses. | Worker area lookup | Test: Phase 0 share spike (P0-T10) |
| A-004 | Chrome on Android installs the site and lists it as a share target with a manifest and a minimal service worker. | Add-from-share flow | Test: Phase 0 share spike (P0-T10) |
| A-005 | Supabase's built-in email delivers one-time sign-in codes to the owner's address, because the owner is a member of the Supabase organization. | Owner sign-in | Test: P0-T4 account setup |
| A-006 | Supabase returns at most 1,000 rows per request by default. | Data loading (architecture §4.2), import loader batching | Test: P1-T9 load into staging |
| A-007 | Supabase free tier includes about 5 GB/month of data transfer. Couldn't confirm on a primary source. | Cost estimate (0001) | Owner: check the Supabase usage page after Phase 2 |
| A-008 | Workers KV free tier allows 1 GB of storage and 25 MB per value (figures from a 2020 Cloudflare post). | Nightly backup | Test: P0-T9 backup job |
| A-009 | Cloudflare's Git integration can deploy `main` to the production Worker and other branches to a staging Worker, with different build settings for each. | Environments (development-process §3) | Test: P0-T8 |
| A-010 | A daily small database query is enough activity to stop Supabase from pausing the free project. | Keep-alive | Test: no pause warning email two weeks after P0-T9 |
| A-011 | Claude Code's `sonnet` and `haiku` model names for subagents resolve to Sonnet 5.5 and Haiku 5.5. | Agent roles (development-process §1) | Test: P0-T1 first dispatch reports its model |
| A-012 | `PersonalDashs\FoodDataSet-LAPTOP-BL1BERTU.xlsx` in OneDrive is the definitive v1 spreadsheet (copied to `data/private/v1-foodDataSet.xlsx`). The Downloads copy has identical place data. | Phase 1 import | Owner |
| A-013 | The spreadsheet's neighborhoods (613 rows) are accurate enough to keep instead of OpenStreetMap's. | Phase 1 import | Owner |
| A-014 | OpenStreetMap has most v1 places: at least 70% match confidently by name and city. | Phase 1 review-list size | Test: P1-T8 lookup run |
| A-015 | A Google Maps search link built from name, city and state opens the intended place in most cases. | Imported places' "Open in Google Maps" | Test: P1-T8, owner spot-checks 20 links |
| A-016 | A paused Supabase project can be restored within 90 days (docs disagree: 90 days vs 1 year). | Risk handling (architecture §7) | Owner: re-check if a pause ever happens |
| A-017 | PGlite runs our migrations and supports the roles, `set role` switching, row-level security and triggers that the database tests need, with only the small `supabase-shim.sql`. No source found that shows this exact setup. | Local database tests ([testing.md](testing.md)) | Test: P0-T5 harness tests and P0-T7 access tests, then the staging smoke check |
| A-018 | GitHub auto-merge waits for the newest `merge-gate` result: adding the `owner-approved` label re-runs the gate and its pass replaces the earlier fail on the same commit, and a low-risk pull request merges with no label. | Risk-tiered merging (development-process §3) | Test: P0-T3b Step 8 and the P0-T4 guide pull request |
