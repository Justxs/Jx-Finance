import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { z } from "zod";
import { useAppForm } from "@/components/form/app-form";

interface DemoProps {
  initial?: string;
  hint?: string;
}

function Demo({ initial = "", hint }: Readonly<DemoProps>) {
  const form = useAppForm({
    defaultValues: { date: initial },
    validators: [
      {
        run: z.object({ date: z.string().min(1, "This field is required.") }),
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
      <form.AppForm>
        <form.Field name="date">
          {(field) => <field.DateField id="demo-date" label="Date" hint={hint} />}
        </form.Field>
        <form.SubmitButton>Save</form.SubmitButton>
      </form.AppForm>
    </form>
  );
}

const meta = preview.meta({
  title: "Components/Form/DateField",
  component: Demo,
});

export const Default = meta.story();

export const Filled = meta.story({ args: { initial: "2026-09-18" } });

export const WithHint = meta.story({
  args: { hint: "The day the money left the account." },
});

export const Invalid = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByText("This field is required.")).toHaveAttribute(
      "id",
      "demo-date-error",
    );
  },
});
