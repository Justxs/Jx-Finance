import preview from "#.storybook/preview";
import { Label } from "@/components/ui/label/label";
import { withWidth } from "@/storybook/decorators";
import { Input } from "./input";

const inputTypes = [
  { type: "text", label: "Text", value: "Maxima groceries" },
  { type: "email", label: "Email", value: "ruta@example.lt" },
  { type: "password", label: "Password", value: "correct horse" },
  { type: "number", label: "Number", value: "42.18" },
  { type: "search", label: "Search", value: "rent" },
  { type: "tel", label: "Phone", value: "+370 600 00000" },
  { type: "url", label: "URL", value: "https://example.lt" },
  { type: "file", label: "File", value: undefined },
];

const meta = preview.meta({
  title: "UI/Input",
  component: Input,
  args: { "aria-label": "Description" },
  decorators: [withWidth("narrow")],
});

export const Default = meta.story({
  args: { defaultValue: "Maxima groceries" },
});

export const Placeholder = meta.story({
  args: { placeholder: "What was it for?" },
});

export const Disabled = meta.story({
  args: { defaultValue: "Locked", disabled: true },
});

export const ReadOnly = meta.story({
  args: { defaultValue: "LT12 7300 0101 2345 6789", readOnly: true },
});

export const Invalid = meta.story({
  args: { defaultValue: "abc", "aria-invalid": true },
});

export const LongValue = meta.story({
  args: {
    defaultValue:
      "A very long description that does not fit into the input and has to scroll horizontally",
  },
});

export const DecimalInputMode = meta.story({
  args: { inputMode: "decimal", placeholder: "0.00" },
});

export const Types = meta.story({
  render: () => (
    <div className="space-y-3">
      {inputTypes.map((item) => (
        <div key={item.type} className="space-y-1.5">
          <Label htmlFor={`input-story-${item.type}`}>{item.label}</Label>
          <Input id={`input-story-${item.type}`} type={item.type} defaultValue={item.value} />
        </div>
      ))}
    </div>
  ),
});
