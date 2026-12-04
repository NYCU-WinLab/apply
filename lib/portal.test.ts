import { afterEach, describe, expect, test } from "bun:test"
import { logs } from "@opentelemetry/api-logs"
import { createPortal, portal as envPortal } from "@/lib/portal"

type Record_ = { attributes?: Record<string, unknown> }
const records: Record_[] = []
logs.setGlobalLoggerProvider({
  getLogger: () => ({
    enabled: () => true,
    emit: (r: Record_) => void records.push(r),
  }),
})
afterEach(() => (records.length = 0))

const token = "t".repeat(24)
const json = (body: unknown, status = 200) => Response.json(body, { status })

function setup(respond: (req: Request) => Response | Promise<Response>) {
  const calls: Request[] = []
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init)
    calls.push(req)
    return respond(req)
  }) as typeof globalThis.fetch
  return {
    calls,
    portal: createPortal({
      url: "https://portal.test",
      key: "wsk_test",
      fetch,
      timeoutMs: 50,
    }),
  }
}

describe("portal client", () => {
  test("posts the input as the JSON body with the bearer key", async () => {
    const value = { name: "王小明", expiresAt: "2026-12-10T00:00:00Z" }
    const { portal, calls } = setup(() => json(value))
    expect(await portal.getInvite({ token })).toEqual({ ok: true, value })
    const req = calls[0]
    expect(req.url).toBe(
      "https://portal.test/api/actions/get_lab_application_invite"
    )
    expect(req.method).toBe("POST")
    expect(req.headers.get("authorization")).toBe("Bearer wsk_test")
    expect(req.headers.get("content-type")).toBe("application/json")
    expect(await req.text()).toBe(JSON.stringify({ token }))
  })

  test("maps a 400 code and field", async () => {
    let body = { error: "invalid_input:line_url" }
    const { portal } = setup(() => json(body, 400))
    expect(await portal.getInvite({ token })).toEqual({
      ok: false,
      refusal: { code: "invalid_input", field: "line_url" },
    })
    body = { error: "link_invalid" }
    expect(await portal.getInvite({ token })).toEqual({
      ok: false,
      refusal: { code: "link_invalid" },
    })
  })

  test("a 200 ok:false from confirm is a value", async () => {
    const value = { ok: false, code: "already_applied" } as const
    const { portal } = setup(() => json(value))
    expect(await portal.confirm({ token })).toEqual({ ok: true, value })
  })

  const unavailable = [
    [
      "unknown 400",
      () => json({ error: "Invalid input: expected string" }, 400),
    ],
    ["a non-JSON 400", () => new Response("nope", { status: 400 })],
    ["401", () => json({ error: "bad key" }, 401)],
    ["403", () => json({ error: "no" }, 403)],
    ["404", () => json({ error: "missing" }, 404)],
    ["429", () => json({ error: "rate limited" }, 429)],
    ["500", () => json({ error: "boom" }, 500)],
    [
      "a 200 with an HTML body",
      () => new Response("<html>bad gateway</html>", { status: 200 }),
    ],
    [
      "a thrown fetch",
      () => {
        throw new TypeError("network down")
      },
    ],
  ] as const
  for (const [name, respond] of unavailable) {
    test(`${name} is unavailable and logs once without input`, async () => {
      const { portal } = setup(respond)
      const result = await portal.sendLink({ email: "secret@example.com" })
      expect(result).toEqual({ ok: false, unavailable: true })
      expect(records).toHaveLength(1)
      const attrs = records[0].attributes!
      expect(attrs.action).toBe("send_lab_application_link")
      expect(attrs.status !== undefined || attrs.kind !== undefined).toBe(true)
      expect(JSON.stringify(records[0])).not.toContain("secret@example.com")
    })
  }

  test("never puts the token in the URL", async () => {
    const { portal, calls } = setup(() =>
      json({ ok: true, status: "withdrawn" })
    )
    await portal.withdraw({ token })
    expect(calls[0].url).not.toContain("?")
    expect(calls[0].url).not.toContain(token)
  })

  test("times out", async () => {
    const { portal } = setup(
      (req) =>
        new Promise<Response>((_, reject) =>
          req.signal.addEventListener("abort", () => reject(req.signal.reason))
        )
    )
    expect(await portal.getStatus({ token })).toEqual({
      ok: false,
      unavailable: true,
    })
    expect(records).toHaveLength(1)
  })

  test("the env portal names a missing variable only when used", () => {
    const saved = process.env.PORTAL_URL
    delete process.env.PORTAL_URL
    expect(() => envPortal.getInvite({ token })).toThrow("PORTAL_URL")
    if (saved) process.env.PORTAL_URL = saved
  })
})
