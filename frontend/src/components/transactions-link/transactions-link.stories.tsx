import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { TransactionsLink } from "./transactions-link";

const meta = preview.meta({
  title: "Components/TransactionsLink",
  component: TransactionsLink,
  parameters: { tanstack: { router: storyRouter("/budgets") } },
  args: {
    name: "Groceries",
    filter: {
      categoryId: "00000000-0000-4000-8000-000000000001",
      type: "expense",
      dateFrom: "2026-09-01",
      dateTo: "2026-09-30",
    },
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Groceries" });
    await expect(link).toHaveAttribute("href", expect.stringContaining("/transactions?"));
    await expect(link).toHaveAttribute("href", expect.stringContaining("type=expense"));
    await expect(link).toHaveAttribute("href", expect.stringContaining("spreadOverlap=true"));
  },
});

export const WithoutDates = meta.story({
  args: { filter: { payee: "maxima" } },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Groceries" });
    await expect(link).not.toHaveAttribute("href", expect.stringContaining("spreadOverlap"));
  },
});
