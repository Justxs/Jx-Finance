import preview from "#.storybook/preview";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { getUpdateAccountMockHandler } from "@/api/generated/accounts/accounts.msw";
import { withWidth } from "@/storybook/decorators";
import { checkingAccount, sharedAccount } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { AccountForm } from "./account-form";

const meta = preview.meta({
  title: "Features/Accounts/AccountForm",
  component: AccountForm,
  args: { onClose: fn() },
  decorators: [withWidth("dialog")],
});

export const Default = meta.story();

export const EditPersonal = meta.story({ args: { initial: checkingAccount } });

export const EditShared = meta.story({ args: { initial: sharedAccount } });

export const CreditCard = meta.story({
  args: {
    initial: {
      ...checkingAccount,
      type: "creditCard",
      startingBalance: "-300.00",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/what you owe on the card|kiek esate skolingi/i),
    ).toBeInTheDocument();
  },
});

export const SavesChanges = meta.story({
  args: { initial: checkingAccount },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Save" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const Pending = meta.story({
  args: { initial: checkingAccount },
  parameters: withHandlers(getUpdateAccountMockHandler(pending)),
  play: async ({ canvas, args }) => {
    const save = await canvas.findByRole("button", { name: "Save" });
    await userEvent.click(save);
    await waitFor(() => expect(save).toHaveAttribute("aria-busy", "true"));
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const LongContent = meta.story({
  args: {
    initial: {
      ...checkingAccount,
      name: "Everyday current account used for salary, groceries, subscriptions and all card payments",
      description:
        "Primary account. Salary lands here on the 10th, standing orders leave on the 11th, and everything left over at the end of the month is swept into savings. ".repeat(
          3,
        ),
    },
  },
});

export const NoHouseholds = meta.story({
  args: { initial: sharedAccount },
  parameters: { msw: { handlers: emptyHandlers } },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas, args }) => {
    const buttons = await canvas.findAllByRole("button");
    const submit = buttons.find((button) => button.getAttribute("type") === "submit");
    if (submit) {
      await userEvent.click(submit);
    }
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
