import { X } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSuggestCategory } from "@/api/generated";
import type {
  AccountResponse,
  CategoryResponse,
  TagResponse,
  TransactionResponse,
} from "@/api/generated/model";
import { CategorySuggestion } from "@/components/category-suggestion/category-suggestion";
import { ClosedMonthHint } from "@/components/closed-month-hint/closed-month-hint";
import { Disclosure } from "@/components/disclosure/disclosure";
import { MoneyPairField } from "@/components/form";
import { FormError } from "@/components/form-error/form-error";
import { FieldShell } from "@/components/form/field-shell/field-shell";
import { SpreadFields } from "@/components/spread-fields/spread-fields";
import { TagPicker } from "@/components/tag-picker/tag-picker";
import { Button } from "@/components/ui/button/button";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import { PlaceField } from "@/features/transactions/place-field/place-field";
import {
  FillFromReceipt,
  type ReceiptCandidateSplit,
} from "@/features/transactions/receipt-reading/fill-from-receipt";
import { EMPTY_VALUE, useIsoDate } from "@/hooks/use-formatters";
import { useFeature, useSettings } from "@/hooks/use-settings";
import { heldCurrencies } from "@/lib/held-currencies";
import { silentMutation } from "@/lib/mutations";
import { namedOptions } from "@/lib/options";
import type { TransactionDraft } from "@/lib/transaction-draft";
import { isMoney, normalizeMoney } from "@/lib/validation";
import { emptyLine } from "./line-form-value";
import { SaveTemplateControl } from "./save-template-control";
import { SplitLinesEditor } from "./split-lines-editor";
import { TransactionFormActions } from "./transaction-form-actions";
import {
  type TransactionFormValues,
  categoryTypeOf,
  toSubmittedValues,
} from "./transaction-schema";
import {
  type SubmitIntent,
  type TransactionFormApi,
  useTransactionForm,
} from "./use-transaction-form";

export type { TransactionFormValues } from "./transaction-schema";
export type { TransactionFormApi } from "./use-transaction-form";

interface CategoryFieldProps {
  form: TransactionFormApi;
  categories: CategoryResponse[];
}

interface Props {
  accounts: AccountResponse[];
  categories: CategoryResponse[];
  tags: TagResponse[];
  initial?: TransactionResponse;
  prefill?: TransactionDraft;
  pending: boolean;
  error?: unknown;
  onSubmit: (values: TransactionFormValues) => Promise<unknown> | void;
  onSubmitAndAddAnother?: (values: TransactionFormValues) => Promise<boolean>;
  onSaveAsTemplate?: (name: string, values: TransactionFormValues) => void;
  onCancel?: () => void;
  onReceiptFile?: (file: File | null) => void;
  onSplitCandidate?: (split: ReceiptCandidateSplit) => void;
}

function RefundOfLine({ form }: Readonly<{ form: TransactionFormApi }>) {
  const { t } = useTranslation();
  const formatDate = useIsoDate();

  return (
    <form.Subscribe
      selector={(state) => (state.values.type === "refund" ? state.values.refundOf : null)}
    >
      {(original) =>
        original ? (
          <p className="col-span-full flex items-center gap-1 text-sm text-muted-foreground">
            {t("transactions.refundOf", {
              description: original.description || EMPTY_VALUE,
              date: formatDate(original.date),
            })}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("transactions.refundOfClear")}
              onClick={() => form.setFieldValue("refundOf", null)}
            >
              <X />
            </Button>
          </p>
        ) : null
      }
    </form.Subscribe>
  );
}

function CategoryField({ form, categories }: Readonly<CategoryFieldProps>) {
  const { t } = useTranslation();

  return (
    <form.Field name="type">
      {(typeField) => (
        <form.Field name="categoryId">
          {(field) => (
            <field.SelectFieldControl
              id="tx-category"
              kind="search"
              label={t("transactions.category")}
              options={namedOptions(
                categories.filter((c) => c.type === categoryTypeOf(typeField.value)),
                t("transactions.uncategorized"),
              )}
            />
          )}
        </form.Field>
      )}
    </form.Field>
  );
}

function suggestionAmount(value: string) {
  const amount = normalizeMoney(value);
  return isMoney(amount) && Number(amount) >= 0 ? amount : "0";
}

function hasDetails(values: TransactionFormApi["state"]["values"]) {
  return Boolean(
    values.spread ||
    values.note ||
    values.place ||
    values.latitude != null ||
    values.isSplit ||
    values.tagIds.length,
  );
}

