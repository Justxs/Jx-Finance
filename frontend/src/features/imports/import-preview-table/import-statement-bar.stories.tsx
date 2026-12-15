import preview from "#.storybook/preview";
import { toast } from "sonner";
import { expect } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  camtPreviewOtherAccount,
  camtPreviewRows,
  camtStatement,
} from "@/storybook/fixtures";
import { ImportStatementBar } from "./import-statement-bar";
import { toPreviewRows } from "./preview-rows";

const rows = toPreviewRows(camtPreviewRows);

const meta = preview.meta({
  title: "Features/Imports/ImportStatementBar",
  component: ImportStatementBar,
  args: {
    statement: camtStatement,
    format: "camt053",
    rows,
    accounts,
    onSwitchAccount: (accountId) => toast.message(`Switch to ${accountId}`),
  },
  decorators: [withWidth("panel")],
});

export const BalanceDiffers = meta.story();

export const BalanceAgrees = meta.story({
  args: { rows: rows.map((row) => ({ ...row, selected: !row.isDuplicate })) },
});

export const ExcludesLaterRows = meta.story({
  args: {
    statement: {
      ...camtStatement,
      closingDate: "2026-09-30",
      closingCurrency: "eur",
      closingBalance: "90.00",
      ledgerBalanceAtClose: "100.00",
    },
    rows: ["2026-09-30", "2026-10-01"].map((date) => ({
      ...rows[0]!,
      date,
      type: "expense" as const,
      amount: "10.00",
      currency: "eur" as const,
      selected: true,
      existingTransferId: "",
      existingTransactionId: "",
    })),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Matches the ledger after the selected rows")).toBeVisible();
  },
});

export const OtherAccountsIban = meta.story({
  args: { statement: camtPreviewOtherAccount.statement },
});

export const IbanOfNoKnownAccount = meta.story({
  args: {
    statement: {
      ...camtStatement,
      iban: "LT000000000000000001",
      ibanMatchesAccount: false,
    },
  },
});

export const SkippedAndUnreadableEntries = meta.story({
  args: { statement: { ...camtStatement, notBooked: 3, unreadable: 1, unreadableEntries: [4] } },
});

export const LedgerInAnotherCurrency = meta.story({
  args: { statement: { ...camtStatement, ledgerBalanceAtClose: null } },
});

export const Disabled = meta.story({
  args: { statement: camtPreviewOtherAccount.statement, disabled: true },
});
