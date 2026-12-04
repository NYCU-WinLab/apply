import { logs, SeverityNumber } from "@opentelemetry/api-logs"
import { redact, stripQuery } from "@/lib/scrub"

/** The record emitErrorLog sends: the message and every string attribute
 * pass through `redact`, so a ?token= can never reach the exporter. */
export function errorLogRecord(
  error: unknown,
  attributes: Record<string, string | number | boolean | undefined>
) {
  const scrubbed = Object.fromEntries(
    Object.entries({
      ...attributes,
      "exception.type": error instanceof Error ? error.name : typeof error,
    }).map(([key, value]) => [key, redact(value) as typeof value])
  )
  return {
    severityNumber: SeverityNumber.ERROR,
    severityText: "ERROR",
    body: redact(
      error instanceof Error ? error.message : String(error)
    ) as string,
    attributes: scrubbed,
  }
}

/** An error as a log record; a no-op until instrumentation registers.
 * Attributes are ids, names and counts only, never applicant content. */
export function emitErrorLog(
  error: unknown,
  attributes: Record<string, string | number | boolean | undefined>
) {
  logs.getLogger("apply").emit(errorLogRecord(error, attributes))
}

/** Log attributes of a server error. Next hands over the path without its
 * query; the strip is a second guard so a token can never reach a log. */
export function requestErrorAttributes(
  error: unknown,
  request: Readonly<{ path: string; method: string }>,
  context: Readonly<{ routeType: string; routePath: string }>
) {
  return {
    "http.route": context.routePath,
    "url.path": stripQuery(request.path),
    "http.request.method": request.method,
    "next.route_type": context.routeType,
  }
}
