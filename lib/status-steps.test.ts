import { expect, test } from "bun:test"

import { STEPS, stepsDone } from "@/lib/status-steps"

test("each open status is one step further than the one before", () => {
  expect(stepsDone("unverified")).toBe(1)
  expect(stepsDone("pending")).toBe(2)
  expect(stepsDone("provisioning")).toBe(3)
  expect(stepsDone("accepted")).toBe(STEPS.length)
})

test("changes requested is still in review", () => {
  expect(stepsDone("changes_requested")).toBe(stepsDone("pending"))
})

test("a stopped application shows no progress", () => {
  expect(stepsDone("rejected")).toBeNull()
  expect(stepsDone("withdrawn")).toBeNull()
})
