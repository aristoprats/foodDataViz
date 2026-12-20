# Starter prompt: plan and architecture session

Paste everything below the line into a new session opened in this repo.

---

You're continuing the foodDataViz project: a personal dashboard of restaurants, bars and other food spots. I'm the product director and won't write code. You write and maintain the code, explain decisions in plain language (define any jargon), and point out weak spots and usability issues even when I haven't asked. Make technical choices yourself and explain them. Keep product choices with me.

**Read first:** `docs/PRD.md` (approved requirements) and `docs/file-structure.md` (planned repo layout). Don't reopen decisions those docs already settle. The PRD's tech table is the starting point. Challenge an item only if you find a concrete problem, such as a free-tier term that has changed, and explain why.

**This session's goal: planning and architecture only. No app code, scaffolding, or dependency installs.** Deliver:
1. `docs/architecture.md`: how the pieces fit together (browser app, Supabase, Cloudflare Pages and Functions, OpenStreetMap lookups, the share-from-Google-Maps flow on Android and iPhone), with a simple diagram. Cover the data model (tables, the change-history mechanism, security rules: public read, editors write) and where each PRD requirement lives.
2. `docs/decisions/0001-stack.md` and any other decision notes worth recording.
3. A step-by-step implementation plan for **Phase 0 (foundations)** and **Phase 1 (Excel migration)**, broken into small, testable tasks, each with a "done when" check.
4. Commit the docs once I approve them.

**Facts settled since the PRD:**
- GitHub repo `aristoprats/foodDataViz` is public and pushed. Real data never enters git.
- **I don't have Supabase or Cloudflare accounts yet.** The plan needs a short, plain-language step where I create them myself, plus what to hand you afterward and how. Secrets must never be pasted into the repo.
- **Place lookup for the 747 spreadsheet places: use free OpenStreetMap first** (Nominatim/Photon, within their usage policies), with a review list for misses. Google Places stays an optional later fallback. New places come in through Google Maps links.
- The v1 spreadsheet is on my laptop and will go into the git-ignored `data/private/`. The PRD's "v1 spreadsheet facts" section describes its structure.
- Budget is $0/month. Before relying on free-tier terms (Supabase idle pause, backups, Cloudflare limits, Nominatim policy), check that they're current and flag any changes.

**Still open, to settle with me during this session:**
- The starting list of place types (draft one from the spreadsheet's tags for me to edit).
- Whether to verify the share-from-Maps flow early with a throwaway test before Phase 3 depends on it. Give me your recommendation.

Start by summarizing what you read in about 150 words, ask me anything you need in small groups, and then propose the architecture.
