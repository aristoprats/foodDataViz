# 0004 — Agent workflow, branching and environments

*Status: proposed · 2026-12-20*

## Context

The owner asked for:

- an agentic build loop: orchestrator chats on Opus 5.5 or Sonnet 5.5 that hand code writing to cheaper models
- feature branches instead of building in `main`, in a form that would extend to an enterprise team
- one consolidated log of agent assumptions
- a regression test suite that runs as local scripts, with no AI tokens spent running it
- Go-style commit messages
- minimum-code development
- agents that write each file change in one block, atomic commits, and pull requests a human can review in 30 minutes

## Decision

1. **Claude Code sessions as orchestrators, Claude Code subagents as builders and reviewer** (`.claude/agents/`): `implementer` on Sonnet 5.5, `implementer-light` on Haiku 5.5, `reviewer` on Sonnet 5.5, read-only. Details in [development-process.md](../development-process.md).
2. **GitHub Flow:** `main` is protected and always deployable. Short-lived `<type>/p<phase>-<topic>` branches go through pull requests with required checks. Squash merges. Merging is risk-tiered (item 8). Each phase ends with a version tag.
3. **Two environments:** staging (feature branches, fake data, the second free Supabase project) and production (`main`).
4. **Go-style commit and pull request titles**, enforced on pull request titles by an automated check.
5. **Assumptions log** at `docs/assumptions.md`, with rows deleted once confirmed.
6. **The regression suite is every automated test, run by one local command** (`npm run regression`). It needs no network, accounts or Docker: database tests run on PGlite, Postgres packaged to run inside Node, and browser tests use a local copy of the site with invented data. GitHub runs the same command as the required check on every pull request. A short staging smoke script backs up the database tests against the real Supabase. Bug fixes start with a failing test, and features add golden-path browser tests.
7. **Small changes:** agents make each file change in one write where they can, every commit is one complete change that passes the suite, and pull requests stay within about 400 changed lines with one purpose, so a human could review one in 30 minutes. Details in [development-process.md §3 and §5](../development-process.md).
8. **Risk-tiered automatic merging** (owner decision, 2026-12-20, to practice letting agents run further on their own). Every pull request has GitHub's auto-merge turned on, and a required `merge-gate` check decides whether it may merge. **Low risk** means the pull request only adds or changes owner guides, the testing and performance docs, the assumptions log or the README, or adds or changes tests. Those merge by themselves once every check passes. **Anything else is high risk:** the site, Worker, database, import, sample data, automated checks, agent rules, plans, decisions or PRD. Those wait until the owner adds the `owner-approved` label, and a new commit removes the label. Details in [development-process.md §3](../development-process.md#3-branches-and-environments).

## Alternatives considered

| Option | Why not |
|---|---|
| A custom orchestrator built on the Claude API or Agent SDK | Billed per word processed, which breaks the $0 rule. Claude Code subagents run under the owner's existing plan. |
| Git Flow (`develop`, `release/*`, `hotfix/*` branches) | Built for scheduled releases of installed software. For a website that deploys continuously, it adds branches without adding safety. |
| Trunk-based development (commit to `main` behind feature flags) | The owner explicitly wants work kept out of `main` until accepted. |
| Required reviewer approval on pull requests | GitHub doesn't let an account approve its own pull request, and agents push through the owner's account. The owner's label is the acceptance step for high-risk changes. Add required reviewers when there's a second person. |
| The owner merges every pull request | Safest, but slower, and it practices less agent autonomy than the owner wants. Low-risk changes can't break the live site. |
| Auto-merge everything once checks pass | Anything merged deploys to production at once, so a change to the site, database or safeguards would go live without a human seeing it. |
| The orchestrator decides the risk level | It's the agent grading its own work. The gate decides from the list of changed files, in code with its own tests. |
| Supabase's own local database for testing | Needs Docker on Windows: a heavy install for one person. PGlite gives the same Postgres engine with nothing to install. |
| Database tests against the staging project | Needs the network and staging keys stored in GitHub, and tests can collide with each other's data. Kept only as the fallback if PGlite falls short (A-017), and as the smoke check. |
| Agents running and reading full test output | Spends tokens on every run. The local script prints a one-line summary per suite instead. |

## Consequences

- Both free Supabase projects are used, staging and production. Both need the keep-alive ping, which the Worker timer does.
- Agents never commit to `main`, never click Merge, never merge around a failing check, and never add or remove the `owner-approved` label. They only turn on auto-merge.
- The gate protects against agent mistakes, not against a deliberate one. Agents act through the owner's GitHub account, so they could technically add the label. The rule above, the reviewer and the owner's GitHub notifications are the protection there.
- Before work package A3 of Phase 0 builds the gate, the owner merges by hand.
- More, smaller pull requests: Phase 0 has ten instead of five, and Phase 1 six instead of three. Each is quicker to accept, and low-risk ones merge by themselves.
- GitHub holds no secrets for testing.
- `CLAUDE.md` holds the agent version of these rules. It's created in Phase 0 Task 1.
