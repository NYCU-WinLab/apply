import type { RefusalCode } from "@/lib/portal"

const MESSAGES: Record<RefusalCode, string> = {
  invalid_input: "輸入格式不對",
  rate_limited: "太頻繁了，請稍後再試",
  link_invalid: "連結無效或已過期",
  wrong_state: "這筆申請目前的狀態不能做這件事",
  edit_window_closed: "修改期限已過",
  version_conflict: "這筆申請剛被別人改過，請重新整理",
  already_decided: "這筆申請已經用不同的設定核准了",
  status_not_allowed: "你不能指定這個身分",
  username_unavailable: "這個 username 已被使用",
  email_has_account: "這個 email 已經有帳號",
}

export function refusalMessage(code: RefusalCode): string {
  return MESSAGES[code]
}

/** Chinese names of profile fields, by their snake_case key (portal's). */
export const FIELD_NAMES: Readonly<Record<string, string>> = {
  email: "Email",
  username: "username",
  chinese_name: "中文名字",
  first_name: "First Name",
  last_name: "Last Name",
  student_id: "學號",
  birthday: "生日",
  phone: "電話",
  nycu_email: "交大 Email",
  department: "系所",
  line_url: "LINE 好友邀請連結",
  line_id: "LINE ID",
  requested_status: "申請身分",
  status: "身分",
  cohort: "學年度",
  note: "說明",
  apply_site_url: "申請網站網址",
  invite_name: "名字",
}

export const UNAVAILABLE = "暫時無法處理，請稍後再試"
