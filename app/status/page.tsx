import Link from "next/link"
import { openStatus } from "./actions"
import { ForgetToken } from "./forget-token"
import { StatusSteps } from "./steps"
import { WithdrawButton } from "./withdraw"
import { Button } from "@/components/ui/button"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal, type StatusView } from "@/lib/portal"
import { readStatusToken } from "@/lib/status-cookie"
import { stepsDone } from "@/lib/status-steps"
import { taipeiDateTime } from "@/lib/taipei"

const EXPIRED = "連結已過期，請重新取得狀態連結。"

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">{children}</main>
  )
}

function Expired({ forget }: { forget?: boolean }) {
  return (
    <Page>
      {forget && <ForgetToken />}
      <p className="text-body">{EXPIRED}</p>
      <Link href="/link" className="text-body underline">
        重新取得狀態連結
      </Link>
    </Page>
  )
}

function passwordResetUrl(): string {
  const url = process.env.PASSWORD_RESET_URL
  if (!url) throw new Error("PASSWORD_RESET_URL is not set")
  return url
}

function View({ v }: { v: StatusView }) {
  switch (v.status) {
    case "unverified":
      return (
        <>
          <h1 className="text-title">等待確認 Email</h1>
          <p className="text-body">請按驗證信裡的連結。</p>
        </>
      )
    case "pending":
      return (
        <>
          <h1 className="text-title">審核中</h1>
          <p className="text-body">送出時間 {taipeiDateTime(v.submittedAt)}</p>
          <WithdrawButton />
        </>
      )
    case "changes_requested": {
      const c = v.changeRequest
      return (
        <>
          <h1 className="text-title">需要補件</h1>
          {c?.note && <p className="text-body">{c.note}</p>}
          {c && <p className="text-body">期限 {taipeiDateTime(c.dueAt)}</p>}
          {c && !c.expired ? (
            <Link href="/status/edit" className="text-body underline">
              修改申請
            </Link>
          ) : (
            <p className="text-body">修改期限已過</p>
          )}
        </>
      )
    }
    case "provisioning":
      return <h1 className="text-title">已核准，正在開帳號</h1>
    case "accepted":
      return (
        <>
          <h1 className="text-title">帳號已開好</h1>
          <a href={passwordResetUrl()} className="text-body underline">
            設定密碼
          </a>
        </>
      )
    case "rejected":
      return (
        <>
          <h1 className="text-title">申請未通過</h1>
          {v.closure?.kind === "rejected" && v.closure.note && (
            <p className="text-body">{v.closure.note}</p>
          )}
        </>
      )
    case "withdrawn":
      return <h1 className="text-title">已撤回</h1>
  }
}

export default async function StatusPage({
  searchParams,
}: PageProps<"/status">) {
  const { token } = await searchParams
  // GET with a token only offers the button: a mail scanner may open this link.
  if (typeof token === "string" && token !== "") {
    return (
      <Page>
        <form action={openStatus} className="flex flex-col gap-5">
          <input type="hidden" name="token" value={token} />
          <Button type="submit">查看申請狀態</Button>
        </form>
      </Page>
    )
  }
  const access = await readStatusToken()
  if (!access) return <Expired />
  const result = await portal.getStatus({ token: access })
  if (!result.ok) {
    if ("unavailable" in result)
      return (
        <Page>
          <p className="text-body">{UNAVAILABLE}</p>
        </Page>
      )
    if (result.refusal.code === "link_invalid") {
      return <Expired forget />
    }
    return (
      <Page>
        <p className="text-body">{refusalMessage(result.refusal.code)}</p>
      </Page>
    )
  }
  const v = result.value
  if (v.closure?.kind === "has_account") {
    return (
      <Page>
        <h1 className="text-title">{refusalMessage("email_has_account")}</h1>
      </Page>
    )
  }
  const done = stepsDone(v.status)
  return (
    <Page>
      {done !== null && <StatusSteps done={done} />}
      <View v={v} />
    </Page>
  )
}
