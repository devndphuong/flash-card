"use client";
import { useEffect, useSyncExternalStore } from "react";
import { CLOUD_TABLE, cloud, cloudConfigured } from "@/lib/cloud";
import { type CloudData, mergeGrammarStudy, mergeProgress, normalizeCloudData } from "@/lib/cloudMerge";
import { type Profile, authErrorText, toProfile } from "@/lib/accounts";
import { grammarStudyStore, progressStore } from "../common/hooks";

export interface CloudState {
  status: "off" | "loading" | "signedOut" | "syncing" | "synced" | "error" | "locked";
  email: string | null;
  userId: string | null;
  profile: Profile | null;
  lastSync: string | null;
  error: string | null;
  /** Opened from a password-reset email: the user should choose a new password. */
  recovery: boolean;
}

const INITIAL: CloudState = {
  status: cloudConfigured ? "loading" : "off",
  email: null,
  userId: null,
  profile: null,
  lastSync: null,
  error: null,
  recovery: false,
};
let state: CloudState = INITIAL;
const listeners = new Set<() => void>();
const setState = (patch: Partial<CloudState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useCloud = (): CloudState => useSyncExternalStore(subscribe, () => state, () => INITIAL);

const message = (e: unknown) =>
  authErrorText(e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e));

let applying = false;
const locked = () => state.profile?.status === "disabled";

/** Reads the signed-in user's profile (role, lock state, display name). */
export async function loadProfile(): Promise<Profile | null> {
  const sb = cloud();
  const userId = state.userId;
  if (!sb || !userId) return null;
  const { data, error } = await sb.from("profiles").select("id,email,display_name,role,status").eq("id", userId).maybeSingle();
  if (error) {
    setState({ error: message(error) });
    return null;
  }
  const profile = toProfile(data);
  setState({ profile, ...(profile?.status === "disabled" ? { status: "locked" as const } : {}) });
  return profile;
}

/** Downloads the cloud copy, merges it with this device, saves both. */
export async function syncNow(): Promise<void> {
  const sb = cloud();
  const userId = state.userId;
  if (!sb || !userId || locked()) return;
  setState({ status: "syncing", error: null });
  try {
    const { data, error } = await sb.from(CLOUD_TABLE).select("data").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    const remote = normalizeCloudData(data?.data);
    let progress = progressStore.get();
    let grammarStudy = grammarStudyStore.get();
    if (remote) {
      progress = mergeProgress(progress, remote.progress);
      grammarStudy = mergeGrammarStudy(grammarStudy, remote.grammarStudy);
      applying = true;
      progressStore.set(() => progress);
      grammarStudyStore.set(() => grammarStudy);
      applying = false;
    }
    await upload(progress, grammarStudy);
  } catch (e) {
    applying = false;
    setState({ status: "error", error: message(e) });
  }
}

async function upload(progress = progressStore.get(), grammarStudy = grammarStudyStore.get()) {
  const sb = cloud();
  const userId = state.userId;
  if (!sb || !userId || locked()) return;
  const updatedAt = new Date().toISOString();
  const data: CloudData = { version: 1, progress, grammarStudy, updatedAt };
  const { error } = await sb.from(CLOUD_TABLE).upsert({ user_id: userId, data, updated_at: updatedAt });
  if (error) throw error;
  setState({ status: "synced", lastSync: updatedAt, error: null });
}

let pushTimer: number | undefined;
function schedulePush() {
  if (applying || !state.userId || locked()) return;
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    setState({ status: "syncing" });
    upload().catch((e) => setState({ status: "error", error: message(e) }));
  }, 4000);
}

const accountUrl = () => `${window.location.origin}/account`;
type Result = Promise<string | null>;
const notReady = "Đăng nhập chưa được bật trên trang này.";

export async function signUp(email: string, password: string, displayName: string): Promise<{ error: string | null; needsConfirm: boolean }> {
  const sb = cloud();
  if (!sb) return { error: notReady, needsConfirm: false };
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: accountUrl(), data: { display_name: displayName.trim() } },
  });
  if (error) return { error: message(error), needsConfirm: false };
  // With e-mail confirmation on, Supabase hides existing addresses behind a user with no identities.
  if (data.user && data.user.identities?.length === 0) return { error: authErrorText("User already registered"), needsConfirm: false };
  return { error: null, needsConfirm: !data.session };
}

export async function signIn(email: string, password: string): Result {
  const sb = cloud();
  if (!sb) return notReady;
  const { error } = await sb.auth.signInWithPassword({ email, password });
  return error ? message(error) : null;
}

export async function sendLoginLink(email: string): Result {
  const sb = cloud();
  if (!sb) return notReady;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: accountUrl(), shouldCreateUser: false } });
  return error ? message(error) : null;
}

export async function sendPasswordReset(email: string): Result {
  const sb = cloud();
  if (!sb) return notReady;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: accountUrl() });
  return error ? message(error) : null;
}

export async function changePassword(password: string): Result {
  const sb = cloud();
  if (!sb) return notReady;
  const { error } = await sb.auth.updateUser({ password });
  if (error) return message(error);
  setState({ recovery: false });
  return null;
}

export async function updateDisplayName(name: string): Result {
  const sb = cloud();
  if (!sb) return notReady;
  const { error } = await sb.rpc("update_my_profile", { p_display_name: name.trim() });
  if (error) return message(error);
  await loadProfile();
  return null;
}

export async function signOut(): Promise<void> {
  window.clearTimeout(pushTimer);
  await cloud()?.auth.signOut();
}

/** Mounted once in the app shell: follows the sign-in state and keeps the cloud copy up to date. */
export function useCloudSync(): void {
  useEffect(() => {
    const sb = cloud();
    if (!sb) return;
    const onUser = (user: { id: string; email?: string } | null) => {
      if (!user) {
        window.clearTimeout(pushTimer);
        setState({ status: "signedOut", userId: null, email: null, profile: null, recovery: false, error: null });
        return;
      }
      const changed = user.id !== state.userId;
      setState({ userId: user.id, email: user.email ?? null, ...(changed ? { status: "syncing" as const } : {}) });
      if (!changed) return;
      // Supabase advises against awaiting its own calls inside the auth callback.
      window.setTimeout(async () => {
        const profile = await loadProfile();
        void sb.rpc("touch_last_seen");
        if (profile?.status !== "disabled") void syncNow();
      }, 0);
    };
    sb.auth.getSession().then(({ data }) => onUser(data.session?.user ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setState({ recovery: true });
      onUser(session?.user ?? null);
    });
    const offProgress = progressStore.subscribe(schedulePush);
    const offGrammar = grammarStudyStore.subscribe(schedulePush);
    const onOnline = () => state.userId && void syncNow();
    window.addEventListener("online", onOnline);
    // Coming back to the app picks up what was studied on another device, and any lock or role change.
    const onVisible = async () => {
      if (document.visibilityState !== "visible" || !state.userId || state.status === "syncing") return;
      const profile = await loadProfile();
      if (profile?.status !== "disabled") void syncNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      sub.subscription.unsubscribe();
      offProgress();
      offGrammar();
      window.removeEventListener("online", onOnline);
    };
  }, []);
}
