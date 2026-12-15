import preview from "#.storybook/preview";
import { useState } from "react";
import { toast } from "sonner";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  categories,
  ids,
  importPreviewRows,
  tags,
  transactionGroups,
} from "@/storybook/fixtures";
import { type Canvas, chooseOption, first } from "@/storybook/interactions";
import { ImportPreviewTable } from "./import-preview-table";
import { type PreviewRowState, toPreviewRows } from "./preview-rows";

interface HarnessProps {
  rows?: PreviewRowState[];
  confirmPending?: boolean;
  withCategories?: boolean;
}

const confirmed = fn();

const defaultRows: PreviewRowState[] = toPreviewRows(importPreviewRows);

const recalledRows: PreviewRowState[] = toPreviewRows(
  importPreviewRows.map((row) =>
    row.description?.includes("BOLT.EU")
      ? {
          ...row,
          suggestedCategoryId: ids.categories.transport,
          categorySource: "recall" as const,
        }
      : row,
  ),
);

const duplicateRows = defaultRows.map((row) => ({
  ...row,
  isDuplicate: true,
  selected: false,
}));

const transferRows = defaultRows.map((row) =>
  row.looksLikeTransfer
    ? {
        ...row,
        selected: true,
        transferAccountId: row.type === "income" ? ids.accounts.savings : ids.accounts.shared,
      }
    : row,
);

const matchedRows: PreviewRowState[] = toPreviewRows(
  importPreviewRows.map((row) =>
    row.payee === "TRAFI UAB"
      ? {
          ...row,
          matchedTransaction: {
            id: ids.transactions.uncategorised,
            date: "2026-09-16",
            description: "Trafi monthly pass",
            categoryId: ids.categories.transport,
          },
        }
      : row,
  ),
);

const learnedRows: PreviewRowState[] = toPreviewRows(
  importPreviewRows.map((row) =>
    row.payee === "IGNITIS, UAB"
      ? {
          ...row,
          suggestedTagIds: [],
          matchedRuleName: null,
          suggestedCategoryId: ids.categories.utilities,
          categorySource: "learned" as const,
          learnedConfidence: 0.93,
        }
      : row,
  ),
);

const manyRows: PreviewRowState[] = Array.from({ length: 5 }, (_, batch) =>
  defaultRows.map((row, index) => ({
    ...row,
    importRef: `20260918${String(batch * defaultRows.length + index).padStart(8, "0")}`,
  })),
).flat();

