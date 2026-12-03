import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { Section } from "@/components/ui/section/section";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { FIXTURE_MONTH } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { NetWorthMonth } from "./net-worth-month";

const meta = preview.meta({
  title: "Features/Dashboard/NetWorthMonth",
  component: NetWorthMonth,
  args: { month: FIXTURE_MONTH },
  parameters: { tanstack: { router: storyRouter("/dashboard") } },
  decorators: [
    (Story) => (
      <Section>
        <Story />
      </Section>
    ),
    withWidth("wide"),
  ],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/so far this month|per šį mėnesį iki šiol/i),
    ).toBeVisible();
  },
});

export const EarlierMonth = meta.story({
  args: { month: "2026-03", until: "2026-03-31" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/over the month|per mėnesį/i)).toBeVisible();
  },
});

export const FirstMonthOfHistory = meta.story({
  args: { month: "2025-10", until: "2025-10-31" },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
