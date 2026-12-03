import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
  getArchivedAccountsMockHandler,
  getRestoreAccountMockHandler,
} from "@/api/generated/accounts/accounts.msw";
import type { ArchivedAccountResponse } from "@/api/generated/model";
import { storyRouter } from "@/storybook/decorators";
import { archivedAccounts, checkingAccount, problemOf } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  handlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { ArchivedAccounts } from "./archived-accounts";

const meta = preview.meta({
  title: "Features/Accounts/ArchivedAccounts",
  component: ArchivedAccounts,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/accounts") } },
});

function restorableHandlers() {
  let live: ArchivedAccountResponse[] = archivedAccounts;
  return [
    getArchivedAccountsMockHandler(() => live),
    getRestoreAccountMockHandler(({ params }) => {
      live = live.filter((account) => account.id !== params.id);
      return { ...checkingAccount, id: params.id };
    }),
    ...handlers,
  ];
}

export const Default = meta.story({
  play: async ({ canvas }) => {
    const summary = await canvas.findByText("Show 2 accounts");
    await userEvent.click(summary);

    await expect(await canvas.findByText("Senoji SEB kortelė")).toBeVisible();
    await expect(canvas.getByText("Sodo išlaidos")).toBeVisible();
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2);
    await expect(canvas.getAllByRole("button", { name: /^Restore:/u })).toHaveLength(1);
    await expect(canvas.getByRole("button", { name: "Restore: Senoji SEB kortelė" })).toBeEnabled();
    await expect(canvas.getByText("Only its owner can restore it")).toBeVisible();
    await expect(canvas.getByText(/Kazlauskų šeima/u)).toBeVisible();
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Rodyti 2 sąskaitas"));
    await expect(canvas.getByRole("button", { name: "Atkurti: Senoji SEB kortelė" })).toBeVisible();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('[data-slot="skeleton"]')).toBeNull());
    await expect(canvas.queryByText(/Archived accounts/u)).toBeNull();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadFailed = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const RestoringTakesTheRowOut = meta.story({
  parameters: { msw: { handlers: restorableHandlers() } },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Show 2 accounts"));
    await userEvent.click(canvas.getByRole("button", { name: "Restore: Senoji SEB kortelė" }));

    await expect(await screen.findByText("Account restored")).toBeInTheDocument();
    await waitFor(() => expect(canvas.queryByText("Senoji SEB kortelė")).toBeNull());
    await expect(canvas.getByText("Show 1 account")).toBeVisible();
  },
});

export const RestorePending = meta.story({
  parameters: withHandlers(getRestoreAccountMockHandler(pending)),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Show 2 accounts"));
    const restore = canvas.getByRole("button", {
      name: "Restore: Senoji SEB kortelė",
    });
    await userEvent.click(restore);

    await waitFor(() => expect(restore).toHaveAttribute("aria-busy", "true"));
  },
});

export const RestoreRefused = meta.story({
  parameters: withHandlers(
    getRestoreAccountMockHandler(
      failWith(
        problemOf(403, "access.forbidden", "Only the owner can restore an account.", {
          name: "GeneralErrors",
          instance: "/api/accounts/33333333-0000-4000-8000-000000000006/restore",
        }),
      ),
    ),
  ),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByText("Show 2 accounts"));
    await userEvent.click(canvas.getByRole("button", { name: "Restore: Senoji SEB kortelė" }));

    await expect(
      await screen.findByText("You do not have permission to do this."),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Restore: Senoji SEB kortelė" })).toBeEnabled();
  },
});
