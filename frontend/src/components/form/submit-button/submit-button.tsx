import { getFormHookHelpers, type ReactForm } from "@tanstack/react-form";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button/button";

type Props = Omit<ComponentProps<typeof Button>, "type" | "form"> & { form: ReactForm };

function FormSubmitButton({ form, pending, disabled, children, ...props }: Readonly<Props>) {
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" pending={pending} disabled={isSubmitting || disabled} {...props}>
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
}

export const SubmitButton = getFormHookHelpers().formComponent.create({
  component: FormSubmitButton,
  replaceProperty: "form",
});
