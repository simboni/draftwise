"use server";

import { requireOnboardedUser } from "@/lib/auth";
import { stkPush } from "@/lib/kopokopo";
import { kesToCredits } from "@/lib/credits";

export interface TopupResult {
  ok: boolean;
  message: string;
}

// Kick off an M-Pesa STK push. We do NOT credit here — the wallet is credited
// only when Kopo Kopo confirms the payment on the callback (see the callback
// route). The reference ties the eventual callback back to this user.
export async function startTopup(formData: FormData): Promise<TopupResult> {
  const user = await requireOnboardedUser();

  const amountKes = Math.floor(Number(formData.get("amount_kes")));
  const phoneRaw = String(formData.get("phone") ?? "").trim();

  if (!Number.isFinite(amountKes) || amountKes < 10) {
    return { ok: false, message: "Enter an amount of at least KES 10." };
  }
  // Accept 07x/01x/2547x/+2547x and normalize to E.164.
  const digits = phoneRaw.replace(/\D/g, "");
  let phone: string | null = null;
  if (/^0[17]\d{8}$/.test(digits)) phone = `+254${digits.slice(1)}`;
  else if (/^254[17]\d{8}$/.test(digits)) phone = `+${digits}`;
  else if (/^[17]\d{8}$/.test(digits)) phone = `+254${digits}`;
  if (!phone) return { ok: false, message: "Enter a valid Safaricom number, e.g. 0712 345 678." };

  const reference = `topup:${user.id}:${Date.now()}`;

  try {
    await stkPush({
      amountKes,
      phone,
      email: user.email ?? undefined,
      reference,
    });
  } catch (e) {
    console.error("STK push failed", e);
    return { ok: false, message: "Couldn't reach M-Pesa. Please try again." };
  }

  const credits = kesToCredits(amountKes);
  return {
    ok: true,
    message: `Check your phone to approve KES ${amountKes}. You'll receive ${credits} credits once it's confirmed.`,
  };
}
