import "server-only";

import { createServiceClient } from "@/lib/supabase/service";

// Server-only wallet mechanics. Every credit movement is (a) written to the
// `transactions` ledger and (b) reflected in the cached `wallets.balance_credits`.
// Clients never touch these tables directly (RLS is read-only for them); all
// mutations flow through these helpers using the service-role key.

export class InsufficientCreditsError extends Error {
  constructor(
    public readonly needed: number,
    public readonly available: number,
  ) {
    super(`Insufficient credits: need ${needed}, have ${available}`);
    this.name = "InsufficientCreditsError";
  }
}

// Ensure a wallet row exists and return its current balance.
export async function getBalance(userId: string): Promise<number> {
  const svc = createServiceClient();
  const { data, error } = await svc
    .from("wallets")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true })
    .select("balance_credits")
    .maybeSingle();
  if (error) throw error;
  if (data) return data.balance_credits;

  // Row already existed (ignoreDuplicates skipped the upsert) — read it.
  const { data: existing, error: readErr } = await svc
    .from("wallets")
    .select("balance_credits")
    .eq("user_id", userId)
    .single();
  if (readErr) throw readErr;
  return existing.balance_credits;
}

type LedgerKind = "topup" | "spend" | "refund" | "bonus";

// Apply a signed credit delta atomically: bump the cached balance via the
// `apply_credit_delta` RPC (guards against negatives) and record the ledger row.
async function applyDelta(params: {
  userId: string;
  kind: LedgerKind;
  credits: number; // signed: +topup/+refund/+bonus, -spend
  amountKes?: number;
  reference?: string;
  note?: string;
}): Promise<number> {
  const svc = createServiceClient();
  const { userId, kind, credits, amountKes, reference, note } = params;

  const { data: newBalance, error: rpcErr } = await svc.rpc("apply_credit_delta", {
    p_user_id: userId,
    p_delta: credits,
  });
  if (rpcErr) {
    if (rpcErr.message?.includes("insufficient_credits")) {
      const available = await getBalance(userId);
      throw new InsufficientCreditsError(Math.abs(credits), available);
    }
    throw rpcErr;
  }

  const { error: ledgerErr } = await svc.from("transactions").insert({
    user_id: userId,
    kind,
    credits,
    amount_kes: amountKes,
    reference,
    note,
  });
  if (ledgerErr) throw ledgerErr;

  return newBalance as number;
}

// Credit the wallet (M-Pesa top-up or bonus). Idempotent per `reference` when
// provided — a replayed callback won't double-credit.
export async function credit(params: {
  userId: string;
  credits: number;
  kind?: "topup" | "bonus";
  amountKes?: number;
  reference?: string;
  note?: string;
}): Promise<number> {
  const svc = createServiceClient();
  if (params.reference) {
    const { data: dup } = await svc
      .from("transactions")
      .select("id")
      .eq("reference", params.reference)
      .eq("kind", params.kind ?? "topup")
      .maybeSingle();
    if (dup) return getBalance(params.userId); // already applied
  }
  return applyDelta({
    userId: params.userId,
    kind: params.kind ?? "topup",
    credits: Math.abs(params.credits),
    amountKes: params.amountKes,
    reference: params.reference,
    note: params.note,
  });
}

// Guard + debit in one step. Throws InsufficientCreditsError before any
// provider call so we never do paid work the user can't afford.
export async function spend(params: {
  userId: string;
  credits: number;
  reference?: string;
  note?: string;
}): Promise<number> {
  return applyDelta({
    userId: params.userId,
    kind: "spend",
    credits: -Math.abs(params.credits),
    reference: params.reference,
    note: params.note,
  });
}

// Refund a previously-charged spend when the provider call fails after debit.
export async function refund(params: {
  userId: string;
  credits: number;
  reference?: string;
  note?: string;
}): Promise<number> {
  return applyDelta({
    userId: params.userId,
    kind: "refund",
    credits: Math.abs(params.credits),
    reference: params.reference,
    note: params.note,
  });
}
