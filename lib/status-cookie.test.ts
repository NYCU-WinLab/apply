import { expect, test } from "bun:test"
import { STATUS_COOKIE, statusCookieOptions } from "@/lib/status-cookie"

test("the cookie options are the agreed ones", () => {
  expect(STATUS_COOKIE).toBe("apply_status")
  expect(statusCookieOptions).toEqual({
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/status",
    maxAge: 900,
  })
})
