import preview from "#.storybook/preview";
import { expect, userEvent, waitFor } from "storybook/test";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { savePreferences } from "@/stores/preferences";
import { withWidth } from "@/storybook/decorators";
import { settingsWith } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { SUPPORT_URL, SupportLink, SupportLinkSetting } from "./support-link";

const meta = preview.meta({
  title: "Components/SupportLink",
  component: SupportLink,
  decorators: [withWidth("narrow")],
  beforeEach: () => {
    savePreferences({ supportLinkHidden: false });
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link", { name: "Support me on Ko-fi" })).toHaveAttribute(
      "href",
      SUPPORT_URL,
    );
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Collapsed = meta.story({ args: { collapsed: true } });

export const HiddenInThisBrowser = meta.story({
  beforeEach: () => {
    savePreferences({ supportLinkHidden: true });
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("link")).toBeNull();
  },
});

export const OffForTheInstallation = meta.story({
  parameters: withHandlers(getSettingsMockHandler(settingsWith({ supportLinkEnabled: false }))),
  render: () => (
    <>
      <SupportLinkSetting />
      <SupportLink />
    </>
  ),
  decorators: [withWidth("panel")],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/turned the Ko-fi link off/u)).toBeVisible();
    await expect(canvas.queryByRole("checkbox")).toBeNull();
    await expect(canvas.getAllByRole("link")).toHaveLength(1);
  },
});

export const Setting = meta.story({
  decorators: [withWidth("panel")],
  render: () => (
    <>
      <SupportLinkSetting />
      <SupportLink />
    </>
  ),
  play: async ({ canvas }) => {
    const toggle = await canvas.findByRole("checkbox", {
      name: /Show the Ko-fi link/u,
    });
    await expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    await waitFor(() => expect(canvas.getAllByRole("link")).toHaveLength(1));
  },
});
