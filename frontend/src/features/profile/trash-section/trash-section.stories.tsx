import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import type { ErrorCode, TrashEntryResponse } from "@/api/generated/model";
import { getRestoreDeletedMockHandler, getTrashMockHandler } from "@/api/generated/trash/trash.msw";
import { storyRouter } from "@/storybook/decorators";
import { problemOf, recordedTrashEntries, trashEntries } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  handlers,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import { query, readBody } from "@/storybook/handlers/http";
import { paginate } from "@/storybook/handlers/lists";
import { TrashSection } from "./trash-section";

const meta = preview.meta({
  title: "Features/Profile/TrashSection",
  component: TrashSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/profile") } },
});

function cannotRestore(status: 400 | 409, code: ErrorCode, reason: string) {
  return failWith(
    problemOf(status, code, reason, {
      name: "GeneralErrors",
      title: "Cannot restore",
      instance: "/api/trash/restore",
    }),
  );
}

function restorableHandlers() {
  let live: TrashEntryResponse[] = trashEntries;
  return [
    getTrashMockHandler(({ request }) => paginate(live, query(request))),
    getRestoreDeletedMockHandler(async ({ request }) => {
      const body = await readBody(request);
      live = live.filter((entry) => entry.entityId !== body.entityId);
    }),
    ...handlers,
  ];
}

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Maxima, 42.18 EUR")).toBeVisible();
    await expect(canvas.getAllByText("Transaction")).toHaveLength(1);
    await expect(canvas.getByText("Currency conversion")).toBeVisible();
    await expect(canvas.getByText("Investment entry")).toBeVisible();
    await expect(canvas.getByText("Sell 3 MSFT, 2026-07-15")).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^Restore:/u })).toHaveLength(10);
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Valiutos keitimas")).toBeVisible();
    await expect(canvas.getByText("Investicijų įrašas")).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^Atkurti:/u })).toHaveLength(10);
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("You have not deleted anything in the last 30 days."),
    ).toBeVisible();
  },
});

export const Paged = meta.story({
  parameters: withHandlers(
    getTrashMockHandler(({ request }) =>
      paginate(
        trashEntries.flatMap((entry, index) =>
          Array.from({ length: 3 }, (_, copy) => ({
            ...entry,
            id: `${entry.id}-${index}-${copy}`,
          })),
        ),
        query(request),
      ),
    ),
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^1–10 of /u)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(canvas.getByText(/^11–20 of /u)).toBeVisible());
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
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore: Maxima, 42.18 EUR" }),
    );

    await expect(await screen.findByText("Brought back")).toBeInTheDocument();
    await waitFor(() => expect(canvas.queryByText("Maxima, 42.18 EUR")).toBeNull());
    await expect(canvas.getByText("Atostogos Ispanijoje")).toBeVisible();
  },
});

export const RestoreRefused = meta.story({
  parameters: withHandlers(
    getRestoreDeletedMockHandler(
      cannotRestore(400, "restore.referenceMissing", "The account this belonged to is archived."),
    ),
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Restore: Maxima, 42.18 EUR" }),
    );

    await expect(
      await screen.findByText(/The account or category this entry needs is gone/u),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Maxima, 42.18 EUR")).toBeVisible();
  },
});

export const InvestmentRestoreRefused = meta.story({
  parameters: withHandlers(
    getRestoreDeletedMockHandler(
      cannotRestore(
        400,
        "holding.dependentSales",
        "Later sales now depend on the shares this entry would take back.",
      ),
    ),
  ),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Restore: Sell 3 MSFT, 2026-07-15",
      }),
    );

    await expect(await screen.findByText("Later sales depend on this entry.")).toBeInTheDocument();
    await expect(canvas.getByText("Sell 3 MSFT, 2026-07-15")).toBeVisible();
  },
});

export const RecordedKinds = meta.story({
  parameters: withHandlers(
    getTrashMockHandler(({ request }) => paginate(recordedTrashEntries, query(request))),
    getRestoreDeletedMockHandler(
      cannotRestore(409, "restore.nameTaken", 'You already have another tag named "Atostogos".'),
    ),
  ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Maistas, 42 transactions, 1 budget")).toBeVisible();
    await expect(canvas.getByText("Category")).toBeVisible();
    await expect(canvas.getByText("Tag")).toBeVisible();
    await expect(canvas.getByText("Categorization rule")).toBeVisible();
    await expect(canvas.getByText("Household")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Restore: Atostogos, 7 transactions",
      }),
    );

    await expect(
      await screen.findByText("Another tag of yours has this name now. Rename or delete it first."),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Atostogos, 7 transactions")).toBeVisible();
  },
});
