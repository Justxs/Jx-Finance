import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { familyHousehold, memberUser } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { SharedExpenses } from "./shared-expenses";

const meta = preview.meta({
  title: "Features/Households/SharedExpenses",
  component: SharedExpenses,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/households") } },
  args: { householdId: familyHousehold.id },
  decorators: [withWidth("panel")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Maxima, savaitės pirkiniai")).toBeVisible();
    await expect(canvas.getByText("Not counted while the transaction is deleted")).toBeVisible();
    await expect(
      await canvas.findByText(`${memberUser.displayName} paid Rūta Kazlauskienė`),
    ).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^delete:/i })).toHaveLength(2);
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Delete: Maxima, savaitės pirkiniai",
      }),
    );
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete/i }));
    await expect(await screen.findByRole("button", { name: "Undo" })).toBeInTheDocument();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Nothing has been split in this household yet."),
    ).toBeVisible();
    await expect(canvas.getByText("No payments have been recorded yet.")).toBeVisible();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const Failed = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
