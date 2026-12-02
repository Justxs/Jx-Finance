import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { resetLink } from "@/storybook/fixtures";
import { VerifyEmailPage } from "./verify-email-page";

const link = { email: resetLink.email, token: resetLink.token };

const meta = preview.meta({
  title: "Features/Auth/VerifyEmailPage",
  component: VerifyEmailPage,
  parameters: { tanstack: { router: storyRouter("/verify-email", link) } },
  decorators: [withWidth("auth")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText(resetLink.email)).toBeInTheDocument();
  },
});

export const ConfirmedAfterClicking = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Confirm this address" }));
    await expect(await canvas.findByRole("status")).toHaveTextContent("Your address is confirmed.");
  },
});

export const AStaleLinkIsRefused = meta.story({
  parameters: {
    tanstack: {
      router: storyRouter("/verify-email", { ...link, token: "old" }),
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Confirm this address" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(/no longer valid/u);
  },
});

export const AnIncompleteLink = meta.story({
  parameters: { tanstack: { router: storyRouter("/verify-email") } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/This link is incomplete/u)).toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "Confirm this address" }),
    ).not.toBeInTheDocument();
  },
});
