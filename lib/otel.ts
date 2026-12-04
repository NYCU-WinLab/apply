import { logs, SeverityNumber } from "@opentelemetry/api-logs"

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
