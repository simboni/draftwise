"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={signOut}
      style={{
        fontSize: 13,
        background: "transparent",
        border: "1px solid rgba(148,163,184,0.4)",
        borderRadius: 8,
        padding: "6px 12px",
        cursor: "pointer",
        color: "inherit",
      }}
    >
      Sign out
    </button>
  );
}
