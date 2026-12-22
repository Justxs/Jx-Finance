import preview from "#.storybook/preview";
import { expect, within } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { FeaturesPage, featureCount, featureGroups } from "./features-page";

const meta = preview.meta({
  title: "Features/Landing/FeaturesPage",
  component: FeaturesPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/features") } },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 1, name: "What Jx Finance can do" }),
    ).toBeVisible();
    await expect(canvas.getAllByRole("heading", { level: 2 }).length).toBeGreaterThanOrEqual(
      featureGroups.length,
    );
    await expect(canvas.getAllByText("For example:")).toHaveLength(featureCount);
    await expect(canvas.getByRole("heading", { name: "Budgets" })).toBeVisible();
    await expect(
      canvas.getByRole("img", {
        name: "Net worth over the last six months, rising",
      }),
    ).toBeInTheDocument();
  },
});

export const JumpToAGroup = meta.story({
  play: async ({ canvas }) => {
    const groups = within(canvas.getByRole("navigation", { name: "Feature groups" }));
    const links = groups.getAllByRole("link");
    await expect(links.map((link) => link.getAttribute("href"))).toEqual(
      featureGroups.map((group) => `/features#${group.key}`),
    );
    await expect(canvas.getByRole("region", { name: "Planning" })).toHaveAttribute("id", "plan");
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Dark = meta.story({ globals: { theme: "dark" } });
