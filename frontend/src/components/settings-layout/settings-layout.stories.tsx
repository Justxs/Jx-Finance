import preview from "#.storybook/preview";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { memberUser } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { SettingsLayout } from "./settings-layout";

const meta = preview.meta({
  title: "Components/SettingsLayout",
  component: SettingsLayout,
  parameters: { layout: "padded", route: "/settings" },
  args: {
    current: "general",
    children: <p className="text-sm text-muted-foreground">Section content.</p>,
  },
});

export const Administrator = meta.story();

export const PersonalSectionActive = meta.story({
  args: { current: "notifications" },
  parameters: { route: "/profile" },
});

export const Member = meta.story({
  args: { current: "account" },
  parameters: {
    route: "/profile",
    ...withHandlers(getMeMockHandler(memberUser)),
  },
});
