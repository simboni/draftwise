import { requireUser } from "@/lib/auth";
import { acceptHonorCode } from "./actions";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const { error } = await searchParams;

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "72px 24px" }}>
      <p style={{ color: "var(--brand)", fontWeight: 600 }}>Welcome to Draftwise</p>
      <h1 style={{ fontSize: 30, margin: "10px 0 4px" }}>One quick thing first</h1>
      <p style={{ opacity: 0.8, lineHeight: 1.5 }}>
        Draftwise coaches you to improve <em>your own</em> work. Before you start,
        please agree to our honor code.
      </p>

      <form action={acceptHonorCode} style={{ marginTop: 24 }}>
        <label style={{ display: "block", fontSize: 14, marginBottom: 6, opacity: 0.8 }}>
          Your name
        </label>
        <input
          name="full_name"
          placeholder="Jane Wanjiru"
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

        <div
          style={{
            marginTop: 20,
            padding: 18,
            borderRadius: 12,
            border: "1px solid rgba(148,163,184,0.3)",
            fontSize: 14,
            lineHeight: 1.55,
          }}
        >
          <label style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <input type="checkbox" name="honor_code" style={{ marginTop: 4 }} />
            <span>
              I will use Draftwise to improve <strong>my own</strong> work. I
              understand the coach gives feedback and teaches — it will not write
              a finished assignment for me — and that the self-check is to help me
              fix real issues, not to evade detection. I&apos;ll cite my sources
              honestly.
            </span>
          </label>
        </div>

        {error === "must_accept" && (
          <p style={{ color: "#ef4444", marginTop: 12, fontSize: 14 }}>
            Please accept the honor code to continue.
          </p>
        )}

        <button
          type="submit"
          style={{
            marginTop: 20,
            padding: "12px 20px",
            borderRadius: 10,
            border: "none",
            background: "var(--brand)",
            color: "var(--brand-fg)",
            fontWeight: 600,
            fontSize: 15,
            cursor: "pointer",
          }}
        >
          Agree &amp; continue
        </button>
      </form>
    </div>
  );
}
