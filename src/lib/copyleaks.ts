import "server-only";

// Copyleaks wrapper: login (token), submit a scan (plagiarism + AI detection),
// and read exported results. Copyleaks is async — you submit with a webhook and
// it POSTs completion back to your app, which then exports the report.
// Docs: https://api.copyleaks.com/documentation

const API = "https://api.copyleaks.com";
const IDENTITY = "https://id.copyleaks.com";

let _token: { value: string; expires: number } | null = null;

// Copyleaks tokens live ~48h; cache and refresh with a safety margin.
async function login(): Promise<string> {
  const now = Date.now();
  if (_token && _token.expires > now + 60_000) return _token.value;

  const email = process.env.COPYLEAKS_EMAIL;
  const key = process.env.COPYLEAKS_API_KEY;
  if (!email || !key) throw new Error("Missing COPYLEAKS_EMAIL / COPYLEAKS_API_KEY");

  const res = await fetch(`${IDENTITY}/v3/account/login/api`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, key }),
  });
  if (!res.ok) throw new Error(`Copyleaks login failed: ${res.status}`);
  const json = (await res.json()) as { access_token: string; ".expires": string };
  _token = {
    value: json.access_token,
    expires: new Date(json[".expires"]).getTime(),
  };
  return _token.value;
}

export interface SubmitScanParams {
  scanId: string; // our own id (use the `checks` row id)
  base64: string; // document content, base64-encoded
  filename: string;
  webhookBase: string; // e.g. https://draftwise.co.ke — completion posts here
  sandbox?: boolean;
}

// Submit a file for both similarity and AI-content detection. Completion is
// delivered to `${webhookBase}/api/copyleaks/webhook/{STATUS}/{scanId}`.
export async function submitScan(params: SubmitScanParams): Promise<void> {
  const token = await login();
  const { scanId, base64, filename, webhookBase, sandbox } = params;

  const res = await fetch(`${API}/v3/scans/submit/file/${encodeURIComponent(scanId)}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      base64,
      filename,
      properties: {
        sandbox: sandbox ?? false,
        webhooks: {
          status: `${webhookBase}/api/copyleaks/webhook/{STATUS}/${scanId}`,
        },
        aiGeneratedText: { detect: true },
      },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Copyleaks submit failed: ${res.status} ${body}`);
  }
}

export interface ScanResult {
  aiScore: number | null; // 0..100 probability AI-generated
  plagiarismScore: number | null; // 0..100 aggregate similarity
}

// Export the completed scan's aggregate scores.
export async function exportScores(scanId: string): Promise<ScanResult> {
  const token = await login();
  const res = await fetch(
    `${API}/v3/downloads/${encodeURIComponent(scanId)}/results`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`Copyleaks results failed: ${res.status}`);
  const json = (await res.json()) as {
    results?: {
      score?: { aggregatedScore?: number };
      ai?: { probability?: number };
    };
  };
  const plag = json.results?.score?.aggregatedScore;
  const ai = json.results?.ai?.probability;
  return {
    aiScore: typeof ai === "number" ? Math.round(ai * 100) : null,
    plagiarismScore: typeof plag === "number" ? Math.round(plag * 100) : null,
  };
}
