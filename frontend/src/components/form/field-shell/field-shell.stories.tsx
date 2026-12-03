import preview from "#.storybook/preview";
import { Input } from "@/components/ui/input/input";
import { withWidth } from "@/storybook/decorators";
import { FieldShell } from "./field-shell";

const meta = preview.meta({
  title: "Components/Form/FieldShell",
  component: FieldShell,
  args: {
    id: "shell-name",
    label: "Name",
    children: <Input id="shell-name" defaultValue="Groceries" />,
  },
  decorators: [withWidth("field")],
});

export const Default = meta.story();

export const WithHint = meta.story({
  args: { hint: "Shown on every report." },
});

export const WithError = meta.story({
  args: { error: "This field is required." },
});

export const WithHintAndError = meta.story({
  args: { hint: "Shown on every report.", error: "This field is required." },
});

export const WithoutLabel = meta.story({
  args: {
    label: undefined,
    children: <Input id="shell-name" aria-label="Name" defaultValue="Groceries" />,
  },
});
