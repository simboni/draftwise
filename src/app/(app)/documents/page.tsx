import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteDocument } from "./actions";

export default async function DocumentsPage() {
  await requireOnboardedUser();
  const supabase = await createClient();

  const { data: docs } = await supabase
    .from("documents")
    .select("id, title, word_count, created_at")
    .order("created_at", { ascending: false });

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 26, marginBottom: 4 }}>Documents</h1>
      <p style={{ opacity: 0.75, marginTop: 0, lineHeight: 1.5 }}>
        Your uploads are private — stored in an owner-only bucket and never used
        to train or shared. Delete anything you no longer need.
      </p>

      {!docs || docs.length === 0 ? (
        <p style={{ opacity: 0.6, fontSize: 14, marginTop: 20 }}>No documents yet.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: "20px 0 0", display: "grid", gap: 8 }}>
          {docs.map((d) => (
            <li
              key={d.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 16px",
                borderRadius: 12,
                border: "1px solid rgba(148,163,184,0.25)",
                fontSize: 14,
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{d.title}</div>
                <div style={{ opacity: 0.6, fontSize: 12 }}>
                  {d.word_count ? `${d.word_count.toLocaleString()} words · ` : ""}
                  {new Date(d.created_at).toLocaleDateString()}
                </div>
              </div>
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={d.id} />
                <button
                  type="submit"
                  style={{
                    background: "transparent",
                    border: "1px solid rgba(239,68,68,0.4)",
                    color: "#ef4444",
                    borderRadius: 8,
                    padding: "6px 12px",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  Delete
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
