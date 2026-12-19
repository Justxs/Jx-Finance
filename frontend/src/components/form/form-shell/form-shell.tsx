import { getFormHookHelpers, type ReactForm } from "@tanstack/react-form";
import type { ComponentProps, ComponentType, SyntheticEvent } from "react";

type FormProps = Omit<ComponentProps<"form">, "onSubmit" | "noValidate">;

interface Props extends FormProps {
  form: ReactForm;
  as?: ComponentType<ComponentProps<"form"> & { as: "form" }>;
  onBeforeSubmit?: () => void;
}

function FormElement({ form, as: Container, onBeforeSubmit, ...props }: Readonly<Props>) {
  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    onBeforeSubmit?.();
    void form.handleSubmit();
  }

  if (Container) {
    return <Container as="form" onSubmit={handleSubmit} noValidate {...props} />;
  }

  return <form onSubmit={handleSubmit} noValidate {...props} />;
}

export const FormShell = getFormHookHelpers().formComponent.create({
  component: FormElement,
  replaceProperty: "form",
});
