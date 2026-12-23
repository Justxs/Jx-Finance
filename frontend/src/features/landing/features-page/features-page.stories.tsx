import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { FeaturesPage, featureGroups } from "./features-page";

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
    await expect(canvas.getAllByRole("tab")).toHaveLength(featureGroups.length);
    await expect(canvas.getByRole("tab", { name: "Everyday money" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(canvas.getAllByText("For example:")).toHaveLength(
      featureGroups[0].features.length,
    );
    await expect(canvas.getByRole("heading", { level: 3, name: "Bank statements" })).toBeVisible();
  },
});

export const OpenedOnAGroup = meta.story({
  parameters: { tanstack: { router: storyRouter("/features", { group: "wealth" }) } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("tab", { name: "What you own" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(canvas.getByText("4 features")).toBeVisible();
    await expect(
      canvas.getByRole("img", {
        name: "Net worth over the last six months, rising",
      }),
    ).toBeInTheDocument();
  },
});

export const SwitchToAnotherGroup = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("tab", { name: "Planning" }));
    await expect(await canvas.findByRole("heading", { level: 3, name: "Budgets" })).toBeVisible();
    await expect(canvas.queryByRole("heading", { level: 3, name: "Bank statements" })).toBeNull();
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Dark = meta.story({ globals: { theme: "dark" } });
