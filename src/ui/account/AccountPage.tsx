"use client";
import Link from "next/link";
import React, { useState } from "react";
import { CheckCircle2, CloudOff, CloudUpload, Lock, LogOut, Pencil, RefreshCw, ShieldCheck, Smartphone, Users } from "lucide-react";
import { cloudConfigured } from "@/lib/cloud";
import { ROLE_LABEL, displayNameProblem, isAdmin } from "@/lib/accounts";
import { Badge, Button, PageHeader, Panel, Spinner } from "../common/ui";
import { useHydrated } from "../common/hooks";
import { AuthForms, Field, NewPasswordForm, TextInput } from "./AuthForms";
import { signOut, syncNow, updateDisplayName, useCloud } from "./cloudSync";

const formatTime = (iso: string | null) => (iso ? new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "chưa có");

const Benefits = () => (
  <ul className="space-y-3">
    {[
      { icon: Smartphone, title: "Học trên mọi thiết bị", text: "Điện thoại và máy tính dùng chung tiến độ." },
      { icon: CloudUpload, title: "Tự động lưu", text: "Học xong vài giây là tiến độ đã nằm trên mây." },
      { icon: ShieldCheck, title: "Không mất dữ liệu", text: "Xoá trình duyệt hay đổi máy vẫn giữ được bài đã học." },
    ].map(({ icon: Icon, title, text }) => (
      <li key={title} className="flex gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Icon className="size-5" />
        </span>
        <span>
          <span className="block font-semibold">{title}</span>
          <span className="text-sm text-muted">{text}</span>
        </span>
      </li>
    ))}
  </ul>
);

const RoleBadge: React.FC<{ role: keyof typeof ROLE_LABEL }> = ({ role }) => (
  <Badge tone={role === "user" ? "muted" : role === "admin" ? "brand" : "warn"}>
    {role !== "user" && <ShieldCheck className="size-3.5" />} {ROLE_LABEL[role]}
  </Badge>
);

const NameEditor: React.FC<{ name: string; onClose: () => void }> = ({ name, onClose }) => {
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = displayNameProblem(value);
    if (problem) return setError(problem);
    setBusy(true);
    const err = await updateDisplayName(value);
    setBusy(false);
    if (err) setError(err);
    else onClose();
  };
  return (
    <form onSubmit={save} className="space-y-3 animate-fade-up">
      <Field id="display-name" label="Tên hiển thị" error={error}>
        <TextInput id="display-name" value={value} onChange={(e) => setValue(e.target.value)} maxLength={40} autoFocus invalid={!!error} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" tone="primary" size="sm" disabled={busy}>
          {busy ? "Đang lưu…" : "Lưu"}
        </Button>
        <Button tone="ghost" size="sm" onClick={onClose}>
          Huỷ
        </Button>
      </div>
    </form>
  );
};

