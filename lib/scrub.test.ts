import { describe, expect, test } from "bun:test"
import type { ReadableSpan, SpanProcessor } from "@opentelemetry/sdk-trace-base"

import { requestErrorAttributes } from "@/lib/otel"
import { ScrubQueryProcessor, stripQuery } from "@/lib/scrub"

describe("stripQuery", () => {
  test("path", () => expect(stripQuery("/invite?token=abc")).toBe("/invite"))
  test("url with fragment", () =>
    expect(stripQuery("https://apply.winlab.tw/status?token=abc#x")).toBe(
      "https://apply.winlab.tw/status"
    ))
  test("span name with fetch url", () =>
    expect(stripQuery("fetch POST https://p/x?token=a&b=c")).toBe(
      "fetch POST https://p/x"
    ))
  test("no query is unchanged", () =>
    expect(stripQuery("GET /invite")).toBe("GET /invite"))
})

function run(span: Partial<ReadableSpan>) {
  let seen: ReadableSpan | undefined
  const inner = {
    onStart() {},
    onEnd(s: ReadableSpan) {
      seen = s
    },
    forceFlush: async () => {},
    shutdown: async () => {},
  } as SpanProcessor
  new ScrubQueryProcessor(inner).onEnd(span as ReadableSpan)
  return seen!
}

describe("ScrubQueryProcessor", () => {
  test("inner processor gets a query-free span, status kept", () => {
    const original = {
      name: "GET /confirm?token=abc",
      attributes: {
        "http.target": "/confirm?token=abc",
        "url.full": "https://a/confirm?token=abc",
        "url.query": "token=abc",
        "http.status_code": 200,
      },
      events: [],
    }
    const seen = run(original)
    expect(seen.name).toBe("GET /confirm")
    expect(seen.attributes["http.target"]).toBe("/confirm")
    expect(seen.attributes["url.full"]).toBe("https://a/confirm")
    expect("url.query" in seen.attributes).toBe(false)
    expect(seen.attributes["http.status_code"]).toBe(200)
    expect(original.name).toBe("GET /confirm?token=abc")
  })

  test("scrubs the Next fetch span: name, http.url, next.span_name", () => {
    const seen = run({
      name: "fetch GET https://p/x?token=abc",
      attributes: {
        "http.url": "https://p/x?token=abc",
        "next.span_name": "fetch GET https://p/x?token=abc",
        "next.route": "/status",
      },
      events: [],
    })
    expect(seen.name).toBe("fetch GET https://p/x")
    expect(seen.attributes["http.url"]).toBe("https://p/x")
    expect(seen.attributes["next.span_name"]).toBe("fetch GET https://p/x")
    expect(seen.attributes["next.route"]).toBe("/status")
  })

  test("redacts a token elsewhere (other attributes, events)", () => {
    const seen = run({
      name: "x",
      attributes: { "exception.message": "failed /status?token=abc here" },
      events: [
        {
          name: "exception",
          time: [0, 0],
          attributes: { "exception.message": "GET /invite?token=zzz" },
        },
      ],
    })
    expect(JSON.stringify(seen.attributes)).not.toContain("abc")
    expect(JSON.stringify(seen.events)).not.toContain("zzz")
  })

  test("other span members and methods pass through", () => {
    const seen = run({
      name: "n",
      attributes: {},
      events: [],
      kind: 1,
      spanContext: function (this: { kind: number }) {
        return { k: this.kind }
      } as never,
    })
    expect(seen.kind).toBe(1)
    expect(seen.spanContext()).toEqual({ k: 1 } as never)
  })
})

test("onRequestError attributes carry the path without a query", () => {
  const attrs = requestErrorAttributes(
    new Error("x"),
    { path: "/status?token=abc", method: "GET" },
    { routeType: "render", routePath: "/status" }
  )
  expect(attrs["url.path"]).toBe("/status")
})
