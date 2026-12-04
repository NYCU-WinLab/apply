import { emitErrorLog } from "@/lib/otel"

/** The refusal codes of portal's account-application actions an applicant can meet. */
const REFUSAL_CODES = [
  "invalid_input",
  "rate_limited",
  "link_invalid",
  "wrong_state",
  "edit_window_closed",
  "version_conflict",
  "already_decided",
  "status_not_allowed",
  "username_unavailable",
  "email_has_account",
] as const
export type RefusalCode = (typeof REFUSAL_CODES)[number]

export type PortalResult<T> =
  | { ok: true; value: T }
  | { ok: false; refusal: { code: RefusalCode; field?: string } }
  | { ok: false; unavailable: true }

export type RequestedStatus = "doctoral" | "master"
/** The profile as the form sends it (snake_case keys); portal validates it. */
export type ProfileInput = Record<string, unknown>

export type ChangeRequest = {
  note: string | null
  dueAt: string
  expired: boolean
}

export type InviteView = { name: string; expiresAt: string }
export type SubmitResult = { ok: true }
export type ConfirmView = {
  chineseName: string
  firstName: string
  lastName: string
  studentId: string | null
  department: string
  requestedStatus: RequestedStatus
  username: string
  phoneLast3: string
  confirmed: boolean
}
export type ConfirmResult =
  { ok: true; already: boolean } | { ok: false; code: "already_applied" }
export type ApplicationStatus =
  | "accepted"
  | "changes_requested"
  | "pending"
  | "provisioning"
  | "rejected"
  | "unverified"
  | "withdrawn"
export type StatusView = {
  status: ApplicationStatus
  submittedAt: string
  verifiedAt: string | null
  reviewedAt: string | null
  closedAt: string | null
  changeRequest: ChangeRequest | null
  closure:
    | { kind: "has_account" }
    | { kind: "rejected"; note: string | null }
    | { kind: "withdrawn" }
    | null
}
export type WithdrawResult = { ok: true; status: "withdrawn" }
export type EditView = {
  profile: {
    username: string
    chineseName: string
    firstName: string
    lastName: string
    studentId: string | null
    birthday: string
    phone: string
    nycuEmail: string | null
    department: string
    lineUrl: string | null
    lineId: string | null
  }
  requestedStatus: RequestedStatus
  changeRequest: ChangeRequest
}
export type ResubmitResult = { ok: true; version: number }
export type SendLinkResult = { ok: true }

export type Portal = {
  getInvite(input: { token: string }): Promise<PortalResult<InviteView>>
  submit(input: {
    inviteToken: string
    email: string
    requestedStatus: string
    profile: ProfileInput
  }): Promise<PortalResult<SubmitResult>>
  getForConfirm(input: { token: string }): Promise<PortalResult<ConfirmView>>
  confirm(input: { token: string }): Promise<PortalResult<ConfirmResult>>
  getStatus(input: { token: string }): Promise<PortalResult<StatusView>>
  withdraw(input: { token: string }): Promise<PortalResult<WithdrawResult>>
  getForEdit(input: { token: string }): Promise<PortalResult<EditView>>
  resubmit(input: {
    token: string
    requestedStatus: string
    profile: ProfileInput
  }): Promise<PortalResult<ResubmitResult>>
  sendLink(input: { email: string }): Promise<PortalResult<SendLinkResult>>
}

const isCode = (value: string): value is RefusalCode =>
  (REFUSAL_CODES as readonly string[]).includes(value)

/** "<code>" or "<code>:<field>" of a refusal body, or null for anything else. */
function parseRefusal(body: unknown) {
  const error = (body as { error?: unknown } | null)?.error
  if (typeof error !== "string") return null
  const [code, ...rest] = error.split(":")
  if (!isCode(code)) return null
  const field = rest.join(":")
  return field ? { code, field } : { code }
}

export function createPortal(opts: {
  url: string
  key: string
  fetch?: typeof fetch
  timeoutMs?: number
}): Portal {
  const base = opts.url.replace(/\/+$/, "")
  const doFetch = opts.fetch ?? fetch

  async function call<T>(
    action: string,
    input: unknown
  ): Promise<PortalResult<T>> {
    const unavailable = (
      attrs: Record<string, string | number>,
      error: unknown
    ) => {
      emitErrorLog(error, { action, ...attrs })
      return { ok: false, unavailable: true } as const
    }
    let response: Response
    try {
      response = await doFetch(`${base}/api/actions/${action}`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${opts.key}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(input),
        cache: "no-store",
        signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
      })
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError"
      return unavailable({ kind: timedOut ? "timeout" : "network" }, error)
    }
    let body: unknown
    let parsed = true
    try {
      body = await response.json()
    } catch {
      parsed = false
    }
    if (response.ok) {
      // A 2xx that is not JSON (a proxy's page) is not an answer from portal.
      if (!parsed)
        return unavailable(
          { status: response.status },
          new Error(`portal answered ${response.status} without JSON`)
        )
      return { ok: true, value: body as T }
    }
    if (response.status === 400 || response.status === 429) {
      const refusal = parseRefusal(body)
      if (refusal) return { ok: false, refusal }
    }
    return unavailable(
      { status: response.status },
      new Error(`portal answered ${response.status}`)
    )
  }

  return {
    getInvite: (i) => call("get_lab_application_invite", i),
    submit: (i) => call("submit_lab_application", i),
    getForConfirm: (i) => call("get_lab_application_for_confirm", i),
    confirm: (i) => call("confirm_lab_application", i),
    getStatus: (i) => call("get_lab_application_status", i),
    withdraw: (i) => call("withdraw_lab_application", i),
    getForEdit: (i) => call("get_lab_application_for_edit", i),
    resubmit: (i) => call("resubmit_lab_application", i),
    sendLink: (i) => call("send_lab_application_link", i),
  }
}

function fromEnv(): Portal {
  const url = process.env.PORTAL_URL
  const key = process.env.APPLY_SERVICE_KEY
  if (!url) throw new Error("PORTAL_URL is not set")
  if (!key) throw new Error("APPLY_SERVICE_KEY is not set")
  return createPortal({ url, key })
}

let instance: Portal | undefined
const lazy = <K extends keyof Portal>(name: K): Portal[K] =>
  ((...args: never[]) =>
    ((instance ??= fromEnv())[name] as (...a: never[]) => unknown)(
      ...args
    )) as Portal[K]

/** Portal from the environment, created on first use so the build needs no env. */
export const portal: Portal = {
  getInvite: lazy("getInvite"),
  submit: lazy("submit"),
  getForConfirm: lazy("getForConfirm"),
  confirm: lazy("confirm"),
  getStatus: lazy("getStatus"),
  withdraw: lazy("withdraw"),
  getForEdit: lazy("getForEdit"),
  resubmit: lazy("resubmit"),
  sendLink: lazy("sendLink"),
}
