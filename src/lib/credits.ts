// Single source of truth for what each action costs (in credits) and how KES
// converts to credits. Tune these to keep COGS well under the credit price so
// every action stays ~85–93% gross margin. Spending is enforced server-side.

export const KES_PER_CREDIT = Number(process.env.DRAFTWISE_KES_PER_CREDIT ?? 1);

// Detection self-check: Copyleaks bills ~1 provider-credit per 250 words
// (≈ $0.012). We charge by word count with a floor, marked up for margin.
export function checkCost(wordCount: number): number {
  const units = Math.ceil(Math.max(wordCount, 1) / 250);
  return Math.max(20, units * 6); // credits; floor keeps tiny docs profitable
}

// The kinds of writing-coach interaction the studio offers.
export type AssistKind = "outline" | "feedback" | "citation" | "research";

// Writing-coach interactions — cheap on Haiku; flat per action, tiered by depth.
export const ASSIST_COST: Record<AssistKind, number> = {
  outline: 8,
  feedback: 10,
  citation: 4,
  research: 12,
};

export function kesToCredits(kes: number): number {
  return Math.floor(kes / KES_PER_CREDIT);
}
