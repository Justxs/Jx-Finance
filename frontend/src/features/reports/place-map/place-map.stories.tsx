import preview from "#.storybook/preview";
import { expect, fn } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { reportSummaryYear } from "@/storybook/fixtures";
import { PlaceMap } from "./place-map";

const meta = preview.meta({
  title: "Features/Reports/PlaceMap",
  component: PlaceMap,
  args: { items: reportSummaryYear.expenseByPlace, onSelect: fn() },
  decorators: [withWidth("card")],
});

export const Default = meta.story({
  tags: ["browser-only"],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("region", {
        name: /^Map of spending by place: Maxima X/u,
      }),
    ).toBeInTheDocument();
  },
});

export const NoCoordinates = meta.story({
  args: {
    items: reportSummaryYear.expenseByPlace.map((item) => ({
      ...item,
      latitude: null,
      longitude: null,
    })),
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/None of these places has a location yet/u)).toBeVisible();
  },
});
