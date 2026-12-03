import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getCreateRecurringBillMockHandler } from "@/api/generated/recurring-bills/recurring-bills.msw";
import { withWidth } from "@/storybook/decorators";
import { accounts, categories, checkingAccount, savingsAccount } from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { RecurringBillForm } from "./recurring-bill-form";

const meta = preview.meta({
  title: "Features/RecurringBills/RecurringBillForm",
  component: RecurringBillForm,
  args: { accounts, categories, onClose: fn() },
  decorators: [withWidth("dialog")],
});

export const Default = meta.story();

export const NoAccounts = meta.story({ args: { accounts: [] } });

export const NoCategories = meta.story({ args: { categories: [] } });

export const ChooseIncomeShape = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Income" }));

    await expect(canvas.getByRole("combobox", { name: "Category" })).toBeVisible();
    await expect(canvas.queryByRole("combobox", { name: "To account" })).toBeNull();
  },
});

export const ChooseTransferShape = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Transfer" }));

    await expect(canvas.getByRole("combobox", { name: "From account" })).toBeVisible();
    await expect(canvas.getByRole("combobox", { name: "To account" })).toBeVisible();
    await expect(canvas.queryByRole("combobox", { name: "Category" })).toBeNull();
    await expect(canvas.getByText(/A transfer has no category/u)).toBeVisible();
  },
});

export const TransferNeedsTwoDifferentAccounts = meta.story({
  play: async ({ canvas, args }) => {
    const [name, amount] = canvas.getAllByRole("textbox");
    await fireEvent.change(name!, { target: { value: "Standing order" } });
    await fireEvent.change(amount!, { target: { value: "250.00" } });
    await userEvent.click(canvas.getByRole("radio", { name: "Transfer" }));
    await chooseOption(
      canvas.getByRole("combobox", { name: "From account" }),
      checkingAccount.name,
    );
    await chooseOption(canvas.getByRole("combobox", { name: "To account" }), checkingAccount.name);
    await userEvent.click(
      canvas.getByRole("button", {
        name: /add recurring entry|pridėti periodinį/i,
      }),
    );

    await expect(
      await canvas.findByText("Source and destination accounts must differ."),
    ).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();

    await chooseOption(canvas.getByRole("combobox", { name: "To account" }), savingsAccount.name);
    await userEvent.click(
      canvas.getByRole("button", {
        name: /add recurring entry|pridėti periodinį/i,
      }),
    );

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const Filled = meta.story({
  play: async ({ canvas }) => {
    const [name, amount] = canvas.getAllByRole("textbox");
    await userEvent.type(name!, "Telia mobile and home internet");
    await userEvent.type(amount!, "24.99");
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas }) => {
    const [name, amount] = canvas.getAllByRole("textbox");
    await userEvent.type(name!, "x");
    await userEvent.clear(name!);
    await userEvent.type(amount!, "-1");
  },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateRecurringBillMockHandler(pending)),
  play: async ({ canvas }) => {
    const [name, amount] = canvas.getAllByRole("textbox");
    await fireEvent.change(name!, { target: { value: "Netflix" } });
    await fireEvent.change(amount!, { target: { value: "13.99" } });
    await userEvent.click(
      canvas.getByRole("button", {
        name: /add recurring entry|pridėti periodinį/i,
      }),
    );
  },
});

export const SpreadOverTwelveMonths = meta.story({
  play: async ({ canvas, args }) => {
    const [name, amount] = canvas.getAllByRole("textbox");
    await fireEvent.change(name!, { target: { value: "Car insurance" } });
    await fireEvent.change(amount!, { target: { value: "360.00" } });
    await chooseOption(canvas.getByRole("combobox", { name: "Spread over" }), "12 months");
    await userEvent.click(
      canvas.getByRole("button", {
        name: /add recurring entry|pridėti periodinį/i,
      }),
    );

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const TransferIsNeverSpread = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox", { name: "Spread over" })).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: "Transfer" }));

    await expect(canvas.queryByRole("combobox", { name: "Spread over" })).toBeNull();
  },
});
