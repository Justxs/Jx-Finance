import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { getCreateAccountMockHandler } from "@/api/generated/accounts/accounts.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { ids } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { AccountsPage } from "./accounts-page";

const meta = preview.meta({
  title: "Features/Accounts/AccountsPage",
  component: AccountsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/accounts") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const FilteredByType = meta.story({
  parameters: { tanstack: { router: storyRouter("/accounts", { type: "savings" }) } },
});

export const SortedByBalance = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/accounts", { sort: "currentBalance", direction: "desc" }) },
  },
});

export const NoSearchMatches = meta.story({
  parameters: { tanstack: { router: storyRouter("/accounts", { search: "does-not-exist" }) } },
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

export const CreatePending = meta.story({
  parameters: withHandlers(getCreateAccountMockHandler(pending)),
});

export const ReconcileFromLink = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/accounts", { reconcile: ids.accounts.checking }) },
  },
  play: async () => {
    const dialog = await openedDialog();
    await expect(dialog).toHaveAccessibleName("Reconcile Swedbank einamoji");
  },
});
