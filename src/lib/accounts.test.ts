import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  type AdminUser,
  type Profile,
  authErrorText,
  canChangeRole,
  canChangeStatus,
  canDelete,
  creatableRoles,
  generatePassword,
  filterUsers,
  passwordProblem,
  passwordStrength,
  toAdminUser,
  toProfile,
  userStats,
} from "./accounts";

const profile: fc.Arbitrary<Profile> = fc.record({
  id: fc.constantFrom("a", "b", "c"),
  email: fc.constant("x@y.z"),
  displayName: fc.constant("X"),
  role: fc.constantFrom("super_admin" as const, "admin" as const, "user" as const),
  status: fc.constantFrom("active" as const, "disabled" as const),
});

describe("account permissions", () => {
  it("nobody can act on themselves or on a super admin, and locked accounts can do nothing", () => {
    fc.assert(
      fc.property(profile, profile, (actor, target) => {
        const any = canChangeRole(actor, target) || canChangeStatus(actor, target) || canDelete(actor, target);
        if (actor.id === target.id || target.role === "super_admin" || actor.status === "disabled") expect(any).toBe(false);
        if (actor.role === "user") expect(any).toBe(false);
        if (actor.role === "admin") {
          expect(canChangeRole(actor, target) || canDelete(actor, target)).toBe(false);
          if (canChangeStatus(actor, target)) expect(target.role).toBe("user");
        }
      }),
    );
  });

  it("a super admin can manage other admins and learners", () => {
    const sa: Profile = { id: "a", email: "", displayName: "", role: "super_admin", status: "active" };
    const ad: Profile = { ...sa, id: "b", role: "admin" };
    expect(canChangeRole(sa, ad)).toBe(true);
    expect(canChangeStatus(sa, ad)).toBe(true);
    expect(canDelete(sa, { ...ad, role: "user" })).toBe(true);
  });
});

describe("passwords and messages", () => {
  it("accepts 8+ characters with letters and digits", () => {
    expect(passwordProblem("abc12345")).toBeNull();
    expect(passwordProblem("abcdefgh")).not.toBeNull();
    expect(passwordProblem("a1")).not.toBeNull();
  });
  it("strength stays within 0..4 and invalid passwords score at most 1", () => {
    fc.assert(
      fc.property(fc.string(), (p) => {
        const s = passwordStrength(p);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(4);
        if (passwordProblem(p)) expect(s).toBeLessThanOrEqual(1);
      }),
    );
  });
  it("translates common auth errors", () => {
    expect(authErrorText("Invalid login credentials")).toMatch(/không đúng/);
    expect(authErrorText("User already registered")).toMatch(/đã có tài khoản/);
    expect(authErrorText("something odd")).toBe("something odd");
  });
});

describe("user list", () => {
  const row = (id: string, role: string, status: string, email: string, last: string | null) =>
    toAdminUser({ id, role, status, email, display_name: email.split("@")[0], created_at: "2026-01-01", last_seen_at: last, learned: 3 })!;
  const users: AdminUser[] = [
    row("1", "super_admin", "active", "boss@a.vn", "2026-12-08T00:00:00Z"),
    row("2", "user", "disabled", "lan@a.vn", null),
    row("3", "admin", "active", "minh@b.vn", "2026-10-01T00:00:00Z"),
  ];
  it("filters by search text and group", () => {
    expect(filterUsers(users, "lan", "all").map((u) => u.id)).toEqual(["2"]);
    expect(filterUsers(users, "", "admins").map((u) => u.id)).toEqual(["1", "3"]);
    expect(filterUsers(users, "", "disabled").map((u) => u.id)).toEqual(["2"]);
  });
  it("counts stats", () => {
    expect(userStats(users, Date.parse("2026-12-09T00:00:00Z"))).toEqual({ total: 3, admins: 2, disabled: 1, activeWeek: 1 });
  });
  it("rejects malformed rows", () => {
    expect(toProfile({ id: "x", role: "owner" })).toBeNull();
    expect(toProfile(null)).toBeNull();
  });
});

describe("admin-created accounts", () => {
  it("generated passwords always pass the rules", () => {
    fc.assert(
      fc.property(fc.infiniteStream(fc.double({ min: 0, max: 0.999999, noNaN: true })), (stream) => {
        const it = stream[Symbol.iterator]();
        const p = generatePassword(() => it.next().value as number);
        expect(p).toHaveLength(12);
        expect(passwordProblem(p)).toBeNull();
      }),
    );
  });
  it("only a super admin can create admins", () => {
    const base: Profile = { id: "a", email: "", displayName: "", role: "super_admin", status: "active" };
    expect(creatableRoles(base)).toEqual(["user", "admin"]);
    expect(creatableRoles({ ...base, role: "admin" })).toEqual(["user"]);
    expect(creatableRoles({ ...base, role: "user" })).toEqual([]);
    expect(creatableRoles({ ...base, status: "disabled" })).toEqual([]);
  });
});
