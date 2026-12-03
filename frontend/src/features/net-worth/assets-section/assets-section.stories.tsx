import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import {
  getDeleteAssetMockHandler,
  getAssetsMockHandler,
} from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { assets, dollarAsset, many, sharedAsset, sharedByPartner } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { AssetsSection } from "./assets-section";

const manyItems = many(assets, 15);

const meta = preview.meta({
  title: "Features/NetWorth/AssetsSection",
  component: AssetsSection,
  parameters: { tanstack: { router: storyRouter("/net-worth") } },
  decorators: [withWidth("wide")],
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

export const LongList = meta.story({
  parameters: withHandlers(getAssetsMockHandler(manyItems)),
});

export const SeveralCurrencies = meta.story({
  parameters: withHandlers(getAssetsMockHandler([...assets, dollarAsset])),
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText("$6,200.00")).toHaveLength(2);
  },
});

export const SharedByAnotherMember = meta.story({
  parameters: withHandlers(
    getAssetsMockHandler([sharedByPartner(sharedAsset), ...assets.slice(1)]),
  ),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("button", { name: /^(edit|redaguoti):/i }),
    ).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: /^(delete|ištrinti):/i })).toBeNull();
  },
});

export const AddDialogOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /add asset|pridėti turtą/i }));
    await openedDialog();
  },
});

export const DeletePending = meta.story({
  parameters: withHandlers(getDeleteAssetMockHandler(pending)),
  play: async ({ canvas }) => {
    const menus = await canvas.findAllByRole("button", {
      name: /^(actions|veiksmai):/i,
    });
    await userEvent.click(menus[0]!);
    await userEvent.click(await screen.findByRole("menuitem", { name: /^(delete|ištrinti)$/i }));
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));
  },
});
