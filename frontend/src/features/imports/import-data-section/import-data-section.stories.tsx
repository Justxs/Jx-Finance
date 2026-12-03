import preview from "#.storybook/preview";
import { expect, userEvent, within } from "storybook/test";
import { getListImportInboxMockHandler } from "@/api/generated/imports/imports.msw";
import { withWidth } from "@/storybook/decorators";
import { inboxFiles } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers, withHandlers } from "@/storybook/handlers";
import { first, openedDialog } from "@/storybook/interactions";
import { ImportDataSection } from "./import-data-section";

const meta = preview.meta({
  title: "Features/Imports/ImportDataSection",
  component: ImportDataSection,
  decorators: [withWidth("panel")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: "Import bank statement" }),
    ).toBeVisible();
    await expect(canvas.queryByText(/waiting for review/u)).toBeNull();
  },
});

export const StatementsWaiting = meta.story({
  parameters: withHandlers(getListImportInboxMockHandler(inboxFiles)),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("2 bank statements are waiting for review."),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Import bank statement" }));
    const dialog = within(await openedDialog());
    await expect(
      await dialog.findByRole("region", { name: "Waiting in the inbox" }),
    ).toHaveTextContent(first(inboxFiles).fileName);
  },
});

export const OneStatementWaiting = meta.story({
  parameters: withHandlers(getListImportInboxMockHandler([first(inboxFiles)])),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("1 bank statement is waiting for review.")).toBeVisible();
  },
});

export const NoAccounts = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});
