import preview from "#.storybook/preview";
import { getTransactionsMockHandler } from "@/api/generated/transactions/transactions.msw";
import { withWidth } from "@/storybook/decorators";
import {
  FIXTURE_MONTH,
  longDescriptionTransaction,
  splitTransaction,
  uncategorisedTransaction,
} from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { RecentTransactionsList } from "./recent-transactions-list";

const meta = preview.meta({
  title: "Features/Dashboard/RecentTransactionsList",
  component: RecentTransactionsList,
  args: { month: FIXTURE_MONTH },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

function specialTransactions() {
  const items = [longDescriptionTransaction, splitTransaction, uncategorisedTransaction];
  return { items, page: 1, pageSize: 6, total: items.length };
}

export const LongAndSpecialRows = meta.story({
  parameters: withHandlers(getTransactionsMockHandler(specialTransactions)),
});
