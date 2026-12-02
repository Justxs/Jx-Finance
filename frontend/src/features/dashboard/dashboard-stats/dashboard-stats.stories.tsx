import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { getDashboardSummaryMockHandler } from "@/api/generated/dashboard/dashboard.msw";
import { withWidth } from "@/storybook/decorators";
import { dashboardSummary, FIXTURE_MONTH } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { DashboardStats } from "./dashboard-stats";

const meta = preview.meta({
  title: "Features/Dashboard/DashboardStats",
  component: DashboardStats,
  args: { month: FIXTURE_MONTH },
  decorators: [withWidth("full")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: /of the month.s income kept|sutaupyta/i,
      }),
    ).toBeVisible();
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

function overspentSummary() {
  return {
    ...dashboardSummary,
    totalBalance: "-1284.55",
    monthIncome: "1200.00",
    monthExpense: "4875.90",
  };
}

function largeSummary() {
  return {
    ...dashboardSummary,
    totalBalance: "12345678901.23",
    monthIncome: "9876543.21",
    monthExpense: "8765432.10",
  };
}

export const Overspent = meta.story({
  parameters: withHandlers(getDashboardSummaryMockHandler(overspentSummary)),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: /spent more than came in|išleista daugiau/i,
      }),
    ).toBeVisible();
  },
});

export const LargeAmounts = meta.story({
  parameters: withHandlers(getDashboardSummaryMockHandler(largeSummary)),
});

export const EarlierMonth = meta.story({
  args: { month: "2026-03" },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/balance at month end|likutis mėnesio pabaigoje/i),
    ).toBeVisible();
  },
});
