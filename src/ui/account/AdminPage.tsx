"use client";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, Lock, LockOpen, Pencil, RefreshCw, Search, ShieldCheck, ShieldOff, Trash2, UserPlus, UserRound, Users } from "lucide-react";
import { cloud as client, cloudConfigured } from "@/lib/cloud";
import {
  type AdminUser,
  type UserFilter,
  ROLE_LABEL,
  authErrorText,
  canChangeRole,
  canChangeStatus,
  canDelete,
  canEdit,
  creatableRoles,
  filterUsers,
  isAdmin,
  toAdminUser,
  userStats,
} from "@/lib/accounts";
import { Badge, Button, EmptyState, PageHeader, Panel, Segmented, Spinner, cx } from "../common/ui";
import { useHydrated } from "../common/hooks";
import { loadProfile, useCloud } from "./cloudSync";
import { UserFormDialog, type UserFormValues } from "./UserFormDialog";

type Action = { kind: "role" | "status" | "delete"; user: AdminUser };

const timeAgo = (iso: string | null) => {
  if (!iso) return "chưa từng";
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 2) return "vừa xong";
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
};

const errText = (e: unknown) => authErrorText(typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e));

const Stat: React.FC<{ icon: React.ElementType; label: string; value: number; tone: string }> = ({ icon: Icon, label, value, tone }) => (
  <Panel className="flex items-center gap-3 p-4">
    <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", tone)}>
      <Icon className="size-5" />
    </span>
    <span className="min-w-0">
      <span className="block text-2xl font-bold tabular-nums leading-tight">{value}</span>
      <span className="block text-xs leading-tight text-muted">{label}</span>
    </span>
  </Panel>
);

const ConfirmDialog: React.FC<{ action: Action; busy: boolean; error: string | null; onCancel: () => void; onConfirm: () => void }> = ({
  action,
  busy,
  error,
  onCancel,
  onConfirm,
}) => {
  const { kind, user } = action;
  const who = user.displayName || user.email;
  const copy = {
    role:
      user.role === "admin"
        ? { title: `Bỏ quyền Admin của ${who}?`, text: "Người này sẽ trở thành người học bình thường và không vào được trang quản lý.", cta: "Bỏ quyền Admin", tone: "warn" as const }
        : { title: `Cấp quyền Admin cho ${who}?`, text: "Admin xem được mọi tài khoản và khoá, mở khoá người học. Chỉ Super Admin mới đổi quyền và xoá tài khoản.", cta: "Cấp quyền Admin", tone: "primary" as const },
    status:
      user.status === "active"
        ? { title: `Khoá tài khoản ${who}?`, text: "Người này vẫn học được trên máy của họ nhưng không lưu tiến độ lên mây cho đến khi được mở khoá.", cta: "Khoá tài khoản", tone: "warn" as const }
        : { title: `Mở khoá tài khoản ${who}?`, text: "Tiến độ của người này sẽ lại được đồng bộ lên mây.", cta: "Mở khoá", tone: "good" as const },
    delete: {
      title: `Xoá vĩnh viễn tài khoản ${who}?`,
      text: `Tài khoản ${user.email} và toàn bộ tiến độ đã lưu trên mây sẽ bị xoá và không thể khôi phục.`,
      cta: "Xoá vĩnh viễn",
      tone: "bad" as const,
    },
  }[kind];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-end p-3 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => !busy && onCancel()} />
      <Panel className="relative w-full max-w-md space-y-4 p-5 shadow-card animate-fade-up">
        <h2 id="confirm-title" className="text-lg font-bold">
          {copy.title}
        </h2>
        <p className="text-sm text-muted">{copy.text}</p>
        {error && <p className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button tone="ghost" onClick={onCancel} disabled={busy}>
            Huỷ
          </Button>
          <Button tone={copy.tone} onClick={onConfirm} disabled={busy} autoFocus>
            {busy ? "Đang xử lý…" : copy.cta}
          </Button>
        </div>
      </Panel>
    </div>
  );
};

const UserRow: React.FC<{ user: AdminUser; me: string; actions: React.ReactNode }> = ({ user, me, actions }) => (
  <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span
        className={cx(
          "grid size-11 shrink-0 place-items-center rounded-full text-lg font-bold",
          user.status === "disabled" ? "bg-surface-2 text-muted" : user.role === "user" ? "bg-brand-soft text-brand" : "bg-brand text-white",
        )}
      >
        {(user.displayName || user.email)[0]?.toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cx("truncate font-semibold", user.status === "disabled" && "text-muted line-through")}>{user.displayName || "—"}</span>
          {user.id === me && <Badge tone="brand">Bạn</Badge>}
          <Badge tone={user.role === "user" ? "muted" : user.role === "admin" ? "brand" : "warn"}>{ROLE_LABEL[user.role]}</Badge>
          {user.status === "disabled" && (
            <Badge tone="bad">
              <Lock className="size-3" /> Đã khoá
            </Badge>
          )}
        </div>
        <p className="truncate text-sm text-muted">{user.email}</p>
        <p className="mt-0.5 text-xs text-muted">
          Tham gia {new Date(user.createdAt).toLocaleDateString("vi-VN")} · Hoạt động {timeAgo(user.lastSeenAt)} · {user.learned} thẻ đã học
        </p>
      </div>
    </div>
    {actions && <div className="flex flex-wrap gap-2 sm:justify-end">{actions}</div>}
  </li>
);

