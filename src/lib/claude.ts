import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { AssistKind } from "@/lib/credits";

// Thin Anthropic wrapper: model routing by task depth + a shared integrity
// system prompt so the coach teaches rather than ghost-writes. Token counts are
// returned to the caller for ledgering and margin tracking.

const MODEL_DEFAULT =
  process.env.DRAFTWISE_MODEL_DEFAULT ?? "claude-haiku-4-5-20251001";
const MODEL_DEEP = process.env.DRAFTWISE_MODEL_DEEP ?? "claude-sonnet-5";

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY");
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

// "research" and long "feedback" benefit from the deeper model; everything else
// runs on the cheap high-volume default.
function modelFor(kind: AssistKind): string {
  return kind === "research" ? MODEL_DEEP : MODEL_DEFAULT;
}

// The non-negotiable posture: this is an integrity product. The coach improves
// the student's OWN work and never returns a finished, submittable assignment.
const INTEGRITY_SYSTEM = `You are Draftwise's academic writing coach. You are an
integrity-first tutor, not a ghostwriter.

Hard rules:
- Never write a complete, submittable assignment, essay, or section for the
  student to hand in as their own. If asked, decline and instead coach.
- Improve the student's OWN thinking and words: give structure, feedback,
  questions, examples of technique, and citation/paraphrasing guidance.
- When you show example phrasing, keep it short and clearly illustrative, and
  tell the student to rewrite it in their own voice.
- Teach proper citation and honest paraphrasing. Never help evade plagiarism or
  AI-detection.
- Be encouraging, concrete, and specific to the student's text.`;

const KIND_INSTRUCTIONS: Record<AssistKind, string> = {
  outline:
    "Produce a clear, logically ordered outline the student can write from: " +
    "thesis, main sections with one-line purpose each, and suggested evidence " +
    "to gather. Do not write the prose itself.",
  feedback:
    "Give actionable feedback on the student's draft: what works, the 3–5 most " +
    "important improvements (structure, argument, clarity, evidence), and " +
    "concrete next steps. Quote small snippets when pointing at issues; do not " +
    "rewrite the whole piece.",
  citation:
    "Format and check citations. Given references or in-text notes, produce " +
    "correctly formatted citations in the requested style (APA/MLA/Chicago; " +
    "ask if unspecified), and flag anything that looks incomplete or unsourced.",
  research:
    "Help the student research: clarify the question, suggest angles, key " +
    "concepts and search terms, and the kinds of sources to look for. Do not " +
    "fabricate citations or invent specific facts, figures, or quotations.",
};

export interface CoachResult {
  model: string;
  output: string;
  tokensIn: number;
  tokensOut: number;
}

// Run one coaching interaction. `input` is the student's prompt/draft; `context`
// is optional extra material (e.g. an existing outline or references).
export async function coach(params: {
  kind: AssistKind;
  input: string;
  context?: string;
  style?: string; // citation style, etc.
}): Promise<CoachResult> {
  const { kind, input, context, style } = params;
  const model = modelFor(kind);

  const userContent = [
    KIND_INSTRUCTIONS[kind],
    style ? `Requested style: ${style}.` : null,
    context ? `\nAdditional context:\n${context}` : null,
    `\nStudent input:\n${input}`,
  ]
    .filter(Boolean)
    .join("\n");

  const message = await client().messages.create({
    model,
    max_tokens: kind === "research" || kind === "feedback" ? 2000 : 1200,
    system: INTEGRITY_SYSTEM,
    messages: [{ role: "user", content: userContent }],
  });

  const output = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  return {
    model,
    output,
    tokensIn: message.usage.input_tokens,
    tokensOut: message.usage.output_tokens,
  };
}
