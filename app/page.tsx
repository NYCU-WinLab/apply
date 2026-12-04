import Link from "next/link"

// `/` never calls portal: the Carrel build snapshots the process right after
// the first GET / answers.
export default function Home() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-title">WinLab 帳號申請</h1>
      <p className="text-body">
        本網站只接受邀請申請，請向實驗室帳號管理員索取連結。
      </p>
      <Link href="/link" className="text-body underline">
        補寄申請狀態連結
      </Link>
    </main>
  )
}
