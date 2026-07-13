import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CheckForm } from "./CheckForm";

function scoreColor(score: number | null): string {
  if (score == null) return "inherit";
  if (score >= 60) return "#ef4444";
  if (score >= 25) return "#f59e0b";
  return "#22c55e";
}

export default async function CheckPage() {
  const user = await requireOnboardedUser();
  const supabase = await createClient();

  const { data: checks } = await supabase
    .from("checks")
    .select("id, status, ai_score, plagiarism_score, report_url, created_at, documents(title)")
    .order("created_at", { ascending: false })
    .limit(20);

  void user;

  // `report_url` holds a private storage path — mint short-lived signed URLs so
  // the owner can download their report without exposing the bucket.
  const reportLinks = new Map<string, string>();
  await Promise.all(
    (checks ?? [])
      .filter((c) => c.report_url)
      .map(async (c) => {
        const { data } = await supabase.storage
          .from("documents")
          .createSignedUrl(c.report_url as string, 60 * 10);
        if (data?.signedUrl) reportLinks.set(c.id, data.signedUrl);
      }),
  );

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Originality &amp; AI self-check</h1>
      <p style={{ opacity: 0.75, marginTop: 0, lineHeight: 1.5 }}>
        Check your document for similarity and AI-writing signals before you
        submit, so you can fix real issues honestly. Scores are indicative, not a
        verdict — use them to improve citation and paraphrasing.
      </p>

      <section style={{ marginTop: 20 }}>
        <CheckForm />
      </section>

      <section style={{ marginTop: 32 }}>
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Your checks</h2>
        {!checks || checks.length === 0 ? (
          <p style={{ opacity: 0.6, fontSize: 14 }}>No checks yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
            {checks.map((c) => {
              const doc = c.documents as { title?: string } | { title?: string }[] | null;
              const title = Array.isArray(doc) ? doc[0]?.title : doc?.title;
              return (
                <li
                  key={c.id}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 12,
                    border: "1px solid rgba(148,163,184,0.25)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{title ?? "Document"}</div>
                    <div style={{ opacity: 0.6, fontSize: 12 }}>
                      {new Date(c.created_at).toLocaleString()}
                    </div>
                  </div>
                  {c.status === "done" ? (
                    <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
                      <Score label="AI" value={c.ai_score} color={scoreColor(c.ai_score)} />
                      <Score
                        label="Similarity"
                        value={c.plagiarism_score}
                        color={scoreColor(c.plagiarism_score)}
                      />
                      {reportLinks.has(c.id) && (
                        <a
                          href={reportLinks.get(c.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--brand)", fontWeight: 600 }}
                        >
                          Report
                        </a>
                      )}
                    </div>
                  ) : (
                    <span
                      style={{
                        textTransform: "capitalize",
                        opacity: 0.7,
                        fontSize: 13,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "rgba(148,163,184,0.15)",
                      }}
                    >
                      {c.status}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Score({ label, value, color }: { label: string; value: number | null; color: string }) {
  return (
    <div style={{ textAlign: "right" }}>
      <div style={{ fontSize: 11, opacity: 0.6 }}>{label}</div>
      <div style={{ fontWeight: 700, color }}>{value == null ? "—" : `${value}%`}</div>
    </div>
  );
}
