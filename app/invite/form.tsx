"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProfileFields } from "@/components/profile-fields"
import { FIELD_NAMES } from "@/lib/messages"
import { LIMITS, type ProfileValues } from "@/lib/profile"
import { submitApplication, type SubmitState } from "./actions"

const EMPTY: ProfileValues = {
  requestedStatus: "",
  username: "",
  chineseName: "",
  firstName: "",
  lastName: "",
  studentId: "",
  birthday: "",
  phone: "",
  nycuEmail: "",
  department: "",
  lineKind: "url",
  lineUrl: "",
  lineId: "",
}

export function InviteForm({
  token,
  name,
  expiresOn,
}: {
  token: string
  name: string
  expiresOn: string
}) {
  const [state, action, pending] = React.useActionState<SubmitState, FormData>(
    submitApplication,
    { status: "idle", values: EMPTY, email: "" }
  )

  if (state.status === "sent") {
    return (
      <p role="status" className="text-body">
        已寄出驗證信到 {state.email}，請在信中按連結確認。
      </p>
    )
  }

  const field = state.status === "error" ? state.field : undefined
  const message = state.status === "error" ? state.message : null

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      <div>
        <h1 className="text-title">{name} 你好</h1>
        <p className="text-body">連結有效至 {expiresOn}</p>
      </div>
      {message && (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={state.email}
          required
          maxLength={LIMITS.email}
          autoComplete="email"
          aria-invalid={field === "email" || undefined}
          aria-describedby={field === "email" ? "email-error" : undefined}
        />
        {field === "email" && (
          <p id="email-error" role="alert" className="text-destructive">
            {FIELD_NAMES.email}格式不對
          </p>
        )}
      </div>
      <ProfileFields values={state.values} errorField={field} />
      <Button type="submit" disabled={pending}>
        送出申請
      </Button>
    </form>
  )
}