const AdminPage: React.FC = () => {
  const hydrated = useHydrated();
  const cloud = useCloud();
  const me = cloud.profile;
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** null: closed; "new": create; a user: edit. */
  const [form, setForm] = useState<AdminUser | "new" | null>(null);
  const allowed = isAdmin(me);

  const load = useCallback(async () => {
    const sb = client();
    if (!sb) return;
    setLoading(true);
    const { data, error: err } = await sb.rpc("admin_list_users");
    setLoading(false);
    if (err) return setError(errText(err));
    setError(null);
    setUsers(((data ?? []) as Record<string, unknown>[]).map(toAdminUser).filter((u): u is AdminUser => !!u));
  }, []);

  useEffect(() => {
    if (!allowed) return;
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [allowed, load]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const shown = useMemo(() => (users ? filterUsers(users, query, filter) : []), [users, query, filter]);
  const stats = useMemo(() => userStats(users ?? []), [users]);

  const run = async () => {
    const sb = client();
    if (!sb || !action) return;
    const { kind, user } = action;
    setBusy(true);
    setActionError(null);
    const call =
      kind === "role"
        ? sb.rpc("admin_set_role", { p_target: user.id, p_role: user.role === "admin" ? "user" : "admin" })
        : kind === "status"
          ? sb.rpc("admin_set_status", { p_target: user.id, p_status: user.status === "active" ? "disabled" : "active" })
          : sb.rpc("admin_delete_user", { p_target: user.id });
    const { error: err } = await call;
    setBusy(false);
    if (err) return setActionError(errText(err));
    setAction(null);
    const who = user.displayName || user.email;
    setToast(
      kind === "delete"
        ? `Đã xoá tài khoản ${who}.`
        : kind === "role"
          ? user.role === "admin"
            ? `${who} giờ là người học.`
            : `${who} giờ là Admin.`
          : user.status === "active"
            ? `Đã khoá ${who}.`
            : `Đã mở khoá ${who}.`,
    );
    await load();
  };

  const saveForm = async (values: UserFormValues): Promise<string | null> => {
    const sb = client();
    if (!sb || !form) return "Chưa kết nối được máy chủ.";
    const { error: err } =
      form === "new"
        ? await sb.rpc("admin_create_user", { p_email: values.email, p_password: values.password, p_display_name: values.displayName, p_role: values.role })
        : await sb.rpc("admin_update_user", {
            p_target: form.id,
            p_email: values.email,
            p_display_name: values.displayName,
            p_password: values.password || null,
          });
    if (err) return errText(err);
    setToast(form === "new" ? `Đã tạo tài khoản ${values.displayName}.` : `Đã lưu thay đổi cho ${values.displayName}.`);
    await load();
    return null;
  };

  const open = (kind: Action["kind"], user: AdminUser) => {
    setActionError(null);
    setAction({ kind, user });
  };

  let body: React.ReactNode;
  if (!hydrated || cloud.status === "loading" || (cloud.userId && !me && cloud.status === "syncing")) body = <Spinner />;
  else if (!cloudConfigured)
    body = <EmptyState icon={<Users className="size-10" />} title="Đăng nhập chưa được bật trên trang này" />;
  else if (!cloud.userId)
    body = (
      <EmptyState icon={<UserRound className="size-10" />} title="Bạn cần đăng nhập">
        <Link href="/account" className="text-brand underline">
          Đăng nhập bằng tài khoản quản trị
        </Link>
      </EmptyState>
    );
  else if (!allowed)
    body = (
      <EmptyState icon={<ShieldOff className="size-10" />} title="Bạn không có quyền vào trang này">
        Chỉ Admin và Super Admin mới quản lý được tài khoản.
      </EmptyState>
    );
  else
    body = (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Users} label="Tài khoản" value={stats.total} tone="bg-brand-soft text-brand" />
          <Stat icon={Activity} label="Hoạt động 7 ngày" value={stats.activeWeek} tone="bg-good-soft text-good" />
          <Stat icon={ShieldCheck} label="Quản trị viên" value={stats.admins} tone="bg-warn-soft text-warn" />
          <Stat icon={Lock} label="Đang bị khoá" value={stats.disabled} tone="bg-bad-soft text-bad" />
        </div>

        <Panel className="flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
          <div className="flex flex-1 items-center gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Tìm theo tên hoặc email</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên hoặc email"
                className="h-10 w-full rounded-xl border-2 border-line bg-surface pl-9 pr-3 text-sm outline-none transition focus:border-brand"
              />
            </label>
            <Button tone="ghost" size="sm" onClick={() => void load()} disabled={loading} aria-label="Tải lại danh sách" className="h-10 shrink-0">
              <RefreshCw className={cx("size-4", loading && "animate-spin")} />
            </Button>
          </div>
          <Segmented
            label="Lọc tài khoản"
            value={filter}
            onChange={setFilter}
            className="grid! w-full grid-cols-4 whitespace-nowrap lg:w-auto [&>button]:px-1.5 sm:[&>button]:px-3"
            options={[
              { value: "all", label: "Tất cả" },
              { value: "admins", label: "Quản trị" },
              { value: "active", label: "Hoạt động" },
              { value: "disabled", label: "Đã khoá" },
            ]}
          />
        </Panel>

        {error && (
          <div role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad">
            {error}
          </div>
        )}

        {users === null ? (
          !error && <Spinner />
        ) : shown.length === 0 ? (
          <EmptyState icon={<Search className="size-10" />} title="Không có tài khoản phù hợp" />
        ) : (
          <Panel className="overflow-hidden p-0">
            <ul className="divide-y divide-line">
              {shown.map((u) => {
                const role = me && canChangeRole(me, u);
                const status = me && canChangeStatus(me, u);
                const del = me && canDelete(me, u);
                const edit = me && canEdit(me, u);
                return (
                  <UserRow
                    key={u.id}
                    user={u}
                    me={me?.id ?? ""}
                    actions={
                      role || status || del || edit ? (
                        <>
                          {edit && (
                            <Button size="sm" tone="secondary" onClick={() => setForm(u)} aria-label={`Sửa tài khoản ${u.email}`}>
                              <Pencil className="size-4" /> Sửa
                            </Button>
                          )}
                          {role && (
                            <Button size="sm" tone="secondary" onClick={() => open("role", u)}>
                              {u.role === "admin" ? <ShieldOff className="size-4" /> : <ShieldCheck className="size-4" />}
                              {u.role === "admin" ? "Bỏ Admin" : "Cấp Admin"}
                            </Button>
                          )}
                          {status && (
                            <Button size="sm" tone={u.status === "active" ? "secondary" : "good"} onClick={() => open("status", u)}>
                              {u.status === "active" ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
                              {u.status === "active" ? "Khoá" : "Mở khoá"}
                            </Button>
                          )}
                          {del && (
                            <Button size="sm" tone="ghost" className="text-bad" onClick={() => open("delete", u)} aria-label={`Xoá tài khoản ${u.email}`}>
                              <Trash2 className="size-4" /> Xoá
                            </Button>
                          )}
                        </>
                      ) : null
                    }
                  />
                );
              })}
            </ul>
          </Panel>
        )}
        <p className="text-xs text-muted">
          Super Admin: tạo tài khoản (cả Admin), sửa, cấp/bỏ quyền Admin, khoá, mở khoá và xoá tài khoản. Admin: tạo, sửa, khoá và mở khoá người học. Tài khoản tạo ở đây dùng được ngay, không cần email. Không ai thay đổi được Super Admin.
        </p>
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Quản lý tài khoản"
        subtitle={me ? `Bạn đang đăng nhập với quyền ${ROLE_LABEL[me.role]}.` : "Dành cho quản trị viên."}
        actions={
          allowed && (
            <div className="flex gap-2">
              <Button tone="ghost" size="sm" onClick={() => void loadProfile().then(load)} aria-label="Làm mới">
                <RefreshCw className="size-4" /> <span className="hidden sm:inline">Làm mới</span>
              </Button>
              <Button tone="primary" size="sm" onClick={() => setForm("new")}>
                <UserPlus className="size-4" /> Tạo tài khoản
              </Button>
            </div>
          )
        }
      />
      {body}
      {/* Portalled: the page wrapper animates with a transform, which would trap fixed overlays under the nav bars. */}
      {action &&
        createPortal(<ConfirmDialog action={action} busy={busy} error={actionError} onCancel={() => setAction(null)} onConfirm={() => void run()} />, document.body)}
      {form &&
        createPortal(
          <UserFormDialog key={form === "new" ? "new" : form.id} user={form === "new" ? null : form} roles={creatableRoles(me)} onCancel={() => setForm(null)} onSubmit={saveForm} />,
          document.body,
        )}
      {toast &&
        createPortal(
        <div role="status" className="fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-fg px-4 py-2 text-sm text-surface shadow-card animate-fade-up md:bottom-8">
          {toast}
        </div>,
          document.body,
        )}
    </div>
  );
};

export default AdminPage;
