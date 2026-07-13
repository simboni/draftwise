"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { credit } from "@/lib/wallet";

// Record honor-code acceptance + name, then grant a small welcome bonus so new
// users can try the studio immediately.
export async function acceptHonorCode(formData: FormData) {
  const user = await requireUser();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const accepted = formData.get("honor_code") === "on";

  if (!accepted) {
    redirect("/onboarding?error=must_accept");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert({
    user_id: user.id,
    full_name: fullName || null,
    honor_code_accepted_at: new Date().toISOString(),
  });
  if (error) throw error;

  // One-time welcome bonus (idempotent via reference).
  await credit({
    userId: user.id,
    credits: 20,
    kind: "bonus",
    reference: `welcome:${user.id}`,
    note: "Welcome bonus",
  });

  redirect("/dashboard");
}
