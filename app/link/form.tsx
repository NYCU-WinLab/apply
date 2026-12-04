"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LIMITS } from "@/lib/profile"
import { sendStatusLink, type LinkState } from "./actions"

export function LinkForm() {
  const [state, action, pending] = React.useActionState<LinkState, FormData>(
    sendStatusLink,
    { status: "idle", email: "" }
  )
  if (state.status === "sent") {
    return (
      <p role="status" className="text-body">
        如果這個 email 有申請，狀態連結已寄出。
      </p>
    )
  }
  return (
    <form action={action} className="flex flex-col gap-5">
      {state.status === "error" && (
        <p role="alert" className="text-destructive">
          {state.message}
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
        />
      </div>
      <Button type="submit" disabled={pending}>
        寄出狀態連結
      </Button>
    </form>
  )
}
