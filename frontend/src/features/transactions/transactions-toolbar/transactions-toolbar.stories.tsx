import preview from "#.storybook/preview";
import { useSearch } from "@tanstack/react-router";
import { expect, fn, within } from "storybook/test";
import { getExportTransactionsPdfUrl, getExportTransactionsUrl } from "@/api/generated";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { transactionFilterParams } from "@/features/transactions/transaction-queries";
import { useTransactionFilters } from "@/features/transactions/use-transaction-filters";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { accounts, categories, settingsWith, tags } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { chooseMenuItem, openedDialog } from "@/storybook/interactions";
import { TransactionsToolbar } from "./transactions-toolbar";

interface HarnessProps {
  exportUrl: string;
  exportPdfUrl: string;
  onUseTemplate: () => void;
}

function ToolbarHarness(props: Readonly<HarnessProps>) {
  const filters = useTransactionFilters({ accounts, categories });
  const filterParams = transactionFilterParams(useSearch({ from: "/transactions" }));
  return (
    <TransactionsToolbar
      filters={filters}
      filterParams={filterParams}
      accounts={accounts}
      categories={categories}
      tags={tags}
      {...props}
    />
  );
}

const meta = preview.meta({
  title: "Features/Transactions/TransactionsToolbar",
  component: ToolbarHarness,
  args: {
    exportUrl: getExportTransactionsUrl({ page: 1, pageSize: 20 }),
    exportPdfUrl: getExportTransactionsPdfUrl({ page: 1, pageSize: 20 }),
    onUseTemplate: fn(),
  },
  parameters: { tanstack: { router: storyRouter("/transactions") } },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const Filtered = meta.story({
  args: {
    exportUrl: getExportTransactionsUrl({
      page: 1,
      pageSize: 20,
      type: "expense",
    }),
    exportPdfUrl: getExportTransactionsPdfUrl({
      page: 1,
      pageSize: 20,
      type: "expense",
    }),
  },
});

export const Narrow = meta.story({
  decorators: [withWidth("w-56")],
});

export const SuggestCategories = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/transactions", { uncategorized: true }) },
    ...withHandlers(
      getSettingsMockHandler(settingsWith({ features: { learnedCategories: true } })),
    ),
  },
  play: async ({ canvas }) => {
    await chooseMenuItem(await canvas.findByRole("button", { name: "More" }), "Suggest categories");
    const dialog = within(await openedDialog());
    await expect(await dialog.findByText('by rule "Bolt Food"')).toBeVisible();
  },
});
