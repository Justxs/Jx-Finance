import { useTranslation } from "react-i18next";
import {
  useAssetValuationsSuspense,
  useDeleteAssetValuation,
  useSetAssetValuation,
} from "@/api/generated";
import type { AssetResponse } from "@/api/generated/model";
import { setAssetValuationBodyNoteMax } from "@/api/schemas/net-worth/net-worth.zod";
import { DatedValues } from "@/features/net-worth/dated-values/dated-values";
import { childDelete } from "@/hooks/use-confirmed-delete";
import { silentMutation } from "@/lib/mutations";

interface Props {
  asset: AssetResponse;
}

export function AssetValuations({ asset }: Readonly<Props>) {
  const { t } = useTranslation();
  const valuations = useAssetValuationsSuspense(asset.id).data;
  const setMutation = useSetAssetValuation({ mutation: silentMutation });
  const deleteMutation = useDeleteAssetValuation({ mutation: silentMutation });

  return (
    <DatedValues
      owner={asset}
      points={valuations.map((valuation) => ({ ...valuation, amount: valuation.value }))}
      kind="valuations"
      idPrefix="valuation"
      amountLabel={t("netWorth.valuations.value", { currency: asset.currency.toUpperCase() })}
      noteMax={setAssetValuationBodyNoteMax}
      saving={{
        save: (date, value, note) =>
          setMutation.mutateAsync({ id: asset.id, date, data: { value, note } }),
        error: setMutation.error,
        isPending: setMutation.isPending,
        reset: setMutation.reset,
      }}
      deletion={{
        ...childDelete(
          deleteMutation,
          (date) => ({ id: asset.id, date }),
          (variables) => variables.date,
        ),
        error: deleteMutation.error,
      }}
    />
  );
}
