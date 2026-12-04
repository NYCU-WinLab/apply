"use server"

import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"
import { readProfile, toPortalProfile, type ProfileValues } from "@/lib/profile"

export type SubmitState =
  | { status: "idle"; values: ProfileValues; email: string }
  | { status: "sent"; email: string }
  | {
      status: "error"
      message: string | null
      field: string | undefined
      values: ProfileValues
      email: string
    }

export async function submitApplication(
  _prev: SubmitState,
  form: FormData
): Promise<SubmitState> {
  const values = readProfile(form)
  const rawEmail = form.get("email")
  const email = typeof rawEmail === "string" ? rawEmail : ""
  const rawToken = form.get("token")
  const inviteToken = typeof rawToken === "string" ? rawToken : ""
  const fail = (message: string | null, field?: string): SubmitState => ({
    status: "error",
    message,
    field,
    values,
    email,
  })
  if (!inviteToken) return fail(refusalMessage("link_invalid"))

  const result = await portal.submit({
    inviteToken,
    email,
    ...toPortalProfile(values),
  })
  if (result.ok) return { status: "sent", email }
  if ("unavailable" in result) return fail(UNAVAILABLE)
  const { code, field } = result.refusal
  return fail(
    code === "invalid_input" && field ? null : refusalMessage(code),
    field
  )
}
