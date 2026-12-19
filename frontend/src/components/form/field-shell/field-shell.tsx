import type { ReactFormField } from "@tanstack/react-form";
import type { ReactNode } from "react";
import { FieldError, Hint } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label/label";
import { shellAria } from "@/lib/field-aria";
import { cn } from "@/lib/utils";

interface Props {
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  hintRole?: "status";
  error?: string;
  className?: string;
  footer?: ReactNode;
  children: ReactNode;
}

interface FieldAriaOptions {
  id: string;
  hint?: ReactNode;
}

export function fieldAria(field: ReactFormField, { id, hint }: FieldAriaOptions) {
  const error: string | undefined = field.errors[0]?.message;

  return { error, ...shellAria({ id, hint, error }) };
}

export function FieldShell({
  id,
  label,
  hint,
  hintRole,
  error,
  className,
  footer,
  children,
}: Readonly<Props>) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      {children}
      {hint ? (
        <Hint id={`${id}-hint`} role={hintRole}>
          {hint}
        </Hint>
      ) : null}
      <FieldError id={`${id}-error`} message={error} />
      {footer}
    </div>
  );
}
