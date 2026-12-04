"use client"

import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { withdrawApplication, type WithdrawState } from "./actions"

export function WithdrawButton() {
  const [state, action, pending] = React.useActionState<WithdrawState>(
    withdrawApplication,
    { status: "idle" }
  )
  return (
    <div className="flex flex-col gap-3">
      {state.status === "error" && (
        <p role="alert" className="text-destructive">
          {state.message}
        </p>
      )}
      <form id="withdraw-form" action={action} />
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>
          撤回申請
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>撤回申請？</AlertDialogTitle>
            <AlertDialogDescription>
              撤回後就不能再恢復。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              form="withdraw-form"
              disabled={pending}
            >
              撤回申請
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
