# Phase 0 — Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Follow [development-process.md](../development-process.md) for roles, branches, commit messages and the assumptions log. Each task names its builder: **[light]** = `implementer-light` (Haiku 5.5), **[standard]** = `implementer` (Sonnet 5.5), **[owner]** = the owner does it with the orchestrator guiding. **Each work package is one pull request**, sized to the 30-minute review budget (development-process §3). After its last task the orchestrator runs `npm run regression`, checks `git diff --stat main...HEAD`, pushes and opens the pull request with the title given in the package heading, and turns on auto-merge (`gh pr merge --auto --squash`). **"Owner approves"** below means the owner adds the `owner-approved` label to a high-risk pull request, and GitHub then merges it (development-process §3). **Until work package A3 has built the merge gate, the owner clicks Merge instead.**

**Goal:** A working skeleton: repo tooling and checks, agent setup, staging and production databases with tables, history and security rules, a Cloudflare Worker serving the site with a daily keep-alive and backup, and a tested answer to whether share-from-Google-Maps works.

**Architecture:** React + TypeScript site built by Vite and served by one Cloudflare Worker per environment. Supabase Postgres holds the data, with row-level security and a history trigger. See [architecture.md](../architecture.md).

**Tech Stack:** Node LTS (v26), TypeScript (strict), Vite, React, Vitest, PGlite (`@electric-sql/pglite`, database tests), ESLint, Prettier, Supabase CLI and `@supabase/supabase-js`, Wrangler, GitHub Actions, gitleaks.

**Before starting:** the owner has followed [guides/laptop-setup.md](../guides/laptop-setup.md) parts 1 and 2 (PowerShell permission and Node.js).

**Spec:** [architecture.md](../architecture.md), [PRD.md](../PRD.md), [decisions/](../decisions/), [development-process.md](../development-process.md)

## Global Constraints

- $0/month. No card on file anywhere. Free addresses only (`*.workers.dev`).
- Real place data never enters git. Only invented data goes in `data/sample/` and `supabase/seed.sql`.
- Secrets only in `.env` (git-ignored), Cloudflare secrets and GitHub Actions secrets. Agents never ask for secrets in chat and never print them.
- Agents never commit to `main`, never click Merge, never merge around a failing check, and never add or remove the `owner-approved` label. They only turn on auto-merge.
- Commit subjects: `<component>: <lowercase imperative>`, at most 72 characters, no trailing period, completing "If applied, this commit will …".
- Minimum required development, edits in blocks and atomic commits (development-process §5).
- Tests run locally with no network: `npm run regression`. Agents read its summary lines, never the whole log.
- Database changes only through numbered files in `supabase/migrations/`, each stating its own table permissions (new Supabase projects expose nothing by default).
- TypeScript `strict: true`. No `any` in committed code.
- Nominatim: at most 1 request/second, User-Agent `foodDataViz/0.1 (+https://github.com/aristoprats/foodDataViz)`, results cached.

## Review Focus

1. **The public publishable key tries to write.** An anonymous insert, update or delete on any table must fail. Pinned in P0-T7 `access.test.ts`.
2. **An owner tries a permanent delete.** Must fail. Only "move to Trash" (setting `deleted_at`) is allowed. Pinned in P0-T7.
3. **Messy tags from any source** (`" Coffee"`, `"coffee"`, `""`, `null`) end up `["coffee"]`. Pinned in P0-T6 `places.test.ts`.
4. **The backup table has more than 1,000 rows.** Supabase's default page size would silently truncate a single request, so paging must collect them all. Pinned in P0-T9 `backup.test.ts`.
5. **A request for an unknown site path** (for example `/add?text=…` opened from the share menu) must get the app, not a 404. Pinned in P0-T8 `index.test.ts` and the staging check.

---

## Work package A1 — `chore/p0-agent-setup` (P0-T1) · pull request `agents: add builder and reviewer subagents and working rules`

### P0-T1: Agent setup and working rules [standard]

**Files:**
- Create: `CLAUDE.md`, `.claude/agents/implementer.md`, `.claude/agents/implementer-light.md`, `.claude/agents/reviewer.md`, `.github/pull_request_template.md`

**Interfaces:**
- Produces: subagent names `implementer`, `implementer-light`, `reviewer`, used by every later task.

