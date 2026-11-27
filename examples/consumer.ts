import { createVoucherCodes } from "../implementation/server/index.ts";

// The application passes fair-shuffle's secureSource(); this stand-in draws from the same cryptographic generator.
export const secureSource = {
  int(bound: number): number {
    const limit = Math.floor(0x100000000 / bound) * bound;
    const word = new Uint32Array(1);
    do crypto.getRandomValues(word);
    while (word[0] >= limit);
    return word[0] % bound;
  },
};

// Issues a gift card under a code no other card has, then finds it again from what the customer typed.
export async function issueAndFind(typed: (code: string) => string): Promise<{ code: string; found: boolean }> {
  const codes = createVoucherCodes({ source: secureSource });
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
