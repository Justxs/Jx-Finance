import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { RouteError } from "./route-error";

const meta = preview.meta({
  title: "Components/RouteError",
  component: RouteError,
  parameters: { layout: "padded" },
});

export const Default = meta.story();

export const WithPageTitle = meta.story({ args: { title: "Transactions" } });

export const WithTechnicalDetails = meta.story({
  args: { error: new TypeError("Failed to fetch") },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Technical details"));
    await expect(canvas.getByText(/TypeError: Failed to fetch/)).toBeVisible();
  },
});

export const NarrowContainer = meta.story({
  decorators: [withWidth("w-56")],
});
