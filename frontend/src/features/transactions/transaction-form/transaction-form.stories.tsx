import preview from "#.storybook/preview";
import { useMutation } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { ApiError } from "@/api/client";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { getSuggestCategoryMockHandler } from "@/api/generated/transactions/transactions.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  categories,
  categorySuggestionLearned,
  ids,
  linkedRefund,
  longDescriptionTransaction,
  settingsWith,
  splitTransaction,
  spreadTransaction,
  tags,
  transactions,
  uncategorisedTransaction,
  unlinkedRefund,
} from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { readBody } from "@/storybook/handlers/http";
import { type Canvas, chooseOption } from "@/storybook/interactions";
import { duplicateDraft, refundDraft } from "./transaction-draft";
import { TransactionForm } from "./transaction-form";

const splitLineProblem = new ApiError({
  status: 400,
  title: "One or more validation errors occurred.",
  errors: [
    {
      name: "lines[1].amount",
      reason: "Line amount must be a decimal greater than 0.",
      code: "money.positive",
    },
    { name: "generalErrors", reason: "The month is closed for this account." },
  ],
});

const suggestionRequested = fn();

const learnedCategoriesOn = withHandlers(
  getSettingsMockHandler(settingsWith({ features: { learnedCategories: true } })),
  getSuggestCategoryMockHandler(async ({ request }) => {
    suggestionRequested(await readBody(request));
    return categorySuggestionLearned;
  }),
);

async function leaveDescription(canvas: Canvas, value: string) {
  const description = await canvas.findByLabelText("Description");
  await userEvent.click(description);
  await fireEvent.change(description, { target: { value } });
  await userEvent.tab();
}

const incomeTransaction = transactions.find((item) => item.type === "income") ?? transactions[0];

async function submitForm(canvas: Canvas) {
  const buttons = await canvas.findAllByRole("button");
  const submit = buttons.find((button) => button.getAttribute("type") === "submit");
  if (submit) {
    await userEvent.click(submit);
  }
}

function MutationBackedForm(args: Readonly<ComponentProps<typeof TransactionForm>>) {
  const mutation = useMutation({
    mutationFn: async (values: Parameters<typeof args.onSubmit>[0]) => args.onSubmit(values),
  });

  return (
    <div className="w-[min(42rem,90vw)]">
      <TransactionForm
        {...args}
        pending={mutation.isPending}
        error={mutation.error}
        onSubmit={(values) => mutation.mutateAsync(values)}
      />
    </div>
  );
}

const meta = preview.meta({
  title: "Features/Transactions/TransactionForm",
  component: TransactionForm,
  args: {
    accounts,
    categories,
    tags,
    pending: false,
    onSubmit: fn(),
    onCancel: fn(),
  },
  decorators: [withWidth("w-[min(42rem,calc(100vw-6rem))]")],
});

export const Default = meta.story();

export const EditExpense = meta.story({ args: { initial: transactions[0] } });

export const EditIncome = meta.story({ args: { initial: incomeTransaction } });

export const EditSplit = meta.story({ args: { initial: splitTransaction } });

export const EditUncategorised = meta.story({
  args: { initial: uncategorisedTransaction },
});

export const LongDescription = meta.story({
  args: { initial: longDescriptionTransaction },
});

export const SplitTotalMismatch = meta.story({
  args: { initial: { ...splitTransaction, amount: "999.99" } },
  play: async ({ canvas, args }) => {
    await submitForm(canvas);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const SplitTurnedIntoIncomeDropsExpenseCategories = meta.story({
  args: { initial: splitTransaction },
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: "Income" }));
    await submitForm(canvas);

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "income",
          lines: splitTransaction.lines?.map((line) =>
            expect.objectContaining({ amount: line.amount, categoryId: null }),
          ),
        }),
      ),
    );
  },
});

export const Pending = meta.story({
  args: { initial: transactions[0], pending: true },
});

