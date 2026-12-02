import preview from "#.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { getPortfolioMockHandler } from "@/api/generated/investments/investments.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { brokerAccount, incompletePortfolio } from "@/storybook/fixtures";
import {
  errorHandlers,
  investmentsEmptyHandlers,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { InvestmentsPage } from "./investments-page";

const meta = preview.meta({
  title: "Features/Investments/InvestmentsPage",
  component: InvestmentsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/investments") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const FilteredByAccount = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/investments", { accountId: brokerAccount.id }) },
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: investmentsEmptyHandlers } },
});

export const IncompletePrices = meta.story({
  parameters: withHandlers(getPortfolioMockHandler(incompletePortfolio)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("note")).toBeInTheDocument();
    await expect(
      (await canvas.findAllByRole("button", { name: /^Set price\s*: IGN1L$/ }))[0],
    ).toBeInTheDocument();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Mobile = meta.story({
  parameters: {
    viewport: {
      options: {
        phone: {
          name: "Phone 375",
          styles: { width: "375px", height: "812px" },
          type: "mobile",
        },
      },
    },
  },
  globals: { viewport: { value: "phone", isRotated: false } },
});

export const OpensEntryForm = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add entry" }));
    const dialog = within(await openedDialog());
    await expect(await dialog.findByLabelText("Entry type")).toBeInTheDocument();
  },
});

export const TaxSummaryAndBack = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: /tax summary/i }));
    const back = await canvas.findByRole("link", {
      name: "Back to the portfolio",
    });
    await expect(back).toHaveAttribute("href", "/investments");
    await userEvent.click(back);
    await waitFor(() =>
      expect(canvas.queryByRole("link", { name: "Back to the portfolio" })).toBeNull(),
    );
    await expect(canvas.getByRole("link", { name: /tax summary/i })).toBeVisible();
  },
});
