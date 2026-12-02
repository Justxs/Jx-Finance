import preview from "#.storybook/preview";
import { screen, userEvent, within } from "storybook/test";
import {
  getDeleteDebtMockHandler,
  getDebtsMockHandler,
} from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { debts, many } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { DebtsSection } from "./debts-section";

const manyItems = many(debts, 15);

const meta = preview.meta({
  title: "Features/NetWorth/DebtsSection",
  component: DebtsSection,
  parameters: { tanstack: { router: storyRouter("/net-worth") } },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const LongList = meta.story({
  parameters: withHandlers(getDebtsMockHandler(manyItems)),
});

export const AddDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /add debt|pridėti skolą/i }));
    await openedDialog();
  },
});

export const DeletePending = meta.story({
  parameters: withHandlers(getDeleteDebtMockHandler(pending)),
  play: async ({ canvas }) => {
    const menus = await canvas.findAllByRole("button", {
      name: /^(actions|veiksmai):/i,
    });
    await userEvent.click(menus[0]!);
    await userEvent.click(await screen.findByRole("menuitem", { name: /^(delete|ištrinti)$/i }));
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));
  },
});
