import preview from "#.storybook/preview";
import { getUpdateMyProfileMockHandler } from "@/api/generated/users/users.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { currentUser, longNameUser, validationProblem } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { ProfileForm } from "./profile-form";

const meta = preview.meta({
  title: "Features/Profile/ProfileForm",
  component: ProfileForm,
  parameters: { tanstack: { router: storyRouter("/profile") } },
  args: { profile: currentUser },
  decorators: [withWidth("column")],
});

export const Default = meta.story();

export const LongDisplayName = meta.story({ args: { profile: longNameUser } });

export const MissingDisplayName = meta.story({
  args: { profile: { ...currentUser, displayName: "" } },
});

export const Narrow = meta.story({
  decorators: [withWidth("field")],
});

export const WrongPasswordAfterSubmit = meta.story({
  parameters: withHandlers(
    getUpdateMyProfileMockHandler(
      failWith({
        ...validationProblem,
        detail: "Current password is incorrect.",
      }),
    ),
  ),
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getUpdateMyProfileMockHandler(pending)),
});
