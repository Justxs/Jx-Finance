import preview from "#.storybook/preview";
import { expect, screen, userEvent } from "storybook/test";
import { getExportTaxSummaryUrl } from "@/api/generated";
import { getTaxSummaryMockHandler } from "@/api/generated/investments/investments.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { accounts, incompleteTaxSummary, taxSummary } from "@/storybook/fixtures";
import { errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { TaxSummarySection } from "./tax-summary-section";

const meta = preview.meta({
  title: "Features/Investments/TaxSummarySection",
  component: TaxSummarySection,
  args: { accounts },
  parameters: {
    layout: "fullscreen",
    tanstack: { router: storyRouter("/investments", { view: "taxSummary" }) },
  },
  decorators: [withPageFrame],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Year 2026")).toBeVisible();
    await expect(canvas.getByText(/not tax advice/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: /^CSV\./ })).toHaveAttribute(
      "href",
      getExportTaxSummaryUrl({ year: 2026 }),
    );
    await expect(canvas.getAllByText("MSFT").length).toBeGreaterThan(0);
    await expect(canvas.getAllByText(/2025.+·\s*3\s*·/).length).toBeGreaterThan(0);
  },
});

export const Empty = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/investments", { view: "taxSummary", taxYear: 2024 }) },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Year 2024")).toBeVisible();
    await expect(canvas.getAllByText("Nothing was sold in this year.").length).toBeGreaterThan(0);
  },
});

export const Incomplete = meta.story({
  parameters: withHandlers(getTaxSummaryMockHandler(incompleteTaxSummary)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/sold without a recorded purchase/)).toBeVisible();
  },
});

export const MergerDisposal = meta.story({
  parameters: withHandlers(
    getTaxSummaryMockHandler({
      ...taxSummary,
      disposals: taxSummary.disposals.map((disposal, index) =>
        index === 0 ? { ...disposal, type: "merger" } : disposal,
      ),
    }),
  ),
  play: async ({ canvas }) => {
    await expect((await canvas.findAllByText(/Cash from a merger/)).length).toBeGreaterThan(0);
  },
});

export const ChoosesAccounts = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByText("Year 2026");
    await userEvent.click(canvas.getByRole("button", { name: "Accounts: All accounts" }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Taupomoji sąskaita" }));

    await expect(await canvas.findByText("Chosen: 1")).toBeVisible();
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
