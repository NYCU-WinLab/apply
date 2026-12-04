"use server"

import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"

export type LinkState =
  | { status: "idle"; email: string }
  | { status: "sent" }
  | { status: "error"; message: string; email: string }

export async function sendStatusLink(
  _prev: LinkState,
  form: FormData
): Promise<LinkState> {
  const raw = form.get("email")
  const email = typeof raw === "string" ? raw : ""
  const result = await portal.sendLink({ email })
  if (result.ok) return { status: "sent" }
  if ("unavailable" in result)
    return { status: "error", message: UNAVAILABLE, email }
  return {
    status: "error",
    message: refusalMessage(result.refusal.code),
    email,
  }
}