export const WithStatementPayee = meta.story({
  args: { initial: { ...transactions[0]!, payee: "MAXIMA LT, UAB" } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Payee on the bank statement: MAXIMA LT, UAB"),
    ).toBeInTheDocument();
  },
});

export const WithoutCancel = meta.story({ args: { onCancel: undefined } });

export const NoCategories = meta.story({ args: { categories: [] } });

export const NoAccounts = meta.story({ args: { accounts: [] } });

export const NoTags = meta.story({ args: { tags: [] } });

export const WithAddAnother = meta.story({
  args: { onSubmitAndAddAnother: fn(async () => true) },
});

export const PrefilledFromADuplicate = meta.story({
  args: { prefill: duplicateDraft(splitTransaction) },
  play: async ({ canvas }) => {
    const amounts = await canvas.findAllByLabelText(/^Amount(, line \d+)?$/u);

    await expect(amounts[0]).toHaveValue("128.40");
    await expect(amounts).toHaveLength(4);
    await expect(canvas.getByRole("checkbox", { name: "Split into categories" })).toBeChecked();
    await expect(canvas.getByRole("checkbox", { name: "Buto remontas" })).toBeChecked();
  },
});

export const SaveAsTemplate = meta.story({
  args: { onSaveAsTemplate: fn() },
  play: async ({ canvas, args }) => {
    await fireEvent.change(await canvas.findByLabelText("Amount"), {
      target: { value: "12,50" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save as template" }));
    await userEvent.type(await canvas.findByLabelText("Template name"), "Weekly shop");
    await userEvent.click(canvas.getByRole("button", { name: "Save template" }));

    await waitFor(() => expect(args.onSaveAsTemplate).toHaveBeenCalledTimes(1));
    await expect(args.onSaveAsTemplate).toHaveBeenCalledWith(
      "Weekly shop",
      expect.objectContaining({ amount: "12,50" }),
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const SaveAsTemplateHiddenWhenEditing = meta.story({
  args: { initial: transactions[0], onSaveAsTemplate: fn() },
  play: async ({ canvas }) => {
    await canvas.findByLabelText("Amount");
    await expect(
      canvas.queryByRole("button", { name: "Save as template" }),
    ).not.toBeInTheDocument();
  },
});

export const SaveAndAddAnother = meta.story({
  args: { onSubmitAndAddAnother: fn(async () => true) },
  play: async ({ canvas, args }) => {
    const amount = await canvas.findByLabelText("Amount");
    const description = canvas.getByLabelText("Description");
    await fireEvent.change(amount, { target: { value: "12,50" } });
    await fireEvent.change(description, { target: { value: "Lidl" } });
    await userEvent.click(canvas.getByRole("button", { name: "Save and add another" }));
    await waitFor(() => expect(args.onSubmitAndAddAnother).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(amount).toHaveValue(""));
    await expect(description).toHaveValue("");
    await expect(amount).toHaveFocus();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const ClearingTheLastDetail = meta.story({
  play: async ({ canvas }) => {
    const summary = await canvas.findByText("More details");
    await userEvent.click(summary);
    await userEvent.tab();
    await expect(canvas.getByRole("combobox", { name: "Spread over" })).toHaveFocus();
    await userEvent.tab();
    const note = canvas.getByLabelText("Note");
    await expect(note).toHaveFocus();
    await userEvent.keyboard("x{Backspace}");
    await expect(note).toHaveValue("");
    await expect(summary.closest("details")).toHaveAttribute("open");
    await expect(note).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(canvas.getByRole("combobox", { name: "Spread over" })).toHaveFocus();
  },
});

export const EditingANote = meta.story({
  args: { initial: transactions[7] },
  play: async ({ canvas, args }) => {
    const note = await canvas.findByLabelText("Note");
    await expect(note).toHaveValue("Filmas su vaikais per atostogas");
    await fireEvent.change(note, { target: { value: "  Tomo gimtadienis  " } });
    await submitForm(canvas);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          note: "Tomo gimtadienis",
          description: "Forum Cinemas Vingis",
        }),
      ),
    );
  },
});

export const EditingAPlace = meta.story({
  args: { initial: transactions[0] },
  parameters: withHandlers(getSettingsMockHandler(settingsWith({ features: { locations: true } }))),
  play: async ({ canvas, args }) => {
    const place = await canvas.findByRole("combobox", { name: "Place" });
    await expect(place).toHaveValue("Maxima X, Ukmergės g. 282, Vilnius");
    await expect(canvas.getByText(/Location saved/u)).toBeVisible();
    await fireEvent.change(place, {
      target: { value: "  Maxima X, Ukmergės g. 282  " },
    });
    await submitForm(canvas);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          place: "Maxima X, Ukmergės g. 282",
          latitude: 54.72381,
          longitude: 25.23612,
        }),
      ),
    );
  },
});

export const PlaceHiddenWhileTheSwitchIsOff = meta.story({
  args: { initial: transactions[0] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("Note")).toBeVisible();
    await expect(canvas.queryByRole("combobox", { name: "Place" })).toBeNull();
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas, args }) => {
    await submitForm(canvas);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const ServerLineError = meta.story({
  args: {
    initial: splitTransaction,
    onSubmit: fn(() => Promise.reject(splitLineProblem)),
  },
  render: (args) => <MutationBackedForm {...args} />,
  play: async ({ canvas, canvasElement, args }) => {
    await submitForm(canvas);
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));

    const message = await canvas.findByText("Enter an amount greater than 0, e.g. 12.34.");
    await expect(message).toHaveAttribute("id", "tx-line-1-amount-error");
    const lineAmount = canvasElement.querySelector("#tx-line-1-amount");
    await expect(lineAmount).toHaveAttribute("aria-invalid", "true");
    await expect(lineAmount).toHaveAttribute("aria-describedby", "tx-line-1-amount-error");

    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("The month is closed for this account.");
    await expect(alert).not.toHaveTextContent("Enter an amount greater than 0, e.g. 12.34.");
  },
});

export const RecordRefundOfAPurchase = meta.story({
  args: { prefill: refundDraft(transactions[0] ?? linkedRefund) },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByRole("radio", { name: "Refund" })).toBeChecked();
    await expect(canvas.getByLabelText("Amount")).toHaveValue("42.18");
    await expect(canvas.getByText(/^Refund of Maxima X, Ukmergės g\., /u)).toBeInTheDocument();
    await expect(
      canvas.queryByRole("checkbox", { name: "Split into categories" }),
    ).not.toBeInTheDocument();

    await fireEvent.change(canvas.getByLabelText("Amount"), {
      target: { value: "10,00" },
    });
    await submitForm(canvas);

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "expense",
        amount: "-10.00",
        refundOfTransactionId: transactions[0]?.id,
        lines: null,
      }),
    );
  },
});

