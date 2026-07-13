"use server";

import { requireOnboardedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { coach } from "@/lib/claude";
import { ASSIST_COST, type AssistKind } from "@/lib/credits";
import { spend, refund, InsufficientCreditsError } from "@/lib/wallet";

const KINDS: AssistKind[] = ["outline", "feedback", "citation", "research"];

export interface CoachActionResult {
  ok: boolean;
  output?: string;
  error?: string;
  balanceAfter?: number;
}

// Metered writing-coach call. Guard + debit BEFORE the paid provider call;
// refund on failure so a broken Claude request never costs the student credits.
export async function runCoach(formData: FormData): Promise<CoachActionResult> {
  const user = await requireOnboardedUser();

  const kind = String(formData.get("kind") ?? "") as AssistKind;
  const input = String(formData.get("input") ?? "").trim();
  const style = String(formData.get("style") ?? "").trim() || undefined;

  if (!KINDS.includes(kind)) return { ok: false, error: "Unknown action." };
  if (input.length < 4) return { ok: false, error: "Please enter a bit more to work with." };

  const cost = ASSIST_COST[kind];
  const ref = `assist:${user.id}:${Date.now()}`;

  // 1) Guard + debit up front.
  let balanceAfter: number;
  try {
    balanceAfter = await spend({ userId: user.id, credits: cost, reference: ref, note: `coach:${kind}` });
  } catch (e) {
    if (e instanceof InsufficientCreditsError) {
      return { ok: false, error: `Not enough credits — this costs ${cost}. Top up to continue.` };
    }
    throw e;
  }

  // 2) Paid provider call — refund on any failure.
  try {
    const result = await coach({ kind, input, style });

    const supabase = await createClient();
    await supabase.from("assist_sessions").insert({
      user_id: user.id,
      kind,
      model: result.model,
      input,
      output: result.output,
      tokens_in: result.tokensIn,
      tokens_out: result.tokensOut,
      credits_spent: cost,
    });

    return { ok: true, output: result.output, balanceAfter };
  } catch (e) {
    await refund({ userId: user.id, credits: cost, reference: `${ref}:refund`, note: `refund:${kind}` });
    console.error("coach failed", e);
    return { ok: false, error: "The coach hit an error and your credits were refunded. Please try again." };
  }
}
