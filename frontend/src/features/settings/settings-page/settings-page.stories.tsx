import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { type SettingsPatch, settingsWith } from "@/storybook/fixtures";
import { errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { SettingsPage } from "./settings-page";

const meta = preview.meta({
  title: "Features/Settings/SettingsPage",
  component: SettingsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/settings") } },
  decorators: [withPageFrame],
});

function withSettings(patch: SettingsPatch) {
  return withHandlers(getSettingsMockHandler(settingsWith(patch)));
}

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Customized = meta.story({
  parameters: withSettings({
    instanceName: "Pranauskai",
    features: { investments: false, apiTokens: true },
    enabledCurrencies: ["eur", "usd"],
    firstDayOfWeek: "sunday",
    defaultPageSize: 50,
  }),
});

export const NoRatesYet = meta.story({
  parameters: withSettings({ ratesAsOf: null, exchangeRateSyncEnabled: false }),
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const UnsavedChanges = meta.story({
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText("Installation name");
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
    await userEvent.type(name, " Home");
    await expect(await canvas.findByRole("button", { name: "Save" })).toBeEnabled();
    await expect(
      canvas.getByText("You have unsaved changes.", {
        selector: "[role=status]",
      }),
    ).toBeInTheDocument();
  },
});

export const ReportingCurrencyWarning = meta.story({
  play: async ({ canvas }) => {
    await chooseOption(await canvas.findByLabelText("Reporting currency"), /^USD/);
    await expect(canvas.getByText(/revalues every transaction/)).toBeInTheDocument();
  },
});

export const CurrenciesWithStoredRates = meta.story({
  parameters: { tanstack: { router: storyRouter("/settings", { section: "currencies" }) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("region", { name: "USD rates" })).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Enter rate" })).toBeEnabled();
  },
});
