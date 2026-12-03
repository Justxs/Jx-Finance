import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { getNetWorthHistoryMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { FIXTURE_MONTH_END, FIXTURE_YEAR_START, netWorthHistoryItems } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { NetWorthChangeCard } from "./net-worth-change-card";

const decliningHistory = {
  items: netWorthHistoryItems.map((item, index) => ({
    ...item,
    netWorth: (64000 - index * 1850.35).toFixed(2),
  })),
};

const hugeHistory = {
  items: [
    { ...netWorthHistoryItems[0]!, netWorth: "1250000.10" },
    { ...netWorthHistoryItems.at(-1)!, netWorth: "98765432.99" },
  ],
};

const meta = preview.meta({
  title: "Features/Reports/NetWorthChangeCard",
  component: NetWorthChangeCard,
  parameters: { tanstack: { router: storyRouter("/reports") } },
  args: { dateFrom: FIXTURE_YEAR_START, dateTo: FIXTURE_MONTH_END },
  decorators: [withWidth("column")],
});

export const Default = meta.story();

export const ShorterRange = meta.story({
  args: { dateFrom: "2026-06-01", dateTo: "2026-09-30" },
});

export const NegativeChange = meta.story({
  parameters: withHandlers(getNetWorthHistoryMockHandler(decliningHistory)),
});

export const LargeAmountsNarrow = meta.story({
  parameters: withHandlers(getNetWorthHistoryMockHandler(hugeHistory)),
  decorators: [withWidth("narrow")],
});

export const SingleSnapshotInRange = meta.story({
  args: { dateFrom: "2026-09-01", dateTo: "2026-09-30" },
});

export const NoHistory = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "Net worth change" })).toBeVisible();
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Net worth change could not be loaded.",
    );
  },
});
