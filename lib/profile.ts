export type ProfileValues = {
  requestedStatus: string
  username: string
  chineseName: string
  firstName: string
  lastName: string
  studentId: string
  birthday: string
  phone: string
  nycuEmail: string
  department: string
  lineKind: "url" | "id"
  lineUrl: string
  lineId: string
}

// Copied from portal's lib/applications/domain/constants.ts; portal stays the authority.
export const LIMITS = {
  chineseName: 32,
  firstName: 64,
  lastName: 64,
  studentId: 16,
  department: 64,
  lineUrl: 100,
  lineId: 64,
  email: 254,
} as const
// Browsers compile `pattern` with the v flag, so the hyphen is escaped; the attribute anchors it.
export const USERNAME_PATTERN_CLIENT = "[a-z][a-z0-9._\\-]{2,31}"
// Digits with spaces or dashes allowed; portal strips them and validates.
export const PHONE_PATTERN = "09[0-9 \\-]{8,14}"
export const BIRTHDAY_RANGE = ["1900-01-01", "2100-01-01"] as const

/**
 * The first rule of USERNAME_PATTERN_CLIENT that `value` breaks, as the message the
 * browser shows instead of its generic one; null when the pattern matches.
 */
export function usernameProblem(value: string): string | null {
  if (!/^[a-z]/i.test(value)) return "要以英文字母開頭"
  if (/[A-Z]/.test(value)) return "要用小寫英文"
  if (/[^a-z0-9._-]/.test(value)) return "只能用英文、數字和 . _ -"
  if (value.length < 3) return "至少 3 個字"
  if (value.length > 32) return "最多 32 個字"
  return null
}

function text(form: FormData, key: string): string {
  const v = form.get(key)
  return typeof v === "string" ? v : ""
}

export function readProfile(form: FormData): ProfileValues {
  return {
    requestedStatus: text(form, "requestedStatus"),
    username: text(form, "username"),
    chineseName: text(form, "chineseName"),
    firstName: text(form, "firstName"),
    lastName: text(form, "lastName"),
    studentId: text(form, "studentId"),
    birthday: text(form, "birthday"),
    phone: text(form, "phone"),
    nycuEmail: text(form, "nycuEmail"),
    department: text(form, "department"),
    lineKind: text(form, "lineKind") === "id" ? "id" : "url",
    lineUrl: text(form, "lineUrl"),
    lineId: text(form, "lineId"),
  }
}

/** Values go untrimmed: portal trims and validates. Only blanks of optional fields become null. */
export function toPortalProfile(v: ProfileValues): {
  requestedStatus: string
  profile: Record<string, string | null>
} {
  return {
    requestedStatus: v.requestedStatus,
    profile: {
      username: v.username,
      chineseName: v.chineseName,
      firstName: v.firstName,
      lastName: v.lastName,
      studentId: v.studentId === "" ? null : v.studentId,
      birthday: v.birthday,
      phone: v.phone,
      nycuEmail: v.nycuEmail === "" ? null : v.nycuEmail,
      department: v.department,
      lineUrl: v.lineKind === "url" ? v.lineUrl : null,
      lineId: v.lineKind === "id" ? v.lineId : null,
    },
  }
}
