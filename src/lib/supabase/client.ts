"use client";

import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client — carries the user's session via cookies. Only ever
// uses the public anon key; all privileged writes go through server code.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
