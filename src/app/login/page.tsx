"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/config";

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const configured = supabaseConfigured();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div style={{ maxWidth: 400, margin: "0 auto", padding: "96px 24px" }}>
      <Link href="/" style={{ color: "var(--brand)", fontWeight: 600 }}>
        Draftwise
      </Link>
      <h1 style={{ fontSize: 28, margin: "12px 0 8px" }}>Sign in</h1>
      <p style={{ opacity: 0.75, marginTop: 0 }}>
        We&apos;ll email you a secure sign-in link — no password to remember.
      </p>

      {!configured ? (
        <div
          style={{
            marginTop: 24,
            padding: 16,
            borderRadius: 10,
            background: "rgba(245,158,11,0.12)",
            lineHeight: 1.5,
            fontSize: 14,
          }}
        >
          <strong>Backend not configured yet.</strong> This preview is running
          without Supabase, so sign-in is disabled. Add the Supabase environment
          variables and run <code>supabase/schema.sql</code> to enable accounts.
        </div>
      ) : sent ? (
        <p
          style={{
            marginTop: 24,
            padding: 16,
            borderRadius: 10,
            background: "rgba(99,102,241,0.12)",
          }}
        >
          Check <strong>{email}</strong> for your sign-in link.
        </p>
      ) : (
        <form onSubmit={sendMagicLink} style={{ marginTop: 24 }}>
          <input
            type="email"
            required
            placeholder="you@school.ac.ke"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: 10,
              border: "1px solid rgba(148,163,184,0.4)",
              background: "transparent",
              color: "inherit",
              fontSize: 15,
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              marginTop: 12,
              padding: "12px 14px",
              borderRadius: 10,
              border: "none",
              background: "var(--brand)",
              color: "var(--brand-fg)",
              fontWeight: 600,
              fontSize: 15,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Sending…" : "Send sign-in link"}
          </button>
          {error && (
            <p style={{ color: "#ef4444", marginTop: 12, fontSize: 14 }}>{error}</p>
          )}
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
