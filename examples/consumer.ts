import { createVoucherCodes } from "../implementation/server/index.ts";

// Issues a gift card under a code no other card has, then finds it again from what the customer typed.
export async function issueAndFind(typed: (code: string) => string): Promise<{ code: string; found: boolean }> {
  const codes = createVoucherCodes();
  const cards = new Map<string, { amount: number }>();
  const taken = new Error("duplicate key");
  const code = await codes.withRetry(async (candidate) => {
    if (cards.has(candidate)) throw taken;
    cards.set(candidate, { amount: 5000 });
    return candidate;
  }, (error) => error === taken);
  const stored = codes.normalise(typed(code));
  return { code, found: stored !== null && cards.has(stored) };
}
