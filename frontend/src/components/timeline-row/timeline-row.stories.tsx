import preview from "#.storybook/preview";
import { Rows } from "@/components/ui/rows/rows";
import { Tag } from "@/components/ui/tag/tag";
import { TimelineRow } from "./timeline-row";

const meta = preview.meta({
  title: "Components/TimelineRow",
  component: TimelineRow,
  args: {
    day: "Sep 24",
    title: "Electricity",
    amount: <span className="shrink-0 text-right font-medium tabular-nums">€64.20</span>,
  },
  render: (args) => (
    <Rows className="w-[min(90vw,28rem)]">
      <TimelineRow {...args} />
    </Rows>
  ),
});

export const Default = meta.story();

export const WithSubtitle = meta.story({
  args: { title: "Rimi", subtitle: "Groceries · Swedbank einamoji" },
});

export const WithBadge = meta.story({
  args: { badge: <Tag tone="negative">Overdue</Tag> },
});

export const LongTitle = meta.story({
  args: {
    title: "Bendra šeimos sąskaita kasdienėms išlaidoms ir komunaliniams mokesčiams",
    subtitle: "Household goods, repairs, garden maintenance and everything else",
  },
});