const SignedIn: React.FC = () => {
  const cloud = useCloud();
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const profile = cloud.profile;
  const name = profile?.displayName || cloud.email?.split("@")[0] || "Bạn";
  const isLocked = profile?.status === "disabled";

  return (
    <div className="space-y-4">
      <Panel className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-2xl font-bold text-white">{name[0]?.toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-lg font-bold">{name}</p>
              {profile && <RoleBadge role={profile.role} />}
            </div>
            <p className="truncate text-sm text-muted">{cloud.email}</p>
          </div>
          {!editing && profile && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Đổi tên hiển thị"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg cursor-pointer"
            >
              <Pencil className="size-4" />
            </button>
          )}
        </div>
        {editing && <NameEditor name={profile?.displayName ?? ""} onClose={() => setEditing(false)} />}
        {isLocked && (
          <div role="alert" className="flex gap-3 rounded-xl bg-bad-soft p-3 text-sm text-bad">
            <Lock className="size-5 shrink-0" />
            <p>Tài khoản đang bị khoá nên tiến độ không được lưu lên mây. Bạn vẫn học bình thường trên máy này. Hãy liên hệ quản trị viên để mở khoá.</p>
          </div>
        )}
        {!profile && !isLocked && cloud.status !== "syncing" && (
          <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">
            Chưa đọc được hồ sơ tài khoản. Có thể bảng dữ liệu chưa được tạo (chạy file supabase/schema.sql).
          </p>
        )}
        {isAdmin(profile) && (
          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-xl border-2 border-brand/30 bg-brand-soft p-3 text-brand transition hover:border-brand active:scale-[0.99]"
          >
            <Users className="size-5 shrink-0" />
            <span className="flex-1">
              <span className="block font-semibold">Quản lý tài khoản</span>
              <span className="text-sm opacity-80">Xem, phân quyền, khoá hoặc xoá tài khoản người học</span>
            </span>
            <span aria-hidden>→</span>
          </Link>
        )}
      </Panel>

      {!isLocked && (
        <Panel className="space-y-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 font-bold">Đồng bộ tiến độ</h2>
            {cloud.status === "synced" && (
              <Badge tone="good">
                <CheckCircle2 className="size-3.5" /> Đã đồng bộ
              </Badge>
            )}
            {cloud.status === "syncing" && <Badge tone="brand">Đang đồng bộ…</Badge>}
            {cloud.status === "error" && <Badge tone="bad">Lỗi đồng bộ</Badge>}
          </div>
          {cloud.error && <p className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{cloud.error}</p>}
          <p className="text-sm text-muted">Lần gần nhất: {formatTime(cloud.lastSync)}. Tiến độ tự lưu vài giây sau mỗi lần học.</p>
          <Button tone="secondary" onClick={() => void syncNow()} disabled={cloud.status === "syncing"}>
            <RefreshCw className={cloud.status === "syncing" ? "size-4 animate-spin" : "size-4"} /> Đồng bộ ngay
          </Button>
        </Panel>
      )}

      <Panel className="space-y-3 p-5 sm:p-6">
        <h2 className="font-bold">Bảo mật</h2>
        {changingPassword ? (
          <NewPasswordForm onDone={() => window.setTimeout(() => setChangingPassword(false), 1500)} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button tone="secondary" onClick={() => setChangingPassword(true)}>
              Đổi mật khẩu
            </Button>
            <Button tone="ghost" onClick={() => void signOut()}>
              <LogOut className="size-4" /> Đăng xuất
            </Button>
          </div>
        )}
        <p className="text-xs text-muted">Đăng xuất không xoá tiến độ trên máy này. Lần sau đăng nhập, dữ liệu hai bên được gộp lại.</p>
      </Panel>
    </div>
  );
};

const AccountPage: React.FC = () => {
  const hydrated = useHydrated();
  const cloud = useCloud();

  let body: React.ReactNode;
  if (!hydrated || cloud.status === "loading") body = <Spinner />;
  else if (!cloudConfigured || cloud.status === "off")
    body = (
      <Panel className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <CloudOff className="size-8 shrink-0 text-muted" />
          <div>
            <h2 className="text-lg font-bold">Đăng nhập chưa được bật trên trang này</h2>
            <p className="text-sm text-muted">Tiến độ hiện được lưu ngay trong trình duyệt của bạn.</p>
          </div>
        </div>
        <p className="text-sm">
          Trong lúc chờ, bạn vẫn sao lưu được: vào{" "}
          <Link href="/stats" className="text-brand underline">
            Thống kê
          </Link>{" "}
          → “Sao lưu tiến độ” để tải file, rồi khôi phục trên máy khác.
        </p>
      </Panel>
    );
  else if (cloud.userId && cloud.recovery)
    body = (
      <Panel className="mx-auto max-w-md p-6">
        <NewPasswordForm title="Đặt mật khẩu mới cho tài khoản của bạn" />
      </Panel>
    );
  else if (cloud.userId) body = <SignedIn />;
  else
    body = (
      <div className="grid gap-4 md:grid-cols-[1fr_minmax(0,26rem)] md:items-start">
        <Panel className="order-2 p-6 md:order-1">
          <Benefits />
        </Panel>
        <Panel className="order-1 p-5 sm:p-6 md:order-2">
          <AuthForms />
        </Panel>
      </div>
    );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Tài khoản" subtitle="Đăng ký hoặc đăng nhập để lưu tiến độ học lên mây và học tiếp trên mọi thiết bị." />
      {body}
    </div>
  );
};

export default AccountPage;