- [ ] **Step 1: Write `CLAUDE.md`.** At most 70 lines, linking to development-process.md rather than copying it. Must contain: the project in one paragraph; "read PRD, architecture, decisions, assumptions before changing behavior"; the branch, commit and pull request rules, including the 30-minute size budget (§3); the minimum-code rules (§5, verbatim, including "edit in blocks" and "commits are atomic"); the merge rule (turn on auto-merge for every pull request; never click Merge, never touch the `owner-approved` label; say in the summary whether `merge-gate` will see it as low or high risk); the secrets rule; the assumptions-log rule (add a row in the same commit; never delete a row without owner or test evidence); the test rules: builders run only their task's tests, the orchestrator runs `npm run regression` once per work package, and agents read summary lines and the failing test's part of `test-results/regression.log`, never the whole log.
- [ ] **Step 2: Write the three agent files** with frontmatter:
  - `implementer`: `model: sonnet`. Tools: Read, Edit, Write, Glob, Grep, Bash. Prompt: implement exactly one plan task, test first. Plan each file's whole change before writing, then write it in one block (one write per new file, one edit per changed block). Run only that task's tests. Return files changed, a one-line test result and any new assumption rows. Never commit, push or merge.
  - `implementer-light`: same, `model: haiku`.
  - `reviewer`: `model: sonnet`. Tools: Read, Glob, Grep, Bash (read-only use). Prompt: compare the diff with the plan task, the minimum-code rules and the Review Focus line for this task. Run that task's tests. Return `APPROVE` or a numbered list of required fixes, each naming a file and line.
- [ ] **Step 3: Write the pull request template** with headings: What and why · Plan tasks · Size (changed lines, budget 400) · Merge (low risk: merges by itself / high risk: needs the `owner-approved` label) · Assumptions added/resolved · Tests run (the regression summary lines) · Staging link · Owner checks (plain-language list of what to try).
- [ ] **Step 4: Verify the agents load.** Dispatch `implementer-light` with "Reply with the model name you are running as." Expected: a Haiku 5.5 model name. Dispatch `reviewer` the same way. Expected: Sonnet 5.5. If either is right, delete A-011 from `docs/assumptions.md`. If either is wrong, change that agent's `model:` to the full model id (`claude-haiku-5-5` / `claude-sonnet-5-5`) and repeat.
- [ ] **Step 5: Commit** `agents: add builder and reviewer subagents and working rules`
- [ ] **Step 6: Push and open the pull request.** No automated checks exist yet. Owner merges by hand.

---

## Work package A2 — `chore/p0-repo-tooling` (P0-T2 to P0-T3) · pull request `ci: add regression suite, secrets and pr title checks`

### P0-T2: Node project skeleton and regression script [light]

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `eslint.config.js`, `.prettierrc.json`, `.env.example`, `scripts/regression.mjs`
- Modify: `README.md` (add a "Run it" section: link to the laptop setup guide, then `npm ci`, `npm run dev`, `npm run regression`)

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `typecheck`, `lint`, `test`, `test:db`, `check` (= typecheck + lint + test) and `regression`, used by CI and every later task.
- Produces: `scripts/regression.mjs`, which runs a fixed list of suites in order (now: `typecheck`, `lint`, `test`; `test:db` from P0-T5; the Python suite from P1-T1; `test:e2e` from Phase 2). A suite whose files don't exist yet is reported `SKIP`. For each suite it prints one line, `PASS|FAIL|SKIP <suite> <count> tests <seconds> s`, then under a `FAIL` the failing test names only. Full output goes to `test-results/regression.log`. Exit code 1 if any suite failed. Plain Node, no extra packages.

