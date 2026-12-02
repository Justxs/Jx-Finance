import preview from "#.storybook/preview";
import { DualCurrencyAmount } from "./dual-currency-amount";

const meta = preview.meta({
  title: "Components/DualCurrencyAmount",
  component: DualCurrencyAmount,
  args: {
    value: 1284.5,
    currency: "eur",
    secondaryValue: 1392.1,
    secondaryCurrency: "usd",
  },
});

export const Default = meta.story();

export const Strong = meta.story({ args: { strong: true } });

export const Approximate = meta.story({
  args: {
    value: 1392.1,
    currency: "usd",
    secondaryValue: 1284.5,
    secondaryCurrency: "eur",
    approximate: true,
  },
});

export const SignedGain = meta.story({
  args: { value: -42.3, secondaryValue: -45.84, signed: true, strong: true },
});

export const SameCurrency = meta.story({ args: { secondaryCurrency: "eur" } });

export const MissingSecondary = meta.story({ args: { secondaryValue: null } });
