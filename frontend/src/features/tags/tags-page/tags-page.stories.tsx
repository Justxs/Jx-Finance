import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { getDeleteTagMockHandler, getTagsMockHandler } from "@/api/generated/tags/tags.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { many, ownPlaces, payeeNames, settingsWith, tags } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { TagsPage } from "./tags-page";

const manyTags = many(tags, 30);

const meta = preview.meta({
  title: "Features/Tags/TagsPage",
  component: TagsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/tags") } },
  decorators: [withPageFrame],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(tags[0]!.name)).toBeInTheDocument();
  },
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

export const LongList = meta.story({
  parameters: withHandlers(getTagsMockHandler(manyTags)),
});

export const AddDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /add tag|pridėti žymą/i }));
    await openedDialog();
  },
});

export const DeletePending = meta.story({
  parameters: withHandlers(getDeleteTagMockHandler(pending)),
  play: async ({ canvas }) => {
    const deleteButtons = await canvas.findAllByRole("button", {
      name: /^(delete|ištrinti)(:|$)/i,
    });
    await userEvent.click(deleteButtons[0]!);
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    const deleteButtons = await canvas.findAllByRole("button", {
      name: /^(delete|ištrinti)(:|$)/i,
    });
    await userEvent.click(deleteButtons[0]!);
    const dialog = await openedDialog("alertdialog");
    await expect(
      within(dialog).getByText(/you can undo this straight away|veiksmą galėsite atšaukti/i),
    ).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));

    const undo = await screen.findByRole("button", {
      name: /^(undo|atšaukti)$/i,
    });
    await userEvent.click(undo);

    await expect(await screen.findByText(/brought back|įrašas grąžintas/i)).toBeInTheDocument();
  },
});

export const PayeeNames = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(payeeNames[0]!.name)).toBeVisible();
    await expect(canvas.getByText(payeeNames[0]!.payeeKey)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: `Edit: ${payeeNames[0]!.name}` }));
    const dialog = within(await openedDialog());
    await expect(dialog.getByRole("textbox", { name: "Name" })).toHaveValue(payeeNames[0]!.name);
  },
});

export const WithPlaces = meta.story({
  parameters: withHandlers(getSettingsMockHandler(settingsWith({ features: { locations: true } }))),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "Places" })).toBeVisible();
    await expect(canvas.getByText(ownPlaces[0]!.name)).toBeVisible();
  },
});

export const WithoutPlaces = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(tags[0]!.name)).toBeInTheDocument();
    await expect(canvas.queryByRole("heading", { name: "Places" })).toBeNull();
  },
});

export const EditDialogOpen = meta.story({
  play: async ({ canvas }) => {
    const editButtons = await canvas.findAllByRole("button", {
      name: /^(edit|redaguoti)(:|$)/i,
    });
    await userEvent.click(editButtons[0]!);
    await openedDialog();
  },
});
