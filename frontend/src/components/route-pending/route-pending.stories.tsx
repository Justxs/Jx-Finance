import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { RoutePending } from "./route-pending";

const meta = preview.meta({
  title: "Components/RoutePending",
  component: RoutePending,
  parameters: { layout: "padded" },
});

export const Default = meta.story();

export const NarrowContainer = meta.story({
  decorators: [withWidth("w-56")],
});