export function TransactionForm({
  accounts,
  categories,
  tags,
  initial,
  prefill,
  pending,
  error,
  onSubmit,
  onSubmitAndAddAnother,
  onSaveAsTemplate,
  onCancel,
  onReceiptFile,
  onSplitCandidate,
}: Readonly<Props>) {
  const { t } = useTranslation();
  const { receiptReadingReady } = useSettings();
  const locationsEnabled = useFeature("locations");
  const learnedCategoriesEnabled = useFeature("learnedCategories");
  const suggestion = useSuggestCategory({ mutation: silentMutation });
  const intent = useRef<SubmitIntent>("save");
  const amountInput = useRef<HTMLInputElement>(null);
  const [anotherPending, setAnotherPending] = useState(false);
  const form = useTransactionForm({
    accounts,
    initial,
    prefill,
    onSubmit,
    onSubmitAndAddAnother,
    intent,
    amountInput,
    onAnotherSettled: () => setAnotherPending(false),
  });

  const [detailsOpen, setDetailsOpen] = useState(() => hasDetails(form.state.values));

  function suggestCategory() {
    const type = form.getFieldValue("type");
    const accountId = form.getFieldValue("accountId");
    const description = form.getFieldValue("description").trim();
    if (
      !learnedCategoriesEnabled ||
      type === "refund" ||
      !accountId ||
      !description ||
      form.getFieldValue("categoryId") ||
      form.getFieldValue("isSplit")
    ) {
      return;
    }
    suggestion.mutate({
      data: {
        accountId,
        type,
        description,
        amount: suggestionAmount(form.getFieldValue("amount")),
      },
    });
  }

  function submitAndAddAnother() {
    intent.current = "another";
    setAnotherPending(true);
    void form.handleSubmit();
  }

  return (
    <form.AppForm>
      <form.FormShell
        as={FormGrid}
        onBeforeSubmit={() => {
          intent.current = "save";
          setAnotherPending(false);
        }}
      >
        <form.Field name="type">
          {(field) => (
            <field.SelectFieldControl
              id="tx-type"
              className="col-span-full"
              kind="segments"
              label={t("transactions.type")}
              options={[
                { value: "expense", label: t("transactions.expense") },
                { value: "income", label: t("transactions.income") },
                { value: "refund", label: t("transactions.refund") },
              ]}
              onValueChange={(next) => {
                const type = categoryTypeOf(next);
                function clearOtherType(name: "categoryId" | `lines[${number}].categoryId`) {
                  const categoryId = form.getFieldValue(name);
                  if (
                    categoryId &&
                    !categories.some((c) => c.id === categoryId && c.type === type)
                  ) {
                    form.setFieldValue(name, "");
                  }
                }
                clearOtherType("categoryId");
                for (const index of form.getFieldValue("lines").keys()) {
                  clearOtherType(`lines[${index}].categoryId`);
                }
                if (next === "refund") {
                  form.setFieldValue("isSplit", false);
                }
              }}
            />
          )}
        </form.Field>

        <RefundOfLine form={form} />

        <div className="[&_input]:text-xl! [&_input]:font-semibold">
          <form.Subscribe selector={(state) => state.values.accountId}>
            {(accountId) => (
              <MoneyPairField
                form={form}
                fields={{ amount: "amount", currency: "currency" }}
                id="tx-amount"
                onAmountBlur={suggestCategory}
                ref={amountInput}
                label={t("transactions.amount")}
                currencyLabel={t("transactions.currency")}
                preferred={heldCurrencies(accounts.find((account) => account.id === accountId))}
              />
            )}
          </form.Subscribe>
        </div>
        <form.Field name="date">
          {(field) => (
            <ClosedMonthHint date={field.value}>
              {(hint) => (
                <field.DateField id="tx-date" label={t("transactions.date")} hint={hint} />
              )}
            </ClosedMonthHint>
          )}
        </form.Field>

        <form.Field name="description" listeners={[{ triggers: ["blur"], run: suggestCategory }]}>
          {(field) => (
            <field.TextField
              id="tx-description"
              label={t("transactions.description")}
              placeholder={t("transactions.descriptionPlaceholder")}
              hint={
                initial?.payee
                  ? t("transactions.statementPayee", { payee: initial.payee })
                  : undefined
              }
              className="col-span-full"
            />
          )}
        </form.Field>

        <form.Field name="accountId">
          {(field) => (
            <field.SelectFieldControl
              id="tx-account"
              label={t("transactions.account")}
              options={namedOptions(accounts)}
              onValueChange={(value, previousId) => {
                const previous = accounts.find((account) => account.id === previousId);
                const next = accounts.find((account) => account.id === value);
                if (
                  next &&
                  form.getFieldValue("currency") === (previous?.currency ?? next.currency)
                ) {
                  form.setFieldValue("currency", next.currency);
                }
                suggestCategory();
              }}
            />
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.isSplit}>
          {(isSplit) =>
            isSplit ? (
              <div className="space-y-1.5">
                <p className="text-sm leading-5 font-medium">{t("transactions.category")}</p>
                <p className="pt-2 text-xs text-muted-foreground">
                  {t("transactions.splitTransaction")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <CategoryField form={form} categories={categories} />
                <form.Subscribe
                  selector={(state) =>
                    [
                      state.values.categoryId,
                      state.values.description,
                      state.values.type,
                      state.values.accountId,
                      state.values.amount,
                    ] as const
                  }
                >
                  {([categoryId, description, type, accountId, amount]) => (
                    <CategorySuggestion
                      suggestion={
                        !categoryId &&
                        suggestion.variables?.data.description === description.trim() &&
                        suggestion.variables.data.type === type &&
                        suggestion.variables.data.accountId === accountId &&
                        suggestion.variables.data.amount === suggestionAmount(amount)
                          ? suggestion.data
                          : undefined
                      }
                      categories={categories}
                      onApply={(chosen) => form.setFieldValue("categoryId", chosen)}
                    />
                  )}
                </form.Subscribe>
              </div>
            )
          }
        </form.Subscribe>

        {receiptReadingReady ? (
          <form.Subscribe selector={(state) => state.values.type === "expense"}>
            {(expense) =>
              expense ? (
                <FillFromReceipt
                  form={form}
                  categories={categories}
                  transactionId={initial?.id}
                  onReceiptFile={onReceiptFile}
                  onSplitCandidate={onSplitCandidate}
                  onApplied={() => {
                    if (hasDetails(form.state.values)) {
                      setDetailsOpen(true);
                    }
                  }}
                />
              ) : null
            }
          </form.Subscribe>
        ) : null}

        <Disclosure
          className="col-span-full"
          summary={t("transactions.details")}
          defaultOpen={detailsOpen}
          onToggle={setDetailsOpen}
        >
          <FormGrid>
            <SpreadFields
              form={form}
              fields={{
                spread: "spread",
                spreadCustom: "spreadCustom",
                spreadDirection: "spreadDirection",
              }}
              idPrefix="tx"
            />

            <form.Field name="note">
              {(field) => (
                <field.TextField
                  id="tx-note"
                  label={t("transactions.note")}
                  hint={t("transactions.noteHint")}
                  className="col-span-full"
                />
              )}
            </form.Field>

            {locationsEnabled ? (
              <PlaceField
                form={form}
                fields={{ place: "place", latitude: "latitude", longitude: "longitude" }}
                idPrefix="tx"
                className="col-span-full"
              />
            ) : null}

            {tags.length > 0 ? (
              <form.Field name="tagIds">
                {(field) => (
                  <FieldShell id="tx-tags" label={t("tags.field")} className="col-span-full">
                    <TagPicker
                      id="tx-tags"
                      tags={tags}
                      value={field.value}
                      onChange={field.handleChange}
                      aria-label={t("tags.field")}
                    />
                  </FieldShell>
                )}
              </form.Field>
            ) : null}

            <form.Subscribe selector={(state) => state.values.type === "refund"}>
              {(refund) =>
                refund ? null : (
                  <form.Field name="isSplit">
                    {(field) => (
                      <field.CheckboxField
                        id="tx-split"
                        label={t("transactions.splitTransaction")}
                        tone="muted"
                        className="col-span-full"
                        onCheckedChange={(next) => {
                          if (next && form.getFieldValue("lines").length === 0) {
                            form.setFieldValue("lines", [emptyLine()]);
                          }
                        }}
                      />
                    )}
                  </form.Field>
                )
              }
            </form.Subscribe>

            <SplitLinesEditor
              form={form}
              fields={{
                type: "type",
                amount: "amount",
                currency: "currency",
                isSplit: "isSplit",
                lines: "lines",
              }}
              categories={categories}
            />
          </FormGrid>
        </Disclosure>
        <FormError error={error} />

        {onSaveAsTemplate && !initial ? (
          <form.Subscribe selector={(state) => state.values}>
            {(values) => (
              <SaveTemplateControl
                onSave={(name) => onSaveAsTemplate(name, toSubmittedValues(values))}
              />
            )}
          </form.Subscribe>
        ) : null}

        <TransactionFormActions
          form={form}
          editing={Boolean(initial)}
          pending={pending}
          anotherPending={anotherPending}
          onAnother={onSubmitAndAddAnother && !initial ? submitAndAddAnother : undefined}
          onCancel={onCancel}
        />
      </form.FormShell>
    </form.AppForm>
  );
}
