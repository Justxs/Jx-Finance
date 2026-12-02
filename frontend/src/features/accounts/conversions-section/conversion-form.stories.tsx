import preview from "#.storybook/preview";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { getCreateConversionMockHandler } from "@/api/generated/conversions/conversions.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  brokerAccount,
  categories,
  checkingAccount,
  conversionWithFee,
} from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { ConversionForm } from "./conversion-form";

const meta = preview.meta({
  title: "Features/Accounts/ConversionForm",
  component: ConversionForm,
  args: {
    accounts,
    categories,
    accountId: brokerAccount.id,
    onClose: fn(),
  },
  decorators: [withWidth("dialog")],
});

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Pending = meta.story({
  parameters: withHandlers(getCreateConversionMockHandler(pending)),
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText("Sold"), "1000");
    await userEvent.type(canvas.getByLabelText("Bought"), "1084.20");
    const submit = canvas.getByRole("button", { name: "Convert" });
    await userEvent.click(submit);
    await waitFor(() => expect(submit).toHaveAttribute("aria-busy", "true"));
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const SingleCurrencyAccount = meta.story({
  args: { accountId: checkingAccount.id },
});

export const NoAccounts = meta.story({
  args: { accounts: [], accountId: undefined },
});

const sent = fn();

export const FilledWithFee = meta.story({
  parameters: withHandlers(
    getCreateConversionMockHandler(async ({ request }) => {
      sent(await request.json());
      return conversionWithFee;
    }),
  ),
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText("Sold"), "1000");
    await userEvent.type(canvas.getByLabelText("Bought"), "1084.20");
    await userEvent.type(canvas.getByLabelText("Fee (optional)"), "2");
    await expect(await canvas.findByText(/1 EUR = 1[.,]0842 USD$/)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Convert" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        fromAmount: "1000",
        fromCurrency: "eur",
        toAmount: "1084.20",
        toCurrency: "usd",
        feeAmount: "2",
        feeCurrency: "eur",
      }),
    );
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByLabelText("Sold"), "abc");
    await expect(canvas.getByRole("button", { name: "Convert" })).toBeDisabled();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(canvas.getByLabelText("Sold")).toHaveAttribute("aria-invalid", "true");
  },
});
