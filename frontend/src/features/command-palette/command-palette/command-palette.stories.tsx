import preview from "#.storybook/preview";
import { expect, fireEvent, screen, waitFor, within } from "storybook/test";
import { getAccountsMockHandler } from "@/api/generated/accounts/accounts.msw";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { rememberCommand, setCommandPaletteOpen } from "@/stores/command-palette-store";
import { savePreferences } from "@/stores/preferences";
import { memberUser, settingsWith } from "@/storybook/fixtures";
import { handlers, withHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { CommandPalette } from "./command-palette";

const memberHandlers = [
  getMeMockHandler(memberUser),
  getSettingsMockHandler(settingsWith({ features: { investments: false } })),
  ...handlers,
];

async function searchBox() {
  const dialog = await openedDialog();
  return within(dialog).getByRole("combobox", {
    name: "Search pages, records and actions",
  });
}

async function type(value: string) {
  const input = await searchBox();
  await fireEvent.change(input, { target: { value } });
  return input;
}

async function optionNames() {
  const dialog = await openedDialog();
  return within(dialog)
    .getAllByRole("option")
    .map((option) => option.textContent ?? "");
}

const meta = preview.meta({
  title: "Features/CommandPalette/CommandPalette",
  component: CommandPalette,
  parameters: { layout: "fullscreen" },
  beforeEach: () => {
    setCommandPaletteOpen(true);
    return () => setCommandPaletteOpen(false);
  },
});

export const Open = meta.story({
  play: async () => {
    const input = await searchBox();
    await expect(input).toHaveAttribute("aria-expanded", "true");

    const dialog = await openedDialog();
    const listbox = within(dialog).getByRole("listbox", { name: "Matches" });
    await expect(listbox).toHaveAttribute("id", input.getAttribute("aria-controls"));

    const names = await optionNames();
    await expect(names.some((name) => name.includes("New transaction"))).toBe(true);
    await expect(names.some((name) => name.includes("Tags"))).toBe(true);
  },
});

export const Filtering = meta.story({
  play: async () => {
    await type("kavines");

    const names = await optionNames();
    await expect(names.some((name) => name.includes("Kavinės ir restoranai"))).toBe(true);
    await expect(names.some((name) => name.includes("New transaction"))).toBe(false);
  },
});

export const KeyboardChoice = meta.story({
  play: async () => {
    const input = await type("tags");
    const dialog = await openedDialog();
    const [first, second] = within(dialog).getAllByRole("option");

    await expect(input).toHaveAttribute("aria-activedescendant", first?.id);
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    await expect(input).toHaveAttribute("aria-activedescendant", second?.id);
    await fireEvent.keyDown(input, { key: "ArrowUp" });
    await expect(input).toHaveAttribute("aria-activedescendant", first?.id);

    await fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
});

export const SearchTransactions = meta.story({
  play: async () => {
    await type("kavines");
    await waitFor(async () =>
      expect((await optionNames()).at(-1)).toContain("Search transactions for “kavines”"),
    );

    await type("qqqjjj");
    await expect(await optionNames()).toEqual([
      expect.stringContaining("Search transactions for “qqqjjj”"),
    ]);
  },
});

export const AdministratorOnlyEntries = meta.story({
  play: async () => {
    await type("notification providers");
    await expect(
      (await optionNames()).some((name) => name.includes("Notification providers")),
    ).toBe(true);

    await type("back up");
    await expect((await optionNames()).some((name) => name.includes("Back up now"))).toBe(true);
  },
});

export const MemberWithoutSomeFeatures = meta.story({
  parameters: { msw: { handlers: memberHandlers } },
  play: async () => {
    const dialog = await openedDialog();
    await waitFor(async () =>
      expect((await optionNames()).some((name) => name.includes("Dashboard"))).toBe(true),
    );

    const names = await optionNames();
    await expect(names.some((name) => name.includes("Users"))).toBe(false);
    await expect(names.some((name) => name.includes("Back up now"))).toBe(false);
    await expect(names.some((name) => name.includes("Investment tax summary"))).toBe(false);
    await expect(within(dialog).getAllByRole("option").length).toBeGreaterThan(5);
  },
});

export const RecentsFirst = meta.story({
  beforeEach: () => {
    setCommandPaletteOpen(true);
    rememberCommand("page-tags");
    rememberCommand("page-trash");
    return () => setCommandPaletteOpen(false);
  },
  play: async () => {
    const names = await optionNames();

    await expect(names[0]).toContain("Trash");
    await expect(names[1]).toContain("Tags");
  },
});

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  play: async () => {
    const dialog = await openedDialog();
    await within(dialog).findByRole("combobox", {
      name: "Ieškoti puslapių, įrašų ir veiksmų",
    });
  },
});

export const QuickAdd = meta.story({
  play: async () => {
    await type("12.50 maxima");

    await waitFor(async () =>
      expect((await optionNames())[0]).toContain("Add expense €12.50 · Maxima"),
    );
    await expect((await optionNames())[0]).toContain("today");
  },
});

export const QuickAddWithHiddenAmounts = meta.story({
  beforeEach: () => {
    setCommandPaletteOpen(true);
    savePreferences({ amountsHidden: true });
    return () => {
      setCommandPaletteOpen(false);
      savePreferences({ amountsHidden: false });
    };
  },
  play: async () => {
    await type("maxima 12,50");

    await waitFor(async () =>
      expect((await optionNames())[0]).toContain("Add expense €••••• · Maxima"),
    );
    await expect((await optionNames())[0]).not.toContain("12");
  },
});

export const QuickAddWithoutAccounts = meta.story({
  parameters: withHandlers(getAccountsMockHandler([])),
  play: async () => {
    await type("kavines");
    await waitFor(async () =>
      expect((await optionNames()).some((name) => name.includes("Kavinės ir restoranai"))).toBe(
        true,
      ),
    );

    await type("12.50 maxima");
    await expect(await optionNames()).toEqual([
      expect.stringContaining("Search transactions for “12.50 maxima”"),
    ]);
  },
});
