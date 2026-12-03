import preview from "#.storybook/preview";
import { useState } from "react";
import { Label } from "@/components/ui/label/label";
import { type DateRange, DateRangePicker } from "./date-range-picker";

const emptyRange: DateRange = { from: "", to: "" };

interface ExampleProps {
  initialValue?: DateRange;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const defaultRange = { from: "2026-09-01", to: "2026-09-18" };

function DateRangePickerExample({
  initialValue = defaultRange,
  placeholder,
  disabled,
  className = "w-72",
}: Readonly<ExampleProps>) {
  const [value, setValue] = useState(initialValue);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label htmlFor="date-range-picker-story">Period</Label>
      <DateRangePicker
        id="date-range-picker-story"
        value={value}
        onChange={setValue}
        placeholder={placeholder}
        disabled={disabled}
      />
      <p className="text-xs text-muted-foreground">
        From: {value.from || "empty"}, to: {value.to || "empty"}
      </p>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/DateRangePicker",
  component: DateRangePicker,
});

export const Default = meta.story({ render: () => <DateRangePickerExample /> });

export const Empty = meta.story({
  render: () => <DateRangePickerExample initialValue={emptyRange} />,
});

export const CustomPlaceholder = meta.story({
  render: () => <DateRangePickerExample initialValue={emptyRange} placeholder="All time" />,
});

export const OnlyStartPicked = meta.story({
  render: () => <DateRangePickerExample initialValue={{ from: "2026-09-10", to: "" }} />,
});

export const OnlyEndSet = meta.story({
  render: () => <DateRangePickerExample initialValue={{ from: "", to: "2026-09-18" }} />,
});

export const AcrossYears = meta.story({
  render: () => <DateRangePickerExample initialValue={{ from: "2025-10-01", to: "2026-09-30" }} />,
});

export const Disabled = meta.story({
  render: () => <DateRangePickerExample disabled />,
});

export const NarrowContainer = meta.story({
  render: () => <DateRangePickerExample className="w-36" />,
});
