# How foodDataViz is built

*Status: draft for owner review · 2026-12-20*

This is the working method for every phase: who does what, how code moves from an idea to the live site, how changes are named, how they're tested, and where guesses get written down. It's meant to work the way a small enterprise team works, so it can grow into one. The reasons are in [decision 0004](decisions/0004-agent-workflow-and-branching.md). Agents get the short version in `CLAUDE.md` (created in Phase 0).

## 1. Roles

| Role | Who | Does |
|---|---|---|
| **Product director** | The owner | Decides product questions, creates accounts, enters secrets, answers the assumptions log, approves each high-risk pull request with the `owner-approved` label (section 3). Never needs to read code. |
| **Orchestrator** | A Claude Code chat session on **Opus 5.5** (design-heavy work: database security, architecture changes, tricky bugs) or **Sonnet 5.5** (routine phases). The owner picks the model when opening the session. | Reads the phase plan, creates the branch, hands each task to a builder agent, runs the reviewer, runs the tests, opens the pull request, explains it in plain language. Writes code itself only for small fixes. |
| **Builder: `implementer`** | Subagent on **Sonnet 5.5** | Writes the code and tests for one plan task, test first. Used for tasks with real logic: database rules, the Worker, matching, UI behavior. |
| **Builder: `implementer-light`** | Subagent on **Haiku 5.5** | Same job for mechanical tasks with fully specified tests: config files, fixtures, small pure functions, docs. |
| **Reviewer: `reviewer`** | Subagent on **Sonnet 5.5**, read-only | Checks each task's change against its plan task, the minimum-code rules (section 5) and the tests. Returns "approve" or a short list of required fixes. |

Each plan task names its builder as **[light]** or **[standard]**. The orchestrator may move a task up to `implementer` if the light builder fails twice.

**Why not a custom-built agent program?** Claude Code's subagents run under the owner's existing Claude plan. A custom orchestrator calling the Claude API would be billed per word processed, which breaks the $0 rule.

## 2. The loop for one task

```mermaid
flowchart LR
    P[Plan task] --> B["Builder writes failing test,<br/>then minimum code"]
    B --> T{Tests pass?}
    T -- no --> B
    T -- yes --> R{Reviewer}
    R -- fixes needed --> B
    R -- approve --> C["Commit on the<br/>feature branch"]
    C --> N[Next task]
```

While building, a builder runs only its own task's tests. When all tasks of a work package are committed, the orchestrator runs the full regression suite once (`npm run regression`, section 6), checks the size budget (section 3), pushes the branch, opens the pull request, turns on auto-merge and posts a plain-language summary for the owner, saying whether the pull request is low or high risk.

## 3. Branches and environments

```mermaid
flowchart LR
    F1["feat/p0-db-tables"] -- "high risk: checks pass,<br/>owner adds label,<br/>auto-merge" --> M[main]
    F2["docs/p0-account-guide"] -- "low risk: checks pass,<br/>auto-merge" --> M
    S["spike/p0-share-target"] -. "never merged,<br/>deleted after" .-> X((findings))
    M -- auto deploy --> PROD["Production<br/>Worker + Supabase prod"]
    F1 -- auto deploy --> STG["Staging<br/>Worker + Supabase staging"]
```

