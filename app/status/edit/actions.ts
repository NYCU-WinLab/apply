"use server"

import { redirect } from "next/navigation"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"
import { readProfile, toPortalProfile, type ProfileValues } from "@/lib/profile"
import { readStatusToken } from "@/lib/status-cookie"

export type ResubmitState =
  | { status: "idle"; values: ProfileValues }
  | {
      status: "error"
      message: string | null
      field: string | undefined
      values: ProfileValues
    }

export async function resubmitApplication(
  _prev: ResubmitState,
  form: FormData
): Promise<ResubmitState> {
  const values = readProfile(form)
  const fail = (message: string | null, field?: string): ResubmitState => ({
    status: "error",
    message,
    field,
    values,
  })
  const token = await readStatusToken()
  if (!token) return fail("連結已過期，請重新取得狀態連結。")
  const result = await portal.resubmit({ token, ...toPortalProfile(values) })
  if (result.ok) redirect("/status")
  if ("unavailable" in result) return fail(UNAVAILABLE)
  const { code, field } = result.refusal
  return fail(
    code === "invalid_input" && field ? null : refusalMessage(code),
    field
  )
}
