import "server-only";

import { jsPDF } from "jspdf";
import { createServiceClient } from "@/lib/supabase/service";

// Generate a self-check report PDF and store it privately alongside the user's
// documents. We keep reports in the same owner-scoped bucket (under a `reports/`
// prefix) so RLS/storage policies cover them without extra config. The stored
// path is what we save to `checks.report_url`; the app mints short-lived signed
// URLs on demand (paths don't expire, signed URLs do).

export interface ReportInput {
  checkId: string;
  userId: string;
  title: string;
  aiScore: number | null;
  plagiarismScore: number | null;
  wordCount: number | null;
  createdAt: string;
}

function band(score: number | null): { label: string; rgb: [number, number, number] } {
  if (score == null) return { label: "N/A", rgb: [100, 116, 139] };
  if (score >= 60) return { label: "High", rgb: [239, 68, 68] };
  if (score >= 25) return { label: "Moderate", rgb: [245, 158, 11] };
  return { label: "Low", rgb: [34, 197, 94] };
}

function buildPdf(input: ReportInput): Uint8Array {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const left = 56;
  let y = 72;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(79, 70, 229);
  doc.text("Draftwise", left, y);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  y += 28;
  doc.text("Originality & AI self-check report", left, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  y += 18;
  doc.text(input.title, left, y);
  y += 14;
  doc.text(
    `Generated ${new Date(input.createdAt).toLocaleString()}` +
      (input.wordCount ? ` · ${input.wordCount.toLocaleString()} words` : ""),
    left,
    y,
  );

  // Score blocks.
  y += 34;
  const scores: { heading: string; score: number | null }[] = [
    { heading: "AI-writing likelihood", score: input.aiScore },
    { heading: "Similarity (plagiarism)", score: input.plagiarismScore },
  ];
  for (const s of scores) {
    const b = band(s.score);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(s.heading, left, y);

    doc.setFontSize(28);
    doc.setTextColor(...b.rgb);
    doc.text(s.score == null ? "—" : `${s.score}%`, left, y + 30);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`${b.label}`, left + 90, y + 30);
    y += 60;
  }

  // Integrity disclaimer — non-negotiable per product guardrails.
  y += 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(left, y, 540, y);
  y += 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("How to read this", left, y);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  const notes = [
    "These scores are indicative signals, not a verdict. No detector is perfect —",
    "treat a high score as a prompt to review your work, not proof of wrongdoing.",
    "",
    "Use this report to improve your writing honestly: add missing citations,",
    "paraphrase in your own words, and quote sources properly. Draftwise exists to",
    "help you submit your own work with confidence — never to evade detection.",
  ];
  y += 16;
  for (const line of notes) {
    doc.text(line, left, y);
    y += 14;
  }

  return new Uint8Array(doc.output("arraybuffer"));
}

// Build the report and upload it; returns the storage path saved to the check.
export async function generateAndStoreReport(input: ReportInput): Promise<string> {
  const bytes = buildPdf(input);
  const path = `${input.userId}/reports/${input.checkId}.pdf`;

  const svc = createServiceClient();
  const { error } = await svc.storage
    .from("documents")
    .upload(path, bytes, { contentType: "application/pdf", upsert: true });
  if (error) throw error;

  return path;
}
