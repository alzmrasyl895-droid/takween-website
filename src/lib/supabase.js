// Supabase loads on demand only (settings fetch / request submit),
// so phones never download it just to view the site.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const hasSupabase = Boolean(url && key && !url.includes("YOUR_PROJECT") && !key.includes("YOUR_SUPABASE"));
let client = null;
export async function getSupabase() {
  if (!hasSupabase) return null;
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    // Public site: no auth session is ever needed, so never persist or
    // pick up tokens from the URL (prevents session-fixation tricks).
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  return client;
}
