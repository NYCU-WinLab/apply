"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { ProfileFields } from "@/components/profile-fields"
import type { ProfileValues } from "@/lib/profile"
import { resubmitApplication, type ResubmitState } from "./actions"

export function EditForm({
  initial,
  note,
  dueAt,
}: {
  initial: ProfileValues
  note: string | null
  dueAt: string
}) {
  const [state, action, pending] = React.useActionState<
    ResubmitState,
    FormData
  >(resubmitApplication, { status: "idle", values: initial })
  const field = state.status === "error" ? state.field : undefined
  const message = state.status === "error" ? state.message : null

  return (
    <form action={action} className="flex flex-col gap-5">
      <div>
        <h1 className="text-title">需要補件</h1>
        {note && <p className="text-body">{note}</p>}
        <p className="text-body">期限 {dueAt}</p>
      </div>
      {message && (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      )}
      <ProfileFields values={state.values} errorField={field} />
      <Button type="submit" disabled={pending}>
        送出修改
      </Button>
    </form>
  )
}
