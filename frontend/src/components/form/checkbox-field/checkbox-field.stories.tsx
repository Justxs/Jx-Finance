import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { useAppForm } from "@/components/form/app-form";

interface DemoProps {
  hint?: string;
  tone?: "muted" | "strong";
  disabled?: boolean;
}

function Demo({ hint, tone, disabled }: Readonly<DemoProps>) {
  const form = useAppForm({ defaultValues: { enabled: false } });

  return (
    <div className="w-80">
      <form.Field name="enabled">
        {(field) => (
          <field.CheckboxField
            id="demo-enabled"
            label="Sync every day"
            hint={hint}
            tone={tone}
            disabled={disabled}
          />
        )}
      </form.Field>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Form/CheckboxField",
  component: Demo,
});

export const Default = meta.story();

export const WithHint = meta.story({
  args: { hint: "Runs shortly after midnight." },
});

export const Muted = meta.story({ args: { tone: "muted" } });

export const Disabled = meta.story({ args: { disabled: true } });

export const Toggled = meta.story({
  args: { hint: "Runs shortly after midnight." },
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole("checkbox", { name: "Sync every day" });
    await expect(checkbox).toHaveAttribute("aria-describedby", "demo-enabled-hint");
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();
  },
});
