import preview from "#.storybook/preview";
import { expect, userEvent, waitFor } from "storybook/test";
import { getNetWorthMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter } from "@/storybook/decorators";
import { netWorth, netWorthWithOpenBalances } from "@/storybook/fixtures";
import { errorHandlers, withHandlers } from "@/storybook/handlers";
import { OpenBalancesToggle } from "./open-balances-toggle";

const meta = preview.meta({
  title: "Features/NetWorth/OpenBalancesToggle",
  component: OpenBalancesToggle,
  parameters: { tanstack: { router: storyRouter("/net-worth") } },
});

export const Default = meta.story();

export const Counted = meta.story({
  parameters: withHandlers(getNetWorthMockHandler(netWorthWithOpenBalances)),
  play: async ({ canvas }) => {
    const toggle = await canvas.findByRole("button", { name: "Open balances" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  },
});

export const TurnsOn = meta.story({
  parameters: withHandlers(getNetWorthMockHandler(netWorth)),
  play: async ({ canvas }) => {
    const toggle = await canvas.findByRole("button", { name: "Open balances" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await waitFor(() => expect(toggle).toBeEnabled());
  },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
