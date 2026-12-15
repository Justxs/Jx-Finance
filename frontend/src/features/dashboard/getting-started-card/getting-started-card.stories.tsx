import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { getGettingStartedMockHandler } from "@/api/generated/dashboard/dashboard.msw";
import { withWidth } from "@/storybook/decorators";
import { gettingStartedDone, gettingStartedFresh } from "@/storybook/fixtures";
import { loadingHandlers, withHandlers } from "@/storybook/handlers";
import { GettingStartedCard } from "./getting-started-card";

const meta = preview.meta({
  title: "Features/Dashboard/GettingStartedCard",
  component: GettingStartedCard,
  decorators: [withWidth("wide")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^(5 of 10 done|atlikta 5 iš 10)$/iu)).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: /^(show steps|rodyti žingsnius)$/iu }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(
      canvas.getByRole("button", { name: /^(hide card|slėpti kortelę)$/iu }),
    ).toBeVisible();
  },
});

export const StepsShown = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /^(show steps|rodyti žingsnius)$/iu,
      }),
    );
    await expect(canvas.getByRole("link", { name: /^(take a backup|padarykite)/iu })).toBeVisible();
    await expect(
      canvas.queryByRole("link", {
        name: /^(add an account|pridėkite sąskaitą)$/iu,
      }),
    ).toBeNull();
  },
});

export const Fresh = meta.story({
  parameters: withHandlers(getGettingStartedMockHandler(gettingStartedFresh)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("link")).toHaveAttribute("href", "/accounts?new=account");
    await userEvent.click(
      canvas.getByRole("button", { name: /^(show steps|rodyti žingsnius)$/iu }),
    );
    await expect(canvas.getAllByRole("link")).toHaveLength(gettingStartedFresh.length);
  },
});

export const AllDone = meta.story({
  parameters: withHandlers(getGettingStartedMockHandler(gettingStartedDone)),
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});
