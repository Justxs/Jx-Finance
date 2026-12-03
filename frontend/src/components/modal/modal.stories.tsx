import preview from "#.storybook/preview";
import { useState } from "react";
import { Button } from "@/components/ui/button/button";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import { Input } from "@/components/ui/input/input";
import { Label } from "@/components/ui/label/label";
import { Modal } from "./modal";

interface ExampleProps {
  title?: string;
  description?: string;
  fields?: number;
  className?: string;
  initiallyOpen?: boolean;
}

function ModalExample({
  title = "Add account",
  description,
  fields = 2,
  className,
  initiallyOpen = true,
}: Readonly<ExampleProps>) {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open modal</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        className={className}
      >
        <FormGrid>
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="space-y-1.5">
              <Label htmlFor={`modal-story-field-${index}`}>Field {index + 1}</Label>
              <Input id={`modal-story-field-${index}`} />
            </div>
          ))}
          <div className="col-span-full flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </div>
        </FormGrid>
      </Modal>
    </>
  );
}

const meta = preview.meta({
  title: "Components/Modal",
  component: Modal,
});

export const Default = meta.story({ render: () => <ModalExample /> });

export const WithDescription = meta.story({
  render: () => <ModalExample description="Accounts hold balances in a single currency." />,
});

export const Closed = meta.story({
  render: () => <ModalExample initiallyOpen={false} />,
});

export const ScrollingContent = meta.story({
  render: () => <ModalExample fields={24} />,
});

export const LongTitle = meta.story({
  render: () => (
    <ModalExample
      title="Edit the recurring bill for the shared household electricity and heating contract"
      description="A long description that wraps over several lines so the header spacing next to the close button can be checked at narrow widths."
    />
  ),
});

export const Wide = meta.story({
  render: () => <ModalExample className="sm:max-w-3xl" fields={6} />,
});
