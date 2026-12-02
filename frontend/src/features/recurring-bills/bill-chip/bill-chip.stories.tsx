import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import {
  dueOccurrence,
  estimatedOccurrence,
  hiddenAccountOccurrence,
  noMatchOccurrence,
  overdueOccurrence,
  paidIncomeOccurrence,
  paidOccurrence,
  unconfirmedOccurrence,
  unpricedOccurrence,
} from "@/storybook/fixtures";
import { BillChip } from "./bill-chip";

const meta = preview.meta({
  title: "Features/RecurringBills/BillChip",
  component: BillChip,
  args: {
    occurrence: dueOccurrence,
    onConfirm: fn(),
    onEdit: fn(),
    onMarkDone: fn(),
  },
  decorators: [withWidth("w-44")],
});

export const DueNext = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: `Confirm: ${dueOccurrence.name}`,
      }),
    );
    await expect(args.onConfirm).toHaveBeenCalledOnce();
    await expect(args.onEdit).not.toHaveBeenCalled();
    await expect(canvas.getByText("Due")).toHaveClass("sr-only");
    await expect(canvas.queryByRole("button", { name: /^Mark as done/u })).toBeNull();
  },
});

export const DueLater = meta.story({
  args: { occurrence: { ...dueOccurrence, isNextDue: false } },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: `Edit: ${dueOccurrence.name}`,
      }),
    );
    await expect(args.onEdit).toHaveBeenCalledOnce();
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
});

export const Estimated = meta.story({
  args: { occurrence: estimatedOccurrence },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(/≈ Estimated €41\.20/u);
  },
});

export const Overdue = meta.story({
  args: { occurrence: overdueOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Overdue")).toBeVisible();
  },
});

export const Paid = meta.story({
  args: { occurrence: paidOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: paidOccurrence.name })).toBeVisible();
    await expect(canvas.getByText("Paid")).toBeVisible();
  },
});

export const PaidIncome = meta.story({
  args: { occurrence: paidIncomeOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("+€2,180.00")).toBeVisible();
    await expect(canvas.getByText("Income:", { exact: false })).toBeInTheDocument();
  },
});

export const PaidNotConfirmed = meta.story({
  args: { occurrence: unconfirmedOccurrence },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByText("Not confirmed")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", {
        name: `Mark as done: ${unconfirmedOccurrence.name}`,
      }),
    );
    await expect(args.onMarkDone).toHaveBeenCalledWith(unconfirmedOccurrence);
  },
});

export const PaidNotConfirmedLaterOccurrence = meta.story({
  args: { occurrence: { ...unconfirmedOccurrence, isNextDue: false } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Not confirmed")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^Mark as done/u })).toBeNull();
  },
});

export const MarkingDone = meta.story({
  args: {
    occurrence: unconfirmedOccurrence,
    markingDone: unconfirmedOccurrence.billId,
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", {
        name: `Mark as done: ${unconfirmedOccurrence.name}`,
      }),
    ).toHaveAttribute("aria-busy", "true");
  },
});

export const NoMatchTransfer = meta.story({
  args: { occurrence: noMatchOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No match")).toBeVisible();
    await expect(canvas.getByText("Transfer:", { exact: false })).toBeInTheDocument();
  },
});

export const WithoutAmount = meta.story({
  args: { occurrence: unpricedOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No amount")).toBeVisible();
  },
});

export const AccountNotVisible = meta.story({
  args: { occurrence: hiddenAccountOccurrence },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Account not visible")).toBeVisible();
  },
});
