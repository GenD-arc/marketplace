// Server-only client with the secret key. Never import this from a client component.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Always hit the database: no caching, and no React request memoization
// (a fetch with its own AbortSignal is never deduplicated), so a read right
// after a write sees the new row.
const freshFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store", signal: init?.signal ?? new AbortController().signal });

export function adminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: freshFetch },
  });
}
