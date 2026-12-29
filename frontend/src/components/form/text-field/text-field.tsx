import type { ReactFormField } from "@tanstack/react-form";
import type { ChangeEvent, ComponentProps, ReactNode } from "react";
import { FieldShell, fieldAria } from "@/components/form/field-shell/field-shell";
import { Input } from "@/components/ui/input/input";
import { PasswordInput } from "@/components/ui/password-input/password-input";

type InputProps = Omit<
  ComponentProps<typeof Input>,
  "id" | "value" | "onChange" | "onBlur" | "className" | "aria-invalid" | "aria-describedby"
>;

export interface TextFieldProps extends InputProps {
  field: ReactFormField<string>;
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  className?: string;
  monospace?: boolean;
  parse?: (value: string) => string;
}

export function TextField({
  field,
  id,
  label,
  hint,
  className,
  monospace,
  parse,
  ...inputProps
}: Readonly<TextFieldProps>) {
  const { error, ...aria } = fieldAria(field, { id, hint });
  const { type, ...rest } = inputProps;
  const control = {
    ...rest,
    ...aria,
    id,
    className: monospace ? "font-mono" : undefined,
    value: field.value,
    onBlur: field.handleBlur,
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      field.handleChange(parse ? parse(event.target.value) : event.target.value),
  };

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      {type === "password" ? <PasswordInput {...control} /> : <Input {...control} type={type} />}
    </FieldShell>
  );
}
