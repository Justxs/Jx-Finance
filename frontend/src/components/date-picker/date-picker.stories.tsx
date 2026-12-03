import preview from "#.storybook/preview";
import { useState } from "react";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label/label";
import { DatePicker } from "./date-picker";

interface ExampleProps {
  initialValue?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

function DatePickerExample({
  initialValue = "2026-09-18",
  placeholder,
  disabled,
  invalid,
  className = "w-64",
}: Readonly<ExampleProps>) {
  const [value, setValue] = useState(initialValue);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label htmlFor="date-picker-story">Date</Label>
      <DatePicker
        id="date-picker-story"
        value={value}
        onChange={setValue}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={invalid}
      />
      {invalid ? <FieldError message="Pick a date." /> : null}
      <p className="text-xs text-muted-foreground">Value: {value || "empty"}</p>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/DatePicker",
  component: DatePicker,
});

export const Default = meta.story({ render: () => <DatePickerExample /> });

export const Empty = meta.story({
  render: () => <DatePickerExample initialValue="" />,
});

export const CustomPlaceholder = meta.story({
  render: () => <DatePickerExample initialValue="" placeholder="No end date" />,
});

export const Disabled = meta.story({
  render: () => <DatePickerExample disabled />,
});

export const Invalid = meta.story({
  render: () => <DatePickerExample initialValue="" invalid />,
});

export const NarrowContainer = meta.story({
  render: () => <DatePickerExample className="w-28" />,
});
