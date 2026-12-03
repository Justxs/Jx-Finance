import preview from "#.storybook/preview";
import { ScanText } from "lucide-react";
import { useState } from "react";
import { expect, fireEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { FileInput } from "./file-input";

function FileInputExample() {
  const [size, setSize] = useState<number | null>(null);

  return (
    <div className="space-y-2">
      <FileInput
        id="file-input-story-controlled"
        placeholder="Choose a Swedbank CSV export"
        accept=".csv"
        onChange={(event) => setSize(event.target.files?.[0]?.size ?? null)}
      />
      <p className="text-xs text-muted-foreground">
        {size === null ? "No file chosen yet." : `Selected file size: ${size} bytes.`}
      </p>
    </div>
  );
}

const meta = preview.meta({
  title: "UI/FileInput",
  component: FileInput,
  args: { id: "file-input-story", placeholder: "Choose a Swedbank CSV export" },
  decorators: [withWidth("column")],
});

export const Default = meta.story();

export const CsvOnly = meta.story({ args: { accept: ".csv" } });

export const LongPlaceholder = meta.story({
  args: {
    placeholder:
      "Choose the CSV statement exported from your Swedbank internet bank for the period you want to import",
  },
});

export const Compact = meta.story({ args: { className: "min-h-16" } });

export const ButtonVariant = meta.story({
  args: { variant: "button", icon: ScanText, placeholder: "Fill from receipt" },
});

export const DisabledButton = meta.story({
  args: {
    variant: "button",
    icon: ScanText,
    placeholder: "Fill from receipt",
    disabled: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Fill from receipt")).toBeDisabled();
  },
});

export const DraggingOver = meta.story({
  args: { dropPlaceholder: "Drop to attach" },
  play: async ({ canvas }) => {
    await fireEvent.dragEnter(canvas.getByLabelText("Choose a Swedbank CSV export"));
    await expect(canvas.getByText("Drop to attach")).toBeVisible();
  },
});

export const NarrowContainer = meta.story({
  decorators: [withWidth("w-40")],
});

export const ReportsSelectedFile = meta.story({
  render: () => <FileInputExample />,
});
