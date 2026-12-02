import preview from "#.storybook/preview";
import { useState } from "react";
import { expect, screen, userEvent, within } from "storybook/test";
import type { Currency } from "@/api/generated/model";
import { CurrencySelect } from "./currency-select";

const meta = preview.meta({
  title: "Components/CurrencySelect",
  component: CurrencySelect,
  args: { value: "eur", onChange: () => undefined, "aria-label": "Currency" },
  render: function Render(args) {
    const [value, setValue] = useState<Currency>(args.value);
    return (
      <div className={args.compact ? "w-24" : "w-72"}>
        <CurrencySelect {...args} value={value} onChange={setValue} />
      </div>
    );
  },
});

export const Default = meta.story();

export const Compact = meta.story({ args: { compact: true } });

export const PreferredFirst = meta.story({
  args: { preferred: ["usd", "gbp"], value: "usd" },
});

export const GroupedAccountCurrencies = meta.story({
  args: {
    preferred: ["eur", "usd"],
    preferredLabel: "Account currencies",
    all: true,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Currency" }));
    const account = await screen.findByRole("group", {
      name: "Account currencies",
    });
    await expect(within(account).getAllByRole("option")).toHaveLength(2);
    await expect(screen.getByRole("group", { name: "Other currencies" })).toBeVisible();
  },
});

export const OnlyTwo = meta.story({
  args: { only: ["eur", "usd"], compact: true },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
