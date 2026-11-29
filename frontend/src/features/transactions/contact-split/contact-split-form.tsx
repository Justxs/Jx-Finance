import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  useContactsSuspense,
  useCreateContactSplit,
  useMeSuspense,
  useUpdateContactSplit,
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
import { optionsOf } from "@/lib/options";
import { userName } from "@/lib/user-name";

const methods = Object.values(SplitMethod);
const YOU = "";

interface Props {
  transaction: TransactionResponse;
  onClose: () => void;
}

export function ContactSplitForm({ transaction, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const me = useMeSuspense().data;
  const contacts = useContactsSuspense().data;
  const existing = transaction.contactSplit ?? null;
  const { create, update, pending, error } = upsert(
    useCreateContactSplit({ mutation: { ...silentMutation, onSuccess: onClose } }),
    useUpdateContactSplit({ mutation: { ...silentMutation, onSuccess: onClose } }),
  );

  const people: SplitPerson[] = [
    {
      id: YOU,
      name: userName(me),
      included: existing ? existing.ownAmount !== null : true,
      weight: String(existing?.ownWeight ?? 1),
      amount: existing?.method === "exact" ? (existing.ownAmount ?? "") : "",
    },
    ...contacts.map((contact) => {
      const share = existing?.shares.find((item) => item.contactId === contact.id);
      return {
        id: contact.id,
        name: contact.name,
        included: share !== undefined,
        weight: String(share?.weight ?? 1),
        amount: existing?.method === "exact" && share ? share.amount : "",
      };
    }),
  ];

  const schema = z
    .object({ method: z.enum(SplitMethod), people: splitPeopleShape })
    .superRefine((value, ctx) => {
      if (!value.people.some((person) => person.included && person.id !== YOU)) {
        ctx.addIssue({
          code: "custom",
          message: t("households.people.split.nobody"),
          path: ["people"],
        });
      }
      checkSplitPeople(t, value.method, value.people, ctx);
    });

  const form = useServerForm({
    defaultValues: { method: existing?.method ?? SplitMethod.equal, people },
    schema,
    submit: (value) => {
      const you = value.people.find((person) => person.id === YOU && person.included);
      const data = {
        method: value.method,
        own: you ? splitPart(value.method, you) : null,
        shares: value.people
          .filter((person) => person.included && person.id !== YOU)
          .map((person) => ({ contactId: person.id, ...splitPart(value.method, person) })),
      };
      return existing
        ? update({ id: existing.id, data })
        : create({ data: { transactionId: transaction.id, ...data } });
    },
  });

  return (
    <form.AppForm>
      <form.FormShell as={FormGrid}>
        <form.Field name="method">
          {(field) => (
            <field.SelectFieldControl
              id="contact-split-method"
              kind="segments"
              label={t("households.split.method")}
              className="col-span-full"
              options={optionsOf(methods, (method) => t(`households.split.methods.${method}`))}
            />
          )}
        </form.Field>

        <SplitPeopleFields
          form={form}
          fields={{ method: "method", people: "people" }}
          total={transaction.amount}
          currency={transaction.currency}
          idPrefix="contact-split-person"
          hint={t("households.people.split.hint")}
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
