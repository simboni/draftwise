import "server-only";

// Kopo Kopo (M-Pesa) wrapper: OAuth client-credentials token + STK push
// ("incoming payment" / receive_mobile_money). The customer approves on their
// phone; Kopo Kopo then POSTs the result to our callback URL, where we verify
// and credit the wallet. Docs: https://api-docs.kopokopo.com

const BASE = process.env.KOPOKOPO_BASE_URL ?? "https://api.kopokopo.com";

let _token: { value: string; expires: number } | null = null;

async function token(): Promise<string> {
  const now = Date.now();
  if (_token && _token.expires > now + 30_000) return _token.value;

  const id = process.env.KOPOKOPO_CLIENT_ID;
  const secret = process.env.KOPOKOPO_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Missing KOPOKOPO_CLIENT_ID / _SECRET");

  const res = await fetch(`${BASE}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: id,
      client_secret: secret,
    }),
  });
  if (!res.ok) throw new Error(`Kopo Kopo auth failed: ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  _token = { value: json.access_token, expires: now + json.expires_in * 1000 };
  return _token.value;
}

export interface StkPushParams {
  amountKes: number;
  phone: string; // E.164, e.g. +2547XXXXXXXX
  firstName?: string;
  lastName?: string;
  email?: string;
  // Our reference echoed back on the callback so we can attribute the credit.
  reference: string;
}

// Initiate an STK push. Returns the Kopo Kopo resource location for polling /
// correlation; the authoritative result arrives on the callback.
export async function stkPush(params: StkPushParams): Promise<{ location: string }> {
  const tk = await token();
  const till = process.env.KOPOKOPO_TILL_NUMBER;
  const callback = process.env.KOPOKOPO_CALLBACK_URL;
  if (!till || !callback) throw new Error("Missing KOPOKOPO_TILL_NUMBER / _CALLBACK_URL");

  const res = await fetch(`${BASE}/api/v1/incoming_payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tk}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      payment_channel: "M-PESA STK Push",
      till_number: till,
      subscriber: {
        first_name: params.firstName,
        last_name: params.lastName,
        phone_number: params.phone,
        email: params.email,
      },
      amount: { currency: "KES", value: params.amountKes },
      metadata: { reference: params.reference },
      _links: { callback_url: callback },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Kopo Kopo STK push failed: ${res.status} ${body}`);
  }
  return { location: res.headers.get("location") ?? "" };
}

export interface CallbackResult {
  status: "Success" | "Failed" | string;
  amountKes: number | null;
  reference: string | null; // our metadata.reference echoed back
  mpesaRef: string | null; // M-Pesa transaction id
}

// Normalize the Kopo Kopo callback body into the fields we credit against.
export function parseCallback(body: unknown): CallbackResult {
  const data = (body as { data?: { attributes?: Record<string, unknown> } })?.data
    ?.attributes as
    | {
        status?: string;
        metadata?: { reference?: string };
        event?: { resource?: { amount?: string; reference?: string } };
      }
    | undefined;

  const resource = data?.event?.resource;
  return {
    status: data?.status ?? "unknown",
    amountKes: resource?.amount ? Number(resource.amount) : null,
    reference: data?.metadata?.reference ?? null,
    mpesaRef: resource?.reference ?? null,
  };
}
