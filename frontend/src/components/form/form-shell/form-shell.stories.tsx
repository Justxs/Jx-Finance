import preview from "#.storybook/preview";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { useAppForm } from "@/components/form/app-form";
import { FormGrid } from "@/components/ui/form-grid/form-grid";

interface DemoProps {
  grid?: boolean;
  onSubmit?: (name: string) => void;
}

function Demo({ grid, onSubmit }: Readonly<DemoProps>) {
  const form = useAppForm({
    defaultValues: { name: "Groceries", note: "" },
    onSubmit: ({ value }) => onSubmit?.(value.name),
  });

  return (
    <form.AppForm>
      <form.FormShell as={grid ? FormGrid : undefined} className={grid ? "w-xl" : "w-72 space-y-3"}>
        <form.Field name="name">
          {(field) => <field.TextField id="demo-shell-name" label="Name" />}
        </form.Field>
        <form.Field name="note">
          {(field) => <field.TextField id="demo-shell-note" label="Note" />}
        </form.Field>
        <form.FormActions span={grid} submitLabel="Save" />
      </form.FormShell>
    </form.AppForm>
  );
}

const meta = preview.meta({
  title: "Components/Form/FormShell",
  component: Demo,
  args: { onSubmit: fn() },
});

export const Default = meta.story();

export const Grid = meta.story({ args: { grid: true } });

export const Submits = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith("Groceries"));
  },
});
