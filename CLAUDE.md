@AGENTS.md

# WinLab Apply

apply.winlab.tw: the site where an invited applicant applies for a WinLab account. Invite only; there is no sign-in. The site talks to the portal only through `lib/portal.ts`.

## Rules

- **Only `lib/portal.ts` calls the portal.** It reads `PORTAL_URL` and `APPLY_SERVICE_KEY` from the environment. A network error, 401, 403, 404, 429 without an applicant code, or 5xx shows 「暫時無法處理，請稍後再試」 and logs an error; never show the portal's raw message. A 400 whose `error` is not a known code counts as unavailable.
- **The token lives only in the query string** (`?token=`), never in a path. GET only renders; a token is spent only by a POST from a button, and rides in a hidden field.
- **`/status?token=` POST** sets cookie `apply_status` (`HttpOnly; Secure; SameSite=Lax; Path=/status; Max-Age=900`) and answers 303 to `/status`. The cookie is the only session state.
- **Every response** sends `Referrer-Policy: no-referrer`. `/invite`, `/confirm` and `/status` (and below) send `Cache-Control: no-store`. No third-party scripts; fonts come from `next/font`.
- **`/` never calls the portal**, and nothing secret or unique is generated at startup: Carrel snapshots the process after the first `GET /`.
- **Spans carry ids and counts only**, never the query string or applicant content (names, emails, phone, profile values).
- **Site text is Traditional Chinese only.** Code comments, docs and commits are English.
- **Design** comes from ui.winlab.tw (`bunx shadcn@latest add @winlab/<item>`); its DESIGN.md is the rulebook and `bun run tokens:check` enforces the token part. Do not hand-write a component that ui.winlab.tw has.
- No database, auth library, action registry, MCP or release notes here.

## Verify

`bun run typecheck && bun run lint && bun run format:check && bun run tokens:check && bun test && bun run build`
