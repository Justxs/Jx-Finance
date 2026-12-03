import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { portfolio } from "@/storybook/fixtures";
import { IncomeByYear } from "./income-by-year";

const meta = preview.meta({
  title: "Features/Investments/IncomeByYear",
  component: IncomeByYear,
  args: { years: portfolio.years, currency: portfolio.reportingCurrency },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const RealisedLoss = meta.story({
  args: {
    years: [
      {
        year: 2026,
        dividends: "0.00",
        withholdingTax: "0.00",
        interest: "1.20",
        fees: "12.00",
        realizedGain: "-318.44",
      },
    ],
  },
});

export const Empty = meta.story({ args: { years: [] } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
