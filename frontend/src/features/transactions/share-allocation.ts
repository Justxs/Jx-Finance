import type { SplitMethod } from "@/api/generated/model";
import { largestRemainder, toCents } from "@/lib/money";
import { isNonNegativeMoney } from "@/lib/validation";

export const MAX_WEIGHT = 100;

export function isWeight(value: string) {
  return /^\d+$/.test(value.trim()) && Number(value) >= 1 && Number(value) <= MAX_WEIGHT;
}

export interface SharePart {
  weight?: number | null;
  amount?: string | null;
}

function byWeight(totalCents: number, weights: readonly number[]): number[] | null {
  const sum = weights.reduce((total, weight) => total + weight, 0);
  if (sum <= 0 || weights.some((weight) => !Number.isInteger(weight) || weight < 0)) {
    return null;
  }

  return largestRemainder(
    totalCents,
    weights.map((weight) => {
      const floor = Math.floor((totalCents * weight) / sum);
      return { floor, remainder: totalCents * weight - floor * sum };
    }),
  );
}

function exactly(totalCents: number, parts: readonly SharePart[]): number[] | null {
  if (parts.some((part) => !isNonNegativeMoney(part.amount ?? ""))) {
    return null;
  }

  const cents = parts.map((part) => toCents(part.amount ?? ""));
  return cents.reduce((total, amount) => total + amount, 0) === totalCents ? cents : null;
}

export function allocateShares(
  total: string,
  method: SplitMethod,
  parts: readonly SharePart[],
): number[] | null {
  const totalCents = toCents(total);
  if (method === "equal") {
    return byWeight(
      totalCents,
      parts.map(() => 1),
    );
  }
  if (method === "shares") {
    return byWeight(
      totalCents,
      parts.map((part) => part.weight ?? 0),
    );
  }
  return exactly(totalCents, parts);
}
