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
2. **GitHub Flow:** `main` is protected and always deployable. Short-lived `<type>/p<phase>-<topic>` branches go through pull requests with required checks. Squash merges. The owner merges as acceptance. Each phase ends with a version tag.
3. **Two environments:** staging (feature branches, fake data, the second free Supabase project) and production (`main`).
4. **Go-style commit and pull request titles**, enforced on pull request titles by an automated check.
5. **Assumptions log** at `docs/assumptions.md`, with rows deleted once confirmed.
6. **The regression suite is every automated test, run by one local command** (`npm run regression`). It needs no network, accounts or Docker: database tests run on PGlite, Postgres packaged to run inside Node, and browser tests use a local copy of the site with invented data. GitHub runs the same command as the required check on every pull request. A short staging smoke script backs up the database tests against the real Supabase. Bug fixes start with a failing test, and features add golden-path browser tests.
7. **Small changes:** agents make each file change in one write where they can, every commit is one complete change that passes the suite, and pull requests stay within about 400 changed lines with one purpose, so a human could review one in 30 minutes. Details in [development-process.md §3 and §5](../development-process.md).

## Alternatives considered

| Option | Why not |
|---|---|
| A custom orchestrator built on the Claude API or Agent SDK | Billed per word processed, which breaks the $0 rule. Claude Code subagents run under the owner's existing plan. |
| Git Flow (`develop`, `release/*`, `hotfix/*` branches) | Built for scheduled releases of installed software. For a website that deploys continuously, it adds branches without adding safety. |
| Trunk-based development (commit to `main` behind feature flags) | The owner explicitly wants work kept out of `main` until accepted. |
| Required reviewer approval on pull requests | GitHub doesn't let an account approve its own pull request, and agents push through the owner's account. The owner's merge is the acceptance step. Add required reviewers when there's a second person. |
| Supabase's own local database for testing | Needs Docker on Windows: a heavy install for one person. PGlite gives the same Postgres engine with nothing to install. |
| Database tests against the staging project | Needs the network and staging keys stored in GitHub, and tests can collide with each other's data. Kept only as the fallback if PGlite falls short (A-017), and as the smoke check. |
| Agents running and reading full test output | Spends tokens on every run. The local script prints a one-line summary per suite instead. |

## Consequences

- Both free Supabase projects are used, staging and production. Both need the keep-alive ping, which the Worker timer does.
- Agents never merge their own pull requests and never commit to `main`.
- More, smaller pull requests: Phase 0 has nine instead of five, and Phase 1 six instead of three. Each takes the owner less time to accept.
- GitHub holds no secrets for testing.
- `CLAUDE.md` holds the agent version of these rules. It's created in Phase 0 Task 1.
