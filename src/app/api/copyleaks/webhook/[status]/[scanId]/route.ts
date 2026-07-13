import { NextResponse, type NextRequest } from "next/server";
import { exportScores } from "@/lib/copyleaks";
import { createServiceClient } from "@/lib/supabase/service";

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
      await svc
        .from("checks")
        .update({
          status: "done",
          ai_score: scores.aiScore,
          plagiarism_score: scores.plagiarismScore,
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
