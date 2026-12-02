import preview from "#.storybook/preview";
import { Palette, Settings2, ShieldCheck, UserRound } from "lucide-react";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { SectionNav, type SectionNavGroup } from "./section-nav";

const groups: SectionNavGroup[] = [
  {
    labelKey: "settingsHub.personal",
    items: [
      {
        id: "account",
        labelKey: "profile.detailsTitle",
        icon: UserRound,
        link: { to: "/profile", search: { section: "account" } },
      },
      {
        id: "security",
        labelKey: "profile.twoFactorTitle",
        icon: ShieldCheck,
        link: { to: "/profile", search: { section: "security" } },
      },
      {
        id: "appearance",
        labelKey: "settings.appearance",
        icon: Palette,
        link: { to: "/profile", search: { section: "appearance" } },
      },
    ],
  },
  {
    labelKey: "settingsHub.installation",
    items: [
      {
        id: "general",
        labelKey: "settings.general.title",
        icon: Settings2,
        link: { to: "/settings", search: { section: "general" } },
      },
    ],
  },
];

const meta = preview.meta({
  title: "Components/SectionNav",
  component: SectionNav,
  parameters: { tanstack: { router: storyRouter("/profile") } },
  decorators: [withWidth("narrow")],
  args: { labelKey: "settingsHub.nav", current: "account", groups },
});

export const Default = meta.story();

export const SecondActive = meta.story({ args: { current: "security" } });

export const OtherGroupActive = meta.story({ args: { current: "general" } });
