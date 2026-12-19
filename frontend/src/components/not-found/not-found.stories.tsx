import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { NotFound } from "./not-found";

const meta = preview.meta({
  title: "Components/NotFound",
  component: NotFound,
  parameters: { layout: "padded" },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "This page doesn't exist." })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
