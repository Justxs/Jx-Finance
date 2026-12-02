import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { i18n } from "@/lib/i18n";
import { AMOUNT_MASK } from "@/lib/mask-amount";
import { readPreferences } from "@/stores/preferences";
import { isShortcutsHelpOpen, setShortcutsHelpOpen } from "@/stores/shortcuts-help-store";
import { SAMPLE_AMOUNT, withSampleAmount, withWidth } from "@/storybook/decorators";
import { longNameUser } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { AccountMenu } from "./account-menu";

const triggerName = /Account menu/;

const meta = preview.meta({
  title: "Components/AccountMenu",
  component: AccountMenu,
  args: { className: "w-full" },
  decorators: [withWidth("flex min-h-96 w-58 items-end bg-sidebar p-3")],
  beforeEach: () => {
    setShortcutsHelpOpen(false);
    return () => setShortcutsHelpOpen(false);
  },
});

export const Default = meta.story();

export const Compact = meta.story({
  args: { compact: true, side: "right", align: "end", className: undefined },
  decorators: [withWidth("flex min-h-96 w-16 items-end bg-sidebar p-2")],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    await expect(await screen.findByText("ruta.kazlauskiene@example.lt")).toBeVisible();
  },
});

export const LongUserName = meta.story({
  parameters: withHandlers(getMeMockHandler(longNameUser)),
});

export const Open = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    const items = await screen.findAllByRole("menuitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      "Your profile",
      "LanguageEnglish",
      "ThemeLight",
      "AmountsShown",
      "Keyboard shortcuts?",
      "Log out",
    ]);
  },
});

export const SwitchesLanguageAndTheme = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /^Language/ }));
    await expect(i18n.language).toBe("lt");
    await userEvent.click(await screen.findByRole("menuitem", { name: /^Kalba/ }));
    await expect(i18n.language).toBe("en");

    const theme = screen.getByRole("menuitem", { name: /^Theme/ });
    await userEvent.click(theme);
    await expect(document.documentElement).toHaveClass("dark");
    await expect(theme).toHaveTextContent("Dark");
    await userEvent.click(theme);
    await expect(document.documentElement).not.toHaveClass("dark");
  },
});

export const HidesAmounts = meta.story({
  decorators: [withSampleAmount],
  play: async ({ canvas }) => {
    await expect(canvas.getByText(SAMPLE_AMOUNT)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    const amounts = await screen.findByRole("menuitem", { name: /^Amounts/ });
    await expect(amounts).toHaveTextContent("Shown");
    await userEvent.click(amounts);
    await expect(amounts).toHaveTextContent("Hidden");
    await expect(readPreferences().amountsHidden).toBe(true);
    await expect(await canvas.findByText(`−€${AMOUNT_MASK}`)).toBeInTheDocument();
  },
});

export const ShowsHiddenAmounts = meta.story({
  globals: { amounts: "hidden" },
  decorators: [withSampleAmount],
  play: async ({ canvas }) => {
    await expect(canvas.getByText(`−€${AMOUNT_MASK}`)).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    const amounts = await screen.findByRole("menuitem", { name: /^Amounts/ });
    await expect(amounts).toHaveTextContent("Hidden");
    await userEvent.click(amounts);
    await expect(amounts).toHaveTextContent("Shown");
    await expect(await canvas.findByText(SAMPLE_AMOUNT)).toBeInTheDocument();
  },
});

export const OpensShortcutsHelp = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: triggerName }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Keyboard shortcuts/ }));
    await waitFor(() => expect(isShortcutsHelpOpen()).toBe(true));
  },
});