export const EditLinkedRefund = meta.story({
  args: { initial: linkedRefund },
  play: async ({ canvas, args }) => {
    await expect(await canvas.findByRole("radio", { name: "Refund" })).toBeChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Unlink the purchase" }));
    await expect(canvas.queryByText(/^Refund of /u)).not.toBeInTheDocument();
    await submitForm(canvas);

    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1));
    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: "-29.95",
        refundOfTransactionId: null,
      }),
    );
  },
});

export const EditUnlinkedRefund = meta.story({
  args: { initial: unlinkedRefund },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("radio", { name: "Refund" })).toBeChecked();
    await expect(canvas.getByLabelText("Amount")).toHaveValue("5.00");
    await expect(canvas.queryByText(/^Refund of /u)).not.toBeInTheDocument();
  },
});

export const SpreadOverTwelveMonths = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(await canvas.findByLabelText("Amount"), {
      target: { value: "360.00" },
    });
    await userEvent.click(canvas.getByText("More details"));
    await chooseOption(canvas.getByRole("combobox", { name: "Spread over" }), "12 months");
    await submitForm(canvas);

    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ amount: "360.00", spreadMonths: 12 }),
      ),
    );
  },
});

export const EditSpread = meta.story({
  args: { initial: spreadTransaction },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("combobox", { name: "Spread over" })).toHaveTextContent(
      "12 months",
    );
    await userEvent.click(canvas.getByRole("checkbox", { name: "Split into categories" }));
    await expect(canvas.getByRole("combobox", { name: "Spread over" })).toHaveTextContent(
      "12 months",
    );
    await userEvent.click(canvas.getByRole("radio", { name: "Refund" }));
    await expect(canvas.getByRole("combobox", { name: "Spread over" })).toHaveTextContent(
      "12 months",
    );
  },
});

