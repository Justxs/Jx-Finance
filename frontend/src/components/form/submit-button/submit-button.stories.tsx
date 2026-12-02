import preview from "#.storybook/preview";
import { expect, fireEvent, waitFor } from "storybook/test";
import { z } from "zod";
import { useAppForm } from "@/components/form/app-form";

interface DemoProps {
  pending?: boolean;
}

function Demo({ pending }: Readonly<DemoProps>) {
  const form = useAppForm({
    defaultValues: { name: "Groceries" },
    validators: [
      {
        run: z.object({ name: z.string().min(1, "This field is required.") }),
        triggers: ["change"],
      },
    ],
  });

  return (
    <form.AppForm>
      <div className="w-72 space-y-3">
        <form.Field name="name">
          {(field) => <field.TextField id="demo-submit-name" label="Name" />}
        </form.Field>
        <form.SubmitButton pending={pending}>Save</form.SubmitButton>
      </div>
    </form.AppForm>
  );
}

const meta = preview.meta({
  title: "Components/Form/SubmitButton",
  component: Demo,
});

export const Default = meta.story();

export const Pending = meta.story({ args: { pending: true } });

export const DisabledWhileInvalid = meta.story({
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Name"), {
      target: { value: "" },
    });
    await waitFor(() => expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled());
  },
});
