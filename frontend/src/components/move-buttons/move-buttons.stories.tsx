import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { MoveButtons } from "./move-buttons";

const meta = preview.meta({
  title: "Components/MoveButtons",
  component: MoveButtons,
  args: { label: "Groceries", first: false, last: false, onMove: fn() },
});

export const Default = meta.story();

export const First = meta.story({ args: { first: true } });

export const Last = meta.story({ args: { last: true } });

export const Disabled = meta.story({ args: { disabled: true } });
