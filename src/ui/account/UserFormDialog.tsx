"use client";
import React, { useEffect, useState } from "react";
import { Check, Copy, Dices, UserPlus, Save } from "lucide-react";
import { type AdminUser, type Role, EMAIL_RE, MIN_PASSWORD, ROLE_LABEL, displayNameProblem, generatePassword, passwordProblem } from "@/lib/accounts";
import { Button, Panel, Segmented } from "../common/ui";
import { Field, PasswordInput, TextInput } from "./AuthForms";

export interface UserFormValues {
  email: string;
  displayName: string;
  password: string;
  role: Role;
}

/** Create (no user given) or edit an account. Returns an error message, or null when saved. */
export const UserFormDialog: React.FC<{
  user: AdminUser | null;
  roles: Role[];
  onCancel: () => void;
  onSubmit: (values: UserFormValues) => Promise<string | null>;
}> = ({ user, roles, onCancel, onSubmit }) => {
  const editing = !!user;
  const [name, setName] = useState(user?.displayName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("user");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<UserFormValues | null>(null);
  const [copied, setCopied] = useState(false);

  const nameError = touched ? displayNameProblem(name) : null;
  const emailError = touched && !EMAIL_RE.test(email.trim()) ? "Email chưa đúng định dạng." : null;
  // When editing, an empty password keeps the current one.
  const passwordError = touched && (!editing || password) ? passwordProblem(password) : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (displayNameProblem(name) || !EMAIL_RE.test(email.trim()) || ((!editing || password) && passwordProblem(password))) return;
    const values = { email: email.trim().toLowerCase(), displayName: name.trim(), password, role };
    setBusy(true);
    setError(null);
    const problem = await onSubmit(values);
    setBusy(false);
    if (problem) setError(problem);
    else if (password) setSaved(values);
    else onCancel();
  };

  const credentials = saved ? `Trang: ${window.location.origin}/account\nEmail: ${saved.email}\nMật khẩu: ${saved.password}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(credentials);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-end p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="user-form-title">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => !busy && onCancel()} />
      <Panel className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md space-y-4 overflow-y-auto p-5 shadow-card animate-fade-up">
        <h2 id="user-form-title" className="text-lg font-bold">
          {saved ? (editing ? "Đã lưu thay đổi" : "Đã tạo tài khoản") : editing ? `Sửa tài khoản ${user.displayName || user.email}` : "Tạo tài khoản mới"}
        </h2>

        {saved ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Tài khoản dùng được ngay, không cần xác nhận email. Gửi thông tin dưới đây cho người học (mật khẩu chỉ hiện một lần):
            </p>
            <pre className="whitespace-pre-wrap break-all rounded-xl bg-surface-2 p-3 font-mono text-sm">{credentials}</pre>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button tone="ghost" onClick={onCancel}>
                Đóng
              </Button>
              <Button tone="primary" onClick={() => void copy()}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Đã sao chép" : "Sao chép thông tin"}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <Field id="u-name" label="Tên hiển thị" error={nameError}>
              <TextInput id="u-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus invalid={!!nameError} />
            </Field>
            <Field id="u-email" label="Email đăng nhập" error={emailError} hint="Không cần là email thật: hệ thống không gửi thư nào.">
              <TextInput
                id="u-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                invalid={!!emailError}
              />
            </Field>
            <Field
              id="u-password"
              label={editing ? "Mật khẩu mới" : "Mật khẩu"}
              error={passwordError}
              hint={editing ? "Để trống nếu giữ mật khẩu cũ." : `Ít nhất ${MIN_PASSWORD} ký tự, có cả chữ và số.`}
            >
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <PasswordInput id="u-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!passwordError} showStrength />
                </div>
                <Button tone="secondary" className="h-12 shrink-0" onClick={() => setPassword(generatePassword())} title="Tạo mật khẩu ngẫu nhiên">
                  <Dices className="size-4" /> <span className="hidden sm:inline">Ngẫu nhiên</span>
                </Button>
              </div>
            </Field>
            {!editing && roles.length > 1 && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">Vai trò</p>
                <Segmented
                  label="Vai trò"
                  value={role}
                  onChange={setRole}
                  className="grid! w-full grid-cols-2"
                  options={roles.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
                />
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad">
                {error}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button tone="ghost" onClick={onCancel} disabled={busy}>
                Huỷ
              </Button>
              <Button type="submit" tone="primary" disabled={busy}>
                {editing ? <Save className="size-4" /> : <UserPlus className="size-4" />}
                {busy ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Tạo tài khoản"}
              </Button>
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
};
