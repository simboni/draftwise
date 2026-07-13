import Link from "next/link";
import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getBalance } from "@/lib/wallet";

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const supabase = await createClient();
  const balance = await getBalance(user.id);

  const [{ data: docs }, { data: checks }, { data: sessions }] = await Promise.all([
    supabase
      .from("documents")
      .select("id, title, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("checks")
      .select("id, status, ai_score, plagiarism_score, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("assist_sessions")
      .select("id, kind, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <section
        style={{
          padding: 24,
          borderRadius: 16,
          background: "rgba(99,102,241,0.10)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <p style={{ margin: 0, opacity: 0.75, fontSize: 14 }}>Wallet balance</p>
          <p style={{ margin: "4px 0 0", fontSize: 32, fontWeight: 700 }}>
            {balance.toLocaleString()} <span style={{ fontSize: 16, opacity: 0.7 }}>credits</span>
          </p>
        </div>
        <Link
          href="/wallet"
          style={{
            background: "var(--brand)",
            color: "var(--brand-fg)",
            padding: "10px 18px",
            borderRadius: 10,
            fontWeight: 600,
          }}
        >
          Top up
        </Link>
      </section>

      <section style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
        <QuickAction href="/studio" title="Writing Studio" desc="Outline · feedback · citations" />
        <QuickAction href="/check" title="Self-check" desc="Originality & AI detection" />
      </section>

      <RecentList
        title="Recent self-checks"
        empty="No checks yet."
        items={(checks ?? []).map((c) => ({
          id: c.id,
          primary: `${c.status}`,
          secondary:
            c.status === "done"
              ? `AI ${c.ai_score ?? "—"}% · Similarity ${c.plagiarism_score ?? "—"}%`
              : new Date(c.created_at).toLocaleDateString(),
        }))}
      />

      <RecentList
        title="Recent coaching"
        empty="No coaching sessions yet."
        items={(sessions ?? []).map((s) => ({
          id: s.id,
          primary: s.kind,
          secondary: new Date(s.created_at).toLocaleDateString(),
        }))}
      />

      <RecentList
        title="Recent documents"
        empty="No documents yet."
        items={(docs ?? []).map((d) => ({
          id: d.id,
          primary: d.title,
          secondary: new Date(d.created_at).toLocaleDateString(),
        }))}
      />
    </div>
  );
}

function QuickAction({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link
      href={href}
      style={{
        padding: 20,
        borderRadius: 14,
        border: "1px solid rgba(148,163,184,0.25)",
        display: "block",
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 17 }}>{title}</div>
      <div style={{ opacity: 0.7, fontSize: 14, marginTop: 4 }}>{desc}</div>
    </Link>
  );
}

function RecentList({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: { id: string; primary: string; secondary: string }[];
}) {
  return (
    <section>
      <h2 style={{ fontSize: 15, textTransform: "uppercase", letterSpacing: 0.6, opacity: 0.6 }}>
        {title}
      </h2>
      {items.length === 0 ? (
        <p style={{ opacity: 0.6, fontSize: 14 }}>{empty}</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
          {items.map((it) => (
            <li
              key={it.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: 10,
                border: "1px solid rgba(148,163,184,0.2)",
                fontSize: 14,
              }}
            >
              <span style={{ textTransform: "capitalize" }}>{it.primary}</span>
              <span style={{ opacity: 0.65 }}>{it.secondary}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
