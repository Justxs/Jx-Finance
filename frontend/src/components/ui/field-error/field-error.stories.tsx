import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { Input } from "@/components/ui/input/input";
import { Label } from "@/components/ui/label/label";
import { withWidth } from "@/storybook/decorators";
import { FieldError } from "./field-error";

const meta = preview.meta({
  title: "UI/FieldError",
  component: FieldError,
  args: { id: "amount-error", message: "Enter a positive amount." },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Enter a positive amount.")).toHaveAttribute(
      "id",
      "amount-error",
    );
  },
});

export const NoMessageRendersNothing = meta.story({
  args: { message: undefined },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("#amount-error")).toBeNull();
  },
});

export const LongMessage = meta.story({
  args: {
    message:
      "The amount has to be a positive number with at most two decimal places and cannot exceed the remaining balance of the selected account.",
  },
  decorators: [withWidth("w-56")],
});

export const BelowInput = meta.story({
  render: (args) => (
    <div className="w-64 space-y-1.5">
      <Label htmlFor="field-error-story">Amount</Label>
      <Input
        id="field-error-story"
        defaultValue="-5"
        aria-invalid
        aria-describedby={args.message ? "field-error-story-error" : undefined}
      />
      <FieldError {...args} id="field-error-story-error" />
    </div>
  ),
});
