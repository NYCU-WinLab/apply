import type { Context } from "@opentelemetry/api"
import type {
  ReadableSpan,
  Span,
  SpanProcessor,
} from "@opentelemetry/sdk-trace-base"

/** Drops the query string and fragment from a URL, path or span name such as
 * `GET /confirm?token=abc`; every whitespace-separated word is cut at its
 * first `?` or `#`. */
export function stripQuery(value: string): string {
  return value.replace(/[?#]\S*/g, "")
}

// Next 16 puts the request URL, query included, in `http.target` (the
// handleRequest span) and in `http.url` plus `next.span_name` and the span
// name `fetch <method> <url>` (fetch spans); the semantic-convention names are
// covered for any other instrumentation.
const URL_KEYS = [
  "http.target",
  "http.url",
  "url.full",
  "url.path",
  "next.span_name",
]
const DROPPED_KEYS = ["url.query"]

// Any other string that still carries a token (an error message, an event).
const TOKEN = /([?&;]|\b)token=[^&\s#"']*/gi

export function redact(value: unknown): unknown {
  return typeof value === "string"
    ? value.replace(TOKEN, "$1token=REDACTED")
    : value
}

/** Redacts every string inside plain objects and arrays (status, links). */
function redactDeep(value: unknown): unknown {
  if (typeof value === "string") return redact(value)
  if (Array.isArray(value)) return value.map(redactDeep)
  if (value && typeof value === "object") {
    const proto = Object.getPrototypeOf(value)
    if (proto === Object.prototype || proto === null)
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, redactDeep(v)])
      )
  }
  return value
}

function scrubAttributes(attributes: ReadableSpan["attributes"]) {
  const out: ReadableSpan["attributes"] = {}
  for (const [key, value] of Object.entries(attributes)) {
    if (DROPPED_KEYS.includes(key)) continue
    if (typeof value === "string")
      out[key] = URL_KEYS.includes(key)
        ? redact(stripQuery(value))
        : (redact(value) as string)
    else if (Array.isArray(value)) out[key] = value.map(redact) as typeof value
    else out[key] = value
  }
  return out
}

/** Hands the exporting processor a view of each ended span with the query
 * stripped from its name and URL attributes, so a `?token=` never leaves the
 * process. The span itself is not touched. */
export class ScrubQueryProcessor implements SpanProcessor {
  constructor(private readonly inner: SpanProcessor) {}

  onStart(span: Span, parentContext: Context) {
    this.inner.onStart(span, parentContext)
  }

  onEnd(span: ReadableSpan) {
    const scrubbed = {
      name: redact(stripQuery(span.name)) as string,
      attributes: scrubAttributes(span.attributes),
      events: span.events.map((event) => ({
        ...event,
        attributes: event.attributes && scrubAttributes(event.attributes),
      })),
    }
    const view = new Proxy(span, {
      get(target, prop) {
        if (prop in scrubbed) return scrubbed[prop as keyof typeof scrubbed]
        const value = Reflect.get(target, prop, target)
        if (prop === "status" || prop === "links") return redactDeep(value)
        return typeof value === "function" ? value.bind(target) : value
      },
    })
    this.inner.onEnd(view)
  }

  forceFlush() {
    return this.inner.forceFlush()
  }

  shutdown() {
    return this.inner.shutdown()
  }
}
