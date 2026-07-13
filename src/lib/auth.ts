import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Require an authenticated user in a Server Component / action. Redirects to
// /login when there's no session. Returns the user.
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

// Require both auth AND an accepted honor code. Sends new users through
// onboarding first — the integrity gate is mandatory before any coaching/checks.
export async function requireOnboardedUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("honor_code_accepted_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile?.honor_code_accepted_at) redirect("/onboarding");
  return user;
}
