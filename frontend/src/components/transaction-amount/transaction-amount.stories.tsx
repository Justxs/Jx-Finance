import preview from "#.storybook/preview";
import type { TransactionResponse } from "@/api/generated/model";
import { optimisticId } from "@/lib/transaction-row";
import { longDescriptionTransaction } from "@/storybook/fixtures";
import { TransactionAmount } from "./transaction-amount";

const expense: TransactionResponse = {
  ...longDescriptionTransaction,
  type: "expense",
};
const income: TransactionResponse = { ...expense, type: "income" };
const foreign: TransactionResponse = {
  ...expense,
  currency: "gbp",
  reportingAmount: "1485.09",
};

const meta = preview.meta({
  title: "Components/TransactionAmount",
  component: TransactionAmount,
  args: { transaction: expense, showReporting: false },
});

export const Expense = meta.story();

export const Income = meta.story({ args: { transaction: income } });

export const Hidden = meta.story({ globals: { amounts: "hidden" } });

export const ForeignCurrency = meta.story({
  args: { transaction: foreign, showReporting: true },
});

export const ForeignCurrencyWithoutReporting = meta.story({
  args: { transaction: foreign },
});

export const OptimisticForeignCurrency = meta.story({
  args: {
    transaction: { ...foreign, id: optimisticId(1) },
    showReporting: true,
  },
});
