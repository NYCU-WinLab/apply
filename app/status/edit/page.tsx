import Link from "next/link"
import { EditForm } from "./form"
import { ForgetToken } from "../forget-token"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"
import type { ProfileValues } from "@/lib/profile"
import { readStatusToken } from "@/lib/status-cookie"
import { taipeiDateTime } from "@/lib/taipei"

function Notice({
  text,
  link,
  forget,
}: {
  text: string
  link?: boolean
  forget?: boolean
}) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      {forget && <ForgetToken />}
      <p className="text-body">{text}</p>
      {link && (
        <Link href="/link" className="text-body underline">
          重新取得狀態連結
        </Link>
      )}
    </main>
  )
}

export default async function EditPage() {
  const token = await readStatusToken()
  if (!token) return <Notice text="連結已過期，請重新取得狀態連結。" link />
  const result = await portal.getForEdit({ token })
  if (!result.ok) {
    if ("unavailable" in result) return <Notice text={UNAVAILABLE} />
    if (result.refusal.code === "link_invalid")
      return <Notice text="連結已過期，請重新取得狀態連結。" link forget />
    return <Notice text={refusalMessage(result.refusal.code)} />
  }
  const { profile: p, requestedStatus, changeRequest } = result.value
  if (changeRequest.expired)
    return <Notice text={refusalMessage("edit_window_closed")} />
  const initial: ProfileValues = {
    requestedStatus,
    username: p.username,
    chineseName: p.chineseName,
    firstName: p.firstName,
    lastName: p.lastName,
    studentId: p.studentId ?? "",
    birthday: p.birthday,
    phone: p.phone,
    nycuEmail: p.nycuEmail ?? "",
    department: p.department,
    lineKind: p.lineUrl ? "url" : p.lineId ? "id" : "url",
    lineUrl: p.lineUrl ?? "",
    lineId: p.lineId ?? "",
  }
  return (
    <main className="mx-auto max-w-md p-6">
      <EditForm
        initial={initial}
        note={changeRequest.note}
        dueAt={taipeiDateTime(changeRequest.dueAt)}
      />
    </main>
  )
}
