import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import type { AccountResponse } from "@/api/generated/model";
import { getConfirmRecurringBillMockHandler } from "@/api/generated/recurring-bills/recurring-bills.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  billInactiveProblem,
  billReceivedAmountProblem,
  billStaleProblem,
  brokerAccount,
  checkingAccount,
  crossCurrencyTransferBill,
  dueSoonBill,
  incomeBill,
  serverErrorProblem,
  transferBill,
  validationProblem,
  variableBill,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { type Canvas, chooseOption } from "@/storybook/interactions";
import { RecurringBillConfirmForm } from "./recurring-bill-confirm-form";

const crossCurrencyAccounts: AccountResponse[] = accounts.map((account) =>
  account.id === brokerAccount.id ? { ...account, currency: "usd" } : account,
);

const meta = preview.meta({
  title: "Components/RecurringBillConfirmForm",
  component: RecurringBillConfirmForm,
  args: { bill: dueSoonBill, accounts, onClose: fn() },
  decorators: [withWidth("form")],
});

async function confirm(canvas: Canvas) {
  await userEvent.click(canvas.getByRole("button", { name: "Confirm" }));
}

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const FixedWithoutDefaultAccount = meta.story({
  args: { bill: { ...dueSoonBill, accountId: null } },
});

export const VariableWithDefaultAccount = meta.story({
  args: { bill: variableBill },
});

export const VariableWithoutDefaultAccount = meta.story({
  args: { bill: { ...variableBill, accountId: null } },
});

export const WithoutDefaultAccountNoAccounts = meta.story({
  args: { bill: { ...dueSoonBill, accountId: null }, accounts: [] },
});

export const Income = meta.story({
  args: { bill: incomeBill },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/as income dated/u)).toBeVisible();
    await expect(canvas.queryByLabelText("Amount received")).toBeNull();
  },
});

export const Transfer = meta.story({
  args: { bill: transferBill },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/as a transfer dated/u)).toBeVisible();
    await expect(canvas.queryByLabelText("Amount received")).toBeNull();
  },
});

export const CrossCurrencyTransfer = meta.story({
  args: { bill: crossCurrencyTransferBill, accounts: crossCurrencyAccounts },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Amount received")).toBeVisible();
    await expect(canvas.getByText(/different currencies/u)).toBeVisible();
  },
});

export const CrossCurrencyTransferNeedsTheReceivedAmount = meta.story({
  args: { bill: crossCurrencyTransferBill, accounts: crossCurrencyAccounts },
  play: async ({ canvas, args }) => {
    await confirm(canvas);

    await expect(await canvas.findByText(/Enter an amount greater than 0/u)).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();

    await fireEvent.change(canvas.getByLabelText("Amount received"), {
      target: { value: "324.60" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Confirm" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const CrossCurrencyTransferRejectedByServer = meta.story({
  args: { bill: crossCurrencyTransferBill, accounts: crossCurrencyAccounts },
  parameters: withHandlers(getConfirmRecurringBillMockHandler(failWith(billReceivedAmountProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Amount received"), {
      target: { value: "324.60" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Confirm" }));

    await expect(
      await canvas.findByText("Enter the received amount for a transfer between currencies."),
    ).toBeVisible();
  },
});

export const ConfirmsFixedBill = meta.story({
  play: async ({ canvas, args }) => {
    await confirm(canvas);

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const RequiresAmountAndAccount = meta.story({
  args: { bill: { ...variableBill, accountId: null } },
  play: async ({ canvas, args }) => {
    await confirm(canvas);

    await expect(await canvas.findByText(/Enter an amount greater than 0/u)).toBeVisible();
    await expect(canvas.getByText("This field is required.")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();

    await fireEvent.change(canvas.getByLabelText("Amount"), {
      target: { value: "48,73" },
    });
    await chooseOption(canvas.getByRole("combobox", { name: "Account" }), checkingAccount.name);
    await userEvent.click(canvas.getByRole("button", { name: "Confirm" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const ConfirmPending = meta.story({
  parameters: withHandlers(getConfirmRecurringBillMockHandler(pending)),
  play: async ({ canvas }) => {
    await confirm(canvas);

    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Confirm" })).toHaveAttribute("aria-busy", "true"),
    );
  },
});

export const StaleConfirmation = meta.story({
  parameters: withHandlers(getConfirmRecurringBillMockHandler(failWith(billStaleProblem))),
  play: async ({ canvas, args }) => {
    await confirm(canvas);

    await expect(await canvas.findByText(/already confirmed/u)).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Confirm" })).toBeEnabled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const InactiveBill = meta.story({
  parameters: withHandlers(getConfirmRecurringBillMockHandler(failWith(billInactiveProblem))),
  play: async ({ canvas }) => {
    await confirm(canvas);

    await expect(await canvas.findByText("This recurring entry is inactive.")).toBeVisible();
  },
});

export const ServerRejectsAmount = meta.story({
  args: { bill: variableBill },
  parameters: withHandlers(getConfirmRecurringBillMockHandler(failWith(validationProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Amount"), {
      target: { value: "12" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Confirm" }));

    await waitFor(() =>
      expect(canvas.getByLabelText("Amount")).toHaveAttribute("aria-invalid", "true"),
    );
  },
});

export const ConfirmFails = meta.story({
  parameters: withHandlers(getConfirmRecurringBillMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await confirm(canvas);

    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});
