import { useTranslation } from "react-i18next";
import { useDebtBalancesSuspense, useDeleteDebtBalance, useSetDebtBalance } from "@/api/generated";
import type { DebtResponse } from "@/api/generated/model";
import { setDebtBalanceBodyNoteMax } from "@/api/schemas/net-worth/net-worth.zod";
import { DatedValues } from "@/features/net-worth/dated-values/dated-values";
import { childDelete } from "@/hooks/use-confirmed-delete";
import { silentMutation } from "@/lib/mutations";

interface Props {
  debt: DebtResponse;
}

export function DebtBalances({ debt }: Readonly<Props>) {
  const { t } = useTranslation();
  const balances = useDebtBalancesSuspense(debt.id).data;
  const setMutation = useSetDebtBalance({ mutation: silentMutation });
  const deleteMutation = useDeleteDebtBalance({ mutation: silentMutation });

  return (
    <DatedValues
      owner={debt}
      points={balances}
      kind="debtBalances"
      idPrefix="debt-balance"
      amountLabel={t("netWorth.debtBalances.amount", { currency: debt.currency.toUpperCase() })}
      noteMax={setDebtBalanceBodyNoteMax}
      saving={{
        save: (date, amount, note) =>
          setMutation.mutateAsync({ id: debt.id, date, data: { amount, note } }),
        error: setMutation.error,
        isPending: setMutation.isPending,
        reset: setMutation.reset,
      }}
      deletion={{
        ...childDelete(
          deleteMutation,
          (date) => ({ id: debt.id, date }),
          (variables) => variables.date,
        ),
        error: deleteMutation.error,
      }}
    />
  );
}
