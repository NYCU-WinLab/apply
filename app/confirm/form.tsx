"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { confirmApplication, type ConfirmState } from "./actions"

export type Summary = { label: string; value: string }[]

export function ConfirmForm({
  token,
  summary,
}: {
  token: string
  summary: Summary
}) {
  const [state, action, pending] = React.useActionState<ConfirmState, FormData>(
    confirmApplication,
    { status: "idle" }
  )

  if (state.status === "done") {
    return (
      <p role="status" className="text-body">
        {state.message}
      </p>
    )
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      {state.status === "error" && (
        <p role="alert" className="text-destructive">
          {state.message}
        </p>
      )}
      <dl className="flex flex-col gap-2">
        {summary.map(({ label, value }) => (
          <div key={label} className="flex gap-3">
            <dt className="w-24 shrink-0">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button type="submit" disabled={pending}>
        確認並送出申請
      </Button>
    </form>
  )
}