- **`main` is always working and is what the public sees.** No one commits to it directly. GitHub enforces this with a branch rule (set up in Phase 0).
- **One short-lived branch per work package**, named `<type>/p<phase>-<topic>`. Types: `feat` (new behavior), `fix`, `chore` (tooling), `docs`, `test`, `spike` (throwaway experiment, never merged).
- **Every branch goes to `main` through a pull request** that must pass the automated checks (section 6). The pull request description follows a template: what changed and why, plan tasks covered, size, assumptions added or resolved, test evidence, staging link to try it.
- **Pull requests stay small enough for a human to review in 30 minutes.** The budget is about **400 changed lines** of hand-written code and tests (lockfiles, generated files and invented fixture data don't count), **one purpose**, usually one to three plan tasks. Phase plans size each work package to fit. Before opening a pull request the orchestrator checks `git diff --stat main...HEAD`. If the change is over budget, it splits the branch into two pull requests along task lines instead of asking for a long review.
- **Merging is automatic, tiered by risk** ([decision 0004](decisions/0004-agent-workflow-and-branching.md), item 8). The orchestrator turns on GitHub's auto-merge (`gh pr merge --auto --squash`) on every pull request, and GitHub merges once every required check passes. One of those checks, **`merge-gate`**, decides from the list of changed files:

  | Risk | The pull request only… | `merge-gate` passes when |
  |---|---|---|
  | **Low** | adds or changes `docs/guides/`, `docs/testing.md`, `docs/performance.md`, `docs/assumptions.md`, `README.md`, or test files (`tests/`, `*.test.ts`, `*.spec.ts`, `scripts/import_excel/tests/`) | Straight away, so it merges once the other checks pass |
  | **High** | changes anything else: the site, Worker, database, import, `data/sample/`, `.github/`, `.claude/`, `CLAUDE.md`, `package.json`, plans, decisions, PRD, architecture or this doc. Deleting a test file counts as high risk, and so does removing an assumptions row whose "Verify by" is *Owner* | Only once the owner has added the **`owner-approved`** label |

  For a high-risk pull request, the owner reads the plain-language summary, tries the staging link, then adds the label (on a phone: open the pull request in the GitHub app → Labels → `owner-approved`). Any new commit removes the label, so the owner always approves the final version. Low-risk pull requests show up in the owner's GitHub notifications after they merge. A mistake is undone with a revert pull request.
- Merges are "squash" merges: the branch becomes one commit on `main`, named by the pull request title.
- **Agents never** click Merge, merge around a failing check, or add or remove the `owner-approved` label.
- **Two environments**, using the two projects Supabase allows for free:
  - **Staging:** a staging Worker and the staging database. Every push to a feature branch deploys here, with fake data. Database changes are tried here first.
  - **Production:** the production Worker and production database, updated only from `main`.
- **Releases:** each finished phase gets a version tag and a GitHub release listing its pull requests: Phase 0 is `v0.1.0`, Phase 1 `v0.2.0`, and so on. `v1.0.0` is the finished MVP.

**Growing this later:** required reviewers per area (once there's more than one person), more environments, and release branches can all be added without changing the basics.

## 4. Commit messages and pull request titles

Google's Go-style convention: the part of the system, a colon, then a lowercase summary that completes the sentence **"If applied, this commit will …"**.

```
db: add change log trigger for places

Records a before/after copy of every insert, update and delete so
history can't be skipped by app bugs. Plan task P0-T6.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

- **Components:** `web` (the website), `worker`, `db`, `import`, `ci`, `docs`, `tests`, `agents` (agent setup), `repo` (repo-wide setup). Two parts: `web, worker: …`.
- **Subject:** at most 72 characters, no period at the end, starts with a verb (add, fix, remove, rename, update).
- **Body** (optional for tiny changes): why, not how. Name the plan task (`P0-T6`) and any assumption ids (`A-003`).
- **Trailer:** the `Co-Authored-By` line of the model that wrote the change.
- Pull request titles follow the same rule, because the title becomes the commit on `main`. An automated check rejects titles that don't match.

## 5. Minimum required development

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

## 6. Testing

Full strategy and the requirement-to-test map: [testing.md](testing.md). In short:

| Suite | Tool | What it covers | Runs on |
|---|---|---|---|
| Unit | Vitest (TypeScript), pytest (Python import) | Logic with no screen: rating, filters, link parsing, tag and import cleaning | The laptop, no network |
| Database | Vitest + **PGlite** (the real Postgres database engine, packaged to run inside Node) | Security rules, history trigger, tag cleaning, score limits, built from the same migration files production uses | The laptop, no network |
| End-to-end (from Phase 2) | Playwright | Real browser flows on a local copy of the site, with invented sample data: dashboard, filters, shared links, adding a place | The laptop, no network |
| Staging smoke check | A short script | The real staging site and database: public reads work, public writes fail, the health check answers | The laptop, after a database change reaches staging and before a production release |

**The regression suite is one command of plain scripts: `npm run regression`.** It runs every suite above except the smoke check, prints one line per suite plus the names of any failing tests, and writes the full output to `test-results/regression.log` (git-ignored).

- **Running it costs no AI tokens.** The tests are ordinary programs and call no AI. Agents only start the command and read the short summary, and on a failure they read only the failing test's part of the log, never the whole output.
- **It needs nothing but the laptop:** no accounts, keys, Docker or internet connection.
- **GitHub runs an identical copy on every pull request** as a required check, because merges happen without anyone running the tests by hand. That runs on GitHub's free computers (free for public repos), not on Claude, so it costs no tokens either and needs no secrets in GitHub.

Two rules keep the suite growing: every bug fix starts with a test that fails because of the bug, and every finished feature adds at least one end-to-end "golden path" test.

## 7. The assumptions log

[assumptions.md](assumptions.md) is the single list of guesses agents made that nobody has confirmed yet.

- **Add:** any agent that relies on something not settled by the PRD, architecture, decision notes or the owner adds a row in the same commit as the work that relies on it.
- **Remove:** when the owner confirms it or a test proves it, the row is deleted. The commit message says what confirmed it (for example `docs: resolve A-003 after share-target spike`). Git history keeps the record.
- **Contradicted:** if the owner or a test proves it wrong, the orchestrator fixes the affected design or code first, then removes the row.
- The orchestrator brings open rows that need the owner to the owner at the end of each work package, a few at a time.

## 8. Tooling the owner installs

Step-by-step walkthrough: [guides/laptop-setup.md](guides/laptop-setup.md).

| Tool | Why | When |
|---|---|---|
| PowerShell permission to run local scripts | Windows blocks the small scripts that start `npm` and the Python environment | Once, before Node |
| Node.js, current LTS (v26 as of 2026-12-20) | Builds and tests the website and Worker; runs the regression suite | Before Phase 0 |
| Python 3.13 virtual environment (`.venv` in the repo folder) | The one-time Excel import (Phase 1) and its tests | Before Phase 1. Packages come from `scripts/import_excel/requirements.txt`: `pandas`, `openpyxl`, `rapidfuzz`, `httpx`, `python-dotenv`, plus `pytest` and `ruff` for testing and style |
| GitHub CLI | Already installed and signed in | — |

Everything else (Supabase and Cloudflare command-line tools, PGlite, test tools) comes through Node's package manager inside the project, so there's nothing more to install by hand. Phase 2 downloads one test browser for Playwright, and the orchestrator asks first. Docker is **not** needed.
