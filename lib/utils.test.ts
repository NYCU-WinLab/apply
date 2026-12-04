import { expect, test } from "bun:test"

import { cn } from "@/lib/utils"

// Stock tailwind-merge reads text-body as a color; the WinLab cn keeps both.
test("cn keeps a WinLab font size next to a text color", () => {
  expect(cn("text-body", "text-foreground")).toBe("text-body text-foreground")
})
