import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { Input } from "@/components/ui/input/input";
import { Label } from "@/components/ui/label/label";
import { FormSection } from "./form-section";

const meta = preview.meta({
  title: "Components/Form/FormSection",
  component: FormSection,
  args: {
    title: "Conditions",
    children: (
      <div className="space-y-1.5">
        <Label htmlFor="pattern">Description contains</Label>
        <Input id="pattern" defaultValue="Maxima" />
      </div>
    ),
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Conditions" })).toBeVisible();
  },
});
