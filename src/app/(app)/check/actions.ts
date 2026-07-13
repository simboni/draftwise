"use server";

import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { submitScan } from "@/lib/copyleaks";
import { checkCost } from "@/lib/credits";
import { spend, refund, InsufficientCreditsError } from "@/lib/wallet";

export interface CheckActionResult {
  ok: boolean;
  message: string;
  checkId?: string;
}

function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

// Upload a document and submit it for an originality + AI self-check. Credits are
// guarded/debited up front by word count and refunded if we can't submit. The
// scores arrive asynchronously on the Copyleaks webhook.
export async function submitCheck(formData: FormData): Promise<CheckActionResult> {
  const user = await requireOnboardedUser();

  const file = formData.get("file");
  const pasted = String(formData.get("text") ?? "");
  const titleRaw = String(formData.get("title") ?? "").trim();

  let text = pasted;
  let filename = titleRaw || "document.txt";
  let bytes: Uint8Array | null = null;

  if (file instanceof File && file.size > 0) {
    const buf = new Uint8Array(await file.arrayBuffer());
    bytes = buf;
    filename = file.name;
    text = new TextDecoder().decode(buf);
  } else if (pasted.trim().length > 0) {
    bytes = new TextEncoder().encode(pasted);
  } else {
    return { ok: false, message: "Upload a file or paste some text to check." };
  }

  const words = countWords(text);
  if (words < 20) {
    return { ok: false, message: "That's too short to check — please provide at least 20 words." };
  }
  const cost = checkCost(words);
  const title = titleRaw || filename;

  // 1) Guard + debit.
  const ref = `check:${user.id}:${Date.now()}`;
  try {
    await spend({ userId: user.id, credits: cost, reference: ref, note: `check:${title}` });
  } catch (e) {
    if (e instanceof InsufficientCreditsError) {
      return { ok: false, message: `Not enough credits — this check costs ${cost}. Top up to continue.` };
    }
    throw e;
  }

  const supabase = await createClient();

  try {
    // 2) Store the document privately (owner-scoped folder for RLS).
    const svc = createServiceClient();
    const storagePath = `${user.id}/${crypto.randomUUID()}-${filename}`;
    const { error: upErr } = await svc.storage
      .from("documents")
      .upload(storagePath, bytes, { contentType: "text/plain", upsert: false });
    if (upErr) throw upErr;

    // 3) Record document + queued check.
    const { data: doc, error: docErr } = await supabase
      .from("documents")
      .insert({ user_id: user.id, title, storage_path: storagePath, word_count: words })
      .select("id")
      .single();
    if (docErr) throw docErr;

    const { data: check, error: checkErr } = await supabase
      .from("checks")
      .insert({
        user_id: user.id,
        document_id: doc.id,
        status: "queued",
        credits_spent: cost,
      })
      .select("id")
      .single();
    if (checkErr) throw checkErr;

    // 4) Submit to Copyleaks — completion posts back to our webhook.
    const base64 = Buffer.from(bytes).toString("base64");
    const webhookBase = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    await submitScan({ scanId: check.id, base64, filename, webhookBase });

    return {
      ok: true,
      checkId: check.id,
      message: "Submitted. Your report will be ready shortly — check back on this page.",
    };
  } catch (e) {
    await refund({ userId: user.id, credits: cost, reference: `${ref}:refund`, note: "check refund" });
    console.error("check submit failed", e);
    return { ok: false, message: "Couldn't submit the check — your credits were refunded. Please try again." };
  }
}