function PreviewTableHarness({
  rows: initialRows = defaultRows,
  confirmPending = false,
  withCategories = true,
}: Readonly<HarnessProps>) {
  const [rows, setRows] = useState(initialRows);

  function handleRowChange(index: number, patch: Partial<PreviewRowState>) {
    setRows((previous) => previous.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <ImportPreviewTable
        rows={rows}
        accountId={ids.accounts.checking}
        accounts={accounts}
        categories={withCategories ? categories : []}
        tags={tags}
        groups={transactionGroups}
        onRowChange={handleRowChange}
        onRowsChange={setRows}
        onCancel={() => toast.message("Cancelled")}
        onConfirm={(group) => {
          confirmed(group);
          toast.success(`Confirmed ${rows.filter((row) => row.selected).length} rows`);
        }}
        confirmPending={confirmPending}
      />
    </div>
  );
}

const meta = preview.meta({
  title: "Features/Imports/ImportPreviewTable",
  component: PreviewTableHarness,
  parameters: { layout: "fullscreen" },
});

export const Default = meta.story();

const manyCurrencies = ["eur", "usd", "gbp", "huf", "jpy", "pln", "idr"] as const;

export const ManyCurrenciesHugeNets = meta.story({
  args: {
    rows: manyCurrencies.map((currency, index) => ({
      ...defaultRows[index % defaultRows.length]!,
      currency,
      amount: (1234567890.12 * (index + 1)).toFixed(2),
      selected: true,
    })),
  },
  decorators: [withWidth("card")],
  play: async ({ canvas }) => {
    const nets = canvas.getByText("Net of selected").parentElement!;
    const footer = canvas
      .getByRole("button", { name: "Import 7 rows" })
      .closest('[data-slot="form-actions"]');
    await expect(footer).toContainElement(nets);
    await expect(nets.querySelectorAll(".whitespace-nowrap")).toHaveLength(manyCurrencies.length);
  },
});

export const WithSuggestedCategories = meta.story({
  args: { rows: recalledRows },
});

export const IncomeOnlySelected = meta.story({
  args: {
    rows: defaultRows.map((row) => ({
      ...row,
      selected: row.type === "income",
    })),
  },
});

export const Empty = meta.story({ args: { rows: [] } });

export const AllDuplicates = meta.story({ args: { rows: duplicateRows } });

export const TransfersAssigned = meta.story({ args: { rows: transferRows } });

export const NothingSelected = meta.story({
  args: { rows: defaultRows.map((row) => ({ ...row, selected: false })) },
});

export const MatchesHandEnteredEntry = meta.story({
  args: { rows: matchedRows },
  play: async ({ canvas }) => {
    const table = within(first(canvas.getAllByRole("region", { name: "Preview" })));
    await expect(table.getByText("Matches your entry")).toBeVisible();
    await expect(table.getByRole("combobox", { name: /^Category: .*TRAFI UAB/ })).toBeDisabled();
  },
});

export const LearnedCategory = meta.story({
  args: { rows: learnedRows },
  play: async ({ canvas }) => {
    const table = within(first(canvas.getAllByRole("region", { name: "Preview" })));
    await expect(table.getByText("Learned")).toBeVisible();
    await expect(table.getByText("Filled by a rule")).toBeVisible();
  },
});

function previewTable(canvas: Canvas) {
  return within(first(canvas.getAllByRole("region", { name: "Preview" })));
}

export const PurposeTextUnderPayee = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    await expect(table.getByText("Rūta Kazlauskienė")).toHaveClass("font-medium");
    const purpose = table.getByText("Pervedimas į taupomąją sąskaitą LT647044001231465456");
    await expect(purpose).toHaveClass("text-xs", "text-muted-foreground", "truncate");
    await expect(purpose).toHaveAttribute(
      "title",
      "Pervedimas į taupomąją sąskaitą LT647044001231465456",
    );
    await expect(table.getByText("VALSTYBINĖ MOKESČIŲ INSPEKCIJA")).toBeVisible();
    await expect(table.getByText("GPM permokos grąžinimas")).toBeVisible();
  },
});

export const FlagsInTheDescriptionCell = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    await expect(table.queryByRole("columnheader", { name: "Status" })).not.toBeInTheDocument();
    const cell = table.getByText("Rūta Kazlauskienė").closest("td");
    await expect(cell).toHaveTextContent("Looks like a transfer");
    await expect(table.getByText("LIDL LIETUVA UAB").closest("td")).toHaveTextContent(
      "Unusual amount",
    );
  },
});

export const DuplicateRowsAreLocked = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    await expect(table.getByRole("checkbox", { name: /^Select: .*MAXIMA/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expect(table.getByRole("combobox", { name: /^Category: .*MAXIMA/ })).toBeDisabled();
    await expect(
      table.queryByRole("button", { name: /^More options: .*MAXIMA/ }),
    ).not.toBeInTheDocument();
    await expect(table.getByText("MAXIMA LT, UAB").closest("tr")).toHaveClass(
      "text-muted-foreground",
    );
  },
});

export const MarkAsTransferFromMore = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    await userEvent.click(table.getByRole("button", { name: /^More options: .*LIDL/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Mark as transfer" }));
    await expect(
      await table.findByRole("combobox", { name: /^Record as: .*LIDL/ }),
    ).toHaveTextContent("Income / expense");
  },
});

