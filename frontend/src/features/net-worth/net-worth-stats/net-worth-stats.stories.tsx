import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import type { NetWorthResponse } from "@/api/generated/model";
import { getNetWorthMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { netWorthWithOpenBalances } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, handlers, loadingHandlers } from "@/storybook/handlers";
import { NetWorthStats } from "./net-worth-stats";

function netWorthHandlers(body: NetWorthResponse) {
  return [getNetWorthMockHandler(body), ...handlers];
}

const meta = preview.meta({
  title: "Features/NetWorth/NetWorthStats",
  component: NetWorthStats,
  parameters: { tanstack: { router: storyRouter("/net-worth") } },
  decorators: [withWidth("full")],
});

export const Default = meta.story();

export const WithOpenBalances = meta.story({
  parameters: { msw: { handlers: netWorthHandlers(netWorthWithOpenBalances) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Owed to you")).toBeInTheDocument();
    await expect(canvas.getByText("You owe")).toBeInTheDocument();
  },
});

export const AllZero = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const NegativeNetWorth = meta.story({
  parameters: {
    msw: {
      handlers: netWorthHandlers({
        accounts: "1240.10",
        assets: "0.00",
        debts: "18450.32",
        netWorth: "-17210.22",
        isComplete: true,
        countsOpenBalances: false,
        receivable: "0.00",
        payable: "0.00",
      }),
    },
  },
});

export const VeryLargeValues = meta.story({
  parameters: {
    msw: {
      handlers: netWorthHandlers({
        accounts: "12345678.90",
        assets: "987654321.12",
        debts: "123456789.01",
        netWorth: "876543211.01",
        isComplete: true,
        countsOpenBalances: false,
        receivable: "0.00",
        payable: "0.00",
      }),
    },
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
