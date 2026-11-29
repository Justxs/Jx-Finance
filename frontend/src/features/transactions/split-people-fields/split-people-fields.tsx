import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import type { Currency, SplitMethod } from "@/api/generated/model";
import { defineAppFieldGroup } from "@/components/form";
import { FieldError } from "@/components/ui/field-error";
import { MAX_WEIGHT, allocateShares, isWeight } from "@/features/transactions/share-allocation";
import { useMoney } from "@/hooks/use-formatters";
import { toCents } from "@/lib/money";
import { isNonNegativeMoney, normalizeMoney } from "@/lib/validation";

export interface SplitPerson {
  id: string;
  name: string;
  included: boolean;
  weight: string;
  amount: string;
}

export const splitPeopleShape = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    included: z.boolean(),
    weight: z.string(),
    amount: z.string(),
  }),
);

export function checkSplitPeople(
  t: TFunction,
  method: SplitMethod,
  people: readonly SplitPerson[],
  ctx: z.RefinementCtx,
) {
  for (const [index, person] of people.entries()) {
    if (!person.included) {
      continue;
    }
    if (method === "shares" && !isWeight(person.weight)) {
      ctx.addIssue({
        code: "custom",
        message: t("validation.wholeNumberBetween", { min: 1, max: MAX_WEIGHT }),
        path: ["people", index, "weight"],
      });
    }
    if (method === "exact" && !isNonNegativeMoney(person.amount)) {
      ctx.addIssue({
        code: "custom",
        message: t("validation.money"),
        path: ["people", index, "amount"],
      });
    }
  }
}

export function splitPart(method: SplitMethod, person: SplitPerson) {
  return {
    weight: method === "shares" ? Number(person.weight) : null,
    amount: method === "exact" ? normalizeMoney(person.amount) : null,
  };
}

const splitPeopleFieldGroup = defineAppFieldGroup(({ strict }) => ({
  method: strict<SplitMethod>(),
  people: strict<SplitPerson[]>(),
}));

interface Props {
  fields: typeof splitPeopleFieldGroup.fields;
  total: string;
  currency: Currency;
  idPrefix: string;
  hint?: string;
}

function SplitPeopleFieldsGroup({ fields, total, currency, idPrefix, hint }: Readonly<Props>) {
  const { t } = useTranslation();
  const money = useMoney();

  return (
    <fields.Field name="method">
      {(methodField) => (
        <fields.Field name="people">
          {(peopleField) => {
            const method = methodField.value;
            const people = peopleField.value;
            const included = people.filter((person) => person.included);
            const cents = allocateShares(
              total,
              method,
              included.map((person) => ({ weight: Number(person.weight), amount: person.amount })),
            );
            const assignedCents = included.reduce(
              (sum, person) =>
                sum + (isNonNegativeMoney(person.amount) ? toCents(person.amount) : 0),
              0,
            );

            return (
              <fieldset className="col-span-full space-y-3">
                <legend className="mb-2 text-sm font-medium">
                  {t("households.split.members")}
                </legend>
                {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
                <FieldError message={peopleField.errors[0]?.message} />
                {people.map((person, index) => {
                  const share = cents?.[included.indexOf(person)];
                  return (
                    <div
                      key={person.id}
                      className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-center"
                    >
                      <fields.Field name={`people[${index}].included`}>
                        {(field) => (
                          <field.CheckboxField
                            id={`${idPrefix}-${index}`}
                            label={t("households.split.include", { name: person.name })}
                            hint={
                              person.included && share !== undefined
                                ? t("households.split.preview", {
                                    name: person.name,
                                    amount: money.format(share / 100, currency),
                                  })
                                : undefined
                            }
                          />
                        )}
                      </fields.Field>
                      {person.included && method === "shares" ? (
                        <fields.Field name={`people[${index}].weight`}>
                          {(field) => (
                            <field.TextField
                              id={`${idPrefix}-${index}-weight`}
                              inputMode="numeric"
                              aria-label={t("households.split.weight", { name: person.name })}
                            />
                          )}
                        </fields.Field>
                      ) : null}
                      {person.included && method === "exact" ? (
                        <fields.Field name={`people[${index}].amount`}>
                          {(field) => (
                            <field.MoneyInputField
                              id={`${idPrefix}-${index}-amount`}
                              aria-label={t("households.split.amount", { name: person.name })}
                            />
                          )}
                        </fields.Field>
                      ) : null}
                    </div>
                  );
                })}
                {method === "exact" && included.length > 0 && cents === null ? (
                  <p className="text-sm text-muted-foreground" role="status">
                    {t("households.split.mismatch", {
                      assigned: money.format(assignedCents / 100, currency),
                      total: money.format(toCents(total) / 100, currency),
                    })}
                  </p>
                ) : null}
              </fieldset>
            );
          }}
        </fields.Field>
      )}
    </fields.Field>
  );
}

export const SplitPeopleFields = splitPeopleFieldGroup.bindComponent(
  SplitPeopleFieldsGroup,
  "fields",
);
