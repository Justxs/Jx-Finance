import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { getLinkDebtPaymentMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { withWidth } from "@/storybook/decorators";
import {
  mortgagePayments,
  referenceNotSharedProblem,
  sharedTrackedMortgage,
  trackedMortgage,
  uid,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { DebtPaymentForm } from "./debt-payment-form";

const meta = preview.meta({
  title: "Components/DebtPaymentForm",
  component: DebtPaymentForm,
  args: {
    debts: [sharedTrackedMortgage],
    transactionId: uid("55555555", 15),
    onClose: fn(),
  },
  decorators: [withWidth("dialog")],
});

export const Default = meta.story();

export const EditingPayment = meta.story({
  args: {
    debts: [trackedMortgage],
    transactionId: undefined,
    payment: mortgagePayments[3],
  },
});

export const NoDebts = meta.story({ args: { debts: [] } });

export const SubmitPending = meta.story({
  parameters: withHandlers(getLinkDebtPaymentMockHandler(pending)),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^(save|išsaugoti)$/i }));
  },
});

export const AccountNotShared = meta.story({
  parameters: withHandlers(getLinkDebtPaymentMockHandler(failWith(referenceNotSharedProblem))),
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^(save|išsaugoti)$/i }));
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});
