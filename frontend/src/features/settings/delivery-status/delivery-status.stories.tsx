import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { DeliveryStatus } from "./delivery-status";

const meta = preview.meta({
  title: "Features/Settings/DeliveryStatus",
  component: DeliveryStatus,
  parameters: { layout: "padded" },
  args: {
    configured: true,
    lastDeliveredAt: "2026-09-25T07:14:00Z",
    lastError: null,
  },
});

export const Delivered = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Last message delivered/u)).toBeInTheDocument();
  },
});

export const NeverDelivered = meta.story({
  args: { lastDeliveredAt: null },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Nothing has been delivered yet.")).toBeInTheDocument();
  },
});

export const LastDeliveryFailed = meta.story({
  args: { lastError: "Telegram answered 502. Try again later." },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Last problem: Telegram answered 502/u)).toBeInTheDocument();
  },
});
