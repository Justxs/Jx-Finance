import preview from "#.storybook/preview";
import { Check } from "lucide-react";
import { expect, fn, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { InlineNameInput } from "./inline-name-input";

const meta = preview.meta({
  title: "Components/InlineNameInput",
  component: InlineNameInput,
  args: {
    label: "Save filter",
    submitLabel: "Save filter",
    placeholder: "e.g. Groceries this month",
    maxLength: 60,
    className: "gap-2",
    onSubmit: fn(),
  },
  decorators: [withWidth("field")],
});

export const Default = meta.story({});

export const Disabled = meta.story({ args: { disabled: true } });

export const Renaming = meta.story({
  args: {
    label: "Name",
    submitLabel: "Save",
    submitIcon: <Check />,
    cancelLabel: "Cancel",
    defaultValue: "Renovation",
    className: "gap-1",
    onCancel: fn(),
  },
});

export const SubmitsOnEnter = meta.story({
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Save filter" });

    await userEvent.type(field, "September{Enter}");

    await expect(args.onSubmit).toHaveBeenCalledWith("September");
    await expect(field).toHaveValue("");
  },
});

export const IgnoresBlankName = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Save filter" }), "   {Enter}");

    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(canvas.getByRole("button", { name: "Save filter" })).toBeDisabled();
  },
});

export const Cancelling = meta.story({
  args: { ...Renaming.input.args },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));

    await expect(args.onCancel).toHaveBeenCalled();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});
