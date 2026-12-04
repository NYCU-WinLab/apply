import { logs, SeverityNumber } from "@opentelemetry/api-logs"
import { stripQuery } from "@/lib/scrub"

const logger = logs.getLogger("apply")

/** An error as a log record; a no-op until instrumentation registers.
 * Attributes are ids, names and counts only, never applicant content. */
export function emitErrorLog(
  error: unknown,
  attributes: Record<string, string | number | boolean | undefined>
) {
  logger.emit({
    severityNumber: SeverityNumber.ERROR,
    severityText: "ERROR",
    body: error instanceof Error ? error.message : String(error),
    attributes: {
      ...attributes,
      "exception.type": error instanceof Error ? error.name : typeof error,
    },
  })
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
