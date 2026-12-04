// A stand-in for portal's /api/actions/:name, for checking the pages by hand.
// Canned answers by token prefix: ok… success, bad… link_invalid,
// field… invalid_input:line_url, down… 503. For /confirm, ok… is an
// unconfirmed application; okdone… is already confirmed (studentId null,
// doctoral); okalready… confirms with already:true; okapplied… answers
// already_applied. For /status the token names the status: okpending…,
// okunverified…, okchanges…, okchanges_expired…, okprovisioning…, okaccepted…,
// okrejected…, okrejectednote…, okwithdrawn…, okhasaccount…; okwithdraw… is
// pending whose withdraw works; okedit…/okeditline… feed /status/edit
// (okeditexpired… is past its due date); a send_link email starting
// "limit" is rate_limited, "down" is 503. Each call's action name is
// appended to .fake-portal.log. Run: bun scripts/fake-portal.ts
import { appendFileSync } from "node:fs"

const PORT = 3999
const LOG = new URL("../.fake-portal.log", import.meta.url).pathname

function answer(token: string, ok: unknown): Response {
  if (token.startsWith("bad"))
    return Response.json({ error: "link_invalid" }, { status: 400 })
  if (token.startsWith("field"))
    return Response.json({ error: "invalid_input:line_url" }, { status: 400 })
  if (token.startsWith("down"))
    return Response.json({ error: "down" }, { status: 503 })
  if (token.startsWith("ok")) return Response.json(ok)
  return Response.json({ error: "link_invalid" }, { status: 400 })
}

Bun.serve({
  port: PORT,
  async fetch(req) {
    const match = new URL(req.url).pathname.match(/^\/api\/actions\/([a-z_]+)$/)
    if (req.method !== "POST" || !match)
      return new Response("not found", { status: 404 })
    const action = match[1]
    appendFileSync(LOG, `${action}\n`)
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    switch (action) {
      case "get_lab_application_invite":
        // A field… token is a valid invite; only its submit is refused.
        return answer(String(body.token ?? "").replace(/^field/, "ok"), {
          name: "王小明",
          expiresAt: "2026-12-20T20:00:00.000Z",
        })
      case "submit_lab_application":
        return answer(String(body.inviteToken ?? ""), { ok: true })
      case "get_lab_application_for_confirm": {
        const token = String(body.token ?? "")
        return answer(token, {
          chineseName: "王小明",
          firstName: "Xiao-Ming",
          lastName: "Wang",
          studentId: token.startsWith("okdone") ? null : "112550001",
          department: "資訊工程學系",
          requestedStatus: token.startsWith("okdone") ? "doctoral" : "master",
          username: "xmwang",
          phoneLast3: "678",
          confirmed: token.startsWith("okdone"),
        })
      }
      case "confirm_lab_application": {
        const token = String(body.token ?? "")
        if (token.startsWith("okapplied"))
          return Response.json({ ok: false, code: "already_applied" })
        return answer(token, {
          ok: true,
          already: token.startsWith("okalready"),
        })
      }
      case "get_lab_application_status": {
        const token = String(body.token ?? "")
        const kind = token.replace(/\d+$/, "").replace(/^ok/, "")
        const named = (
          [
            "unverified",
            "pending",
            "provisioning",
            "accepted",
            "rejected",
            "withdrawn",
          ] as const
        ).find((s) => kind === s || (s === "pending" && kind === "withdraw"))
        const base = {
          submittedAt: "2026-12-01T06:30:00.000Z",
          verifiedAt: null,
          reviewedAt: null,
          closedAt: null,
          changeRequest: null,
          closure: null,
        }
        if (kind.startsWith("changes")) {
          return answer(token, {
            ...base,
            status: "changes_requested",
            changeRequest: {
              note: "請補上學號",
              dueAt: "2026-12-10T10:00:00.000Z",
              expired: kind === "changes_expired",
            },
          })
        }
        const closure =
          kind === "hasaccount"
            ? { kind: "has_account" }
            : kind === "rejected" || kind === "rejectednote"
              ? {
                  kind: "rejected",
                  note: kind === "rejectednote" ? "名額已滿" : null,
                }
              : kind === "withdrawn"
                ? { kind: "withdrawn" }
                : null
        return answer(token, {
          ...base,
          status:
            kind === "hasaccount" || kind.startsWith("rejected")
              ? "rejected"
              : (named ?? "pending"),
          closure,
        })
      }
      case "withdraw_lab_application":
        return answer(String(body.token ?? ""), {
          ok: true,
          status: "withdrawn",
        })
      case "get_lab_application_for_edit": {
        const token = String(body.token ?? "")
        return answer(token, {
          profile: {
            username: "xmwang",
            chineseName: "王小明",
            firstName: "Xiao-Ming",
            lastName: "Wang",
            studentId: null,
            birthday: "2000-01-02",
            phone: "0912345678",
            nycuEmail: null,
            department: "資訊工程學系",
            lineUrl: token.startsWith("okeditline")
              ? null
              : "https://line.me/ti/p/abc",
            lineId: token.startsWith("okeditline") ? "xm_line" : null,
          },
          requestedStatus: "master",
          changeRequest: {
            note: "請補上學號",
            dueAt: "2026-12-10T10:00:00.000Z",
            expired: token.startsWith("okeditexpired"),
          },
        })
      }
      case "resubmit_lab_application": {
        const token = String(body.token ?? "")
        const profile = (body.profile ?? {}) as Record<string, unknown>
        if (String(profile.lineUrl).includes("bad"))
          return Response.json(
            { error: "invalid_input:line_url" },
            { status: 400 }
          )
        return answer(token, { ok: true, version: 2 })
      }
      case "send_lab_application_link": {
        const email = String(body.email ?? "")
        if (email.startsWith("limit"))
          return Response.json({ error: "rate_limited" }, { status: 429 })
        if (email.startsWith("down"))
          return Response.json({ error: "down" }, { status: 503 })
        return Response.json({ ok: true })
      }
      default:
        return Response.json({ error: "not_implemented" }, { status: 404 })
    }
  },
})
console.log(`fake portal on :${PORT}`)
