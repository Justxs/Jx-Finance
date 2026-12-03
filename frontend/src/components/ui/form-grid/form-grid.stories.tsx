import preview from "#.storybook/preview";
import { Input } from "@/components/ui/input/input";
import { Label } from "@/components/ui/label/label";
import { FormGrid } from "./form-grid";

const meta = preview.meta({
  title: "UI/FormGrid",
  component: FormGrid,
});

function Fields() {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="form-grid-name">Name</Label>
        <Input id="form-grid-name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="form-grid-amount">Amount</Label>
        <Input id="form-grid-amount" inputMode="decimal" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="form-grid-note">Note</Label>
        <Input id="form-grid-note" />
      </div>
    </>
  );
}

export const Wide = meta.story({
  render: () => (
    <FormGrid className="w-[min(90vw,44rem)]">
      <Fields />
    </FormGrid>
  ),
});

export const Narrow = meta.story({
  render: () => (
    <FormGrid as="form" aria-label="Example" className="w-64">
      <Fields />
    </FormGrid>
  ),
});
