import { NextResponse, type NextRequest } from "next/server";
import { parseCallback } from "@/lib/kopokopo";
import { credit } from "@/lib/wallet";
import { kesToCredits } from "@/lib/credits";

// M-Pesa (Kopo Kopo) payment result. On a successful payment we credit the
// user's wallet. Crediting is idempotent by M-Pesa reference so a replayed
// webhook won't double-credit. The `reference` we set on the STK push
// (`topup:<userId>:<ts>`) carries the user id back to us.
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const result = parseCallback(body);

  if (result.status !== "Success" || !result.reference || result.amountKes == null) {
    // Failed/cancelled payment — acknowledge so Kopo Kopo stops retrying.
    return NextResponse.json({ ok: true, credited: false });
  }

  const parts = result.reference.split(":");
  if (parts[0] !== "topup" || !parts[1]) {
    return NextResponse.json({ ok: true, credited: false });
  }
  const userId = parts[1];
  const credits = kesToCredits(result.amountKes);

  try {
    await credit({
      userId,
      credits,
      kind: "topup",
      amountKes: result.amountKes,
      // Idempotency key: prefer the M-Pesa txn id, fall back to our reference.
      reference: result.mpesaRef ?? result.reference,
      note: `M-Pesa ${result.mpesaRef ?? ""}`.trim(),
    });
  } catch (e) {
    console.error("Failed to credit wallet from callback", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true, credited: true });
}
