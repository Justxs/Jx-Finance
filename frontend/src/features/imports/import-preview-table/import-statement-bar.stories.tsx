import preview from "#.storybook/preview";
import { toast } from "sonner";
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
