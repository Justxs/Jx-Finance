import preview from "#.storybook/preview";
import {
  getDisableTwoFactorMockHandler,
  getMeMockHandler,
  getSetupTwoFactorMockHandler,
} from "@/api/generated/auth/auth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import {
  currentUserWithTwoFactor,
  serverErrorProblem,
  validationProblem,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { TwoFactorSettings } from "./two-factor-settings";

const meta = preview.meta({
  title: "Features/Profile/TwoFactorSettings",
  component: TwoFactorSettings,
  parameters: { tanstack: { router: storyRouter("/profile") } },
  decorators: [withWidth("column")],
});

export const Disabled = meta.story();

export const Enabled = meta.story({
  parameters: withHandlers(getMeMockHandler(currentUserWithTwoFactor)),
});

export const WrongPasswordOnEnable = meta.story({
  parameters: withHandlers(
    getSetupTwoFactorMockHandler(
      failWith({
        ...validationProblem,
        detail: "Current password is incorrect.",
      }),
    ),
  ),
});

export const WrongPasswordOnDisable = meta.story({
  parameters: withHandlers(
    getMeMockHandler(currentUserWithTwoFactor),
    getDisableTwoFactorMockHandler(
      failWith({
        ...validationProblem,
        detail: "Current password is incorrect.",
      }),
    ),
  ),
});

export const Loading = meta.story({
  parameters: withHandlers(getMeMockHandler(pending)),
});

export const ServerError = meta.story({
  parameters: withHandlers(
    getMeMockHandler(failWith({ ...serverErrorProblem, instance: "/api/auth/me" })),
  ),
});
