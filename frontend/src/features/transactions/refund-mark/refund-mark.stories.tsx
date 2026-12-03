import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { linkedRefund, refundedPurchase, unlinkedRefund } from "@/storybook/fixtures";
import { RefundMark } from "./refund-mark";

const meta = preview.meta({
  title: "Features/Transactions/RefundMark",
  component: RefundMark,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/transactions") } },
  args: { transaction: linkedRefund },
});

export const RefundOfAPurchase = meta.story({
  play: async ({ canvas }) => {
    const link = await canvas.findByRole("link", {
      name: /^Refund of Zara, Akropolis, /u,
    });
    await expect(link).toHaveAttribute("href", expect.stringContaining("search=Zara"));
  },
});

export const RefundedPurchase = meta.story({
  args: { transaction: refundedPurchase },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Refunded €29.95")).toBeInTheDocument();
  },
});

export const UnlinkedRefund = meta.story({
  args: { transaction: unlinkedRefund },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.queryByText(/Refunded/u)).toBeNull();
  },
});
