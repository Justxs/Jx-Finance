import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { SignedAmount } from "./signed-amount";

const meta = preview.meta({
  title: "Components/SignedAmount",
  component: SignedAmount,
  args: { value: 1284.5 },
});

export const Gain = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("+€1,284.50")).toHaveClass("text-income");
  },
});

export const Loss = meta.story({
  args: { value: -532.19 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("−€532.19")).toHaveClass("text-expense");
  },
});

export const Zero = meta.story({
  args: { value: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("€0.00")).toHaveClass("text-foreground");
  },
});

export const ExpenseTotal = meta.story({
  args: { value: 1312.4, sign: "−" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("−€1,312.40")).toHaveClass("text-expense");
  },
});

export const ForeignCurrency = meta.story({
  args: { value: 42.3, currency: "usd", className: "font-semibold" },
});

export const WithDetail = meta.story({
  args: {
    value: -42.3,
    children: <span className="block text-xs">−3.1%</span>,
  },
});
