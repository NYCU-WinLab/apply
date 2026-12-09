import { describe, expect, test } from "bun:test"
import {
  PHONE_PATTERN,
  readProfile,
  toPortalProfile,
  USERNAME_PATTERN_CLIENT,
  usernameProblem,
  type ProfileValues,
} from "@/lib/profile"

const FULL: ProfileValues = {
  requestedStatus: "master",
  username: "alice",
  chineseName: "王小明",
  firstName: "Alice",
  lastName: "Wang",
  studentId: "112550001",
  birthday: "2000-01-02",
  phone: "0912345678",
  nycuEmail: "alice@nycu.edu.tw",
  department: "資工系",
  lineKind: "url",
  lineUrl: "https://line.me/ti/p/~alice",
  lineId: "alice_line",
}

function formOf(v: ProfileValues): FormData {
  const f = new FormData()
  for (const [k, val] of Object.entries(v)) f.set(k, val)
  return f
}

describe("readProfile", () => {
  test("round-trips every field", () => {
    expect(readProfile(formOf(FULL))).toEqual(FULL)
  })

  test("missing fields read as empty, lineKind defaults to url", () => {
    const v = readProfile(new FormData())
    expect(v.username).toBe("")
    expect(v.lineKind).toBe("url")
  })

  test("an unknown lineKind falls back to url", () => {
    const f = formOf(FULL)
    f.set("lineKind", "other")
    expect(readProfile(f).lineKind).toBe("url")
  })
})

describe("toPortalProfile", () => {
  test("url sends lineUrl and nulls lineId", () => {
    const { profile, requestedStatus } = toPortalProfile(FULL)
    expect(requestedStatus).toBe("master")
    expect(profile.lineUrl).toBe(FULL.lineUrl)
    expect(profile.lineId).toBeNull()
  })

  test("id sends lineId and nulls lineUrl", () => {
    const { profile } = toPortalProfile({ ...FULL, lineKind: "id" })
    expect(profile.lineId).toBe(FULL.lineId)
    expect(profile.lineUrl).toBeNull()
  })

  test("blank studentId and nycuEmail become null", () => {
    const { profile } = toPortalProfile({
      ...FULL,
      studentId: "",
      nycuEmail: "",
    })
    expect(profile.studentId).toBeNull()
    expect(profile.nycuEmail).toBeNull()
  })

  test("values are passed untrimmed", () => {
    const { profile } = toPortalProfile({
      ...FULL,
      username: " alice ",
      phone: "0912 345 678",
    })
    expect(profile.username).toBe(" alice ")
    expect(profile.phone).toBe("0912 345 678")
  })
})

describe("PHONE_PATTERN", () => {
  const re = new RegExp(`^(?:${PHONE_PATTERN})$`, "v")
  test("accepts plain, spaced and dashed numbers", () => {
    for (const p of ["0912345678", "0912-345-678", "0912 345 678"])
      expect(re.test(p)).toBe(true)
  })
  test("rejects other starts and letters", () => {
    for (const p of ["0812345678", "09123abc78", "091"])
      expect(re.test(p)).toBe(false)
  })
})

describe("usernameProblem", () => {
  test("names the first broken rule", () => {
    expect(usernameProblem("1alice")).toBe("要以英文字母開頭")
    expect(usernameProblem(".alice")).toBe("要以英文字母開頭")
    expect(usernameProblem("Alice")).toBe("要用小寫英文")
    expect(usernameProblem("ali ce")).toBe("只能用英文、數字和 . _ -")
    expect(usernameProblem("alice王")).toBe("只能用英文、數字和 . _ -")
    expect(usernameProblem("al")).toBe("至少 3 個字")
    expect(usernameProblem("a".repeat(33))).toBe("最多 32 個字")
  })
  test("agrees with the pattern the browser checks", () => {
    const re = new RegExp(`^(?:${USERNAME_PATTERN_CLIENT})$`, "v")
    for (const v of [
      "alice",
      "abc",
      "a.b_c-d9",
      "a".repeat(32),
      "a".repeat(33),
      "ab",
      "Alice",
      "9abc",
      "-abc",
      "a b c",
      "abc!",
    ])
      expect(usernameProblem(v) === null).toBe(re.test(v))
  })
})