- [ ] **Step 1: Write the failing test** `src/App.test.tsx`: `it("shows the app name")` renders `<App />` and expects the text `foodDataViz`. Uses Vitest + `@testing-library/react` + jsdom.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (App not defined).
- [ ] **Step 3: Implement** `App()` returning a page with an `<h1>foodDataViz</h1>`. Scaffold with Vite's React + TypeScript template, then delete the template's demo files and assets. Devdependencies only as needed: `vitest`, `jsdom`, `@testing-library/react`, `eslint`, `typescript-eslint`, `prettier`, `supabase`, `wrangler`. `test:db` runs `vitest run tests/db`. `test` excludes `tests/db` and `tests/e2e`.
- [ ] **Step 4: Write `.env.example`** with these names and no values: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_PUBLISHABLE_KEY`, `STAGING_SUPABASE_SECRET_KEY`, `STAGING_DB_PASSWORD`, `STAGING_SITE_URL`, `PROD_SUPABASE_URL`, `PROD_SUPABASE_PUBLISHABLE_KEY`, `PROD_SUPABASE_SECRET_KEY`, `PROD_DB_PASSWORD`.
- [ ] **Step 5: Write `scripts/regression.mjs`** as specified above.
- [ ] **Step 6: Run** `npm run regression`. Expected: `PASS typecheck`, `PASS lint`, `PASS test 1 tests`, `SKIP test:db`, exit code 0. Then change the App test's expected text, run again and expect `FAIL test` followed by `shows the app name`, and exit code 1. Undo the change.
- [ ] **Step 7: Commit** `repo: add vite react skeleton and local regression script`

### P0-T3: Automated checks and branch protection [light]

**Files:**
- Create: `.github/workflows/checks.yml`

**Interfaces:**
- Consumes: npm scripts from P0-T2.
- Produces: required check names `checks / regression`, `checks / secrets`, `checks / pr-title`.

- [ ] **Step 1: Write the workflow.** Triggers: `pull_request`, `push` to `main`. No secrets used. Jobs:
  - `regression`: Node LTS, `npm ci`, `npm run regression`, `npm run build`. On failure, upload `test-results/regression.log` as a build artifact.
  - `secrets`: `gitleaks/gitleaks-action@v2` on the full history.
  - `pr-title` (pull requests only): fail unless the title matches `^(web|worker|db|import|ci|docs|tests|agents|repo)(, (web|worker|db|import|ci|docs|tests|agents|repo))*: [a-z].{0,70}[^.]$`.
- [ ] **Step 2: Push the branch and open the pull request** titled `ci: add regression suite, secrets and pr title checks`. Expected: all three checks pass. Then rename the title to `CI checks` and confirm `pr-title` fails. Rename it back.
- [ ] **Step 3: [owner] Protect `main`.** The orchestrator shows the owner the `gh api` command that creates a ruleset on `main`: require a pull request, require checks `regression`, `secrets` and `pr-title`, block force pushes and deletion, require linear history. The orchestrator runs it after the owner says yes. Expected: `gh api repos/aristoprats/foodDataViz/rulesets` lists the rule.
- [ ] **Step 4: Owner merges** pull request A2 by hand. Expected: `main` shows one squash commit with the pull request title.

---

## Work package A3 — `chore/p0-merge-gate` (P0-T3b) · pull request `ci: add risk-tiered merge gate for auto-merge`

### P0-T3b: Merge gate and auto-merge [standard]

**Files:**
- Create: `scripts/merge-gate.mjs`, `scripts/merge-gate.test.ts`
- Modify: `.github/workflows/checks.yml` (job `merge-gate`), `vite.config.ts` (include `scripts/**/*.test.ts` in `npm test` if it isn't already)

**Interfaces:**
- Produces in `scripts/merge-gate.mjs`:
  - `classify(changes: { status: "A" | "M" | "D" | "R"; path: string }[], removedAssumptionRows: string[]): { risk: "low" | "high"; reasons: string[] }`. **Low** only if every change is to a low-risk path and none of these apply: a deleted test file, or a removed assumptions row whose "Verify by" cell starts with `Owner`. Low-risk paths: `docs/guides/**`, `docs/testing.md`, `docs/performance.md`, `docs/assumptions.md`, `README.md`, `tests/**`, `**/*.test.ts`, `**/*.spec.ts`, `scripts/import_excel/tests/**`. `reasons` names each file or rule that made it high.
  - `decide(risk, labels: string[]): "pass" | "fail"`. Low passes. High passes only with the `owner-approved` label.
  - When run as a script in GitHub Actions: reads the pull request's changed files and labels with `gh`, and the removed lines of `docs/assumptions.md` from `git diff`. Prints `merge-gate: LOW` or `merge-gate: HIGH, needs owner-approved` plus the reasons. Exits 1 on fail.
- Produces: required check `checks / merge-gate`, label `owner-approved`.

- [ ] **Step 1: Write the failing tests** in `merge-gate.test.ts`:
  - `guides only is low`: `M docs/guides/laptop-setup.md` → `low`.
  - `tests only is low`: `A tests/db/x.test.ts`, `M src/lib/rating.test.ts` → `low`.
  - `deleting a test is high`: `D tests/db/x.test.ts` → `high`.
  - `code is high` (one case each): `src/App.tsx`, `worker/index.ts`, `supabase/migrations/0004_x.sql`, `data/sample/places.json`, `.github/workflows/checks.yml`, `.claude/agents/reviewer.md`, `CLAUDE.md`, `package.json`, `scripts/merge-gate.mjs`, `docs/decisions/0005-x.md`, `docs/plans/phase-0-foundations.md`, `docs/development-process.md` → `high`.
  - `one high file makes the whole pull request high`: `docs/guides/a.md` + `src/App.tsx` → `high`, with reason naming `src/App.tsx`.
  - `removing an owner-verified assumption is high`: a removed row `| A-012 | … | … | Owner |` → `high`. A removed row ending `| Test: P0-T8 |` → `low`.
  - `decide`: low + `[]` → `pass`, high + `[]` → `fail`, high + `["owner-approved"]` → `pass`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL. **Step 3: Implement.** **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Add the `merge-gate` job** to `checks.yml`. It runs on `pull_request` types `opened`, `synchronize`, `reopened`, `labeled`, `unlabeled`, with permissions `contents: read` and `pull-requests: write`. On `synchronize` (a new commit), it first removes the `owner-approved` label if present (`gh pr edit --remove-label owner-approved`), so the owner always approves the final version. Then it runs `node scripts/merge-gate.mjs`.
- [ ] **Step 6: Commit** `ci: add risk-tiered merge gate for auto-merge`, push and open the pull request. Expected: `merge-gate` FAILS with `HIGH` (this pull request changes `.github/` and `scripts/`). That's the high-risk path working.
- [ ] **Step 7: [owner] Turn on auto-merge and the gate.** The orchestrator shows each command, then runs it after the owner says yes:
  - `gh label create owner-approved --color 0E8A16 --description "Owner accepts this high-risk pull request"`
  - `gh api -X PATCH repos/aristoprats/foodDataViz -F allow_auto_merge=true -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true`
  - Update the `main` ruleset: add `merge-gate` to the required checks, with no bypass list.

  If `gh` refuses with "Resource not accessible by personal access token", the owner adds **Administration: Read and write** and **Issues: Read and write** to the fine-grained token, then the orchestrator retries.
- [ ] **Step 8: Prove both paths.** The orchestrator turns on auto-merge for this pull request. [owner] add the `owner-approved` label. Expected: `merge-gate` re-runs and passes, then GitHub merges by itself. The low-risk path is proven by the next pull request (P0-T4's guide), which should merge with no label. Delete A-018 once both have happened.

---

## P0-T4: Accounts and keys [owner, with a guide by light]

**Files:**
- Create: `docs/guides/account-setup.md` (written by `implementer-light` from the steps below, in plain language with where to click)

The owner does every step. The orchestrator checks the results without seeing secret values.

- [ ] **Step 1: Supabase.** Sign up at supabase.com (free plan, no card). Create two projects in the free organization: `fooddataviz-staging` and `fooddataviz-prod`, region **East US (Ohio)**. Save each database password in a password manager.
- [ ] **Step 2: In both projects,** under Authentication: turn off "Allow new users to sign up" and keep the Email provider on. Under Users, invite your own email address.
- [ ] **Step 3: Paste in chat** each project's URL and **publishable** key. These aren't secret.
- [ ] **Step 4: Fill `.env`.** The orchestrator creates `.env` from `.env.example` with the public values filled. You open it in Notepad and paste the secret keys and database passwords yourself. GitHub needs none of these: tests run without them.
- [ ] **Step 5: Cloudflare.** Sign up at cloudflare.com (free plan, no card). Then in the repo folder run `npx wrangler login` and `npx supabase login`, and approve each in the browser tab that opens.
- [ ] **Step 6: Orchestrator verifies:** `npx supabase projects list` shows both projects. `npx wrangler whoami` shows the account. A one-line check confirms every `.env` name except `STAGING_SITE_URL` (filled in P0-T8) has a value without printing it. Send yourself a sign-in link from the staging dashboard to confirm email arrives (resolves A-005).
- [ ] **Step 7: Commit** (on branch `docs/p0-account-guide`, own pull request) `docs: add account setup guide for supabase and cloudflare`. **Low risk:** expected to merge by itself once checks pass, with no label. This is the first proof of the low-risk path (P0-T3b Step 8).

---

## Database work packages B1, B2, B3

All database tests live in `tests/db/` and run **locally on PGlite** with `npm run test:db`: no network, no keys. The shared helper `tests/db/db.ts` exports:

- `freshDb(): Promise<PGlite>`: a new in-memory database with `tests/db/supabase-shim.sql` applied, then every file in `supabase/migrations/` in name order. Each test file calls it in `beforeAll`, so files never share data and nothing needs cleaning up.
- `as(db, role: "anon" | "authenticated", userId?: string)`: runs the following queries as that role, with `auth.uid()` returning `userId`. Setup runs as the default `postgres` user.

Tables are owned by `postgres`, and owners skip row-level security, so access tests always run as `anon` or `authenticated`, never as `postgres`.

Migrations reach staging only in B3 (P0-T7 Step 6), after all database tests pass locally: `npx supabase link --project-ref <staging-ref>`, then `npx supabase db push`.

## Work package B1 — `feat/p0-db-tables` (P0-T5) · pull request `db: add tables for places, types, settings, editors and history`

### P0-T5: Tables and their rules, and the local database harness [standard]

**Files:**
- Create: `supabase/migrations/0001_tables.sql`, `tests/db/supabase-shim.sql`, `tests/db/db.ts`, `tests/db/harness.test.ts`, `tests/db/places.test.ts`
- Modify: `package.json` (devDependency `@electric-sql/pglite`)

**Interfaces:**
- Produces: tables `place_types`, `places`, `settings`, `editors`, `change_log` with exactly the columns in [architecture §3](../architecture.md#3-data-model). Types: ids `uuid default gen_random_uuid()`; scores `numeric(2,1)`; `lat`/`lng` `double precision`; `tags text[] not null default '{}'`; `change_log.row_id text`; `change_log.id bigint generated always as identity`; `settings.id int primary key default 1 check (id = 1)`; `editors.user_id uuid primary key references auth.users on delete cascade`, `role text check (role in ('owner','editor'))`; `places.import_key text unique`; `places.source text check (source in ('excel-2023','manual','google-maps','beli'))`; `places.maps_link_kind text check (maps_link_kind in ('place','search'))`; `places.place_type_id uuid not null references place_types`.

- [ ] **Step 1: Write the failing tests.** In `tests/db/harness.test.ts`:
  - `switches role`: after `as(db, "anon")`, `select current_user` returns `anon`.
  - `sets the signed-in user`: after `as(db, "authenticated", "<uuid>")`, `select auth.uid()` returns that uuid.

  In `tests/db/places.test.ts` (as `postgres` for now; access rules come in P0-T7):
  - `rejects a score that is not a half point`: insert with `food_score: 4.3` errors.
  - `rejects a score above 5`: `value_score: 5.5` errors.
  - `accepts 0 and 5 and half points`: `0`, `2.5`, `5` all save.
  - `requires a name`: insert with `name: null` errors.
  - `settings has one row with the v1 weights`: `select * from settings` returns exactly `{ weight_food: 0.45, weight_service: 0.2, weight_value: 0.35, recommended_threshold: 4.5 }`.
  - `place types are seeded in order`: names by `sort_order` equal `["Restaurant","Cocktail bar","Café / coffee shop","Bubble tea / tea shop","Bar","Bakery","Brewery / cidery / distillery","Dessert / ice cream","Food hall","Food truck"]`.
- [ ] **Step 2: Run** `npm run test:db`. Expected: FAIL (`freshDb` not defined).
- [ ] **Step 3: Write the harness.** `supabase-shim.sql` creates only what Supabase adds to Postgres: roles `anon`, `authenticated` (both `nologin`) and `service_role` (`nologin bypassrls`); schema `auth` with table `auth.users (id uuid primary key, email text)`; and `auth.uid()` returning `nullif(current_setting('request.jwt.claim.sub', true), '')::uuid`. `as()` runs `set role` and `set request.jwt.claim.sub`. Nothing else goes in the shim. Anything more means a migration depends on something that should be checked against staging first.
- [ ] **Step 4: Write `0001_tables.sql`:** the tables above, a check that the three weights sum to 1, the settings row, and the 10 place types with slugs (`restaurant`, `cocktail-bar`, `cafe`, `bubble-tea`, `bar`, `bakery`, `brewery`, `dessert`, `food-hall`, `food-truck`). Enable RLS on every table in this file, and `grant all` on every table to `service_role` (new projects grant nothing by default; the secret key, backups and the import use this role).
- [ ] **Step 5: Run** `npm run test:db`. Expected: PASS. `npm run regression` now shows `PASS test:db`.
- [ ] **Step 6: Commit** `db: add tables for places, types, settings, editors and history`

## Work package B2 — `feat/p0-db-history` (P0-T6) · pull request `db: add tag cleaning, row stamps and change history triggers`

### P0-T6: Tag cleaning, who/when stamps and change history [standard]

**Files:**
- Create: `supabase/migrations/0002_triggers.sql`, `tests/db/history.test.ts`
- Modify: `tests/db/places.test.ts`

**Interfaces:**
- Produces: `public.normalize_tags()` and `public.stamp_row()` (BEFORE triggers on `places`), and `public.log_change()` (AFTER trigger on `places`, `place_types`, `settings`; `security definer`, `set search_path = ''`). `change_log.action` is one of `insert`, `update`, `trash`, `restore`, `delete`: `trash` when `deleted_at` goes from empty to set, `restore` for the reverse.

- [ ] **Step 1: Write the failing tests:**
  - `places.test.ts › cleans tags`: insert `tags: [" Coffee", "coffee", "", "Late Night"]` → saved `["coffee", "late night"]`.
  - `places.test.ts › stamps created and updated times`: `created_at` and `updated_at` are set. After an update, `updated_at` is later and `created_at` is unchanged even if the update tries to change it.
  - `history.test.ts › logs an insert`: one `change_log` row with `action: "insert"`, `before: null` and `after.name` equal to the inserted name.
  - `history.test.ts › logs an update with before and after`: change `notes` from `"a"` to `"b"` → newest row has `before.notes = "a"` and `after.notes = "b"`.
  - `history.test.ts › logs trash and restore`: set `deleted_at` → `action: "trash"`. Clear it → `action: "restore"`.
  - `history.test.ts › skips updates that change nothing`: an update setting the same values adds no row.
  - `history.test.ts › logs settings changes`: an update of `recommended_threshold` adds a row with `table_name: "settings"`, `row_id: "1"`. Restore the value afterward.
- [ ] **Step 2: Run** `npm run test:db`. Expected: the new tests FAIL.
- [ ] **Step 3: Write `0002_triggers.sql`.** `normalize_tags`: trim, lowercase, drop empties, remove duplicates, sort. `stamp_row`: on insert set `created_at`, `updated_at` to `now()` and `created_by`, `updated_by` to `auth.uid()`. On update keep the old `created_*` and set `updated_*`. `log_change`: write `table_name`, `row_id` (the row's id as text), `action`, `auth.uid()`, `before` and `after` as `to_jsonb(old/new)`. Skip when `old` equals `new`.
- [ ] **Step 4: Run** `npm run test:db`. Expected: PASS.
- [ ] **Step 5: Commit** `db: add tag cleaning, row stamps and change history triggers`

## Work package B3 — `feat/p0-db-access` (P0-T7) · pull request `db: add access rules, sample data and staging smoke check`

### P0-T7: Security rules, permissions, sample data and the staging smoke check [standard]

**Files:**
- Create: `supabase/migrations/0003_access.sql`, `supabase/seed.sql`, `tests/db/access.test.ts`, `scripts/smoke-staging.mjs`
- Modify: `package.json` (script `smoke:staging` = `node --env-file-if-exists=.env scripts/smoke-staging.mjs`)

**Interfaces:**
- Produces: `public.is_editor() returns boolean` and `public.is_owner() returns boolean` (both `stable security definer`, `set search_path = ''`). The policies and grants below.

- [ ] **Step 1: Write the failing tests** in `access.test.ts`. Setup as `postgres`: one live and one trashed place, a user in `auth.users` added to `editors` as `owner`, and a second user in `auth.users` who isn't an editor. "Owner" below means `as(db, "authenticated", ownerId)`.
  - `public can read live places`: `anon` select finds the live place.
  - `public cannot see trashed places`: `anon` doesn't find the trashed one. The owner does.
  - `public cannot insert, update or delete` (one test each, on `places`, `place_types`, `settings`): each errors or affects 0 rows, and `postgres` confirms nothing changed.
  - `public cannot read history or editors`: `anon` select on `change_log` and `editors` returns an error or no rows.
  - `owner can insert, update and trash a place`: all succeed, and `change_log.changed_by` equals the owner's id.
  - `owner cannot permanently delete`: the owner's delete on `places` errors, and the row still exists.
  - `owner can read history`: the owner's select on `change_log` returns rows.
  - `signed-in non-editor cannot write`: as the second user, insert errors.
- [ ] **Step 2: Run** `npm run test:db`. Expected: FAIL.
- [ ] **Step 3: Write `0003_access.sql`:**
  - `places`: select where `deleted_at is null or is_editor()`. Insert and update only when `is_editor()`. No delete policy.
  - `place_types`: select for all. Insert and update when `is_editor()`.
  - `settings`: select for all. Update when `is_owner()`.
  - `editors`: select own row (`user_id = auth.uid()`).
  - `change_log`: select when `is_editor()`.
  - Grants: `select` on `places`, `place_types`, `settings` to `anon, authenticated`; `insert, update` on `places`, `place_types` to `authenticated`; `update` on `settings` to `authenticated`; `select` on `editors`, `change_log` to `authenticated`. No `delete` grant to anyone.
- [ ] **Step 4: Write `supabase/seed.sql`:** 20 invented places across 3 invented neighborhoods of Minneapolis and Chicago, covering every place type, some unscored, one `avoid`, one `closed`, one trashed. Names start with `Sample`. Add a test `seed loads` in `access.test.ts` that applies `seed.sql` to a fresh database and counts 19 live places as `anon`. Never run the seed against production.
- [ ] **Step 5: Run** `npm run regression`. Expected: PASS. Delete A-017 from `docs/assumptions.md` if the access tests could tell `anon`, owner and non-editor apart as written; if PGlite couldn't, stop and tell the owner (fallback in [testing.md](../testing.md)).
- [ ] **Step 6: Apply to staging and smoke-check.** Push the migrations and seed to staging with `npx supabase db push --include-seed`. Write `scripts/smoke-staging.mjs`: using `STAGING_SUPABASE_URL` and `STAGING_SUPABASE_PUBLISHABLE_KEY` from `.env`, it checks that (1) an anonymous read of `places` returns at least one `Sample` place and (2) an anonymous insert is refused. It prints one `PASS|FAIL <check>` line each and exits 1 on any failure. Run `npm run smoke:staging`. Expected: 2 PASS lines.
- [ ] **Step 7: Commit** `db: add access rules, sample data and staging smoke check`, push and open the pull request. Expected: `regression`, `secrets` and `pr-title` pass, and `merge-gate` waits for the label. Owner approves.
- [ ] **Step 8: Apply to production:** link the prod project, then `npx supabase db push` (no seed). [owner] In the prod SQL editor, run `insert into public.editors (user_id, role) select id, 'owner' from auth.users where email = '<your email>';`. Expected: `select count(*) from editors` returns 1.

---

## Work package C1 — `feat/p0-worker` (P0-T8) · pull request `worker: serve the site with noindex headers and app manifest`

### P0-T8: Worker hosting, installable app shell, two environments [standard]

**Files:**
- Create: `wrangler.jsonc`, `worker/index.ts`, `worker/index.test.ts`, `public/_headers`, `public/robots.txt`, `public/manifest.webmanifest`, `public/icons/icon-192.png`, `public/icons/icon-512.png`
- Modify: `index.html` (link the manifest, add `<meta name="robots" content="noindex">`), `package.json` (scripts `deploy:staging`, `deploy:prod`), `scripts/smoke-staging.mjs` (add the site checks in Step 6)

**Interfaces:**
- Produces: `export default { fetch(request: Request, env: Env): Promise<Response>; scheduled(...) }` in `worker/index.ts`. `interface Env { ASSETS: Fetcher; BACKUPS: KVNamespace; SUPABASE_URL: string; SUPABASE_SECRET_KEY: string }`. Route `/api/health` returns `200 {"ok":true}`.

- [ ] **Step 1: Write the failing tests** in `worker/index.test.ts` (call `worker.fetch` directly with a fake `env` whose `ASSETS.fetch` returns `new Response("app")`):
  - `health returns ok`: `GET /api/health` → 200, JSON `{ ok: true }`, header `X-Robots-Tag: noindex, nofollow`.
  - `unknown api path is 404`: `GET /api/nope` → 404 with the same header.
  - `non-api paths go to the app`: `GET /add?text=x` → body `app` (asset fallback).
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** the router in `worker/index.ts` (`/api/*` handled in code, everything else `env.ASSETS.fetch(request)`). Write `wrangler.jsonc`:
  - `name: "fooddataviz"`, `main: "worker/index.ts"`, a current `compatibility_date`
  - `assets`: `directory: "./dist"`, `binding: "ASSETS"`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`
  - `triggers.crons: ["17 9 * * *"]`
  - a `BACKUPS` KV binding
  - `vars.SUPABASE_URL`
  - an `env.staging` block named `fooddataviz-staging` with its own KV id and URL

  Create both KV namespaces with `npx wrangler kv namespace create`. `public/_headers` sets `X-Robots-Tag: noindex, nofollow` on `/*`. `robots.txt` disallows all. The manifest has `name`/`short_name` `foodDataViz`, `start_url "/"`, `display "standalone"`, the two icons, and `share_target: { action: "/add", method: "GET", params: { title: "title", text: "text", url: "url" } }`.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: [owner] Connect deployments.** In the Cloudflare dashboard, the owner connects the GitHub repo to the `fooddataviz` Worker (production branch `main`, build `npm ci && npm run build`, deploy `npx wrangler deploy`, build variables `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` = prod values) and to `fooddataviz-staging` (non-production branches, deploy `npx wrangler deploy --env staging`, staging build variables). Then add the secret `SUPABASE_SECRET_KEY` to each Worker with `npx wrangler secret put SUPABASE_SECRET_KEY [--env staging]`, pasting the value at the prompt. **If the dashboard can't split branches this way** (A-009 wrong): use a `deploy` job in `checks.yml` with a Cloudflare API token stored as a GitHub secret instead, and record the change in decision 0004.
- [ ] **Step 6: Verify staging:** push the branch, then the owner pastes the staging address into `.env` as `STAGING_SITE_URL` (not secret). Add three checks to `scripts/smoke-staging.mjs`: the home page has the header `X-Robots-Tag: noindex, nofollow`, `/add?text=x` returns the app, and `/api/health` returns `{"ok":true}`. Run `npm run smoke:staging`. Expected: 5 PASS lines. Delete A-009 if confirmed.
- [ ] **Step 7: Commit** `worker: serve the site with noindex headers and app manifest`, then open the pull request. Owner approves.

## Work package C2 — `feat/p0-backup` (P0-T9) · pull request `worker: add daily keep-alive and nightly backup`

### P0-T9: Daily keep-alive and nightly backup [standard]

**Files:**
- Create: `worker/backup.ts`, `worker/backup.test.ts`
- Modify: `worker/index.ts` (`scheduled` calls `runDaily`)

**Interfaces:**
- Produces:
  - `fetchAll(page: (from: number, to: number) => Promise<unknown[]>, pageSize = 1000): Promise<unknown[]>`
  - `backupKey(now: Date): string` → `backup/YYYY-MM-DD` (UTC)
  - `expiredKeys(keys: string[], now: Date, keepDays = 30): string[]`
  - `runDaily(env: Env, now: Date): Promise<void>`: reads `places` (including trash), `place_types`, `settings`, `editors`, `change_log` with the secret key through `fetchAll`. That read is the keep-alive. It then writes one JSON value `{ takenAt, tables: { places: [...], ... } }` to `backupKey(now)` and deletes `expiredKeys`.

- [ ] **Step 1: Write the failing tests:**
  - `fetchAll collects every page`: a fake page function serving 1,005 rows in pages of 1,000 → returns 1,005 rows and calls the page function twice.
  - `backupKey uses the UTC date`: `new Date("2026-12-20T23:30:00-06:00")` → `"backup/2026-12-21"`.
  - `expiredKeys keeps 30 days`: keys `backup/2026-11-19`, `backup/2026-11-20` and `backup/2026-12-20` with now `2026-12-20` → `["backup/2026-11-19"]`. Keys not starting with `backup/` are never returned.
  - `runDaily writes one backup and prunes`: with a fake Supabase (via `fetchAll`'s page function, injected through a module-level factory that tests can replace) and an in-memory KV holding one expired key → KV ends with today's key containing all five tables, and the expired key is gone.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** with `@supabase/supabase-js` `.range(from, to)` as the page function.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS.
- [ ] **Step 5: Verify on staging:** trigger the cron from the Cloudflare dashboard (or `npx wrangler dev --test-scheduled` then `curl localhost:8787/__scheduled`). Expected: `npx wrangler kv key list --binding BACKUPS --env staging` shows today's key. Check its size is well under 25 MB, and delete A-008 if the write worked.
- [ ] **Step 6: Commit** `worker: add daily keep-alive and nightly backup`, push and open the pull request. Owner approves. Expected: production shows the site, and the next day production KV has a backup key. Note the merge date for A-010 (no pause warning within two weeks).

---

## P0-T10: Share-from-Maps spike [standard, then owner] — `spike/p0-share-target`, never merged

Throwaway. No tests, no review. Deploys to staging only. The branch is deleted after findings are recorded.

- [ ] **Step 1: Build** an `/add` page that shows exactly what arrived (`title`, `text`, `url`) and has a "Resolve" button. Build a temporary `/api/resolve-maps-link?text=…` that:
  - finds the first `https://maps.app.goo.gl/…` or `https://www.google.com/maps/…` link in the text
  - follows redirects manually, only to hosts ending `google.com` or `goo.gl`, at most 5 hops
  - returns `{ hops: [...], finalUrl, name, lat, lng, nominatim }`. Name comes from `/place/<name>/`, coordinates from `!3d<lat>!4d<lng>` (else `@lat,lng`), and `nominatim` is the raw reverse-lookup JSON for those coordinates.

  Add a minimal service worker (`public/sw.js`, fetch handler that passes requests through) if Chrome won't offer install without it.
- [ ] **Step 2: [owner] On the Pixel,** open the staging site in Chrome, install it (menu → Add to home screen / Install), then share 10 places from Google Maps to foodDataViz: 3 restaurants, 2 bars, 2 cafés, 1 place outside Minnesota/Illinois, 1 place with very few reviews, 1 permanently closed place. Tap Resolve each time and paste or screenshot the results into chat.
- [ ] **Step 3: Record findings** in `docs/decisions/0005-share-flow-findings.md` on branch `docs/p0-share-findings`: what the share text contains, success rate for name, coordinates and area, any consent pages, Nominatim behavior. Then pick one: (a) design holds, or (b) fallback (name from text plus a Nominatim search). Delete A-001 to A-004 from the assumptions log, or rewrite them if contradicted. Pull request `docs: record share-from-maps spike findings` (high risk, because it adds a decision note). Owner approves.
- [ ] **Step 4: Delete the spike branch** and remove the temporary endpoint from staging by redeploying staging from `main`.

---

## P0-T11: Close the phase [orchestrator + owner]

- [ ] **Step 1:** Re-check free-tier terms (Supabase, Cloudflare Workers and KV, Nominatim, OpenFreeMap, GitHub Pages/Actions). Update decision 0001 if anything changed.
- [ ] **Step 2:** Bring the owner every open assumption that needs them (A-007, A-012, A-013).
- [ ] **Step 3:** Update `docs/testing.md` (map rows now covered). Record how long `npm run regression` takes on the laptop; flag it if over 2 minutes.
- [ ] **Step 4:** [owner] approve, then the orchestrator tags `v0.1.0` on `main` and creates a GitHub release listing the phase's pull requests: `gh release create v0.1.0 --generate-notes`.

**Phase 0 done when:** `main` is protected and green. Staging and production sites serve the app shell with noindex. Both databases have the schema, triggers and rules, with all database tests passing. The owner is the only editor in production. A nightly backup exists in production KV. The share spike's findings are recorded.
