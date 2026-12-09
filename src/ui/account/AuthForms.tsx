"use client";
import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, LogIn, Mail, UserPlus } from "lucide-react";
import { EMAIL_RE, MIN_PASSWORD, displayNameProblem, passwordProblem, passwordStrength } from "@/lib/accounts";
import { Button, Segmented, cx } from "../common/ui";
import { changePassword, sendLoginLink, sendPasswordReset, signIn, signUp } from "./cloudSync";

const inputClass =
  "h-12 w-full rounded-xl border-2 border-line bg-surface px-4 outline-none transition focus:border-brand aria-[invalid=true]:border-bad";

export const Field: React.FC<{ id: string; label: string; hint?: React.ReactNode; error?: string | null; children: React.ReactNode }> = ({
  id,
  label,
  hint,
  error,
  children,
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-medium">
      {label}
    </label>
    {children}
    {error ? (
      <p id={`${id}-err`} className="text-sm text-bad">
        {error}
      </p>
    ) : (
      hint && <p className="text-xs text-muted">{hint}</p>
    )}
  </div>
);

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }> = ({ invalid, className, ...rest }) => (
  <input aria-invalid={invalid || undefined} aria-describedby={invalid ? `${rest.id}-err` : undefined} className={cx(inputClass, className)} {...rest} />
);

export const PasswordInput: React.FC<{
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  invalid?: boolean;
  showStrength?: boolean;
}> = ({ id, value, onChange, autoComplete, invalid, showStrength }) => {
  const [show, setShow] = useState(false);
  const strength = passwordStrength(value);
  const labels = ["Rất yếu", "Yếu", "Tạm được", "Mạnh", "Rất mạnh"];
  const colors = ["bg-bad", "bg-bad", "bg-warn", "bg-good", "bg-good"];
  return (
    <div>
      <div className="relative">
        <TextInput
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          invalid={invalid}
          className="pr-12"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-fg cursor-pointer"
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2 flex items-center gap-2" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cx("h-1.5 rounded-full transition-colors", i <= Math.max(strength, 1) ? colors[strength] : "bg-surface-2")} />
            ))}
          </div>
          <span className="w-16 text-right text-xs text-muted">{labels[strength]}</span>
        </div>
      )}
    </div>
  );
};

