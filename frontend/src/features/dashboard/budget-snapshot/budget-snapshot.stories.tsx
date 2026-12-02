import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { BudgetSnapshot } from "./budget-snapshot";

const meta = preview.meta({
  title: "Features/Dashboard/BudgetSnapshot",
  component: BudgetSnapshot,
  decorators: [withWidth("column")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const meters = await canvas.findAllByRole("meter", {
      name: /of the period passed|praėjo/i,
    });
    await expect(meters.length).toBeGreaterThan(0);
    await expect(canvas.getByText("1 of 5 budgets is over, by €54.11")).toHaveClass("text-expense");
    await expect(canvas.getByText("Yearly")).toBeVisible();
  },
});

export const EarlierMonth = meta.story({
  args: { asOf: "2026-03-31" },
  play: async ({ canvas }) => {
    await canvas.findAllByRole("meter");
    await expect(canvas.queryByRole("meter", { name: /of the period passed|praėjo/i })).toBeNull();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
