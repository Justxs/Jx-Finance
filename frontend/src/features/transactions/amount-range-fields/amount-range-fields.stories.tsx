import preview from "#.storybook/preview";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import type { AmountRangeDraft } from "@/features/transactions/transaction-filter-fields";
import { AmountRangeFields } from "./amount-range-fields";

function AmountRangeHarness({ initial }: Readonly<{ initial: AmountRangeDraft }>) {
  const [value, setValue] = useState(initial);
  return <AmountRangeFields label="Amount" value={value} onChange={setValue} />;
}

const meta = preview.meta({
  title: "Features/Transactions/AmountRangeFields",
  component: AmountRangeHarness,
  args: { initial: { min: "", max: "" } },
});

export const Empty = meta.story();

export const Filled = meta.story({
  args: { initial: { min: "45", max: "50" } },
});

export const TypingACommaDecimal = meta.story({
  play: async ({ canvas }) => {
    const from = canvas.getByRole("textbox", { name: "From" });
    await userEvent.type(from, "49,50");
    await expect(from).toHaveValue("49,50");
    await expect(from).not.toHaveAttribute("aria-invalid", "true");
    const to = canvas.getByRole("textbox", { name: "To" });
    await userEvent.type(to, "abc");
    await expect(to).toHaveAttribute("aria-invalid", "true");
  },
});
