import preview from "#.storybook/preview";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { ApiError } from "@/api/client";
import {
  categories,
  ids,
  receiptReading,
  receiptReadingInvoice,
  receiptReadingMisread,
  receiptReadingOneCategory,
  receiptReadingPdf,
  receiptReadingRemembered,
  receiptReadingReturn,
  receiptReadingReturnUnlinked,
  receiptReadingUnreadLines,
  receiptReadingWithCandidate,
} from "@/storybook/fixtures";
import { chooseOption, openedDialog } from "@/storybook/interactions";
import { ReceiptReview } from "./receipt-review";

const readAgainFailed = new ApiError({
  status: 400,
  title: "One or more validation errors occurred.",
  errors: [
    {
      name: "generalErrors",
      reason: "No items or total could be read.",
      code: "receipt.unreadable",
    },
  ],
});

const meta = preview.meta({
  title: "Features/Transactions/ReceiptReview",
  component: ReceiptReview,
  args: {
    reading: receiptReading,
    categories,
    amount: "18.21",
    currency: "eur",
    pending: false,
    readAgainPending: false,
    onApply: fn(),
    onReadAgain: fn(),
    onClose: fn(),
  },
});

async function linesText() {
  const dialog = await openedDialog();
  return dialog.textContent ?? "";
}

export const Default = meta.story({
  play: async ({ args }) => {
    await openedDialog();
    await expect(
      screen.getByRole("heading", { name: /Receipt from MAXIMA LT, UAB/u }),
    ).toBeVisible();
    const text = await linesText();
    await expect(text).toMatch(/Maistas €10\.15 · Sveikata €8\.06 · €18\.21/u);
    await expect(text).not.toMatch(/this payment/u);
    await userEvent.click(screen.getByRole("button", { name: "Use these lines" }));
    await expect(args.onApply).toHaveBeenCalledWith([
      ids.categories.food,
      ids.categories.food,
      ids.categories.food,
      ids.categories.food,
      ids.categories.food,
      ids.categories.health,
      ids.categories.health,
    ]);
  },
});

export const PaymentDiffersFromTheReceipt = meta.story({
  args: { amount: "18.31" },
  play: async () => {
    const text = await linesText();
    await expect(text).toMatch(/Maistas €10\.21 · Sveikata €8\.10 · €18\.31/u);
    await expect(text).toMatch(/Receipt €18\.21, this payment €18\.31; the lines are scaled/u);
  },
});

export const ItemsDifferFromThePrintedTotal = meta.story({
  args: { reading: receiptReadingMisread },
  play: async () => {
    await expect(await linesText()).toMatch(
      /The items add up to €18\.11, the receipt says €18\.21/u,
    );
  },
});

export const OneCategory = meta.story({
  args: { reading: receiptReadingOneCategory, amount: "10.43" },
  play: async () => {
    await expect(await linesText()).toMatch(/Maistas · €10\.43/u);
  },
});

export const AllRemembered = meta.story({
  args: { reading: receiptReadingRemembered },
  play: async () => {
    await openedDialog();
    await expect(screen.getAllByText("Remembered")).toHaveLength(7);
  },
});

export const MovingAnItemChangesTheLines = meta.story({
  play: async () => {
    await openedDialog();
    await chooseOption(screen.getByRole("combobox", { name: /Category of Colgate/u }), "Maistas");
    await waitFor(async () =>
      expect(await linesText()).toMatch(/Maistas €13\.55 · Sveikata €4\.66/u),
    );
  },
});

export const ReturnReceipt = meta.story({
  args: { reading: receiptReadingReturn, amount: "4.79" },
  play: async ({ args }) => {
    await openedDialog();
    await expect(screen.getByText(/fills the form as a refund/u)).toBeVisible();
    await expect(screen.getByText(/Refund of MAXIMA LT, UAB VILNIUS/u)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Fill as a refund" }));
    await expect(args.onApply).toHaveBeenCalled();
  },
});

export const ReturnReceiptWithoutPurchase = meta.story({
  args: { reading: receiptReadingReturnUnlinked, amount: "4.79" },
  play: async () => {
    await openedDialog();
    await expect(
      screen.getByText("No earlier purchase from this shop was found to link it to."),
    ).toBeVisible();
  },
});

export const PdfPagesCut = meta.story({
  args: { reading: receiptReadingPdf },
  play: async () => {
    await expect(await linesText()).toMatch(/Only the first 3 of 7 pages were read\./u);
  },
});

export const Invoice = meta.story({
  args: { reading: receiptReadingInvoice, amount: "1597.20" },
  play: async () => {
    await openedDialog();
    await expect(
      screen.getByRole("heading", {
        name: /Invoice from UAB „Šviesos tinklai“/u,
      }),
    ).toBeVisible();
    const text = await linesText();
    await expect(text).toMatch(/No\. ŠT 2026-0931 · due/u);
    await expect(text).toMatch(/PVM 21%/u);
    await expect(text).not.toMatch(/The items add up to/u);
  },
});

export const AlreadyInTheLedger = meta.story({
  args: { reading: receiptReadingWithCandidate, onSplitCandidate: fn() },
  play: async ({ args }) => {
    await openedDialog();
    await expect(screen.getByText(/MAXIMA LT, UAB VILNIUS/u)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Split that payment instead" }));
    await expect(args.onSplitCandidate).toHaveBeenCalled();
  },
});

export const ReadingAgain = meta.story({
  args: { readAgainPending: true },
  play: async () => {
    await openedDialog();
    await expect(screen.getByRole("button", { name: "Use these lines" })).toBeDisabled();
  },
});

export const ReadAgainFailed = meta.story({
  args: { error: readAgainFailed },
  play: async () => {
    await openedDialog();
    await expect(screen.getByRole("alert")).toHaveTextContent(/No items or total could be read/u);
  },
});

export const UnreadLines = meta.story({
  args: { reading: receiptReadingUnreadLines },
  play: async () => {
    await openedDialog();
    const unread = screen.getByRole("region", {
      name: "Lines that could not be read",
    });
    await expect(unread).toHaveTextContent("Kiausiniai M 10 vnt Z,19 A");
    await expect(await linesText()).toMatch(/The items add up to €18.21, the receipt says €20.40/u);
  },
});

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  args: { amount: "18.31" },
  play: async () => {
    await openedDialog();
    await expect(screen.getByRole("button", { name: "Naudoti šias eilutes" })).toBeVisible();
    await expect(await linesText()).toMatch(/eilutės perskaičiuotos pagal mokėjimą/u);
  },
});
