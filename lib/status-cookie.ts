import { cookies } from "next/headers"

export const STATUS_COOKIE = "apply_status"

/** The cookie holds the access token; nothing else stores it. */
export const statusCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/status",
  maxAge: 900,
} as const

export async function readStatusToken(): Promise<string | null> {
  const value = (await cookies()).get(STATUS_COOKIE)?.value
  return value ? value : null
}
