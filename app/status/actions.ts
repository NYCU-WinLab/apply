"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"
import {
  readStatusToken,
  STATUS_COOKIE,
  statusCookieOptions,
} from "@/lib/status-cookie"

/** The only place the link's token is spent: a button, never the GET. */
export async function openStatus(form: FormData): Promise<void> {
  const raw = form.get("token")
  const token = typeof raw === "string" ? raw : ""
  if (token) (await cookies()).set(STATUS_COOKIE, token, statusCookieOptions)
  redirect("/status")
}

export type WithdrawState =
  { status: "idle" } | { status: "error"; message: string }

export async function withdrawApplication(
  _prev: WithdrawState
): Promise<WithdrawState> {
  const token = await readStatusToken()
  if (!token)
    return { status: "error", message: "連結已過期，請重新取得狀態連結。" }
  const result = await portal.withdraw({ token })
  if (result.ok) redirect("/status")
  if ("unavailable" in result) return { status: "error", message: UNAVAILABLE }
  return { status: "error", message: refusalMessage(result.refusal.code) }
}

/** Drops an access token portal no longer accepts. */
export async function clearStatus(): Promise<void> {
  ;(await cookies()).delete({
    name: STATUS_COOKIE,
    path: statusCookieOptions.path,
  })
}
