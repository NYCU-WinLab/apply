"use server"

import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"

export type ConfirmState =
  | { status: "idle" }
  | { status: "done"; message: string }
  | { status: "error"; message: string }

export async function confirmApplication(
  _prev: ConfirmState,
  form: FormData
): Promise<ConfirmState> {
  const rawToken = form.get("token")
  const token = typeof rawToken === "string" ? rawToken : ""
  if (!token)
    return { status: "error", message: refusalMessage("link_invalid") }

  const result = await portal.confirm({ token })
  if (!result.ok) {
    if ("unavailable" in result)
      return { status: "error", message: UNAVAILABLE }
    return { status: "error", message: refusalMessage(result.refusal.code) }
  }
  // already_applied is a normal answer, not a refusal.
  if (!result.value.ok) {
    return {
      status: "done",
      message: "這個 email 已有進行中的申請，狀態連結已寄到你的信箱。",
    }
  }
  return { status: "done", message: "申請已送出，狀態連結已寄到你的信箱。" }
}
