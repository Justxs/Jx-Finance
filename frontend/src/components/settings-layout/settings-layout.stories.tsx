import preview from "#.storybook/preview";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { storyRouter } from "@/storybook/decorators";
import { memberUser } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { SettingsLayout } from "./settings-layout";

const meta = preview.meta({
  title: "Components/SettingsLayout",
  component: SettingsLayout,
  parameters: { layout: "padded" },
  args: {
    current: "general",
    children: <p className="text-sm text-muted-foreground">Section content.</p>,
  },
});

export const Administrator = meta.story({
  parameters: { tanstack: { router: storyRouter("/settings") } },
});

export const PersonalSectionActive = meta.story({
  args: { current: "notifications" },
  parameters: { tanstack: { router: storyRouter("/profile") } },
});

export const Member = meta.story({
  args: { current: "account" },
  parameters: {
    tanstack: { router: storyRouter("/profile") },
    ...withHandlers(getMeMockHandler(memberUser)),
  },
});
