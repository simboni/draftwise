import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getBalance } from "@/lib/wallet";
import { TopupForm } from "./TopupForm";

const KIND_LABEL: Record<string, string> = {
  topup: "Top-up",
  spend: "Spend",
  refund: "Refund",
  bonus: "Bonus",
};

export default async function WalletPage() {
  const user = await requireOnboardedUser();
  const supabase = await createClient();
  const balance = await getBalance(user.id);

  const { data: txns } = await supabase
    .from("transactions")
    .select("id, kind, credits, amount_kes, note, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  return (
    <div style={{ display: "grid", gap: 28, gridTemplateColumns: "1fr", maxWidth: 720 }}>
      <section
        style={{
          padding: 24,
          borderRadius: 16,
          background: "rgba(99,102,241,0.10)",
        }}
      >
        <p style={{ margin: 0, opacity: 0.75, fontSize: 14 }}>Wallet balance</p>
        <p style={{ margin: "4px 0 0", fontSize: 32, fontWeight: 700 }}>
          {balance.toLocaleString()} <span style={{ fontSize: 16, opacity: 0.7 }}>credits</span>
        </p>
      </section>

      <section>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Top up</h2>
        <TopupForm />
      </section>

      <section>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>History</h2>
        {!txns || txns.length === 0 ? (
          <p style={{ opacity: 0.6, fontSize: 14 }}>No transactions yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
            {txns.map((t) => (
              <li
                key={t.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: "1px solid rgba(148,163,184,0.2)",
                  fontSize: 14,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{KIND_LABEL[t.kind] ?? t.kind}</div>
                  <div style={{ opacity: 0.6, fontSize: 12 }}>
                    {new Date(t.created_at).toLocaleString()}
                    {t.note ? ` · ${t.note}` : ""}
                  </div>
                </div>
                <span
                  style={{
                    fontWeight: 700,
                    color: t.credits >= 0 ? "#22c55e" : "#ef4444",
                  }}
                >
                  {t.credits >= 0 ? "+" : ""}
                  {t.credits}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
