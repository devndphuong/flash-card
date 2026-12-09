import { type SupabaseClient, createClient } from "@supabase/supabase-js";

/**
 * Optional cloud sync through Supabase. It is on only when the project URL and
 * public (anon) key are set as NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY; without them the app works fully offline.
 */
/** Only the origin counts: a URL copied with "/rest/v1/" on the end would break every request. */
function projectOrigin(raw: string): string {
  try {
    return raw.trim() ? new globalThis.URL(raw.trim()).origin : "";
  } catch {
    return "";
  }
}

const URL = projectOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
const KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const cloudConfigured = URL !== "" && KEY !== "";
export const CLOUD_TABLE = "user_data";

let client: SupabaseClient | null = null;

export function cloud(): SupabaseClient | null {
  if (!cloudConfigured || typeof window === "undefined") return null;
  client ??= createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}
