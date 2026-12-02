import preview from "#.storybook/preview";
import { getCategoryBreakdownMockHandler } from "@/api/generated/dashboard/dashboard.msw";
import { Card } from "@/components/ui/card/card";
import { withWidth } from "@/storybook/decorators";
import { categoryBreakdown, FIXTURE_MONTH } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { CategoryBreakdownChart } from "./category-breakdown-chart";

const meta = preview.meta({
  title: "Features/Dashboard/CategoryBreakdownChart",
  component: CategoryBreakdownChart,
  args: { month: FIXTURE_MONTH },
  decorators: [
    (Story) => (
      <Card className="p-6">
        <Story />
      </Card>
    ),
    withWidth("dialog"),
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

function singleCategoryBreakdown() {
  return { ...categoryBreakdown, items: categoryBreakdown.items.slice(0, 1) };
}

export const SingleCategory = meta.story({
  parameters: withHandlers(getCategoryBreakdownMockHandler(singleCategoryBreakdown)),
});
