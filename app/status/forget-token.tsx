"use client"

import * as React from "react"
import { clearStatus } from "./actions"

/** Pages cannot set cookies, so a server action drops the stale one on mount. */
export function ForgetToken() {
  React.useEffect(() => {
    void clearStatus()
  }, [])
  return null
}
