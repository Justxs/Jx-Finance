import preview from "#.storybook/preview";
import { expect, fireEvent, userEvent, waitFor } from "storybook/test";
import { z } from "zod";
import { useAppForm } from "@/components/form/app-form";

interface DemoProps {
  hint?: string;
  placeholder?: string;
  type?: "text" | "password" | "email";
  disabled?: boolean;
}

function Demo({ hint, placeholder, type, disabled }: Readonly<DemoProps>) {
  const form = useAppForm({
    defaultValues: { name: "" },
    validators: [
      {
        run: z.object({ name: z.string().min(1, "This field is required.") }),
        triggers: ["change"],
      },
    ],
  });

  return (
    <form
      noValidate
      className="w-72 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="name">
        {(field) => (
          <field.TextField
            id="demo-name"
            label="Name"
            hint={hint}
            placeholder={placeholder}
            type={type}
            disabled={disabled}
          />
        )}
      </form.Field>
      <form.SubmitButton>Save</form.SubmitButton>
    </form>
  );
}

const meta = preview.meta({
  title: "Components/Form/TextField",
  component: Demo,
});

export const Default = meta.story({ args: { placeholder: "e.g. Groceries" } });

export const WithHint = meta.story({
  args: { hint: "Shown on every report." },
});

export const Password = meta.story({
  args: { type: "password" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Name");
    await userEvent.type(input, "correct horse");
    await userEvent.click(canvas.getByRole("button", { name: "Show password" }));
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveValue("correct horse");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(input).toHaveAttribute("type", "password");
  },
});

export const Disabled = meta.story({ args: { disabled: true } });

export const Invalid = meta.story({
  args: { hint: "Shown on every report." },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const input = canvas.getByLabelText("Name");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAttribute("aria-describedby", "demo-name-hint demo-name-error");
    await fireEvent.change(input, { target: { value: "Groceries" } });
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "false"));
  },
});
