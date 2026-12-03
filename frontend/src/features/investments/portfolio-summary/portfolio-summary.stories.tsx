import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { emptyPortfolio, incompletePortfolio, portfolio } from "@/storybook/fixtures";
import { PortfolioSummary } from "./portfolio-summary";

const meta = preview.meta({
  title: "Features/Investments/PortfolioSummary",
  component: PortfolioSummary,
  args: { portfolio },
  decorators: [withWidth("full")],
});

export const Default = meta.story();

export const Incomplete = meta.story({
  args: { portfolio: incompletePortfolio },
});

export const Losses = meta.story({
  args: {
    portfolio: {
      ...portfolio,
      unrealizedGain: "-412.80",
      realizedGain: "-96.15",
    },
  },
});

export const AllZero = meta.story({ args: { portfolio: emptyPortfolio } });

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
