import { InviteForm } from "./form"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"

const ONLY_BY_INVITE = "本網站只接受邀請申請，請向實驗室帳號管理員索取連結。"

function Notice({ title, text }: { title?: string; text?: string }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      {title && <h1 className="text-title">{title}</h1>}
      {text && <p className="text-body">{text}</p>}
    </main>
  )
}

/** YYYY-MM-DD of an instant, in Taipei time. */
function taipeiDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso))
}

export default async function InvitePage({
  searchParams,
}: PageProps<"/invite">) {
  const { token } = await searchParams
  if (typeof token !== "string" || token === "") {
    return (
      <Notice title={refusalMessage("link_invalid")} text={ONLY_BY_INVITE} />
    )
  }
  const result = await portal.getInvite({ token })
  if (!result.ok) {
    if ("unavailable" in result) return <Notice text={UNAVAILABLE} />
    return (
      <Notice title={refusalMessage("link_invalid")} text={ONLY_BY_INVITE} />
    )
  }
  return (
    <main className="mx-auto max-w-md p-6">
      <InviteForm
        token={token}
        name={result.value.name}
        expiresOn={taipeiDate(result.value.expiresAt)}
      />
    </main>
  )
}
