import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { FIXTURE_MONTH } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { SpendingPaceChart } from "./spending-pace-chart";

const meta = preview.meta({
  title: "Features/Dashboard/SpendingPaceChart",
  component: SpendingPaceChart,
  args: { month: FIXTURE_MONTH },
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

export const EarlierMonth = meta.story({ args: { month: "2026-08" } });
