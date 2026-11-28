import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog/confirm-delete-dialog";
import { CreateDialog } from "@/components/create-dialog/create-dialog";
import { useServerForm } from "@/components/form";
import { FormError } from "@/components/form-error/form-error";
import { EditModal } from "@/components/modal";
import { RecordRow } from "@/components/record-row/record-row";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import { Rows } from "@/components/ui/rows/rows";
import { Section, SectionHeader } from "@/components/ui/section/section";
import { type DeleteMutation, useConfirmedDelete } from "@/hooks/use-confirmed-delete";
import { useIsoDate, useMoney } from "@/hooks/use-formatters";
import { useToday } from "@/hooks/use-settings";
import { money, normalizeMoney, optionalText, requiredValue } from "@/lib/validation";

export interface DatedValue {
  date: string;
  amount: string;
  note?: string | null;
}

interface Owner {
  id: string;
  name: string;
  currency: string;
  asOf: string;
}

export interface SaveDatedValue {
  save: (date: string, amount: string, note: string | null) => Promise<unknown>;
  error: unknown;
  isPending: boolean;
  reset: () => void;
}

interface Props {
  owner: Owner;
  points: readonly DatedValue[];
  kind: "valuations" | "debtBalances";
  idPrefix: string;
  amountLabel: string;
  noteMax: number;
  saving: SaveDatedValue;
  deletion: DeleteMutation & { error: unknown };
}

interface FormProps extends Pick<
  Props,
  "kind" | "idPrefix" | "amountLabel" | "noteMax" | "saving"
> {
  editing?: DatedValue;
  onClose: () => void;
}

function DatedValueForm({
  kind,
  idPrefix,
  amountLabel,
  noteMax,
  saving,
  editing,
  onClose,
}: Readonly<FormProps>) {
  const { t } = useTranslation();
  const today = useToday();

  function close() {
    saving.reset();
    onClose();
  }

  const schema = z.object({
    amount: money(t),
    date: requiredValue(t).refine((value) => value <= today, t("netWorth.valuations.dateFuture")),
    note: optionalText(t, noteMax),
  });

  const form = useServerForm({
    defaultValues: {
      amount: editing?.amount ?? "",
      date: editing?.date ?? today,
      note: editing?.note ?? "",
    },
    schema,
    submit: async (value) => {
      await saving.save(value.date, normalizeMoney(value.amount), value.note.trim() || null);
      close();
    },
  });

  return (
    <form.AppForm>
      <form.FormShell as={FormGrid}>
        <form.Field name="amount">
          {(field) => <field.MoneyInputField id={`${idPrefix}-amount`} label={amountLabel} />}
        </form.Field>

        <form.Field name="date">
          {(field) => (
            <field.DateField
              id={`${idPrefix}-date`}
              label={t("netWorth.valuations.date")}
              disabled={Boolean(editing)}
            />
          )}
        </form.Field>

        <form.Field name="note">
          {(field) => (
            <field.TextField
              id={`${idPrefix}-note`}
              label={t("netWorth.valuations.note")}
              placeholder={t(`netWorth.${kind}.notePlaceholder`)}
              className="col-span-full"
            />
          )}
        </form.Field>

        <FormError error={saving.error} />

        <form.FormActions
          span
          pending={saving.isPending}
          submitLabel={t("actions.save")}
          onCancel={close}
        />
      </form.FormShell>
    </form.AppForm>
  );
}

export function DatedValues({ owner, points, deletion, ...formProps }: Readonly<Props>) {
  const { t } = useTranslation();
  const formatDate = useIsoDate();
  const formatMoney = useMoney();
  const [editDate, setEditDate] = useState<string | null>(null);
  const { kind } = formProps;

  const rows = points.map((point) => ({ ...point, id: point.date }));
  const editing = rows.find((row) => row.id === editDate) ?? null;

  function label(point: DatedValue) {
    return `${formatMoney.format(Number(point.amount), owner.currency)}, ${formatDate(point.date)}`;
  }

  const remove = useConfirmedDelete(deletion, rows, (row) => `${owner.name} · ${label(row)}`);

  return (
    <Section>
      <SectionHeader title={t(`netWorth.${kind}.title`)} titleClassName="min-w-0 flex-1">
        <CreateDialog label={t(`netWorth.${kind}.add`)} title={t(`netWorth.${kind}.add`)} secondary>
          {(close) => <DatedValueForm {...formProps} onClose={close} />}
        </CreateDialog>
      </SectionHeader>
      <p className="text-xs text-muted-foreground">{t(`netWorth.${kind}.hint`)}</p>
      <FormError error={deletion.error} />
      <Rows>
        {rows.map((row) => (
          <RecordRow
            key={row.id}
            title={formatDate(row.date)}
            subtitle={row.date === owner.asOf ? t(`netWorth.${kind}.newest`) : null}
            note={row.note}
            amount={formatMoney.format(Number(row.amount), owner.currency)}
            label={label(row)}
            onEdit={() => setEditDate(row.id)}
            {...remove.deleteProps(row.id)}
          />
        ))}
      </Rows>
      <EditModal
        item={editing}
        title={(row) => `${t(`netWorth.${kind}.edit`)}: ${label(row)}`}
        onClose={() => setEditDate(null)}
      >
        {(row, close) => <DatedValueForm {...formProps} editing={row} onClose={close} />}
      </EditModal>
      <ConfirmDeleteDialog {...remove.dialogProps} />
    </Section>
  );
}