const Notice: React.FC<{ tone: "good" | "bad"; children: React.ReactNode }> = ({ tone, children }) => (
  <div role={tone === "bad" ? "alert" : "status"} className={cx("rounded-xl p-3 text-sm animate-fade-up", tone === "good" ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
    {children}
  </div>
);

type Mode = "signin" | "signup" | "forgot" | "link";

export const AuthForms: React.FC = () => {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<React.ReactNode>(null);
  const [touched, setTouched] = useState(false);

  const emailError = touched && !EMAIL_RE.test(email.trim()) ? "Email chưa đúng định dạng." : null;
  const passwordError = touched && mode === "signup" ? passwordProblem(password) : touched && mode === "signin" && !password ? "Hãy nhập mật khẩu." : null;
  const confirmError = touched && mode === "signup" && confirm !== password ? "Hai mật khẩu chưa khớp." : null;
  const nameError = touched && mode === "signup" ? displayNameProblem(name) : null;

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setDone(null);
    setTouched(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const mail = email.trim();
    if (!EMAIL_RE.test(mail)) return;
    if (mode === "signup" && (passwordProblem(password) || confirm !== password || displayNameProblem(name))) return;
    if (mode === "signin" && !password) return;
    setBusy(true);
    setError(null);
    let problem: string | null = null;
    if (mode === "signin") problem = await signIn(mail, password);
    else if (mode === "signup") {
      const r = await signUp(mail, password, name);
      problem = r.error;
      if (!problem && r.needsConfirm)
        setDone(
          <>
            <p className="font-semibold">Đăng ký thành công! Còn một bước nữa.</p>
            <p>Mở email gửi tới {mail} và bấm link xác nhận (xem cả thư rác). Sau đó bạn sẽ được đăng nhập.</p>
          </>,
        );
    } else if (mode === "forgot") {
      problem = await sendPasswordReset(mail);
      if (!problem) setDone(<p>Nếu {mail} có tài khoản, bạn sẽ nhận email đặt lại mật khẩu trong ít phút.</p>);
    } else {
      problem = await sendLoginLink(mail);
      if (!problem) setDone(<p>Đã gửi link đăng nhập tới {mail}. Mở email và bấm vào link.</p>);
    }
    setBusy(false);
    setError(problem);
  };

  const title = { signin: "Đăng nhập", signup: "Tạo tài khoản", forgot: "Quên mật khẩu", link: "Đăng nhập bằng link email" }[mode];

  return (
    <div className="space-y-5">
      {(mode === "signin" || mode === "signup") && (
        <Segmented
          label="Đăng nhập hoặc đăng ký"
          value={mode}
          onChange={switchMode}
          className="w-full [&>*]:flex-1"
          options={[
            { value: "signin", label: "Đăng nhập" },
            { value: "signup", label: "Đăng ký" },
          ]}
        />
      )}
      {(mode === "forgot" || mode === "link") && <h2 className="text-lg font-bold">{title}</h2>}

      {done ? (
        <Notice tone="good">{done}</Notice>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4" key={mode}>
          {mode === "signup" && (
            <Field id="name" label="Tên hiển thị" error={nameError} hint="Tên này hiện trong trang quản lý tài khoản.">
              <TextInput id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" maxLength={40} invalid={!!nameError} />
            </Field>
          )}
          <Field id="email" label="Email" error={emailError}>
            <TextInput
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@vidu.com"
              invalid={!!emailError}
            />
          </Field>
          {(mode === "signin" || mode === "signup") && (
            <Field
              id="password"
              label="Mật khẩu"
              error={passwordError}
              hint={mode === "signup" ? `Ít nhất ${MIN_PASSWORD} ký tự, có cả chữ và số.` : undefined}
            >
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                invalid={!!passwordError}
                showStrength={mode === "signup"}
              />
            </Field>
          )}
          {mode === "signup" && (
            <Field id="confirm" label="Nhập lại mật khẩu" error={confirmError}>
              <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" invalid={!!confirmError} />
            </Field>
          )}
          {error && <Notice tone="bad">{error}</Notice>}
          <Button type="submit" tone="primary" size="lg" disabled={busy} className="w-full">
            {mode === "signin" && <LogIn className="size-5" />}
            {mode === "signup" && <UserPlus className="size-5" />}
            {mode === "forgot" && <KeyRound className="size-5" />}
            {mode === "link" && <Mail className="size-5" />}
            {busy ? "Đang xử lý…" : { signin: "Đăng nhập", signup: "Tạo tài khoản", forgot: "Gửi email đặt lại mật khẩu", link: "Gửi link đăng nhập" }[mode]}
          </Button>
        </form>
      )}

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {mode === "signin" && (
          <>
            <button type="button" className="text-brand hover:underline cursor-pointer" onClick={() => switchMode("forgot")}>
              Quên mật khẩu?
            </button>
            <button type="button" className="text-muted hover:text-fg hover:underline cursor-pointer" onClick={() => switchMode("link")}>
              Đăng nhập bằng link email
            </button>
          </>
        )}
        {mode !== "signin" && mode !== "signup" && (
          <button type="button" className="text-brand hover:underline cursor-pointer" onClick={() => switchMode("signin")}>
            ← Quay lại đăng nhập
          </button>
        )}
        {mode === "signup" && <p className="text-center text-xs text-muted">Tài khoản đầu tiên đăng ký trên trang sẽ là Super Admin.</p>}
      </div>
    </div>
  );
};

/** New password form, used after a reset link and from the account page. */
export const NewPasswordForm: React.FC<{ onDone?: () => void; title?: string }> = ({ onDone, title }) => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const pError = touched ? passwordProblem(password) : null;
  const cError = touched && confirm !== password ? "Hai mật khẩu chưa khớp." : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (passwordProblem(password) || confirm !== password) return;
    setBusy(true);
    const problem = await changePassword(password);
    setBusy(false);
    setError(problem);
    if (!problem) {
      setOk(true);
      setPassword("");
      setConfirm("");
      setTouched(false);
      onDone?.();
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {title && <h3 className="font-semibold">{title}</h3>}
      <Field id="new-password" label="Mật khẩu mới" error={pError} hint={`Ít nhất ${MIN_PASSWORD} ký tự, có cả chữ và số.`}>
        <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!pError} showStrength />
      </Field>
      <Field id="new-confirm" label="Nhập lại mật khẩu mới" error={cError}>
        <PasswordInput id="new-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" invalid={!!cError} />
      </Field>
      {error && <Notice tone="bad">{error}</Notice>}
      {ok && <Notice tone="good">Đã đổi mật khẩu.</Notice>}
      <Button type="submit" tone="primary" disabled={busy}>
        <KeyRound className="size-4" /> {busy ? "Đang lưu…" : "Lưu mật khẩu mới"}
      </Button>
    </form>
  );
};
