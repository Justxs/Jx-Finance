import "../src/global.css";
import addonA11y from "@storybook/addon-a11y";
import addonThemes, { withThemeByClassName } from "@storybook/addon-themes";
import { definePreview } from "@storybook/tanstack-react";
import { I18nextProvider } from "react-i18next";
import { configure } from "storybook/test";
import { i18n } from "../src/lib/i18n";
import { savePreferences } from "../src/stores/preferences";
import { pinClockToFixtureToday } from "../src/storybook/clock";
import { disposeStoryState, storyRouter, withAppProviders } from "../src/storybook/decorators";
import { handlers } from "../src/storybook/handlers";
import { mockWorkerLoader } from "./mock-worker";

pinClockToFixtureToday();
configure({ asyncUtilTimeout: 5000 });

export default definePreview({
  loaders: [
    mockWorkerLoader,
    async function localeLoader(context) {
      if (i18n.language !== context.globals.locale) {
        await i18n.changeLanguage(context.globals.locale);
      }
      return {};
    },
    function amountsLoader(context) {
      savePreferences({ amountsHidden: context.globals.amounts === "hidden" });
      return Promise.resolve({});
    },
  ],
  beforeEach() {
    return disposeStoryState;
  },
  globalTypes: {
    locale: {
      description: "Language",
      toolbar: {
        icon: "globe",
        items: [
          { value: "en", title: "English" },
          { value: "lt", title: "Lietuvių" },
        ],
        dynamicTitle: true,
      },
    },
    amounts: {
      description: "Amounts",
      toolbar: {
        icon: "eye",
        items: [
          { value: "shown", title: "Amounts shown" },
          { value: "hidden", title: "Amounts hidden" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: "en", amounts: "shown" },
  parameters: {
    layout: "centered",
    a11y: { test: "error" },
    controls: { expanded: true },
    msw: { handlers },
    tanstack: { router: storyRouter("/") },
  },
  decorators: [
    withAppProviders,
    withThemeByClassName({
      themes: { light: "", dark: "dark" },
      defaultTheme: "light",
    }),
    function withLocale(Story, context) {
      return (
        <I18nextProvider i18n={i18n}>
          <div
            className={
              context.parameters.layout === "fullscreen"
                ? "bg-background text-foreground"
                : "bg-background p-6 text-foreground"
            }
          >
            <Story />
          </div>
        </I18nextProvider>
      );
    },
  ],
  addons: [addonA11y(), addonThemes()],
});
