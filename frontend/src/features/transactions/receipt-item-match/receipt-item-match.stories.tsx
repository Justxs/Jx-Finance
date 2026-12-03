import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { ReceiptItemMatch } from "./receipt-item-match";

const meta = preview.meta({
  title: "Features/Transactions/ReceiptItemMatch",
  component: ReceiptItemMatch,
  parameters: { layout: "padded" },
  args: {
    transaction: {
      receiptItem: {
        name: "DYSON V8 dulkių siurblys",
        warrantyUntil: "2028-09-12",
      },
    },
  },
});

export const WithWarranty = meta.story({
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Receipt item: DYSON V8 dulkių siurblys · warranty until .*2028$/u),
    ).toBeInTheDocument();
  },
});

export const WithoutWarranty = meta.story({
  args: {
    transaction: {
      receiptItem: { name: "Philips trimmer", warrantyUntil: null },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Receipt item: Philips trimmer")).toBeInTheDocument();
  },
});

export const NoMatch = meta.story({
  args: { transaction: { receiptItem: null } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/Receipt item/u)).toBeNull();
  },
});