export const TagARow = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    const tag = first(tags);
    await userEvent.click(table.getByRole("button", { name: /^More options: .*LIDL/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: tag.name }));
    await expect(table.getByText("LIDL LIETUVA UAB").closest("td")).toHaveTextContent(tag.name);
  },
});

export const SpreadARow = meta.story({
  play: async ({ canvas }) => {
    const table = previewTable(canvas);
    await userEvent.click(table.getByRole("button", { name: /^More options: .*LIDL/ }));
    await chooseOption(await screen.findByRole("combobox", { name: "Spread over" }), "12 months");
    await chooseOption(
      await screen.findByRole("combobox", { name: "Months counted" }),
      "Up to the date's month",
    );

    await expect(screen.getByRole("combobox", { name: "Spread over" })).toHaveTextContent(
      "12 months",
    );
    await expect(screen.getByRole("combobox", { name: "Months counted" })).toHaveTextContent(
      "Up to the date's month",
    );
    await expect(table.getByText("LIDL LIETUVA UAB").closest("td")).toHaveTextContent(
      "Spread · 12 months",
    );
  },
});

export const GroupingTheSelectedRows = meta.story({
  play: async ({ canvas }) => {
    const group = first(transactionGroups);
    await userEvent.click(canvas.getByRole("button", { name: "Category and group" }));
    await chooseOption(
      canvas.getByRole("combobox", {
        name: "Put the selected rows in a group",
      }),
      group.name,
    );
    await userEvent.click(canvas.getByRole("button", { name: /^Import \d+ rows?$/ }));
    await waitFor(() => expect(confirmed).toHaveBeenCalledWith({ id: group.id, name: null }));
  },
});

export const NamingANewGroup = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Category and group" }));
    await chooseOption(
      canvas.getByRole("combobox", {
        name: "Put the selected rows in a group",
      }),
      "New group",
    );
    const confirm = canvas.getByRole("button", { name: /^Import \d+ rows?$/ });
    await expect(confirm).toBeDisabled();
    await userEvent.type(canvas.getByRole("textbox", { name: "Group name" }), "Kelionė į Rygą");
    await userEvent.click(confirm);
    await waitFor(() =>
      expect(confirmed).toHaveBeenCalledWith({
        id: null,
        name: "Kelionė į Rygą",
      }),
    );
  },
});

export const ManyRows = meta.story({ args: { rows: manyRows } });

export const HugeAmounts = meta.story({
  args: {
    rows: defaultRows.map((row, index) =>
      index === 0 ? { ...row, amount: "1234567890.12", currency: "eur" } : row,
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    const columns = [...canvasElement.querySelectorAll("col")].map((column) => column.className);
    await expect(columns).toContain("w-38");
    await expect(canvas.getByRole("table")).toHaveClass("min-w-208");
  },
});

export const NoCategories = meta.story({ args: { withCategories: false } });

export const ConfirmPending = meta.story({ args: { confirmPending: true } });

export const TransfersView = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: /^Transfers/ }));
    await expect(canvas.getByRole("radio", { name: /^Transfers/ })).toBeChecked();
    const table = within(first(canvas.getAllByRole("region", { name: "Preview" })));
    await expect(table.getByText("Šarūnas Kazlauskas")).toBeVisible();
    await expect(table.queryByText("VALSTYBINĖ MOKESČIŲ INSPEKCIJA")).not.toBeInTheDocument();
  },
});

export const SearchingDescriptions = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search descriptions" }), "gpm");
    const table = within(first(canvas.getAllByRole("region", { name: "Preview" })));
    await expect(table.getByText("VALSTYBINĖ MOKESČIŲ INSPEKCIJA")).toBeVisible();
    await expect(table.queryByText("Šarūnas Kazlauskas")).not.toBeInTheDocument();
  },
});

export const EmptyView = meta.story({
  args: { rows: recalledRows.map((row) => ({ ...row, isDuplicate: false })) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: /^Duplicates/ }));
    await expect(canvas.getByText("No rows match this view.")).toBeVisible();
  },
});
