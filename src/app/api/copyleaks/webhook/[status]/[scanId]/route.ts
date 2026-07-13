import { NextResponse, type NextRequest } from "next/server";
import { exportScores } from "@/lib/copyleaks";
import { createServiceClient } from "@/lib/supabase/service";
import { generateAndStoreReport } from "@/lib/report";

// Copyleaks completion webhook. The URL carries the scan status and our scanId
// (which is the `checks` row id). On completion we export the aggregate scores
// and mark the check done; on error we mark it errored (the credit was debited
// up front at submit time — a manual/ops refund can follow for hard failures).
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ status: string; scanId: string }> },
) {
  const { status, scanId } = await params;
  const svc = createServiceClient();

  if (status === "completed") {
    try {
      const scores = await exportScores(scanId);

      // Fetch the check + its document so we can build a titled report PDF.
      const { data: check } = await svc
        .from("checks")
        .select("id, user_id, created_at, documents(title, word_count)")
        .eq("id", scanId)
        .single();

      let reportPath: string | null = null;
      if (check) {
        const docRel = check.documents as
          | { title?: string; word_count?: number }
          | { title?: string; word_count?: number }[]
          | null;
        const docInfo = Array.isArray(docRel) ? docRel[0] : docRel;
        try {
          reportPath = await generateAndStoreReport({
            checkId: scanId,
            userId: check.user_id,
            title: docInfo?.title ?? "Document",
            aiScore: scores.aiScore,
            plagiarismScore: scores.plagiarismScore,
            wordCount: docInfo?.word_count ?? null,
            createdAt: check.created_at,
          });
        } catch (reportErr) {
          // A missing report shouldn't hide the scores — log and continue.
          console.error("Report generation failed", reportErr);
        }
      }

      await svc
        .from("checks")
        .update({
          status: "done",
          ai_score: scores.aiScore,
          plagiarism_score: scores.plagiarismScore,
          report_url: reportPath,
        })
        .eq("id", scanId);
    } catch (e) {
      console.error("Copyleaks export failed", e);
      await svc.from("checks").update({ status: "error" }).eq("id", scanId);
    }
  } else if (status === "error") {
    await svc.from("checks").update({ status: "error" }).eq("id", scanId);
  } else {
    // creditsChecked, indexed, etc. — keep the user informed it's in flight.
    await svc.from("checks").update({ status: "processing" }).eq("id", scanId);
  }

  return NextResponse.json({ ok: true });
}
