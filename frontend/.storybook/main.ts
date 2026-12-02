import { defineMain } from "@storybook/tanstack-react/node";

export default defineMain({
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-themes", "@storybook/addon-mcp"],
  staticDirs: [
    "./public",
    { from: "../public/favicon.svg", to: "/favicon.svg" },
    { from: "../public/brand/mark.svg", to: "/brand/mark.svg" },
  ],
  framework: { name: "@storybook/tanstack-react", options: {} },
  core: { disableTelemetry: true },
  viteFinal(viteConfig) {
    viteConfig.plugins = (viteConfig.plugins ?? [])
      .flat()
      .filter((plugin) => !(plugin && "name" in plugin && plugin.name.includes("tanstack-router")));
    return viteConfig;
  },
});
