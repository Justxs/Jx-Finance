import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { storyRouter, withWidth } from "@/storybook/decorators";
import {
  buildTagBreakdownItems,
  reportSummaryMonthCompared,
  reportSummaryYear,
  transactions,
} from "@/storybook/fixtures";
import { TagBreakdown } from "./tag-breakdown";

const monthItems = buildTagBreakdownItems(transactions);

const meta = preview.meta({
  title: "Features/Reports/TagBreakdown",
  component: TagBreakdown,
  args: { items: monthItems, dateFrom: "2026-09-01", dateTo: "2026-09-30" },
  parameters: { tanstack: { router: storyRouter("/reports") } },
  decorators: [withWidth("card")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/untagged|be žymos/i)).toBeInTheDocument();
  },
});

export const Year = meta.story({
  args: { items: reportSummaryYear.expenseByTag },
});

export const OnlyUntagged = meta.story({
  args: { items: [{ tagId: null, tagName: "Untagged", amount: "120.00" }] },
});

export const Empty = meta.story({ args: { items: [] } });

export const ComparedWithAnEarlierPeriod = meta.story({
  args: { items: reportSummaryMonthCompared.expenseByTag },
  play: async ({ canvas }) => {
    await expect((await canvas.findAllByText(/^(was|buvo) /i)).length).toBeGreaterThan(0);
  },
});

export const ATagOnlyTheEarlierPeriodHad = meta.story({
  args: {
    items: [
      {
        tagId: "tag-now",
        tagName: "Renovation",
        amount: "240.00",
        comparisonAmount: "60.00",
      },
      {
        tagId: "tag-gone",
        tagName: "Holiday",
        amount: "0.00",
        comparisonAmount: "820.00",
      },
      {
        tagId: null,
        tagName: "Untagged",
        amount: "18.00",
        comparisonAmount: "0.00",
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: "Holiday" })).toBeVisible();
    await expect(canvas.getAllByText(/up from nothing|anksčiau nebuvo nieko/i)).toHaveLength(1);
  },
});
