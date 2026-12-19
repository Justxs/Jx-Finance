import type { ReactFormField } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { DatePicker } from "@/components/date-picker/date-picker";
import { FieldShell, fieldAria } from "@/components/form/field-shell/field-shell";

interface Props {
  field: ReactFormField<string>;
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function DateField({
  field,
  id,
  label,
  hint,
  placeholder,
  disabled,
  className,
}: Readonly<Props>) {
  const { error, ...aria } = fieldAria(field, { id, hint });

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <DatePicker
        {...aria}
        id={id}
        value={field.value}
        placeholder={placeholder}
        disabled={disabled}
        onBlur={field.handleBlur}
        onChange={field.handleChange}
      />
    </FieldShell>
  );
}
