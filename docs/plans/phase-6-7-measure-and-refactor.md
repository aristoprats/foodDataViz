# Phases 6 and 7 — Measure, then refactor and optimize (outline)

*Status: outline for owner review · 2026-12-20. The step-by-step task plan is written when Phase 5 ends, against the code that exists then.*

These two phases come straight after the MVP (`v1.0.0`, end of Phase 5) and before anything in the PRD's "Later" list.

**Why measure first:** a baseline shows where effort pays off. It also lets every refactor prove it made things faster, or at least no slower.

**Ground rules, same as the rest of the project:**

- **Measurements are local scripts** (`npm run perf`), run on the owner's laptop. Running them costs no AI tokens. Agents start them and read the summary table.
- **No analytics** (PRD §9). So there's no data from real visitors. Speed is measured in the lab: on the laptop with phone-like slowdowns, and by the owner on the Pixel. The free tiers are watched through Cloudflare's and Supabase's own usage pages.
- **Results hold no personal data**, only timings, sizes and counts, so they're committed to `docs/performance.md` (created in Phase 6), one dated column per measurement run.

## Phase 6 — Performance baseline (`v1.1.0`)

**Delivers:**

1. `scripts/perf/`, run by `npm run perf`: measures K1–K4, K6, K7 and K10 below and prints one line per KPI: value, target, met or missed.
2. `scripts/perf/make-places.mjs`: a generator for 5,000 invented places, the PRD's scale target. Speed tests run against a local build loaded with this data, and against production with the real list (read-only).
3. `docs/performance.md`: the KPI definitions and the first results column.
4. A ranked list of misses for Phase 7, which the owner approves.

**Tools** (all free, installed through the project's own package manager): Lighthouse (Google's page-speed tool, run locally), Playwright (already used for browser tests), the build's size report, `knip` (finds unused code, files and packages) and `npm audit` (known security issues in packages).

### The KPIs

Targets marked *proposed* are first guesses. Phase 6 confirms them against the baseline, and the owner approves them.

| # | KPI | Target | How it's measured |
|---|---|---|---|
| | **How fast it feels** | | |
| K1 | First load on a phone: time until the table shows places | ≤ 3 s (PRD §9) | Lighthouse's phone preset (a mid-range phone on a slow 4G connection), median of 5 runs against production |
| K2 | Filter response: time from changing a filter to the table and map updating, at 5,000 places | ≤ 100 ms (PRD §9) | Playwright script with the processor slowed 4× to act like a phone, median and slowest of 20 filter changes |
| K3 | Tap response: delay between a tap and the screen reacting ("Interaction to Next Paint") | ≤ 200 ms (Google's "good" threshold) | Playwright, same slowed setup, on the dashboard's main controls |
| K4 | Add-from-share: time from the share tap to the form showing name and area | ≤ 3 s (PRD §9) | Script timing the Maps link helper on production with 10 fixed links to well-known businesses (not taken from the owner's list), plus the page's own load time |
| K5 | Typical add, start to Save | ≤ 30 s, no typing (PRD §3) | The owner times 5 real adds on the Pixel. The only manual KPI |
| | **How much it downloads** | | |
| K6 | Code downloaded on the first visit (compressed JavaScript before the map loads) | ≤ 350 KB, *proposed* | The build's size report |
| K7 | Place data downloaded on load | ≤ 1 MB at the real list's size (PRD §13). Reported at 5,000 places | Script against the local build and production |
| | **Staying at $0** | | |
| K8 | Free-tier use: Worker requests per day, KV writes per day, database size, data transfer per month | Each under 50% of its free limit, *proposed* | Cloudflare and Supabase usage pages, read monthly. Resolves A-007 |
| K9 | Nightly backups | 30 of the last 30 days present | `wrangler kv key list` on production |
| | **Code health** (feeds Phase 7) | | |
| K10 | Regression suite: run time and flaky tests (tests that sometimes fail with no change) | ≤ 2 min, 0 flaky | `npm run regression` run 5 times |
| K11 | Unused code and risky packages | 0 unused files, exports or packages. 0 high-severity package issues | `knip`, `npm audit` |
| | **The agent build process** (the project's learning goal) | | |
| K12 | Pull request size, time from opening to merge, and bug-fix pull requests per phase | Recorded, no target | Script reading GitHub history through `gh` |

**Phase 6 done when:** `npm run perf` runs locally, `docs/performance.md` holds the baseline with every KPI marked met or missed, and the owner has approved the targets and the ranked Phase 7 list.

## Phase 7 — Refactor and optimize (`v1.2.0`)

**Goal:** code that's easier to change and at least as fast, with no change in what the product does.

**Inputs:** the Phase 6 misses, plus a survey of the code: unused code and packages (K11), duplicated logic, very long files (over about 300 lines), screens that hold logic that belongs in `src/lib/` ([file-structure conventions](../file-structure.md#conventions)), workarounds recorded in the assumptions log, outdated packages, and docs that no longer match the code.

**Rules:**

1. **Behavior doesn't change.** The regression suite passes before and after every pull request. A test changes only if it checked internal details (development-process §5, rule 7), and the pull request says so.
2. **Refactors, optimizations and features never share a pull request.** Phase 7 adds no features.
3. **Every optimization pull request shows its KPI before and after,** from `npm run perf`.
4. **The same 30-minute review budget** applies (development-process §3).
5. **The orchestrator runs on Opus 5.5,** because this is design-heavy work (development-process §1).

**Order:**

1. Delete unused code, files and packages.
2. Refactor, starting with the areas changed most often in phases 0–5 (from git history), because cleaning those pays back first.
3. Fix KPI misses, worst first.
4. Run `npm run perf` again and record the final column in `docs/performance.md`.

**Phase 7 done when:** every KPI is met or the owner has accepted the gap in a decision note, `knip` reports nothing unused, the regression suite is green, and `v1.2.0` is tagged.
