import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { getInvestmentTransactionsMockHandler } from "@/api/generated/investments/investments.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  brokerAccount,
  corporateActionEntries,
  investmentTransactions,
  splitEntry,
} from "@/storybook/fixtures";
import {
  errorHandlers,
  investmentsEmptyHandlers,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import { chooseOption, openedDialog } from "@/storybook/interactions";
import { ActivitySection } from "./activity-section";

const meta = preview.meta({
  title: "Features/Investments/ActivitySection",
  component: ActivitySection,
  args: { accounts },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const SingleAccount = meta.story({
  args: { accountId: brokerAccount.id },
});

export const WithSplit = meta.story({
  parameters: withHandlers(
    getInvestmentTransactionsMockHandler({
      items: [splitEntry, ...investmentTransactions.slice(0, 4)],
      page: 1,
      pageSize: 15,
      total: 5,
    }),
  ),
});

export const WithCorporateActions = meta.story({
  parameters: withHandlers(
    getInvestmentTransactionsMockHandler({
      items: [...corporateActionEntries, ...investmentTransactions.slice(0, 2)],
      page: 1,
      pageSize: 15,
      total: corporateActionEntries.length + 2,
    }),
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Symbol change")).toBeInTheDocument();
    await expect(canvas.getByText(/6 to IGN1L/)).toBeInTheDocument();
    await expect(canvas.getByText(/40 into 12 VWCE/)).toBeInTheDocument();
    await expect(canvas.getByText(/3 IGN1L received/)).toBeInTheDocument();
    await expect(canvas.getAllByText("Cost share not set")).toHaveLength(2);
    await expect(canvas.getByRole("button", { name: /^Edit: Merger · IGN1L/ })).toBeInTheDocument();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: investmentsEmptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const FilteredByType = meta.story({
  play: async ({ canvas }) => {
    await chooseOption(await canvas.findByLabelText("Entry type"), "Sell");
    await waitFor(() => expect(canvas.queryByText("Interest")).not.toBeInTheDocument());
    await expect(canvas.getByText("+$1,405.70")).toBeInTheDocument();
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Delete: Sell · MSFT, / }));
    const dialog = await openedDialog("alertdialog");
    await expect(within(dialog).getByText(/You can undo this straight away/)).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    await expect(await screen.findByText("Brought back")).toBeInTheDocument();
  },
});
