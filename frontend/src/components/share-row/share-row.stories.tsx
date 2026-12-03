import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { ShareRow } from "./share-row";

const meta = preview.meta({
  title: "Components/ShareRow",
  component: ShareRow,
  decorators: [withWidth("column")],
  args: {
    name: <span className="min-w-0 flex-1 wrap-break-word">Groceries</span>,
    share: "42%",
    amount: "€312.40",
    value: 312.4,
    max: 450,
  },
  render: (args) => (
    <ul>
      <ShareRow {...args} />
    </ul>
  ),
});

export const Default = meta.story();

export const WideAmount = meta.story({
  args: { amount: "€1,234,567.89", wideAmount: true },
});

export const WithNote = meta.story({
  args: {
    note: (
      <span className="shrink-0 text-right text-xs text-expense tabular-nums">€62.90 over</span>
    ),
    value: 512.9,
    tone: "negative",
    meterLabel: "Groceries",
  },
});

export const WithFooter = meta.story({
  args: {
    children: (
      <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">was €280.00</p>
    ),
  },
});
