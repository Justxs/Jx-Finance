import { Copy, Pencil, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TransactionResponse } from "@/api/generated/model";
import { type RowAction, RowActions } from "@/components/row-actions/row-actions";
import { Button } from "@/components/ui/button/button";
import { useContactSplits } from "@/features/transactions/contact-split/contact-split";
import { useDebtPaymentLinks } from "@/features/transactions/debt-payment/debt-payment";
import { useGroupRowActions } from "@/features/transactions/group-dialog/group-dialog";
import { usePayeeNaming } from "@/features/transactions/payee-naming/payee-naming";
import { useKeepBoth } from "@/features/transactions/possible-duplicates/use-keep-both";
import { useSharedExpenseSplits } from "@/features/transactions/shared-expense/shared-expense";
import { isOptimistic, isPurchase } from "@/lib/transaction-row";

export function useTransactionRowDialogs({ possibleDuplicates = false } = {}) {
  const keepBoth = useKeepBoth(possibleDuplicates);
  const debt = useDebtPaymentLinks();
  const split = useSharedExpenseSplits();
  const contactSplit = useContactSplits();
  const payee = usePayeeNaming();
  const group = useGroupRowActions();

  function moreActions(transaction: TransactionResponse) {
    return [
      keepBoth.actionFor(transaction),
      debt.actionFor(transaction),
      split.actionFor(transaction),
      contactSplit.actionFor(transaction),
      payee.actionFor(transaction),
      group.actionFor(transaction),
    ].filter((action) => action !== undefined);
  }

  return {
    moreActions,
    onUpdateSplit: split.open,
    dialogs: (
      <>
        {debt.dialog}
        {split.dialog}
        {contactSplit.dialog}
        {payee.dialog}
        {group.dialog}
      </>
    ),
  };
}

interface Props {
  transaction: TransactionResponse;
  label: string;
  moreActions: RowAction[];
  deletingId: string | null;
  onEdit: (transaction: TransactionResponse) => void;
  onDuplicate: (transaction: TransactionResponse) => void;
  onRefund: (transaction: TransactionResponse) => void;
  onDelete: (id: string) => void;
  quickEdit?: boolean;
  className?: string;
}

export function TransactionRowActions({
  transaction,
  label,
  moreActions,
  deletingId,
  onEdit,
  onDuplicate,
  onRefund,
  onDelete,
  quickEdit,
  className,
}: Readonly<Props>) {
  const { t } = useTranslation();
  const optimistic = isOptimistic(transaction);
  const duplicate = {
    icon: Copy,
    label: t("transactions.duplicate"),
    disabled: optimistic,
    onSelect: () => onDuplicate(transaction),
  };
  const refund = isPurchase(transaction)
    ? [
        {
          icon: Undo2,
          label: t("transactions.recordRefund"),
          disabled: optimistic,
          onSelect: () => onRefund(transaction),
        },
      ]
    : [];

  return (
    <RowActions
      label={label}
      className={className}
      actions={[...moreActions, duplicate, ...refund]}
      onEdit={() => onEdit(transaction)}
      editDisabled={optimistic}
      onDelete={() => onDelete(transaction.id)}
      deletePending={deletingId === transaction.id}
      deleteDisabled={optimistic || deletingId !== null}
    >
      {quickEdit ? (
        <span className="opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={[t("actions.edit"), label].join(": ")}
            disabled={optimistic}
            onClick={() => onEdit(transaction)}
          >
            <Pencil />
          </Button>
        </span>
      ) : null}
    </RowActions>
  );
}
