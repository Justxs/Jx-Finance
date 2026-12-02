import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { NetWorthCompositionChart } from "./net-worth-composition-chart";

const meta = preview.meta({
  title: "Features/NetWorth/NetWorthCompositionChart",
  component: NetWorthCompositionChart,
  decorators: [withWidth("panel")],
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
