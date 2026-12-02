import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { getForgotPasswordMockHandler } from "@/api/generated/auth/auth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { pending, withHandlers } from "@/storybook/handlers";
import { ForgotPasswordPage } from "./forgot-password-page";

const meta = preview.meta({
  title: "Features/Auth/ForgotPasswordPage",
  component: ForgotPasswordPage,
  parameters: { tanstack: { router: storyRouter("/forgot-password") } },
  decorators: [withWidth("auth")],
});

export const Default = meta.story();

export const TheSameAnswerForAnyAddress = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByLabelText("Email"), "nobody@example.lt");
    await userEvent.click(canvas.getByRole("button", { name: "Send reset link" }));
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      /If that address belongs to an account here/u,
    );
    await expect(canvas.queryByLabelText("Email")).not.toBeInTheDocument();
  },
});

export const AnInvalidAddressIsCaughtBeforeSending = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByLabelText("Email"), "not-an-address");
    await userEvent.click(canvas.getByRole("button", { name: "Send reset link" }));
    await expect(await canvas.findByText("Enter a valid email address.")).toBeInTheDocument();
  },
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getForgotPasswordMockHandler(pending)),
});
