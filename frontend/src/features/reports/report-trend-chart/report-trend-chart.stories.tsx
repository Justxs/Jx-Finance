import preview from "#.storybook/preview";
import { Section } from "@/components/ui/section/section";
import { storyRouter } from "@/storybook/decorators";
import { reportSummaryMonth, reportSummaryYear } from "@/storybook/fixtures";
import { ReportTrendChart } from "./report-trend-chart";

const meta = preview.meta({
  title: "Features/Reports/ReportTrendChart",
  component: ReportTrendChart,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/reports") } },
  args: { items: reportSummaryMonth.trend ?? [], bucket: "day" },
  render: (args) => (
    <Section>
      <h2 className="mb-4 font-semibold">Income and expense trend</h2>
      <ReportTrendChart {...args} />
    </Section>
  ),
});

export const DayBuckets = meta.story();

export const MonthBuckets = meta.story({
  args: { items: reportSummaryYear.trend ?? [], bucket: "month" },
});

export const Empty = meta.story({ args: { items: [] } });

export const SinglePoint = meta.story({
  args: {
    items: [{ bucketStart: "2026-09-01", income: "2450.00", expense: "1310.42" }],
  },
});

export const ExpenseOnly = meta.story({
  args: {
    items: (reportSummaryMonth.trend ?? []).map((item) => ({
      ...item,
      income: "0.00",
    })),
  },
});

export const LargeAmounts = meta.story({
  args: {
    bucket: "month",
    items: (reportSummaryYear.trend ?? []).map((item) => ({
      ...item,
      income: String(Number(item.income ?? 0) * 1000),
      expense: String(Number(item.expense ?? 0) * 1000),
    })),
  },
});

export const Narrow = meta.story({
  args: { items: reportSummaryYear.trend ?? [], bucket: "month" },
  render: (args) => (
    <Section className="w-80">
      <ReportTrendChart {...args} />
    </Section>
  ),
});
