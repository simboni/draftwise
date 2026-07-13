// Whether the Supabase backend is configured. Lets the app degrade gracefully
// on a zero-config deploy (e.g. a first Vercel preview): the marketing landing
// page still renders, and authed areas show a friendly "not set up yet" notice
// instead of crashing when the env vars are absent.
//
// NEXT_PUBLIC_* vars are inlined at build time, so this works in both server and
// client components.
export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
