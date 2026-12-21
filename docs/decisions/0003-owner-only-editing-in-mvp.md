# 0003 — Owner-only editing in the MVP

*Status: decided by the owner · 2026-12-20*

## Context

The PRD planned a few invited co-editors in the MVP. The owner uses a Google Pixel. Their friends, the likely co-editors, use iPhones.

## Decision

1. **No co-editors in the MVP** (owner's decision). Only the owner signs in and edits. Everyone else views read-only.
2. **The iPhone Apple Shortcut moves to "Later".** With friends viewing only, no iPhone needs to save places in the MVP. Android sharing and the paste-a-link fallback cover the owner.
3. **The database is still built for several editors.** An `editors` table holds who may write, with just the owner in it. Adding friends later means adding rows and switching invites on, not redesigning.

## Consequences

- Sign-in is a one-time email code for the owner. Supabase's built-in email can send it without extra setup, because the owner is a member of the Supabase organization. New sign-ups are switched off.
- Phase 3 drops "co-editors" and the iPhone guide. Settings drops "manage co-editors" for now.
- When co-editors return, two things need revisiting: sending sign-in emails to non-members (Supabase's built-in email may not do this, so a free email service may be needed) and the iPhone Shortcut.
