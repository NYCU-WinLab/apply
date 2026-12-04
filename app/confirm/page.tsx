import { ConfirmForm } from "./form"
import { refusalMessage, UNAVAILABLE } from "@/lib/messages"
import { portal } from "@/lib/portal"

function Notice({ text }: { text: string }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <p className="text-body">{text}</p>
    </main>
  )
}

export default async function ConfirmPage({
  searchParams,
}: PageProps<"/confirm">) {
  const { token } = await searchParams
  if (typeof token !== "string" || token === "") {
    return <Notice text={refusalMessage("link_invalid")} />
  }
  // GET only reads: a mail scanner may open this link many times.
  const result = await portal.getForConfirm({ token })
  if (!result.ok) {
    if ("unavailable" in result) return <Notice text={UNAVAILABLE} />
    return <Notice text={refusalMessage("link_invalid")} />
  }
  const v = result.value
  if (v.confirmed) {
    return (
      <Notice text="這個 email 已經確認過了，申請狀態連結已寄到你的信箱。" />
    )
  }
  return (
    <main className="mx-auto max-w-md p-6">
      <ConfirmForm
        token={token}
        summary={[
          { label: "中文名字", value: v.chineseName },
          { label: "English name", value: `${v.firstName} ${v.lastName}` },
          { label: "username", value: v.username },
          { label: "系所", value: v.department },
          { label: "學號", value: v.studentId ?? "無" },
          {
            label: "申請身分",
            value: v.requestedStatus === "doctoral" ? "博士" : "碩士",
          },
          { label: "電話末三碼", value: `***${v.phoneLast3}` },
        ]}
      />
    </main>
  )
}
