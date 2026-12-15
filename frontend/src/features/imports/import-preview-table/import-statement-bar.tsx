import { useTranslation } from "react-i18next";
import type {
  AccountResponse,
  ImportStatementSummary,
  StatementFormat,
} from "@/api/generated/model";
import { Disclosure } from "@/components/disclosure/disclosure";
import { Button } from "@/components/ui/button/button";
import { useIsoDate, useMoney } from "@/hooks/use-formatters";
import { toCents } from "@/lib/money";
import { type PreviewRowState, summarizeSelection } from "./preview-rows";

interface Props {
  statement: ImportStatementSummary;
  format: StatementFormat;
  rows: PreviewRowState[];
  accounts: AccountResponse[];
  onSwitchAccount: (accountId: string) => void;
  disabled?: boolean;
}

export function ImportStatementBar({
  statement,
  format,
  rows,
  accounts,
  onSwitchAccount,
  disabled = false,
}: Readonly<Props>) {
  const { t } = useTranslation();
  const money = useMoney();
  const formatDate = useIsoDate();
  const currency = statement.closingCurrency ?? undefined;
  const other = accounts.find((account) => account.id === statement.otherAccountId);
  const { closingDate } = statement;
  const net =
    summarizeSelection(
      rows.filter(
        (row) =>
          closingDate !== null &&
          row.date <= closingDate &&
          !row.existingTransferId &&
          !row.existingTransactionId,
      ),
    ).nets.find((item) => item.currency === currency)?.cents ?? 0;
  const ledger =
    statement.ledgerBalanceAtClose === null ? null : toCents(statement.ledgerBalanceAtClose) + net;
  const difference =
    statement.closingBalance === null || ledger === null
      ? null
      : toCents(statement.closingBalance) - ledger;

  if (
    !statement.iban &&
    !statement.closingBalance &&
    !statement.notBooked &&
    !statement.unreadable
  ) {
    return null;
  }

  return (
    <>
      {statement.iban ? (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
          <span>{t("imports.statement.iban", { iban: statement.iban })}</span>
          {statement.ibanMatchesAccount ? null : (
            <span role="alert" className="font-medium text-expense">
              {t("imports.statement.otherIban")}
            </span>
          )}
          {other ? (
            <Button
              variant="link"
              size="inline"
              disabled={disabled}
              onClick={() => onSwitchAccount(other.id)}
            >
              {t("imports.statement.switch", { account: other.name })}
            </Button>
          ) : null}
        </p>
      ) : null}
      {statement.notBooked > 0 ? (
        <p className="text-sm text-muted-foreground">
          {t(
            format === "genericCsv" ? "imports.statement.skipped" : "imports.statement.notBooked",
            { count: statement.notBooked },
          )}
        </p>
      ) : null}
      {statement.unreadable > 0 ? (
        <Disclosure
          summary={
            <span className="text-expense">
              {t("imports.statement.unreadable", { count: statement.unreadable })}
            </span>
          }
        >
          <p className="text-sm">
            {t(
              format === "genericCsv"
                ? "imports.statement.csvEntries"
                : "imports.statement.xmlEntries",
              { entries: statement.unreadableEntries.join(", ") },
            )}
            {statement.unreadableEntries.length < statement.unreadable ? (
              <> {t("imports.statement.limited")}</>
            ) : null}
          </p>
        </Disclosure>
      ) : null}
      {statement.closingBalance ? (
        <div
          role="status"
          className="sticky top-0 z-10 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-y bg-popover py-2 text-sm tabular-nums"
        >
          <p>
            <span className="block text-xs text-muted-foreground">
              {t("imports.statement.closing", { date: formatDate(statement.closingDate) })}
            </span>
            {money.format(Number(statement.closingBalance), currency)}
          </p>
          {ledger === null || difference === null ? null : (
            <>
              <p>
                <span className="block text-xs text-muted-foreground">
                  {t("imports.statement.projected")}
                </span>
                {money.format(ledger / 100, currency)}
              </p>
              {difference === 0 ? (
                <p className="font-medium">{t("imports.statement.agrees")}</p>
              ) : (
                <p className="font-semibold text-expense">
                  <span className="block text-xs">{t("imports.statement.gap")}</span>
                  {money.formatSigned(difference / 100, "auto", currency)}
                </p>
              )}
            </>
          )}
        </div>
      ) : null}
    </>
  );
}