export const SuggestsACategory = meta.story({
  args: { prefill: { accountId: ids.accounts.checking, amount: "12.40" } },
  parameters: learnedCategoriesOn,
  beforeEach: () => suggestionRequested.mockClear(),
  play: async ({ canvas, args }) => {
    await leaveDescription(canvas, "MAXIMA LT 0412");
    const chip = await canvas.findByRole("button", { name: /^Suggested: / });
    await expect(canvas.getByText("93% sure")).toBeVisible();
    await userEvent.click(chip);
    await waitFor(() => expect(canvas.queryByRole("button", { name: /^Suggested: / })).toBeNull());
    await submitForm(canvas);
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: ids.categories.food }),
      ),
    );
    await expect(suggestionRequested).toHaveBeenCalledWith({
      accountId: ids.accounts.checking,
      type: "expense",
      description: "MAXIMA LT 0412",
      amount: "12.40",
    });
  },
});

export const RefreshesCategorySuggestion = meta.story({
  args: { prefill: { accountId: ids.accounts.checking, amount: "12.40" } },
  parameters: learnedCategoriesOn,
  beforeEach: () => suggestionRequested.mockClear(),
  play: async ({ canvas }) => {
    await leaveDescription(canvas, "MAXIMA LT 0412");
    const suggested = { name: /^Suggested: / };
    await canvas.findByRole("button", suggested);
    const amount = canvas.getByLabelText("Amount");
    await userEvent.click(amount);
    await fireEvent.change(amount, { target: { value: "42.15" } });
    await expect(canvas.queryByRole("button", suggested)).toBeNull();
    await userEvent.tab();
    await canvas.findByRole("button", suggested);
    await expect(suggestionRequested).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: "42.15", accountId: ids.accounts.checking }),
    );
    await chooseOption(canvas.getByRole("combobox", { name: "Account" }), "Grynieji");
    await waitFor(() =>
      expect(suggestionRequested).toHaveBeenLastCalledWith(
        expect.objectContaining({ amount: "42.15", accountId: ids.accounts.cash }),
      ),
    );
    await canvas.findByRole("button", suggested);
  },
});

export const NoSuggestionForARefund = meta.story({
  args: {
    prefill: {
      accountId: ids.accounts.checking,
      type: "expense",
      amount: "-5.00",
    },
  },
  parameters: learnedCategoriesOn,
  beforeEach: () => suggestionRequested.mockClear(),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("radio", { name: "Refund" })).toBeChecked();
    await leaveDescription(canvas, "MAXIMA LT 0412");
    await userEvent.click(canvas.getByRole("radio", { name: "Expense" }));
    await leaveDescription(canvas, "MAXIMA LT 0412 ");
    await canvas.findByRole("button", { name: /^Suggested: / });
    await expect(suggestionRequested).toHaveBeenCalledTimes(1);
    await expect(suggestionRequested).toHaveBeenCalledWith(
      expect.objectContaining({ type: "expense" }),
    );
  },
});
