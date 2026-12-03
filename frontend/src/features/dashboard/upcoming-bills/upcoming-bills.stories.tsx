import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { UpcomingBills } from "./upcoming-bills";

const meta = preview.meta({
  title: "Features/Dashboard/UpcomingBills",
  component: UpcomingBills,
  decorators: [withWidth("column")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: "Calendar" })).toHaveAttribute(
      "href",
      expect.stringContaining("view=calendar"),
    );
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
