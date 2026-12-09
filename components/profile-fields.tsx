"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FIELD_NAMES } from "@/lib/messages"
import {
  BIRTHDAY_RANGE,
  LIMITS,
  PHONE_PATTERN,
  USERNAME_PATTERN_CLIENT,
  usernameProblem,
  type ProfileValues,
} from "@/lib/profile"

// Clearing first lets a corrected value submit; an empty field keeps the
// browser's own "fill out this field".
function explainUsername(input: HTMLInputElement) {
  input.setCustomValidity("")
  if (input.validity.patternMismatch || input.validity.tooShort)
    input.setCustomValidity(usernameProblem(input.value) ?? "")
}

// Lowercases A to Z only, so the length and the caret stay put.
function lowercase(input: HTMLInputElement) {
  const lower = input.value.replace(/[A-Z]+/g, (s) => s.toLowerCase())
  if (lower === input.value) return
  const { selectionStart, selectionEnd } = input
  input.value = lower
  input.setSelectionRange(selectionStart, selectionEnd)
}

// An IME's text is left alone until it is committed (compositionend).
function onUsernameInput(e: React.FormEvent<HTMLInputElement>) {
  if (!(e.nativeEvent as InputEvent).isComposing) lowercase(e.currentTarget)
  explainUsername(e.currentTarget)
}

function onUsernameCompositionEnd(e: React.CompositionEvent<HTMLInputElement>) {
  lowercase(e.currentTarget)
  explainUsername(e.currentTarget)
}

const STATUSES = [
  { value: "master", label: "碩士" },
  { value: "doctoral", label: "博士" },
] as const

function Field({
  id,
  label,
  field,
  errorField,
  children,
}: {
  id: string
  label: string
  field: string
  errorField: string | undefined
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {errorField === field && (
        <p id={`${id}-error`} role="alert" className="text-destructive">
          {FIELD_NAMES[field]}格式不對
        </p>
      )}
    </div>
  )
}

export function ProfileFields({
  values,
  errorField,
}: {
  values: ProfileValues
  errorField: string | undefined
}) {
  const [lineKind, setLineKind] = React.useState<"url" | "id">(values.lineKind)
  // Both LINE values stay in state, so switching tabs keeps what was typed.
  const [lineUrl, setLineUrl] = React.useState(values.lineUrl)
  const [lineId, setLineId] = React.useState(values.lineId)

  function props(id: string, field: string) {
    const bad = errorField === field
    return {
      id,
      name: id,
      "aria-invalid": bad || undefined,
      "aria-describedby": bad ? `${id}-error` : undefined,
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        id="requestedStatus"
        label="申請身分"
        field="requested_status"
        errorField={errorField}
      >
        <Select
          name="requestedStatus"
          defaultValue={values.requestedStatus || "master"}
          required
        >
          <SelectTrigger
            id="requestedStatus"
            aria-invalid={errorField === "requested_status" || undefined}
          >
            <SelectValue>
              {(v: string) => STATUSES.find((s) => s.value === v)?.label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field
        id="username"
        label="username"
        field="username"
        errorField={errorField}
      >
        <Input
          {...props("username", "username")}
          defaultValue={values.username}
          required
          pattern={USERNAME_PATTERN_CLIENT}
          minLength={3}
          maxLength={32}
          onInvalid={(e) => explainUsername(e.currentTarget)}
          onInput={onUsernameInput}
          onCompositionEnd={onUsernameCompositionEnd}
          autoCapitalize="none"
          autoComplete="username"
          spellCheck={false}
        />
      </Field>
      <Field
        id="chineseName"
        label="中文名字"
        field="chinese_name"
        errorField={errorField}
      >
        <Input
          {...props("chineseName", "chinese_name")}
          defaultValue={values.chineseName}
          required
          maxLength={LIMITS.chineseName}
        />
      </Field>
      <Field
        id="firstName"
        label="First Name"
        field="first_name"
        errorField={errorField}
      >
        <Input
          {...props("firstName", "first_name")}
          defaultValue={values.firstName}
          required
          maxLength={LIMITS.firstName}
          autoComplete="given-name"
        />
      </Field>
      <Field
        id="lastName"
        label="Last Name"
        field="last_name"
        errorField={errorField}
      >
        <Input
          {...props("lastName", "last_name")}
          defaultValue={values.lastName}
          required
          maxLength={LIMITS.lastName}
          autoComplete="family-name"
        />
      </Field>
      <Field
        id="studentId"
        label="學號（選填）"
        field="student_id"
        errorField={errorField}
      >
        <Input
          {...props("studentId", "student_id")}
          defaultValue={values.studentId}
          maxLength={LIMITS.studentId}
        />
      </Field>
      <Field
        id="birthday"
        label="生日"
        field="birthday"
        errorField={errorField}
      >
        <Input
          {...props("birthday", "birthday")}
          type="date"
          defaultValue={values.birthday}
          required
          min={BIRTHDAY_RANGE[0]}
          max={BIRTHDAY_RANGE[1]}
          autoComplete="bday"
        />
      </Field>
      <Field id="phone" label="電話" field="phone" errorField={errorField}>
        <Input
          {...props("phone", "phone")}
          type="tel"
          defaultValue={values.phone}
          required
          pattern={PHONE_PATTERN}
          inputMode="tel"
          autoComplete="tel"
          placeholder="0912345678"
        />
      </Field>
      <Field
        id="nycuEmail"
        label="交大 Email（選填）"
        field="nycu_email"
        errorField={errorField}
      >
        <Input
          {...props("nycuEmail", "nycu_email")}
          type="email"
          defaultValue={values.nycuEmail}
          maxLength={LIMITS.email}
        />
      </Field>
      <Field
        id="department"
        label="系所"
        field="department"
        errorField={errorField}
      >
        <Input
          {...props("department", "department")}
          defaultValue={values.department}
          required
          maxLength={LIMITS.department}
        />
      </Field>
      <input type="hidden" name="lineKind" value={lineKind} />
      <Tabs
        value={lineKind}
        onValueChange={(v) => setLineKind(v === "id" ? "id" : "url")}
        className="gap-2"
      >
        <span className="text-body font-medium">LINE</span>
        <TabsList>
          <TabsTrigger value="url">好友邀請連結</TabsTrigger>
          <TabsTrigger value="id">LINE ID</TabsTrigger>
        </TabsList>
      </Tabs>
      {lineKind === "url" ? (
        <Field
          id="lineUrl"
          label="好友邀請連結"
          field="line_url"
          errorField={errorField}
        >
          <Input
            {...props("lineUrl", "line_url")}
            type="url"
            value={lineUrl}
            onChange={(e) => setLineUrl(e.target.value)}
            required
            maxLength={LIMITS.lineUrl}
            placeholder="https://line.me/ti/p/…"
          />
        </Field>
      ) : (
        <Field
          id="lineId"
          label="LINE ID"
          field="line_id"
          errorField={errorField}
        >
          <Input
            {...props("lineId", "line_id")}
            value={lineId}
            onChange={(e) => setLineId(e.target.value)}
            required
            maxLength={LIMITS.lineId}
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
      )}
    </div>
  )
}
