import preview from "#.storybook/preview";
import { expect, fireEvent, screen, waitFor, within } from "storybook/test";
import { registerShortcuts } from "@/lib/shortcuts";
import {
  isShortcutsHelpOpen,
  setShortcutsHelpOpen,
  toggleShortcutsHelp,
} from "@/stores/shortcuts-help-store";
import { openedDialog } from "@/storybook/interactions";
import { ShortcutsHelp } from "./shortcuts-help";

const storyRouter = {
  state: { location: { pathname: "/dashboard" } },
  navigate: () => undefined,
};

const meta = preview.meta({
  title: "Components/ShortcutsHelp",
  component: ShortcutsHelp,
  beforeEach: () => {
    setShortcutsHelpOpen(false);
    return () => setShortcutsHelpOpen(false);
  },
});

export const Closed = meta.story();

export const Open = meta.story({
  beforeEach: () => {
    setShortcutsHelpOpen(true);
  },
  play: async () => {
    const dialog = await openedDialog();
    await expect(within(dialog).getAllByRole("listitem")).toHaveLength(18);
    await within(dialog).findByText("Command palette");
    await expect(within(dialog).getByText(/K$/u, { selector: "kbd" })).toBeInTheDocument();
  },
});

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  beforeEach: () => {
    setShortcutsHelpOpen(true);
  },
  play: async () => {
    const dialog = await openedDialog();
    await within(dialog).findByText("Spartieji klavišai");
  },
});

export const OpenedByQuestionMark = meta.story({
  beforeEach: () =>
    registerShortcuts(storyRouter, {
      toggleHelp: toggleShortcutsHelp,
      isHelpOpen: isShortcutsHelpOpen,
    }),
  play: async () => {
    await expect(screen.queryByRole("dialog")).toBeNull();
    await fireEvent.keyDown(document.body, { key: "?", shiftKey: true });
    await openedDialog();
    await fireEvent.keyDown(document.body, { key: "?", shiftKey: true });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await fireEvent.keyDown(document.body, { key: "?", shiftKey: true });
    await openedDialog();
  },
});
