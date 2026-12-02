import preview from "#.storybook/preview";
import { expect, userEvent, within } from "storybook/test";
import {
  getAssetValuationsMockHandler,
  getAssetValueHistoryMockHandler,
  getAssetsMockHandler,
  getDeleteAssetValuationMockHandler,
} from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import {
  assets,
  familyHousehold,
  fullyDepreciatedAsset,
  ids,
  lastValuationProblem,
  serverErrorProblem,
  sharedAsset,
} from "@/storybook/fixtures";
import {
  errorHandlers,
  failWith,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { AssetPage } from "./asset-page";

const meta = preview.meta({
  title: "Features/NetWorth/AssetPage",
  component: AssetPage,
  args: { assetId: ids.assets.car },
  parameters: {
    layout: "fullscreen",
    tanstack: { router: storyRouter("/net-worth/assets/$assetId") },
  },
  decorators: [withPageFrame],
});

export const Depreciating = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "Toyota Corolla 2021" })).toBeVisible();
    await expect(await canvas.findByText("Technical inspection")).toBeVisible();
    await expect(canvas.getByText("Purchase price")).toBeVisible();
  },
});

export const ManualOnly = meta.story({
  args: { assetId: ids.assets.apartment },
});

export const FullyDepreciated = meta.story({
  args: { assetId: fullyDepreciatedAsset.id },
  parameters: withHandlers(getAssetsMockHandler([...assets, fullyDepreciatedAsset])),
});

export const SingleValuation = meta.story({
  args: { assetId: ids.assets.investments },
});

export const UnknownAsset = meta.story({ args: { assetId: ids.assets.watch } });

export const AddingValuation = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /add valuation/i }));
    await openedDialog();
  },
});

export const LastValuationRefused = meta.story({
  args: { assetId: ids.assets.investments },
  parameters: withHandlers(getDeleteAssetValuationMockHandler(failWith(lastValuationProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Delete: / }));
    const dialog = within(await openedDialog("alertdialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));
    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ValuationsLoading = meta.story({
  parameters: withHandlers(getAssetValuationsMockHandler(pending)),
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const ChartFails = meta.story({
  parameters: withHandlers(getAssetValueHistoryMockHandler(failWith(serverErrorProblem))),
});

export const SharedWithHousehold = meta.story({
  args: { assetId: sharedAsset.id },
  parameters: withHandlers(getAssetsMockHandler([sharedAsset, ...assets.slice(1)])),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(`Shared · ${familyHousehold.name}`)).toBeVisible();
  },
});
