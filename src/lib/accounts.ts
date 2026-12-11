/**
 * Accounts and roles. The database (supabase/schema.sql) enforces the same
 * rules; these helpers only decide what the interface offers.
 */
export type Role = "super_admin" | "admin" | "user";
export type AccountStatus = "active" | "disabled";

export interface Profile {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  status: AccountStatus;
}

export interface AdminUser extends Profile {
  createdAt: string;
  lastSeenAt: string | null;
  learned: number;
  syncedAt: string | null;
}

export const ROLE_LABEL: Record<Role, string> = { super_admin: "Super Admin", admin: "Admin", user: "Người học" };

const isRole = (v: unknown): v is Role => v === "super_admin" || v === "admin" || v === "user";
const str = (v: unknown) => (typeof v === "string" ? v : "");
const optStr = (v: unknown) => (typeof v === "string" ? v : null);

export function toProfile(row: Record<string, unknown> | null | undefined): Profile | null {
  if (!row || typeof row.id !== "string" || !isRole(row.role)) return null;
  return {
    id: row.id,
    email: str(row.email),
    displayName: str(row.display_name),
    role: row.role,
    status: row.status === "disabled" ? "disabled" : "active",
  };
}

export function toAdminUser(row: Record<string, unknown>): AdminUser | null {
  const p = toProfile(row);
  if (!p) return null;
  return {
    ...p,
    createdAt: str(row.created_at),
    lastSeenAt: optStr(row.last_seen_at),
    learned: typeof row.learned === "number" ? row.learned : 0,
    syncedAt: optStr(row.synced_at),
  };
}

export const isAdmin = (p: Profile | null) => !!p && p.status === "active" && (p.role === "admin" || p.role === "super_admin");

/** Who may change whose role: only a super admin, never their own, never another super admin. */
export const canChangeRole = (actor: Profile, target: Profile) =>
  actor.status === "active" && actor.role === "super_admin" && actor.id !== target.id && target.role !== "super_admin";

/** Locking: super admin locks anyone but super admins; admin locks normal learners only. */
export function canChangeStatus(actor: Profile, target: Profile): boolean {
  if (actor.status !== "active" || actor.id === target.id || target.role === "super_admin") return false;
  if (actor.role === "super_admin") return true;
  return actor.role === "admin" && target.role === "user";
}

export const canDelete = canChangeRole;

export const MIN_PASSWORD = 8;

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD) return `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Mật khẩu cần có cả chữ và số.";
  return null;
}

/** 0 (weak) to 4 (strong), for the strength bar. */
export function passwordStrength(password: string): number {
  let score = 0;
  if (password.length >= MIN_PASSWORD) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return passwordProblem(password) ? Math.min(score, 1) : score;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function displayNameProblem(name: string): string | null {
  const n = name.trim();
  if (n.length === 0) return "Hãy nhập tên hiển thị.";
  if (n.length > 40) return "Tên hiển thị tối đa 40 ký tự.";
  return null;
}

/** Supabase's English messages, in Vietnamese. */
export function authErrorText(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email hoặc mật khẩu không đúng.";
  if (m.includes("email not confirmed")) return "Email chưa được xác nhận. Hãy mở thư xác nhận trong hộp thư của bạn.";
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("user already exists"))
    return "Email này đã có tài khoản. Hãy đăng nhập hoặc dùng “Quên mật khẩu”.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Bạn thao tác quá nhanh. Đợi một lát rồi thử lại.";
  if (m.includes("password should be") || m.includes("weak password")) return "Mật khẩu quá yếu. Hãy dùng mật khẩu dài hơn, có chữ và số.";
  if (m.includes("same password") || m.includes("different from the old")) return "Mật khẩu mới phải khác mật khẩu cũ.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "Trang hiện không nhận đăng ký mới.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  if (m.includes("jwt") || (m.includes("session") && m.includes("missing"))) return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
  if (m.includes("could not find the function") || m.includes("schema cache"))
    return "Cơ sở dữ liệu chưa được cập nhật. Hãy chạy lại file supabase/schema.sql trong Supabase → SQL Editor.";
  if (m.includes("row-level security")) return "Tài khoản đang bị khoá nên không lưu được.";
  return raw;
}

export type UserFilter = "all" | "admins" | "active" | "disabled";

export function filterUsers(users: AdminUser[], query: string, filter: UserFilter): AdminUser[] {
  const q = query.trim().toLowerCase();
  return users.filter((u) => {
    if (filter === "admins" && u.role === "user") return false;
    if (filter === "active" && u.status !== "active") return false;
    if (filter === "disabled" && u.status !== "disabled") return false;
    return !q || u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
  });
}

export function userStats(users: AdminUser[], now = Date.now()) {
  const week = 7 * 24 * 3600 * 1000;
  return {
    total: users.length,
    admins: users.filter((u) => u.role !== "user").length,
    disabled: users.filter((u) => u.status === "disabled").length,
    activeWeek: users.filter((u) => u.lastSeenAt && now - Date.parse(u.lastSeenAt) <= week).length,
  };
}

/** Editing someone's name, e-mail or password follows the locking rule. */
export const canEdit = canChangeStatus;

/** Roles an admin may give to an account they create. */
export function creatableRoles(actor: Profile | null): Role[] {
  if (!actor || actor.status !== "active") return [];
  if (actor.role === "super_admin") return ["user", "admin"];
  return actor.role === "admin" ? ["user"] : [];
}

/** A readable random password that passes passwordProblem (letters, digits, a symbol). */
export function generatePassword(random: () => number = Math.random, length = 12): string {
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const upper = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const digits = "23456789";
  const symbols = "!@#$%*?";
  const all = lower + upper + digits;
  const pick = (set: string) => set[Math.floor(random() * set.length) % set.length];
  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)) % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
