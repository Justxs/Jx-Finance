import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import {
  getDeleteCategoryMockHandler,
  getCategoriesMockHandler,
} from "@/api/generated/categories/categories.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { categories, incomeCategories, many, sharedByPartner } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { CategoriesPage } from "./categories-page";

const manyCategories = many(categories, 40);
const partnerShared = categories.find((category) => category.scope === "shared")!;

const meta = preview.meta({
  title: "Features/Categories/CategoriesPage",
  component: CategoriesPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/categories") } },
  decorators: [withPageFrame],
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

export const OnlyIncomeCategories = meta.story({
  parameters: withHandlers(getCategoriesMockHandler(incomeCategories)),
});

export const LongList = meta.story({
  parameters: withHandlers(getCategoriesMockHandler(manyCategories)),
});

export const AddDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /add category|pridėti kategoriją/i,
      }),
    );
    await openedDialog();
  },
});

export const DeletePending = meta.story({
  parameters: withHandlers(getDeleteCategoryMockHandler(pending)),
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

export const SharedByAnotherMember = meta.story({
  parameters: withHandlers(
    getCategoriesMockHandler(
      categories.map((category) =>
        category.id === partnerShared.id ? sharedByPartner(category) : category,
      ),
    ),
  ),
  play: async ({ canvas }) => {
    const actions = await canvas.findAllByRole("button", {
      name: (name) => name.endsWith(`: ${partnerShared.name}`),
    });
    await expect(actions).toHaveLength(1);
    await userEvent.click(actions[0]!);
    const dialog = within(await openedDialog());
    await expect(dialog.getByRole("textbox", { name: /name|pavadinimas/i })).toBeVisible();
    await expect(dialog.queryByRole("combobox", { name: /visibility|matomumas/i })).toBeNull();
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
