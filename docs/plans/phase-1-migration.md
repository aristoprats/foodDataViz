# Phase 1 — Excel Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Follow [development-process.md](../development-process.md). Builders: **[light]** = `implementer-light`, **[standard]** = `implementer`, **[owner]** = the owner. **Each work package is one pull request** within the 30-minute review budget (development-process §3). After its last task the orchestrator runs `npm run regression`, checks `git diff --stat main...HEAD`, pushes and opens the pull request with the title in the package heading, and turns on auto-merge. Every Phase 1 pull request changes import code, so all are high risk: **"Owner approves"** means the owner adds the `owner-approved` label, and GitHub then merges (development-process §3).

**Before starting:** the owner has followed [guides/laptop-setup.md](../guides/laptop-setup.md) part 3 (Python environment).

**Goal:** All 747 v1 places loaded into production with type, tags, scores, area, coordinates where found, and a Google Maps link. The owner has reviewed every uncertain lookup, every suggested type and the tag report before anything loads.

**Architecture:** A Python command-line tool in `scripts/import_excel/`, run on the owner's laptop. It has two commands. `prepare` reads the spreadsheet, cleans it, looks places up on OpenStreetMap and writes review files to `data/private/import/`. `load` applies the owner's review decisions and upserts into Supabase with the secret key. See [architecture §4.3](../architecture.md#43-one-time-excel-import-phase-1).

**Tech Stack:** Python 3.13, pandas + openpyxl (Excel), rapidfuzz (name similarity), httpx (Nominatim, Photon, Supabase REST), python-dotenv, pytest, ruff.

**Spec:** [architecture.md §4.3, §6](../architecture.md), [PRD §8](../PRD.md#8-data-migration-mvp-excel-only), [assumptions.md](../assumptions.md)

## Global Constraints

- Inputs and outputs live only in `data/private/` (git-ignored). Tests use invented rows only.
- Spreadsheet: `data/private/v1-foodDataSet.xlsx`, sheet `Dataset`, columns `Place`, `Neighborhood`, `State`, `City`, `Tags`, `Food`, `Service/Experience`, `Price` (= Value). All other columns are ignored.
- Facts from the real file (checked 2026-12-20): 747 rows; every `State` is a US state code (one written `Wi`); scores are `0`–`5` in half points or `AVOID` (6 cells) or blank; 4 name+city pairs appear twice.
- Every imported row: `source = "excel-2023"`, `added_at = null` (shown as Pre-2024), `country = "United States"`.
- Nominatim: at most 1 request/second, User-Agent `foodDataViz-import/0.1 (+https://github.com/aristoprats/foodDataViz)`, responses cached on disk, nothing cached on errors. Photon gets the same treatment.
- Nothing is merged or loaded without the owner's decision in a review file.
- Module names must not shadow the Python standard library (no `types.py`, `select.py`, etc.).
- Commit subjects use component `import`.

## Review Focus

1. **The same place appears twice in the spreadsheet** (4 known pairs). They must get different `import_key`s and both appear in `review.csv` flagged `possible_duplicate`, never silently loaded twice or dropped. Pinned in P1-T2.
2. **Names with accents, apostrophes or `&`** (`Café Ceres`, `Joe's`, `Pho & Grill`) must match OpenStreetMap names written without them, and must produce a correct Maps search link. Pinned in P1-T6 and P1-T7.
3. **A lookup fails** (timeout, HTTP 429 or 5xx). The row must be marked `error`, not `not_found`, nothing cached, so a re-run retries it. Pinned in P1-T5.
4. **Re-running `load`** after the owner fixes a few review rows must update those places, not create duplicates. Pinned in P1-T9.
5. **Score cells with stray spaces or case** (`" avoid "`, `"4.5 "`) parse correctly, and an impossible score (`4.3`, `7`) stops `prepare` with the row numbers listed. Pinned in P1-T2.

---

## Work package A — `chore/p1-import-tooling` (P1-T1) · pull request `import: add python tool skeleton to the regression suite`

### P1-T1: Python tool skeleton in the regression suite [light]

**Files:**
- Create: `scripts/import_excel/requirements.txt`, `scripts/import_excel/pyproject.toml`, `scripts/import_excel/models.py`, `scripts/import_excel/cli.py`, `scripts/import_excel/tests/test_cli.py`
- Modify: `scripts/regression.mjs` (add suite `import`: `ruff check` then `pytest`, using the Python in `.venv`: `.venv/Scripts/python.exe` on Windows, `.venv/bin/python` elsewhere; `FAIL` with a pointer to the laptop setup guide if `.venv` is missing), `.github/workflows/checks.yml` (the `regression` job sets up Python 3.13, creates `.venv` and installs the requirements before `npm run regression`), `docs/development-process.md` §8 only if the package list changes

**Interfaces:**
- Produces in `models.py` (dataclasses):
  - `V1Row(row: int, place: str, neighborhood: str | None, state: str | None, city: str | None, tags: str | None, food: object, service: object, value: object)`
  - `Place(import_key: str, name: str, tags: list[str], food_score: float | None, service_score: float | None, value_score: float | None, avoid: bool, region: str | None, city: str | None, neighborhood: str | None, country: str = "United States", source: str = "excel-2023", suggested_type: str | None = None, lat: float | None = None, lng: float | None = None, google_maps_url: str | None = None, maps_link_kind: str | None = None, possible_duplicate: bool = False)`
  - `Candidate(name: str, lat: float, lng: float, osm_class: str, osm_type: str, city: str | None, region: str | None, neighborhood: str | None, source: str)`
  - `Match(status: Literal["confident", "uncertain", "not_found", "error"], best: Candidate | None, alternatives: list[Candidate], score: float)`
- Produces: `python cli.py prepare --input PATH --out DIR` and `python cli.py load --dir DIR --target {staging,prod} [--dry-run]`. Each prints `not implemented` and exits 1 until later tasks.

- [ ] **Step 1: Write `requirements.txt`** listing `pandas`, `openpyxl`, `rapidfuzz`, `httpx`, `python-dotenv`, `pytest`, `ruff`, without exact pins unless a test needs them. [owner] With `.venv` active, run `python -m pip install -r scripts/import_excel/requirements.txt` (laptop setup guide, part 3, step 6).
- [ ] **Step 2: Write the failing test** `test_cli.py › test_help_lists_commands`: running `cli.py --help` exits 0 and its output contains `prepare` and `load`.
- [ ] **Step 3: Run** `cd scripts/import_excel && pytest`. Expected: FAIL.
- [ ] **Step 4: Implement** `cli.py` with `argparse` subcommands and `models.py`. `pyproject.toml` configures ruff (line length 100) and pytest (`pythonpath = ["."]`).
- [ ] **Step 5: Run** `npm run regression`. Expected: `PASS import 1 tests`, with every other suite still passing.
- [ ] **Step 6: Commit** `import: add python tool skeleton to the regression suite`

---

## Work package B1 — `feat/p1-import-clean` (P1-T2) · pull request `import: read and clean v1 spreadsheet rows`

### P1-T2: Read and clean the spreadsheet [standard]

**Files:**
- Create: `scripts/import_excel/clean.py`, `scripts/import_excel/tests/test_clean.py`

**Interfaces:**
- Consumes: `V1Row`, `Place`.
- Produces:
  - `read_v1(path: Path) -> list[V1Row]`. `row` is the spreadsheet row number (header = 1).
  - `parse_score(value: object) -> tuple[float | None, bool]` returns `(score, avoid)`.
  - `clean_tags(raw: str | None) -> list[str]`
  - `clean(rows: list[V1Row]) -> list[Place]`. Raises `ValueError` listing every bad row number if any score is invalid.

- [ ] **Step 1: Write the failing tests:**
  - `test_parse_score`: `4.5 → (4.5, False)`, `"4.5 " → (4.5, False)`, `0 → (0.0, False)`, `"AVOID" → (None, True)`, `" avoid " → (None, True)`, `None → (None, False)`, `"" → (None, False)`, `"n/a" → (None, False)`.
  - `test_parse_score_rejects`: `4.3` and `7` raise `ValueError`.
  - `test_clean_tags`: `"Coffee, cafe ,COFFEE,, Late Night"` → `["cafe", "coffee", "late night"]`. `None` → `[]`.
  - `test_clean_row`: a row with `state "Wi"`, `neighborhood "n/a"`, `food "AVOID"`, `service 4`, `value ""` → `region "WI"`, `neighborhood None`, `avoid True`, `food_score None`, `service_score 4.0`, `value_score None`, `country "United States"`, `source "excel-2023"`.
  - `test_import_keys_stable_and_unique`: `import_key` is `v1-` plus the first 12 hex characters of sha1 of `"name|city|state"` lowercased. Two rows with the same name, city and state get keys ending `-1` and `-2`, and both have `possible_duplicate True`. Running `clean` twice gives identical keys.
  - `test_clean_reports_all_bad_rows`: rows 5 and 9 with scores `4.3` and `8` → `ValueError` whose message contains `5` and `9`.
  - `test_read_v1`: writes a 3-row invented `.xlsx` to `tmp_path` with the real header (including the ignored computed columns) → 3 `V1Row`s with `row` 2, 3 and 4.
- [ ] **Step 2: Run** `pytest tests/test_clean.py`. Expected: FAIL.
- [ ] **Step 3: Implement** with `pandas.read_excel(path, sheet_name="Dataset", dtype=object)`. A score is valid when it's between 0 and 5 and `score * 2` is a whole number.
- [ ] **Step 4: Run** `pytest tests/test_clean.py`. Expected: PASS.
- [ ] **Step 5: Commit** `import: read and clean v1 spreadsheet rows`

## Work package B2 — `feat/p1-import-suggestions` (P1-T3 to P1-T4) · pull request `import: suggest place types and report likely duplicate tags`

### P1-T3: Suggest a place type [light]

**Files:**
- Create: `scripts/import_excel/place_types.py`, `scripts/import_excel/tests/test_types.py`

**Interfaces:**
- Produces: `RULES: list[tuple[str, set[str]]]` (exactly the table in [architecture §6](../architecture.md#6-starting-place-types), in order) and `suggest_type(tags: list[str]) -> str`. The first rule with any matching tag wins, otherwise `"Restaurant"`.

- [ ] **Step 1: Write the failing tests** `test_suggest_type` (parametrized):
  - `["bar", "cocktails"]` → `Cocktail bar`
  - `["brewery", "bar"]` → `Brewery / cidery / distillery`
  - `["coffee", "bakery"]` → `Bakery`
  - `["boba", "cafe"]` → `Bubble tea / tea shop`
  - `["food hall", "tacos"]` → `Food hall`
  - `["tacos", "latino"]` → `Restaurant`
  - `[]` → `Restaurant`
  - `["desert"]` → `Dessert / ice cream`
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `import: suggest a place type from tags`

### P1-T4: Tag report [standard]

**Files:**
- Create: `scripts/import_excel/tag_report.py`, `scripts/import_excel/tests/test_tag_report.py`

**Interfaces:**
- Produces: `KNOWN_PAIRS = {("cafe", "coffee")}` and `tag_pairs(counts: dict[str, int]) -> list[tuple[str, str, int, int, str]]` returning `(tag_a, tag_b, count_a, count_b, reason)`. `reason` is `known`, `plural` (one is the other plus `s`/`es`) or `spelling` (`rapidfuzz.distance.Levenshtein.distance <= 2` and both at least 5 characters). The more common tag is `tag_a`. Sorted by `count_a + count_b`, highest first.

- [ ] **Step 1: Write the failing tests:**
  - `test_finds_known_typo_pairs`: counts including `dessert 24`, `desert 9`, `sandwhiches 33`, `sandwhich 5`, `coffee 135`, `cafe 116` → output contains `("dessert", "desert", 24, 9, "spelling")`, `("sandwhiches", "sandwhich", 33, 5, "plural")`, `("coffee", "cafe", 135, 116, "known")`.
  - `test_ignores_short_unrelated_tags`: `bar`, `boba`, `tea`, `thai` → `[]`.
  - `test_no_self_or_repeat_pairs`: each unordered pair appears once.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `import: report likely duplicate and misspelled tags`

## Work package B3 — `feat/p1-import-lookup` (P1-T5 to P1-T6) · pull request `import: look up places on openstreetmap and classify matches`

### P1-T5: OpenStreetMap lookup client [standard]

**Files:**
- Create: `scripts/import_excel/lookup.py`, `scripts/import_excel/tests/test_lookup.py`

**Interfaces:**
- Produces: `class Lookup(client: httpx.Client, cache_dir: Path, clock: Callable[[], float] = time.monotonic, sleep: Callable[[float], None] = time.sleep)` with:
  - `search(name: str, city: str | None, region: str | None) -> list[Candidate]`: Nominatim `/search` with `q="{name}, {city}, {region}, United States"`, `format=jsonv2`, `addressdetails=1`, `limit=5`. If that returns nothing, Photon `/api` with `q` and `limit=5`.
  - `LookupError` is raised on timeout or HTTP status ≥ 400 after one retry (2-second wait).
  - Candidate fields come from Nominatim's `category`/`type`, and from `address.city|town|village`, `address.state`, `address.neighbourhood|suburb|quarter|city_district`.

- [ ] **Step 1: Write the failing tests** (`httpx.MockTransport`, fake clock and sleep):
  - `test_sends_identifying_user_agent`: the request has the exact User-Agent from Global Constraints.
  - `test_waits_one_second_between_requests`: two searches with a clock that hasn't advanced → `sleep` is called with ≥ 1.0 before the second request.
  - `test_cache_hit_makes_no_request`: the same search twice → the transport is called once, and a JSON file exists in `cache_dir`.
  - `test_falls_back_to_photon`: Nominatim returns `[]` and Photon returns one feature → one Candidate with `source "photon"`.
  - `test_error_not_cached`: a 503 twice → `LookupError`, no cache file. A later successful call hits the network.
  - `test_parses_candidate`: an invented Nominatim result → the expected Candidate fields.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** Cache file name: sha1 of the request URL. **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `import: add rate-limited cached openstreetmap lookup`

### P1-T6: Decide which lookups are confident [standard]

**Files:**
- Create: `scripts/import_excel/match.py`, `scripts/import_excel/tests/test_match.py`

**Interfaces:**
- Produces:
  - `FOOD_TYPES: set[tuple[str, str]]`: `amenity`: restaurant, cafe, bar, pub, fast_food, ice_cream, biergarten, food_court; `shop`: bakery, coffee, tea, confectionery, pastry, deli; `craft`: brewery, distillery, winery
  - `normalize(name: str) -> str`: strip accents (`unicodedata` NFKD), lowercase, `&` → `and`, drop apostrophes and punctuation, collapse spaces
  - `classify(place: Place, candidates: list[Candidate]) -> Match`: `score = rapidfuzz.fuzz.token_set_ratio(normalize(place.name), normalize(c.name))`. **Confident** when the best score is ≥ 90, the candidate's city equals the place's city after `normalize`, and its `(osm_class, osm_type)` is in `FOOD_TYPES` or its source is Photon. **Uncertain** when there's any candidate otherwise, **not_found** when there's none. `alternatives` = the next 2 by score.

- [ ] **Step 1: Write the failing tests:**
  - `test_normalize`: `"Café Ceres"` → `"cafe ceres"`, `"Joe's Pho & Grill"` → `"joes pho and grill"`.
  - `test_confident_match`: place `Cafe Ceres, Minneapolis` against candidate `Café Ceres`, city `Minneapolis`, `amenity/cafe` → `confident`.
  - `test_wrong_city_is_uncertain`: same name, city `St. Paul` → `uncertain`.
  - `test_non_food_is_uncertain`: candidate `tourism/hotel` with the same name → `uncertain`.
  - `test_no_candidates`: `[]` → `not_found`, `best None`.
  - `test_alternatives`: 4 candidates → `best` is the highest score, `alternatives` the next 2.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `import: classify lookup matches by name, city and category`

## Work package B4 — `feat/p1-import-prepare` (P1-T7 to P1-T8) · pull request `import: add prepare command for review files`

### P1-T7: Area fill and Maps link [light]

**Files:**
- Create: `scripts/import_excel/links.py`, `scripts/import_excel/tests/test_links.py`

**Interfaces:**
- Produces:
  - `maps_search_url(name: str, city: str | None, region: str | None) -> str` = `"https://www.google.com/maps/search/?api=1&query=" + quote_plus(" ".join(non-empty parts))`
  - `apply_match(place: Place, match: Match) -> Place`. For `confident`: set `lat`, `lng`, and `neighborhood` only if the place has none. Always set `google_maps_url = maps_search_url(...)` and `maps_link_kind = "search"`.

- [ ] **Step 1: Write the failing tests:**
  - `test_search_url_encodes`: `("Joe's Pho & Grill", "Minneapolis", "MN")` → `https://www.google.com/maps/search/?api=1&query=Joe%27s+Pho+%26+Grill+Minneapolis+MN`.
  - `test_search_url_skips_missing_parts`: `("Sample Cafe", None, "MN")` → ends with `query=Sample+Cafe+MN`.
  - `test_keeps_v1_neighborhood`: a place with `neighborhood "North Loop"` and a confident match with neighborhood `Downtown West` → stays `North Loop`, and coordinates are set.
  - `test_fills_blank_neighborhood`: `None` + match neighborhood `Logan Square` → `Logan Square`.
  - `test_uncertain_sets_no_coordinates`: `lat` and `lng` stay `None`, and the link is still set.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `import: fill area from lookups and build maps search links`

### P1-T8: `prepare` command and the real run [standard, then owner]

**Files:**
- Create: `scripts/import_excel/review.py`, `scripts/import_excel/tests/test_review.py`
- Modify: `scripts/import_excel/cli.py`

**Interfaces:**
- Consumes: everything above.
- Produces: `prepare(input: Path, out: Path, lookup: Lookup) -> dict[str, int]` (counts per match status). It writes four UTF-8-with-BOM CSV files (they open cleanly in Excel) into `out`:
  - `places.csv`: every `Place` field plus `match_status`, `match_score`
  - `review.csv`: rows with status `uncertain`, `not_found`, `error` or `possible_duplicate`. Columns: `import_key, name, city, region, issue, cand1_name, cand1_city, cand1_type, cand2_…, cand3_…, decision, maps_link`. The owner fills `decision`: `1`/`2`/`3` (use that candidate), `link` (use the Maps link they paste in `maps_link`), `no_location`, `skip` (don't import), or `merge:<import_key>` (duplicate of another row).
  - `types.csv`: `import_key, name, tags, suggested_type, owner_type` (blank means accept)
  - `tag-report.csv`: `tag_a, tag_b, count_a, count_b, reason, decision` (blank = keep both, `a` = rename b to a, `b` = rename a to b)

- [ ] **Step 1: Write the failing tests** in `test_review.py` (invented 4-row spreadsheet, fake `Lookup` returning fixed results):
  - `test_prepare_writes_four_files`: all four files exist, `places.csv` has 4 rows, and the counts sum to 4.
  - `test_review_contains_only_problem_rows`: one confident row is absent from `review.csv`, and one uncertain row is present with its candidates filled.
  - `test_duplicates_in_review`: two rows with the same name and city both appear with `issue "possible_duplicate"`.
  - `test_csv_opens_in_excel`: each file starts with the UTF-8 BOM, and `Café` round-trips.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm run regression`. Expected: PASS.
- [ ] **Step 5: Commit** `import: write review files from the prepare command`, push and open the pull request. Owner approves.
- [ ] **Step 6: Real run:** `python scripts/import_excel/cli.py prepare --input data/private/v1-foodDataSet.xlsx --out data/private/import`. It takes about 15 minutes at 1 request/second. Expected: a printed summary of counts by status. Record the confident share against A-014 and update or delete that row in `docs/assumptions.md`.
- [ ] **Step 7: [owner] Review in Excel:** fill `decision` in `review.csv`, `owner_type` where the suggestion is wrong in `types.csv`, and `decision` in `tag-report.csv`. Also open 20 random `google_maps_url` links from `places.csv` and say how many opened the right place (A-015). Answer A-012 and A-013.

---

## Work package C — `feat/p1-import-load` (P1-T9 to P1-T10) · pull request `import: add load command and record migration results`

### P1-T9: `load` command [standard]

**Files:**
- Create: `scripts/import_excel/load.py`, `scripts/import_excel/tests/test_load.py`
- Modify: `scripts/import_excel/cli.py`

**Interfaces:**
- Produces:
  - `apply_reviews(places: list[Place], review: list[dict], types: list[dict], tags: list[dict], type_ids: dict[str, str]) -> list[dict]` returns API-ready rows. It applies candidate choices, pasted links (`maps_link_kind "place"`), `no_location`, `skip` and `merge:` (drops the duplicate), tag renames, and owner types mapped to `place_type_id`.
  - `upsert(rows: list[dict], url: str, secret_key: str, client: httpx.Client, batch: int = 500, dry_run: bool = False) -> int` posts to `{url}/rest/v1/places?on_conflict=import_key` with `Prefer: resolution=merge-duplicates`, in batches. Returns the rows sent.
  - `load(dir: Path, target: str, dry_run: bool) -> int` reads keys from `.env` (`STAGING_*` or `PROD_*`), fetches `place_types` to build `type_ids`, then calls both.

- [ ] **Step 1: Write the failing tests:**
  - `test_candidate_choice_sets_coordinates`: decision `2` → that candidate's `lat`/`lng`.
  - `test_pasted_link_wins`: decision `link` with a Maps link → `google_maps_url` is that link and `maps_link_kind "place"`.
  - `test_skip_and_merge_drop_rows`: `skip` and `merge:v1-abc` rows are absent from the output.
  - `test_tag_rename`: tag-report decision `a` on `(dessert, desert)` → no output row contains `desert`, and rows that had it have `dessert` (no duplicates).
  - `test_owner_type_overrides`: `owner_type "Bar"` → `place_type_id` = `type_ids["Bar"]`. Blank → the suggested type's id.
  - `test_upsert_batches`: 1,203 rows → 3 requests of 500, 500 and 203, each with the `on_conflict=import_key` query and the merge header.
  - `test_dry_run_sends_nothing`: `dry_run=True` → no requests, returns the row count.
  - `test_rerun_is_idempotent_shape`: the same inputs twice → identical request bodies.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm run regression`. Expected: PASS.
- [ ] **Step 5: Commit** `import: load reviewed places into supabase idempotently`

### P1-T10: Load staging, check, then production [standard + owner]

- [ ] **Step 1:** `python scripts/import_excel/cli.py load --dir data/private/import --target staging --dry-run`. Expected: prints the row count (747 minus skipped and merged rows).
- [ ] **Step 2:** Run the same command without `--dry-run`. Expected: in the staging SQL editor, `select count(*) from places where source = 'excel-2023'` equals the printed count. `select count(*) from change_log where table_name = 'places'` is at least that number. Run `load` a second time: the counts don't change. Delete A-006 once the batching is confirmed against the real API.
- [ ] **Step 3: [owner] Spot check:** the orchestrator exports 20 random staging rows to `data/private/import/spot-check.csv` (name, type, tags, scores, avoid, city, neighborhood, link). The owner confirms or lists fixes. Fixes go back through the review files and a re-run, never hand edits in the database.
- [ ] **Step 4: [owner] Approve** the production load, then run `load --target prod`. Expected: the production count equals the staging count.
- [ ] **Step 5: Push and open the pull request** `import: add load command and record migration results`. It includes updates to `docs/testing.md` and `docs/assumptions.md`, and a short results note appended to this plan (counts only, no place data). Owner approves.
- [ ] **Step 6:** [owner] approve, then the orchestrator tags `v0.2.0` with `gh release create v0.2.0 --generate-notes`.

**Phase 1 done when:** production holds every v1 place the owner chose to keep, each with a type, cleaned tags, scores, avoid flag, area and a Maps link, with coordinates for all but the places marked `no_location`. Re-running the import changes nothing. The review files and tag decisions are kept in `data/private/import/`. All checks pass on `main`.
