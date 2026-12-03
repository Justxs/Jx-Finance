import preview from "#.storybook/preview";
import { getMonthlyTrendMockHandler } from "@/api/generated/dashboard/dashboard.msw";
import { Card } from "@/components/ui/card/card";
import { withWidth } from "@/storybook/decorators";
import { monthlyTrendItems, FIXTURE_MONTH } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { MonthlyTrendChart } from "./monthly-trend-chart";

const meta = preview.meta({
  title: "Features/Dashboard/MonthlyTrendChart",
  component: MonthlyTrendChart,
  args: { month: FIXTURE_MONTH },
  decorators: [
    (Story) => (
      <Card className="p-6">
        <Story />
      </Card>
    ),
    withWidth("panel"),
  ],
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

function singleMonthTrend() {
  return { items: monthlyTrendItems.slice(-1) };
}

function expenseOnlyTrend() {
  return {
    items: monthlyTrendItems.map((item) => ({ ...item, income: "0.00" })),
  };
}

export const SingleMonth = meta.story({
  parameters: withHandlers(getMonthlyTrendMockHandler(singleMonthTrend)),
});

export const ExpenseOnly = meta.story({
  parameters: withHandlers(getMonthlyTrendMockHandler(expenseOnlyTrend)),
});
