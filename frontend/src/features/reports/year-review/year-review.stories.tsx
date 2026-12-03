import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { reportSummaryYear } from "@/storybook/fixtures";
import { YearReview } from "./year-review";

const meta = preview.meta({
  title: "Features/Reports/YearReview",
  component: YearReview,
  args: {
    trend: reportSummaryYear.trend,
    expenseByCategory: reportSummaryYear.expenseByCategory,
    compared: false,
    onCompare: fn(),
  },
  decorators: [withWidth("wide")],
});

export const NotCompared = meta.story({
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole("region", { name: "Month by month" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Compare with the year before" }));
    await expect(args.onCompare).toHaveBeenCalledTimes(1);
  },
});

export const Compared = meta.story({
  args: {
    compared: true,
    expenseByCategory: reportSummaryYear.expenseByCategory.map((item, index) => ({
      ...item,
      comparisonAmount: (Number(item.amount) * (index % 2 === 0 ? 0.8 : 1.3)).toFixed(2),
    })),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Biggest changes from the year before")).toBeVisible();
    await expect(canvas.getAllByText(/, was /u).length).toBeGreaterThan(0);
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
