import preview from "#.storybook/preview";
import { Tag } from "./tag";

const meta = preview.meta({
  title: "UI/Tag",
  component: Tag,
  args: { children: "Shared" },
});

export const Neutral = meta.story();

export const Accent = meta.story({
  args: { tone: "accent", children: "Split" },
});

export const Positive = meta.story({
  args: { tone: "positive", children: "Reached" },
});

export const Negative = meta.story({
  args: { tone: "negative", children: "Inactive" },
});

export const InARow = meta.story({
  render: () => (
    <p className="flex w-80 items-center gap-2 text-sm font-medium">
      <span className="truncate">Bendra šeimos sąskaita kasdienėms išlaidoms</span>
      <Tag tone="accent">Kazlauskų šeima</Tag>
    </p>
  ),
});
