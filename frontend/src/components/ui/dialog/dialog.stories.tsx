import preview from "#.storybook/preview";
import { useState } from "react";
import { Button } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input/input";
import { Label } from "@/components/ui/label/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";

interface ExampleProps {
  initiallyOpen?: boolean;
  showCloseButton?: boolean;
  paragraphs?: number;
}

function DialogExample({
  initiallyOpen = true,
  showCloseButton,
  paragraphs = 0,
}: Readonly<ExampleProps>) {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Rename account
      </Button>
      <DialogContent showCloseButton={showCloseButton}>
        <DialogHeader>
          <DialogTitle>Rename account</DialogTitle>
          <DialogDescription>The new name is visible to every household member.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="dialog-story-name">Name</Label>
          <Input id="dialog-story-name" defaultValue="Swedbank checking" />
        </div>
        {Array.from({ length: paragraphs }, (_, index) => (
          <p key={index} className="text-sm text-muted-foreground">
            Paragraph {index + 1}. Renaming an account does not change its transactions, budgets or
            recurring bills. Exports created earlier keep the old name.
          </p>
        ))}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const meta = preview.meta({
  title: "UI/Dialog",
  component: Dialog,
});

export const Default = meta.story({ render: () => <DialogExample /> });

export const Closed = meta.story({
  render: () => <DialogExample initiallyOpen={false} />,
});

export const WithoutCloseButton = meta.story({
  render: () => <DialogExample showCloseButton={false} />,
});

export const LongContent = meta.story({
  render: () => <DialogExample paragraphs={12} />,
});
