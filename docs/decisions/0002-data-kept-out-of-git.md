# 0002 — Place data is kept out of git

*Status: decided by the owner · 2026-12-20*

## Context

The owner asked whether everything could run on GitHub alone, or with the data file in their existing Google Drive or OneDrive. All options cost $0.

## Decision

**Place data lives in Supabase, never in the git repo.** The site still shows all places to anyone with the link, as the PRD requires. What stays private is the edit history, trash and backups, plus the owner's spreadsheet and import working files.

## Options considered

| Option | How it would work | Why not |
|---|---|---|
| **GitHub only** | Site on GitHub Pages, places as data files in the repo, phone saves by committing through GitHub with a repo-only token. A GitHub job fills in locations after each save. | **Every version of every place and note would be permanently public in git history.** Deleting or rewording a note wouldn't remove the old text. Copies made by archive services survive even if the repo is deleted. GitHub's free plan only hosts sites from public repos. |
| **Google Drive** | Site reads a public Drive file through Google's API with a free key. The phone saves after a Google sign-in. | Needs a Google Cloud project for sign-in. Drive keeps file versions for only 30 days or 100 versions, so history would have to be built by hand. The short-link problem would need a GitHub job holding Google credentials. More moving parts than either other option, with weaker history. |
| **OneDrive** | Similar to Drive | Anonymous OneDrive links are unreliable for a website to read. Same history and sign-in drawbacks. |
| **Supabase + Cloudflare Worker** | See [architecture](../architecture.md) | **Chosen.** Data stays out of git, real change history in the database, location filled in before saving, easy to add co-editors later. Costs two free accounts and a daily keep-alive, which the Worker handles. |

## Consequences

- The repo stays code-only plus a small fake sample in `data/sample/`.
- The real spreadsheet and all import outputs stay in the git-ignored `data/private/`.
- All data reading and writing in the app goes through one module, so a storage change later would be contained.
