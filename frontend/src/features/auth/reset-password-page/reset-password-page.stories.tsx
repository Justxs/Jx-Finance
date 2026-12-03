import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { getResetPasswordMockHandler } from "@/api/generated/auth/auth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { resetLink } from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { ResetPasswordPage } from "./reset-password-page";

const link = { email: resetLink.email, token: resetLink.token };

const meta = preview.meta({
  title: "Features/Auth/ResetPasswordPage",
  component: ResetPasswordPage,
  parameters: { tanstack: { router: storyRouter("/reset-password", link) } },
  decorators: [withWidth("auth")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText(resetLink.email)).toBeInTheDocument();
    await expect(canvas.getByLabelText("New password")).toHaveValue("");
  },
});

export const AShortPasswordIsCaughtBeforeSending = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByLabelText("New password"), "short");
    await userEvent.click(canvas.getByRole("button", { name: "Set new password" }));
    await expect(await canvas.findByText("Must be at least 8 characters.")).toBeInTheDocument();
  },
});

export const AUsedLinkIsRefused = meta.story({
  parameters: {
    tanstack: {
      router: storyRouter("/reset-password", { ...link, token: "used" }),
    },
  },
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByLabelText("New password"), "fixture-value-123");
    await userEvent.click(canvas.getByRole("button", { name: "Set new password" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(/no longer valid/u);
  },
});

export const AnIncompleteLink = meta.story({
  parameters: { tanstack: { router: storyRouter("/reset-password") } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/This link is incomplete/u)).toBeInTheDocument();
    await expect(canvas.queryByLabelText("New password")).not.toBeInTheDocument();
  },
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getResetPasswordMockHandler(pending)),
});
