import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { NotificationProvidersSection } from "./notification-providers-section";

const meta = preview.meta({
  title: "Features/Settings/NotificationProvidersSection",
  component: NotificationProvidersSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/settings") } },
});

export const Email = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tab", { name: "Email" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(await canvas.findByLabelText("Server")).toHaveValue("smtp.example.lt");
  },
});

export const Discord = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Discord" }));
    await expect(
      await canvas.findByRole("checkbox", {
        name: "Send notifications to Discord",
      }),
    ).toBeChecked();
    await expect(canvas.queryByLabelText("Server")).toBeNull();
  },
});

export const Telegram = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Telegram" }));
    await expect(
      await canvas.findByRole("checkbox", {
        name: "Send notifications to Telegram",
      }),
    ).toBeChecked();
    await expect(canvas.queryByLabelText("Server")).toBeNull();
  },
});
