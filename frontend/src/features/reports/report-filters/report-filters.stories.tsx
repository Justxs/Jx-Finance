import preview from "#.storybook/preview";
import { type ComponentProps, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import type { ReportComparisonMode } from "@/api/generated/model";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { chooseOption } from "@/storybook/interactions";
import { detectPreset, presetRange } from "./date-range-presets";
import { ReportFilters } from "./report-filters";

const today = new Date();

type FiltersProps = ComponentProps<typeof ReportFilters>;

function StatefulFilters({
  dateFrom,
  dateTo,
  comparison,
  onChange,
  onComparisonChange,
}: Readonly<FiltersProps>) {
  const [range, setRange] = useState({ dateFrom, dateTo });
  const [mode, setMode] = useState<ReportComparisonMode>(comparison);

  return (
    <ReportFilters
      dateFrom={range.dateFrom}
      dateTo={range.dateTo}
      preset={detectPreset(range.dateFrom, range.dateTo, today)}
      comparison={mode}
      onChange={(next) => {
        setRange(next);
        onChange(next);
      }}
      onComparisonChange={(next) => {
        setMode(next);
        onComparisonChange(next);
      }}
    />
  );
}

const meta = preview.meta({
  title: "Features/Reports/ReportFilters",
  component: ReportFilters,
  parameters: { tanstack: { router: storyRouter("/reports") } },
  args: {
    ...presetRange("thisMonth", today),
    preset: "thisMonth",
    comparison: "none",
    onChange: fn(),
    onComparisonChange: fn(),
  },
  decorators: [withWidth("panel")],
  render: (args) => <StatefulFilters {...args} />,
});

export const ThisMonth = meta.story();

export const LastMonth = meta.story({ args: presetRange("lastMonth", today) });

export const ThisYear = meta.story({ args: presetRange("thisYear", today) });

export const LastYear = meta.story({ args: presetRange("lastYear", today) });

export const CustomRange = meta.story({
  args: { dateFrom: "2026-03-10", dateTo: "2026-05-24" },
});

export const ComparedWithLastYear = meta.story({
  args: { comparison: "previousYear" },
});

export const ChoosesAComparison = meta.story({
  play: async ({ args, canvas }) => {
    const select = await canvas.findByRole("combobox", {
      name: /compare with|palyginti su/i,
    });
    await expect(select).toHaveTextContent(/no comparison|be palyginimo/i);

    await chooseOption(select, /previous period|ankstesniu laikotarpiu/i);

    await waitFor(() => expect(args.onComparisonChange).toHaveBeenCalledWith("previousPeriod"));
  },
});

export const Narrow = meta.story({
  render: (args) => (
    <div className="w-72">
      <StatefulFilters {...args} />
    </div>
  ),
});
