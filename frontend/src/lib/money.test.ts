import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { isMoney } from "@/lib/validation";
import { fromCents, largestRemainder, sumMoney, toCents } from "./money";

const cents = fc.integer({ min: -100_000_000_000, max: 100_000_000_000 });

test("an amount in cents is valid money text and parses back with either decimal separator", async () => {
  await fc.assert(
    fc.property(cents, (value) => {
      const text = fromCents(value);
      expect(isMoney(text)).toBe(true);
      expect(toCents(text)).toBe(value);
      expect(toCents(text.replace(".", ","))).toBe(value);
    }),
  );
});

test("a sum of amounts is exact to the cent however many are added", async () => {
  await fc.assert(
    fc.property(fc.array(cents, { maxLength: 50 }), (values) => {
      const total = values.reduce((sum, value) => sum + value, 0);
      expect(sumMoney(values.map(fromCents))).toBe(total / 100);
    }),
  );
});

const shares = fc
  .array(
    fc.record({
      floor: fc.nat(1000),
      remainder: fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
    }),
    {
      minLength: 1,
      maxLength: 12,
    },
  )
  .chain((parts) =>
    fc.nat(parts.length).map((left) => ({
      parts,
      total: parts.reduce((sum, part) => sum + part.floor, 0) + left,
    })),
  );

test("the largest remainders get the leftover units and the shares add up to the total", async () => {
  await fc.assert(
    fc.property(shares, ({ parts, total }) => {
      const result = largestRemainder(total, parts);
      const bonus = result.map((share, index) => share - parts[index]!.floor);
      const given = parts.filter((_, index) => bonus[index] === 1).map((part) => part.remainder);
      const skipped = parts.filter((_, index) => bonus[index] === 0).map((part) => part.remainder);

      expect(result.reduce((sum, share) => sum + share, 0)).toBe(total);
      expect(bonus.every((extra) => extra === 0 || extra === 1)).toBe(true);
      expect(Math.min(...given, 1)).toBeGreaterThanOrEqual(Math.max(...skipped, 0));
    }),
  );
});
