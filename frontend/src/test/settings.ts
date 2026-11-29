import type { SettingsResponse } from "@/api/generated/model";
import { type SettingsPatch, settingsWith } from "@/storybook/fixtures/settings";

export function settingsFixture(patch: SettingsPatch = {}): SettingsResponse {
  return settingsWith({
    instanceName: "Home",
    enabledCurrencies: ["eur", "usd"],
    ratesAsOf: null,
    ...patch,
  });
}
