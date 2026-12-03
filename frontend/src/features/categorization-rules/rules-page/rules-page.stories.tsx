import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import {
  getCategorizationRulesMockHandler,
  getDeleteCategorizationRuleMockHandler,
  getMoveCategorizationRuleMockHandler,
} from "@/api/generated/categorization-rules/categorization-rules.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { categorizationRules } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { RulesPage } from "./rules-page";

const meta = preview.meta({
  title: "Features/CategorizationRules/RulesPage",
  component: RulesPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/categorization-rules") } },
  decorators: [withPageFrame],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(categorizationRules[0]!.name)).toBeInTheDocument();
    await expect(await canvas.findByText(categorizationRules[4]!.name)).toBeInTheDocument();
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

export const SingleRule = meta.story({
  parameters: withHandlers(getCategorizationRulesMockHandler(categorizationRules.slice(0, 1))),
  play: async ({ canvas }) => {
    const up = await canvas.findByRole("button", {
      name: /^(move up|pakelti):/i,
    });
    const down = await canvas.findByRole("button", {
      name: /^(move down|nuleisti):/i,
    });
    await expect(up).toBeDisabled();
    await expect(down).toBeDisabled();
  },
});

export const ReorderFirstRuleDown = meta.story({
  play: async ({ canvas }) => {
    const down = await canvas.findAllByRole("button", {
      name: /^(move down|nuleisti):/i,
    });
    await userEvent.click(down[0]!);
    await expect(
      await canvas.findByText(categorizationRules[1]!.name, { exact: false }),
    ).toBeInTheDocument();
  },
});

export const ReorderPending = meta.story({
  parameters: withHandlers(getMoveCategorizationRuleMockHandler(pending)),
  play: async ({ canvas }) => {
    const down = await canvas.findAllByRole("button", {
      name: /^(move down|nuleisti):/i,
    });
    await userEvent.click(down[0]!);
  },
});

export const AddDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /add rule|pridėti taisyklę/i }),
    );
    const dialog = await openedDialog();
    await expect(within(dialog).getByLabelText(/^(name|pavadinimas)$/i)).toBeInTheDocument();
  },
});

export const RunDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /run over existing transactions|paleisti esamoms operacijoms/i,
      }),
    );
    const dialog = await openedDialog();
    await expect(
      within(dialog).getByRole("checkbox", {
        name: /also replace categories|taip pat pakeisti/i,
      }),
    ).not.toBeChecked();
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    const deleteButtons = await canvas.findAllByRole("button", {
      name: /^(delete|ištrinti):/i,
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

export const DeletePending = meta.story({
  parameters: withHandlers(getDeleteCategorizationRuleMockHandler(pending)),
  play: async ({ canvas }) => {
    const deleteButtons = await canvas.findAllByRole("button", {
      name: /^(delete|ištrinti):/i,
    });
    await userEvent.click(deleteButtons[0]!);
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));
  },
});
