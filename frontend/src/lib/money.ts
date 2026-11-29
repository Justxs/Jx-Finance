import { normalizeMoney } from "@/lib/validation";

export function toCents(value: string): number {
  return Math.round(Number(normalizeMoney(value)) * 100);
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export interface RemainderPart {
  floor: number;
  remainder: number;
}

export function largestRemainder(total: number, parts: readonly RemainderPart[]): number[] {
  const left = total - parts.reduce((sum, part) => sum + part.floor, 0);
  const bonus = new Set(
    parts
      .map((part, index) => ({ index, remainder: part.remainder }))
      .toSorted((a, b) => b.remainder - a.remainder || a.index - b.index)
      .slice(0, left)
      .map((part) => part.index),
  );

  return parts.map((part, index) => part.floor + (bonus.has(index) ? 1 : 0));
}

export function sumMoney(values: Iterable<string>): number {
  let cents = 0;
  for (const value of values) {
    cents += toCents(value);
  }
  return cents / 100;
}
