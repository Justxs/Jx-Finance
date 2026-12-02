import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { getCashFlowForecastMockHandler } from "@/api/generated/accounts/accounts.msw";
import { DashboardCard } from "@/features/dashboard/dashboard-card/dashboard-card";
import { withWidth } from "@/storybook/decorators";
import { calmCashFlowForecast, usualSpendingCashFlowForecast } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { CashFlowCard } from "./cash-flow-card";

const meta = preview.meta({
  title: "Features/Dashboard/CashFlowCard",
  component: CashFlowCard,
  decorators: [withWidth("column")],
});

export const AtRisk = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Below zero on Oct 1")).toBeVisible();
    await expect(canvas.getByText(/^Lowest −€361\.19 on Oct 1$/u)).toBeVisible();
  },
});

export const WithUsualSpending = meta.story({
  parameters: withHandlers(getCashFlowForecastMockHandler(usualSpendingCashFlowForecast)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("May go below zero around Oct 1")).toBeVisible();
  },
});

export const Calm = meta.story({
  parameters: withHandlers(getCashFlowForecastMockHandler(calmCashFlowForecast)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Swedbank einamoji")).toBeVisible();
    await expect(canvas.queryByText(/below zero/u)).toBeNull();
  },
});

export const PastMonth = meta.story({
  render: () => <DashboardCard card="cashFlow" cards={["cashFlow"]} month="2026-01" />,
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("The cash-flow forecast is shown on the current month."),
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
