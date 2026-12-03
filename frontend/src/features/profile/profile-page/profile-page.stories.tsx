import preview from "#.storybook/preview";
import { expect, fireEvent, screen, userEvent } from "storybook/test";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import {
  currentUserWithTwoFactor,
  longNameUser,
  serverErrorProblem,
  unauthorizedProblem,
} from "@/storybook/fixtures";
import { failWith, withHandlers } from "@/storybook/handlers";
import { ProfilePage } from "./profile-page";
import { ProfilePending } from "./profile-page-pending";

const meta = preview.meta({
  title: "Features/Profile/ProfilePage",
  component: ProfilePage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/profile") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const TwoFactorEnabled = meta.story({
  parameters: withHandlers(getMeMockHandler(currentUserWithTwoFactor)),
});

export const LongDisplayName = meta.story({
  parameters: withHandlers(getMeMockHandler(longNameUser)),
});

export const Loading = meta.story({ render: () => <ProfilePending /> });

export const ServerError = meta.story({
  parameters: withHandlers(
    getMeMockHandler(failWith({ ...serverErrorProblem, instance: "/api/auth/me" })),
  ),
});

export const Unauthenticated = meta.story({
  parameters: withHandlers(getMeMockHandler(failWith(unauthorizedProblem))),
});

export const SavesDisplayName = meta.story({
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText(/display name|rodomas vardas/i), {
      target: { value: "Rūta K." },
    });
    await userEvent.click(
      canvas.getByRole("button", {
        name: /save changes|išsaugoti pakeitimus/i,
      }),
    );

    await expect(
      await screen.findByText(/profile updated|profilis atnaujintas/i),
    ).toBeInTheDocument();
  },
});

export const SwitchesToSecurity = meta.story({
  play: async ({ canvas }) => {
    const link = await canvas.findByRole("link", {
      name: /^(security|sauga)$/i,
    });
    await userEvent.click(link);

    await expect(
      await canvas.findByRole("button", {
        name: /enable two-factor authentication|įjungti dvigubą tapatybės patvirtinimą/i,
      }),
    ).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Passkeys" })).toBeVisible();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(canvas.queryByLabelText(/display name|rodomas vardas/i)).toBeNull();
  },
});
