import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http"
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base"
import { OTLPHttpJsonTraceExporter, registerOTel } from "@vercel/otel"

import { emitErrorLog, requestErrorAttributes } from "@/lib/otel"
import { ScrubQueryProcessor } from "@/lib/scrub"

// Traces and error logs go to Sensorium over OTLP/HTTP JSON, only when
// OTEL_EXPORTER_OTLP_ENDPOINT is set; unset, nothing is registered and
// nothing is exported. The only span processor is ScrubQueryProcessor around
// the exporter (no "auto", no traceExporter), so @vercel/otel adds no second
// exporter and no span leaves with a `?token=` query.
export async function register() {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.replace(/\/+$/, "")
  if (!endpoint) return
  const headers = Object.fromEntries(
    (process.env.OTEL_EXPORTER_OTLP_HEADERS ?? "")
      .split(",")
      .map((pair) => {
        // Only the first "=" separates; a value may contain more (base64).
        const at = pair.indexOf("=")
        return at < 0
          ? ["", ""]
          : [
              pair.slice(0, at).trim(),
              decodeURIComponent(pair.slice(at + 1).trim()),
            ]
      })
      .filter(([key, value]) => key && value)
  )

  registerOTel({
    serviceName: process.env.OTEL_SERVICE_NAME ?? "apply",
    spanProcessors: [
      new ScrubQueryProcessor(
        new BatchSpanProcessor(
          new OTLPHttpJsonTraceExporter({
            url: `${endpoint}/v1/traces`,
            headers,
          })
        )
      ),
    ],
    logRecordProcessors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({ url: `${endpoint}/v1/logs`, headers }),
      }),
    ],
  })
}

// Every server error (render, route handler, server action) as a log record.
export async function onRequestError(
  error: unknown,
  request: Readonly<{ path: string; method: string }>,
  context: Readonly<{ routeType: string; routePath: string }>
) {
  emitErrorLog(error, requestErrorAttributes(error, request, context))
}
