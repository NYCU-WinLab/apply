import { describe, expect, test } from "bun:test"
import { refusalFeedback } from "@/lib/messages"

const url = { lineKind: "url" } as const
const id = { lineKind: "id" } as const

describe("refusalFeedback", () => {
  test("a rendered field is shown inline, no banner", () => {
    expect(refusalFeedback("invalid_input", "username", url)).toBeNull()
    expect(refusalFeedback("invalid_input", "line_url", url)).toBeNull()
    expect(refusalFeedback("invalid_input", "line_id", id)).toBeNull()
  })

  test("the hidden LINE tab's field gets a banner", () => {
    expect(refusalFeedback("invalid_input", "line_id", url)).toBe(
      "輸入格式不對"
    )
    expect(refusalFeedback("invalid_input", "line_url", id)).toBe(
      "輸入格式不對"
    )
  })

  test("a key the form never renders gets a banner", () => {
    expect(refusalFeedback("invalid_input", "cohort", url)).toBe("輸入格式不對")
    expect(refusalFeedback("invalid_input", "invite_name", url)).toBe(
      "輸入格式不對"
    )
  })

  test("extra rendered fields count, such as the invite form's email", () => {
    expect(refusalFeedback("invalid_input", "email", url)).toBe("輸入格式不對")
    expect(refusalFeedback("invalid_input", "email", url, ["email"])).toBeNull()
  })

  test("no field, or another code, always has a banner", () => {
    expect(refusalFeedback("invalid_input", undefined, url)).toBe(
      "輸入格式不對"
    )
    expect(refusalFeedback("wrong_state", "username", url)).toBe(
      "這筆申請目前的狀態不能做這件事"
    )
  })
})
