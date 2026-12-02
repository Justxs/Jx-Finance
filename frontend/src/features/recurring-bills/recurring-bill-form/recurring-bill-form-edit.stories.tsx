import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getDebtsMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { getUpdateRecurringBillMockHandler } from "@/api/generated/recurring-bills/recurring-bills.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  billCategoryProblem,
  categories,
  dueSoonBill,
  inactiveBill,
  incomeBill,
  mortgageBill,
  notFoundProblem,
  recurringBills,
  savingsAccount,
  trackedMortgage,
  transferBill,
  variableBill,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { RecurringBillForm } from "./recurring-bill-form";

const longNameBill = recurringBills.find((bill) => bill.accountId === null) ?? dueSoonBill;

const meta = preview.meta({
  title: "Features/RecurringBills/RecurringBillForm/Edit",
  component: RecurringBillForm,
  args: { initial: dueSoonBill, accounts, categories, onClose: fn() },
  decorators: [withWidth("form")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Name")).toHaveValue(dueSoonBill.name);
    await expect(canvas.getByLabelText("Amount")).toHaveValue(dueSoonBill.amount);
    await expect(canvas.getByRole("checkbox", { name: "Active" })).toBeChecked();
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Variable = meta.story({ args: { initial: variableBill } });

export const Inactive = meta.story({ args: { initial: inactiveBill } });

export const LongName = meta.story({ args: { initial: longNameBill } });

export const Income = meta.story({ args: { initial: incomeBill } });

export const Transfer = meta.story({ args: { initial: transferBill } });

export const SwitchesAnExpenseToATransfer = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Transfer" }));

    await expect(canvas.queryByRole("combobox", { name: "Category" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("This field is required.")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();

    await chooseOption(canvas.getByRole("combobox", { name: "To account" }), savingsAccount.name);
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const SwitchesATransferToAnIncome = meta.story({
  args: { initial: transferBill },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Income" }));

    await expect(canvas.queryByRole("combobox", { name: "To account" })).toBeNull();
    await expect(canvas.getByRole("combobox", { name: "Category" })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const NoAccountsOrCategories = meta.story({
  args: { accounts: [], categories: [] },
});

export const InvalidValues = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Amount"), {
      target: { value: "0" },
    });
    await fireEvent.change(canvas.getByLabelText("Remind days before"), {
      target: { value: "400" },
    });
    await fireEvent.change(canvas.getByLabelText("Name"), {
      target: { value: " " },
    });

    await expect(await canvas.findByText(/Enter an amount greater than 0/u)).toBeVisible();
    await expect(canvas.getByText("Enter a whole number from 0 to 365.")).toBeVisible();
    await expect(canvas.getByText("This field is required.")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const ChangesEverything = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Name"), {
      target: { value: "Telia internetas" },
    });
    await chooseOption(canvas.getByRole("combobox", { name: "Kind" }), "Variable amount");
    await expect(canvas.queryByLabelText("Amount")).toBeNull();
    await chooseOption(canvas.getByRole("combobox", { name: "Repeats" }), "Quarterly");
    await chooseOption(canvas.getByRole("combobox", { name: "Category" }), "No category");
    await chooseOption(canvas.getByRole("combobox", { name: "Account" }), "No default account");
    await fireEvent.change(canvas.getByLabelText("Remind days before"), {
      target: { value: "7" },
    });
    await userEvent.click(canvas.getByRole("checkbox", { name: "Active" }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const SavePending = meta.story({
  parameters: withHandlers(getUpdateRecurringBillMockHandler(pending)),
  play: async ({ canvas }) => {
    const save = canvas.getByRole("button", { name: "Save" });
    await userEvent.click(save);

    await waitFor(() => expect(save).toHaveAttribute("aria-busy", "true"));
  },
});

export const ServerFieldError = meta.story({
  parameters: withHandlers(getUpdateRecurringBillMockHandler(failWith(billCategoryProblem))),
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(await canvas.findByText("Choose a category of the matching type.")).toBeVisible();
    await expect(canvas.getByRole("combobox", { name: "Category" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const BillNoLongerExists = meta.story({
  parameters: withHandlers(getUpdateRecurringBillMockHandler(failWith(notFoundProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});

const sent = fn();

export const KeepsTheDebtWhileDebtsLoad = meta.story({
  args: { initial: mortgageBill },
  parameters: withHandlers(
    getDebtsMockHandler(pending),
    getUpdateRecurringBillMockHandler(async ({ request }) => {
      sent(await request.json());
      return mortgageBill;
    }),
  ),
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Name"), {
      target: { value: "Mortgage" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Mortgage",
        debtId: mortgageBill.debtId,
      }),
    );
  },
});

export const PaysADebt = meta.story({
  args: { initial: mortgageBill },
  parameters: withHandlers(getDebtsMockHandler([trackedMortgage])),
  play: async ({ canvas, args }) => {
    const debt = await canvas.findByRole("combobox", { name: "Pays debt" });
    await expect(debt).toHaveTextContent(trackedMortgage.name);
    await chooseOption(debt, "No debt");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});
