import { createErrorVisibility, createFormHook, getFormHookHelpers } from "@tanstack/react-form";
import { CheckboxField } from "./checkbox-field/checkbox-field";
import { CurrencyField } from "./currency-field/currency-field";
import { DateField } from "./date-field/date-field";
import { FormActions } from "./form-actions/form-actions";
import { FormShell } from "./form-shell/form-shell";
import { MoneyAmountField } from "./money-amount-field/money-amount-field";
import { MoneyInputField } from "./money-input-field/money-input-field";
import { SelectFieldControl } from "./select-field-control/select-field-control";
import { SubmitButton } from "./submit-button/submit-button";
import { TextField } from "./text-field/text-field";

const { fieldComponent } = getFormHookHelpers();
const loose = fieldComponent.loose();

export const { useAppForm, appFormOptions, defineAppFieldGroup } = createFormHook({
  fieldComponents: {
    TextField: loose({ component: TextField, replaceProperty: "field" }),
    MoneyInputField: loose({ component: MoneyInputField, replaceProperty: "field" }),
    SelectFieldControl: loose({ component: SelectFieldControl, replaceProperty: "field" }),
    DateField: loose({ component: DateField, replaceProperty: "field" }),
    CheckboxField: loose({ component: CheckboxField, replaceProperty: "field" }),
    CurrencyField: loose({ component: CurrencyField, replaceProperty: "field" }),
    MoneyAmountField: loose({ component: MoneyAmountField, replaceProperty: "field" }),
  },
  formComponents: { SubmitButton, FormShell, FormActions },
  defaultOptions: {
    fields: {
      errorVisibility: createErrorVisibility(
        ({ state, fieldState }) => fieldState.meta.isTouched || state.submissionAttempts > 0,
      ),
    },
  },
});
