import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  useCreateSharedExpense,
  useHouseholdsSuspense,
  useUpdateSharedExpense,
} from "@/api/generated";
import { SplitMethod, type TransactionResponse } from "@/api/generated/model";
import { useServerForm } from "@/components/form";
import { FormError } from "@/components/form-error/form-error";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import {
  type SplitPerson,
  SplitPeopleFields,
  checkSplitPeople,
  splitPart,
  splitPeopleShape,
} from "@/features/transactions/split-people-fields/split-people-fields";
import { silentMutation, upsert } from "@/lib/mutations";
import { namedOptions, optionsOf } from "@/lib/options";
import { userName } from "@/lib/user-name";
import { requiredValue } from "@/lib/validation";
import { useActiveHouseholdId } from "@/stores/active-household-store";

const methods = Object.values(SplitMethod);

interface Props {
  transaction: TransactionResponse;
  onClose: () => void;
}

export function SplitExpenseForm({ transaction, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const households = useHouseholdsSuspense().data;
  const activeHouseholdId = useActiveHouseholdId();
  const existing = transaction.sharedExpense ?? null;
  const { create, update, pending, error } = upsert(
    useCreateSharedExpense({ mutation: { ...silentMutation, onSuccess: onClose } }),
    useUpdateSharedExpense({ mutation: { ...silentMutation, onSuccess: onClose } }),
  );
  const firstHousehold =
    existing?.householdId ??
    households.find((household) => household.id === activeHouseholdId)?.id ??
    households[0]?.id ??
    "";

  function membersOf(householdId: string): SplitPerson[] {
    const current =
      households
        .find((household) => household.id === householdId)
        ?.members.map((member) => ({ id: member.userId, name: userName(member) })) ?? [];
    const shares = existing?.householdId === householdId ? existing.shares : [];
    const former = shares
      .filter((share) => !current.some((member) => member.id === share.userId))
      .map((share) => ({ id: share.userId, name: share.name }));
    return [...current, ...former].map((person) => {
      const share = shares.find((item) => item.userId === person.id);
      return {
        ...person,
        included: existing ? share !== undefined : true,
        weight: String(share?.weight ?? 1),
        amount: existing?.method === "exact" && share ? share.amount : "",
      };
    });
  }

  const schema = z
    .object({
      householdId: requiredValue(t),
      method: z.enum(SplitMethod),
      people: splitPeopleShape,
    })
    .superRefine((value, ctx) => {
      if (!value.people.some((person) => person.included)) {
        ctx.addIssue({ code: "custom", message: t("households.split.nobody"), path: ["people"] });
      }
      checkSplitPeople(t, value.method, value.people, ctx);
    });

  const form = useServerForm({
    defaultValues: {
      householdId: firstHousehold,
      method: existing?.method ?? SplitMethod.equal,
      people: membersOf(firstHousehold),
    },
    schema,
    submit: (value) => {
      const shares = value.people
        .filter((person) => person.included)
        .map((person) => ({ userId: person.id, ...splitPart(value.method, person) }));
      return existing
        ? update({
            id: existing.householdId,
            expenseId: existing.id,
            data: { method: value.method, shares, refreshFromTransaction: true },
          })
        : create({
            id: value.householdId,
            data: { transactionId: transaction.id, method: value.method, shares },
          });
    },
  });

  return (
    <form.AppForm>
      <form.FormShell as={FormGrid}>
        <form.Field name="householdId">
          {(field) => (
            <field.SelectFieldControl
              id="split-household"
              label={t("households.split.household")}
              options={namedOptions(households)}
              disabled={existing !== null}
              onValueChange={(householdId) => form.setFieldValue("people", membersOf(householdId))}
            />
          )}
        </form.Field>

        <form.Field name="method">
          {(field) => (
            <field.SelectFieldControl
              id="split-method"
              kind="segments"
              label={t("households.split.method")}
              options={optionsOf(methods, (method) => t(`households.split.methods.${method}`))}
            />
          )}
        </form.Field>

        <SplitPeopleFields
          form={form}
          fields={{ method: "method", people: "people" }}
          total={transaction.amount}
          currency={transaction.currency}
          idPrefix="split-member"
        />

        <FormError error={error} />

        <form.FormActions
          span
          pending={pending}
          submitLabel={t("actions.save")}
          onCancel={onClose}
        />
      </form.FormShell>
    </form.AppForm>
  );
}
