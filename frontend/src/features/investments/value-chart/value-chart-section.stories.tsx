import preview from "#.storybook/preview";
import { expect, waitFor } from "storybook/test";
import { getValueHistoryMockHandler } from "@/api/generated/investments/investments.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { partialValueHistory, valueHistory } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { query } from "@/storybook/handlers/http";
import { chooseOption } from "@/storybook/interactions";
import { ValueChartSection } from "./value-chart-section";

const meta = preview.meta({
  title: "Features/Investments/ValueChartSection",
  component: ValueChartSection,
  parameters: { tanstack: { router: storyRouter("/investments") } },
  decorators: [withWidth("w-[min(48rem,calc(100vw-3rem))]")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("img", {
        name: "Portfolio market value and invested cost over time",
      }),
    ).toBeVisible();
    await expect(canvas.getByText("Market value", { selector: "li" })).toBeVisible();
    await expect(canvas.getByText("Invested", { selector: "li" })).toBeVisible();
  },
});

export const Partial = meta.story({
  parameters: withHandlers(getValueHistoryMockHandler(partialValueHistory)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/had no price or exchange rate yet/)).toBeVisible();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Nothing was held in this range.")).toBeVisible();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

const requested: string[] = [];

export const ChangesRange = meta.story({
  parameters: withHandlers(
    getValueHistoryMockHandler(({ request }) => {
      requested.push(query(request).get("from") ?? "");
      return valueHistory;
    }),
  ),
  play: async ({ canvas }) => {
    await canvas.findByRole("img");
    await expect(requested.some((from) => /^20\d{2}-\d{2}-\d{2}$/u.test(from))).toBe(true);
    await chooseOption(canvas.getByRole("combobox", { name: "Range" }), "All time");

    await waitFor(() => expect(requested).toContain("1970-01-01"));
  },
});
