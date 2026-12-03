import preview from "#.storybook/preview";
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { withPageFrame } from "@/storybook/decorators";
import { accounts, brokerAccount } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { first, openedDialog } from "@/storybook/interactions";
import { ConversionsSection } from "./conversions-section";

const meta = preview.meta({
  title: "Features/Accounts/ConversionsSection",
  component: ConversionsSection,
  parameters: { layout: "fullscreen" },
  args: { accounts, convertAccountId: null, onConvertAccountChange: fn() },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const FormOpen = meta.story({
  args: { convertAccountId: brokerAccount.id },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const NoAccounts = meta.story({ args: { accounts: [] } });

export const ImportedRowHasNoEdit = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        "Imported from the broker. Correct it at the broker and import again.",
      ),
    ).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^Edit: /u })).toHaveLength(2);
    await expect(canvas.getAllByRole("button", { name: /^Delete: /u })).toHaveLength(3);
  },
});

export const EditsConversion = meta.story({
  play: async ({ canvas }) => {
    const edit = first(await canvas.findAllByRole("button", { name: /^Edit: /u }));
    await userEvent.click(edit);

    const dialog = within(await openedDialog());
    await expect(dialog.getByLabelText("Sold")).toHaveValue("2500.00");
    await fireEvent.change(dialog.getByLabelText("Bought"), {
      target: { value: "2712.00" },
    });
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
});
