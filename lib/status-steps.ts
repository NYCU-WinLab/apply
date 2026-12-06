import type { ApplicationStatus } from "@/lib/portal"

/** What an application goes through, in order, as the applicant sees it. */
export const STEPS = ["送出申請", "確認 Email", "審核", "開帳號"] as const

/**
 * How many steps are done for a status. The step after them is the current
 * one; all done means the account is ready. A rejected or withdrawn
 * application stopped and has no progress to show.
 */
export function stepsDone(status: ApplicationStatus): number | null {
  switch (status) {
    case "unverified":
      return 1
    case "pending":
    case "changes_requested":
      return 2
    case "provisioning":
      return 3
    case "accepted":
      return STEPS.length
    case "rejected":
    case "withdrawn":
      return null
  }
}
